'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';

import { db } from '@/lib/db';
import { getIntake } from '@/lib/data';
import { HANDLE, hasFilestackKey, safeCopyUrl, type Box } from '@/lib/filestack';
import { faceBoxes, imageSize, readCard, storeFromUrl, uploadFacts } from '@/lib/filestack.server';
import { REASONS, type IIntakeDraft, type IntakeStatus } from '@/interfaces/intake.interface';

export type SubmitResult = { ok: true; id: string } | { ok: false; error: string };

/** An upload older than this belongs to someone else's check-in. */
const FRESH_MS = 30 * 60 * 1000;
const MAX_PHOTOS = 3;
const MAX_OPEN = 200;

const tidy = (value: unknown, max: number) => (typeof value === 'string' ? value : '').replace(/\s+/g, ' ').trim().slice(0, max);

async function freshImage(handle: unknown): Promise<string | null> {
  if (typeof handle !== 'string' || !HANDLE.test(handle)) return null;
  const facts = await uploadFacts(handle);
  if (!facts || Date.now() - facts.uploaded > FRESH_MS || !facts.mimetype.startsWith('image/')) return null;
  return handle;
}

/**
 * The patient's files are already in Filestack. This checks them, reads the
 * card (when the app secret is set), counts faces on the ID, and stores a safe
 * copy of each clinical photo before anything reaches the front desk.
 */
export async function submitIntake(draft: IIntakeDraft): Promise<SubmitResult> {
  if (!hasFilestackKey()) return { ok: false, error: 'Set NEXT_PUBLIC_FILESTACK_API_KEY to check in.' };

  const name = tidy(draft?.name, 80);
  const dob = tidy(draft?.dob, 10);
  const reason = REASONS.find((r) => r === draft?.reason);
  if (!name) return { ok: false, error: 'Enter your full name.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || Date.parse(dob) > Date.now()) return { ok: false, error: 'Enter your date of birth.' };
  if (!reason) return { ok: false, error: 'Choose a reason for the visit.' };

  const [card, idDoc] = await Promise.all([freshImage(draft.card), freshImage(draft.id)]);
  if (!card) return { ok: false, error: 'Add a photo of your insurance card.' };
  if (!idDoc) return { ok: false, error: 'Add a photo of your ID.' };
  const photoHandles = (await Promise.all((Array.isArray(draft.photos) ? draft.photos : []).slice(0, MAX_PHOTOS).map(freshImage))).filter(
    (h): h is string => h !== null,
  );

  const client = await db();
  const { rows } = await client.execute(`SELECT COUNT(*) AS n FROM intakes`);
  if (Number(rows[0]?.n ?? 0) >= MAX_OPEN) return { ok: false, error: 'The front desk queue is full. Try again later.' };

  const hideFaces = draft.hideFaces !== false;
  const [reading, idFaces, photos] = await Promise.all([
    readCard(card),
    faceBoxes(idDoc),
    Promise.all(
      photoHandles.map(async (handle) => {
        const faces = await faceBoxes(handle);
        if (hideFaces && faces === null) return null; // couldn't check for faces: don't pass it on unmasked
        const safe = await storeFromUrl(safeCopyUrl(handle, hideFaces ? (faces ?? []) : []));
        return safe ? { handle, safe, faces: faces?.length ?? null } : null;
      }),
    ),
  ]);
  if (photos.some((p) => p === null)) return { ok: false, error: 'One of the photos could not be processed. Try another.' };

  const id = `int_${randomBytes(6).toString('hex')}`;
  await client.batch(
    [
      {
        sql: `INSERT INTO intakes (id, name, dob, reason, notes, card_source, card_status, card_text, member_id, group_no, id_source, id_faces, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id, name, dob, reason, tidy(draft.notes, 600), card,
          reading ? 'read' : 'unread', reading?.text.slice(0, 4000) ?? '', reading?.memberId ?? '', reading?.groupNo ?? '',
          idDoc, idFaces?.length ?? null, Date.now(),
        ],
      },
      ...photos.map((p, position) => ({
        sql: `INSERT INTO photos (id, intake_id, original_source, safe_source, faces, faces_hidden, position) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [`pho_${randomBytes(6).toString('hex')}`, id, p!.handle, p!.safe, p!.faces, hideFaces ? 1 : 0, position],
      })),
    ],
    'write',
  );

  revalidatePath('/');
  return { ok: true, id };
}

const STATUSES: IntakeStatus[] = ['waiting', 'checked_in', 'needs_card'];

export async function setStatus(id: string, status: IntakeStatus): Promise<{ ok: boolean }> {
  if (!STATUSES.includes(status) || !(await getIntake(id))) return { ok: false };
  const client = await db();
  await client.execute({ sql: `UPDATE intakes SET status = ? WHERE id = ?`, args: [status, id] });
  revalidatePath('/');
  revalidatePath(`/intakes/${id}`);
  return { ok: true };
}

/** A region as fractions of the displayed image: [left, top, width, height], each 0 to 1. */
export type FractionBox = [number, number, number, number];

/**
 * Pixelates one more region of the ID or a clinical photo, such as a licence
 * number or a tattoo, and stores the result as the new copy staff see.
 */
export async function maskRegion(input: { intakeId: string; target: 'id' | string; box: FractionBox }): Promise<{ ok: boolean; error?: string }> {
  const intake = await getIntake(String(input?.intakeId ?? ''));
  if (!intake) return { ok: false, error: 'Check-in not found.' };
  const box = Array.isArray(input.box) && input.box.length === 4 ? input.box.map(Number) : null;
  if (!box || box.some((n) => !Number.isFinite(n) || n < 0 || n > 1) || box[2] < 0.01 || box[3] < 0.01) {
    return { ok: false, error: 'Drag a box over the area to hide.' };
  }

  const photo = input.target === 'id' ? null : intake.photos.find((p) => p.id === input.target);
  if (input.target !== 'id' && !photo) return { ok: false, error: 'Photo not found.' };
  const source = photo ? photo.safeSource : intake.idSource;

  const size = await imageSize(source);
  if (!size) return { ok: false, error: 'Could not read the image size.' };
  const pixels: Box = [box[0] * size.width, box[1] * size.height, box[2] * size.width, box[3] * size.height];
  const masked = await storeFromUrl(safeCopyUrl(source, [pixels]));
  if (!masked) return { ok: false, error: 'Filestack could not mask that image.' };

  const client = await db();
  if (photo) {
    await client.execute({ sql: `UPDATE photos SET safe_source = ?, masked_regions = masked_regions + 1 WHERE id = ?`, args: [masked, photo.id] });
  } else {
    await client.execute({ sql: `UPDATE intakes SET id_source = ? WHERE id = ?`, args: [masked, intake.id] });
  }
  revalidatePath(`/intakes/${intake.id}`);
  return { ok: true };
}
