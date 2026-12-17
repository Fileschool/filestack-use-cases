'use server';

import { createHash, randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';

import { db } from '@/lib/db';
import { HANDLE, cleanCopyUrl, hasFilestackKey } from '@/lib/filestack';
import { imageSize, removeFile, storeFromUrl, uploadedAt } from '@/lib/filestack.server';
import { LIFETIME_MS } from '@/lib/schema';

export type ShareResult = { ok: true; id: string; token: string } | { ok: false; error: string };

/** Only an upload from the last few minutes can be posted or discarded. */
const FRESH_MS = 15 * 60 * 1000;
/** A public board with no accounts needs some ceiling. */
const MAX_ACTIVE = 300;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const clean = (value: string, max: number) => value.replace(/\s+/g, ' ').trim().slice(0, max);

async function isOnBoard(handle: string): Promise<boolean> {
  const client = await db();
  const { rows } = await client.execute({ sql: 'SELECT 1 FROM pins WHERE source = ?', args: [handle] });
  return rows.length > 0;
}

async function isFreshUpload(handle: string): Promise<boolean> {
  if (!HANDLE.test(handle) || (await isOnBoard(handle))) return false;
  const at = await uploadedAt(handle);
  return at !== null && Date.now() - at < FRESH_MS;
}

/**
 * The photo is already in Filestack; the browser sent it there. This stores a
 * cleaned copy, records it with a 48-hour expiry, and deletes the original.
 */
export async function sharePin(input: { handle: string; caption: string; author: string }): Promise<ShareResult> {
  if (!hasFilestackKey()) return { ok: false, error: 'Set NEXT_PUBLIC_FILESTACK_API_KEY to post photos.' };
  if (!(await isFreshUpload(input.handle))) {
    return { ok: false, error: 'That upload has expired. Choose the photo again.' };
  }

  const client = await db();
  const { rows } = await client.execute({
    sql: `SELECT COUNT(*) AS n FROM pins WHERE kind = 'user' AND expires_at > ?`,
    args: [Date.now()],
  });
  if (Number(rows[0]?.n ?? 0) >= MAX_ACTIVE) {
    return { ok: false, error: 'The board is full right now. Try again later.' };
  }

  const cleanHandle = await storeFromUrl(cleanCopyUrl(input.handle));
  if (!cleanHandle) return { ok: false, error: 'Filestack could not process that photo. Try another one.' };
  // Best effort: if the app secret isn't set, the original stays in storage,
  // but its handle was only ever seen by the person who uploaded it.
  await removeFile(input.handle);

  const { width, height } = await imageSize(cleanHandle);
  const id = `pin_${randomBytes(6).toString('hex')}`;
  const token = randomBytes(18).toString('base64url');
  const now = Date.now();

  await client.execute({
    sql: `INSERT INTO pins (id, source, kind, caption, author, width, height, owner_hash, created_at, expires_at)
          VALUES (?, ?, 'user', ?, ?, ?, ?, ?, ?, ?)`,
    args: [id, cleanHandle, clean(input.caption, 140), clean(input.author, 40), width, height, hash(token), now, now + LIFETIME_MS],
  });

  revalidatePath('/');
  return { ok: true, id, token };
}

/** The visitor closed the composer without posting: delete what they uploaded. */
export async function discardUpload(handle: string): Promise<void> {
  if (await isFreshUpload(handle)) await removeFile(handle);
}

/** Lets whoever posted a photo take it down early. The token never leaves their browser. */
export async function removePin(id: string, token: string): Promise<{ ok: boolean }> {
  const client = await db();
  const { rows } = await client.execute({
    sql: `SELECT source, owner_hash FROM pins WHERE id = ? AND kind = 'user'`,
    args: [id],
  });
  const row = rows[0];
  if (!row || typeof token !== 'string' || hash(token) !== row.owner_hash) return { ok: false };

  if (await removeFile(String(row.source))) {
    await client.execute({ sql: 'DELETE FROM pins WHERE id = ?', args: [id] });
  } else {
    // Couldn't delete the file yet: expire the pin so it's hidden now and the sweep retries.
    await client.execute({ sql: 'UPDATE pins SET expires_at = ? WHERE id = ?', args: [Date.now(), id] });
  }
  revalidatePath('/');
  return { ok: true };
}
