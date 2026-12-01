'use server';

import { revalidatePath } from 'next/cache';

import { db } from '@/lib/db';
import { getPhoto } from '@/lib/data';
import { parseFaces } from '@/lib/faces';
import { SCHEMA_STATEMENTS, SEED_STATEMENTS, SHOOT_ID } from '@/lib/schema';
import { detectFacesUrl, hasFilestackKey } from '@/lib/filestack';

export type ActionResult = { ok?: boolean; error?: string; faces?: number };

const HANDLE = /^[A-Za-z0-9_-]{8,64}$/;

function refresh() {
  revalidatePath('/demo');
  revalidatePath('/gallery/[code]', 'page');
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

async function familyExists(id: string): Promise<boolean> {
  const client = await db();
  const { rows } = await client.execute({ sql: 'SELECT 1 FROM families WHERE id = ?', args: [id] });
  return rows.length > 0;
}

/** The files are already in Filestack; this only records them against the shoot. */
export async function addPhotos(files: { handle: string; filename: string }[]): Promise<ActionResult> {
  const valid = files.filter((f) => HANDLE.test(f.handle));
  if (valid.length === 0) return { error: 'Nothing to add.' };

  const client = await db();
  for (const file of valid) {
    await client.execute({
      sql: 'INSERT INTO photos (id, shoot_id, source, filename) VALUES (?, ?, ?, ?)',
      args: [newId('pho'), SHOOT_ID, file.handle, file.filename.slice(0, 120) || 'photo.jpg'],
    });
  }
  refresh();
  return { ok: true };
}

/**
 * Runs detect_faces with export:true and stores the boxes. Called from the
 * server so the JSON never depends on CORS. Re-running clears the face
 * assignments, because the numbers they point at may have changed.
 */
export async function detectFaces(photoId: string): Promise<ActionResult> {
  if (!hasFilestackKey()) return { error: 'Set NEXT_PUBLIC_FILESTACK_API_KEY to run face detection.' };
  const photo = await getPhoto(photoId);
  if (!photo) return { error: 'That photo is not in this shoot.' };

  let body: unknown;
  try {
    const response = await fetch(detectFacesUrl(photo.source), { cache: 'no-store' });
    const raw = await response.text();
    if (!response.ok) return { error: `Filestack answered ${response.status}: ${raw.slice(0, 160)}` };
    body = JSON.parse(raw);
  } catch {
    return { error: 'Face detection did not return JSON. Please try again.' };
  }

  const faces = parseFaces(body);
  const client = await db();
  await client.execute({
    sql: `UPDATE photos SET faces = ?, face_families = '{}' WHERE id = ?`,
    args: [JSON.stringify(faces), photoId],
  });
  refresh();
  return { ok: true, faces: faces.length };
}

/** Says whose child a face is. `familyId` null clears it. */
export async function assignFace(photoId: string, face: number, familyId: string | null): Promise<ActionResult> {
  const photo = await getPhoto(photoId);
  if (!photo?.faces?.some((f) => f.index === face)) return { error: 'That face is not on this photo.' };
  if (familyId && !(await familyExists(familyId))) return { error: 'Unknown family.' };

  const next = { ...photo.faceFamilies };
  if (familyId) next[face] = familyId;
  else delete next[face];

  // A family whose child is in the photo always receives it.
  const familyIds = familyId && !photo.familyIds.includes(familyId) ? [...photo.familyIds, familyId] : photo.familyIds;

  const client = await db();
  await client.execute({
    sql: 'UPDATE photos SET face_families = ?, family_ids = ? WHERE id = ?',
    args: [JSON.stringify(next), JSON.stringify(familyIds), photoId],
  });
  refresh();
  return { ok: true };
}

export async function setPhotoFamilies(photoId: string, familyIds: string[]): Promise<ActionResult> {
  const photo = await getPhoto(photoId);
  if (!photo) return { error: 'That photo is not in this shoot.' };
  const checked: string[] = [];
  for (const id of new Set(familyIds)) if (await familyExists(id)) checked.push(id);

  const client = await db();
  await client.execute({
    sql: 'UPDATE photos SET family_ids = ? WHERE id = ?',
    args: [JSON.stringify(checked), photoId],
  });
  refresh();
  return { ok: true };
}

export async function setConsent(familyId: string, consent: boolean): Promise<ActionResult> {
  const client = await db();
  await client.execute({ sql: 'UPDATE families SET consent = ? WHERE id = ?', args: [consent ? 1 : 0, familyId] });
  refresh();
  return { ok: true };
}

export async function saveProofOverlay(handle: string): Promise<ActionResult> {
  if (!HANDLE.test(handle)) return { error: 'Invalid handle.' };
  const client = await db();
  await client.execute({ sql: 'UPDATE shoots SET proof_handle = ? WHERE id = ?', args: [handle, SHOOT_ID] });
  refresh();
  return { ok: true };
}

/** Records a blurred copy the browser has just stored in Filestack. */
export async function saveReleaseCopy(photoId: string, facesKey: string, handle: string): Promise<ActionResult> {
  if (!HANDLE.test(handle) || !/^\d+(,\d+)*$/.test(facesKey)) return { error: 'Invalid release copy.' };
  const client = await db();
  await client.execute({
    sql: `INSERT INTO release_copies (photo_id, faces_key, handle) VALUES (?, ?, ?)
          ON CONFLICT (photo_id, faces_key) DO UPDATE SET handle = excluded.handle`,
    args: [photoId, facesKey, handle],
  });
  refresh();
  return { ok: true };
}

export async function markPublished(): Promise<ActionResult> {
  const client = await db();
  await client.execute({ sql: `UPDATE shoots SET published_at = datetime('now') WHERE id = ?`, args: [SHOOT_ID] });
  refresh();
  return { ok: true };
}

/** Puts the demo back to its seeded state. Files already in Filestack are left alone. */
export async function resetStudio(): Promise<ActionResult> {
  const client = await db();
  for (const table of ['release_copies', 'photos', 'families', 'shoots']) {
    await client.execute(`DELETE FROM ${table}`);
  }
  for (const sql of [...SCHEMA_STATEMENTS, ...SEED_STATEMENTS]) await client.execute(sql);
  refresh();
  return { ok: true };
}
