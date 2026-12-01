'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';

import { db } from '@/lib/db';
import { FILESTACK_API_KEY, HANDLE, fsUrl, hasFilestackKey } from '@/lib/filestack';
import { buildTasks } from '@/lib/recipe';
import { SAMPLES } from '@/lib/schema';
import type { ISavedCopy, ISettings } from '@/interfaces/edit.interface';

type SaveResult = { ok: true; copy: ISavedCopy } | { ok: false; error: string };

/**
 * Stores the edited image as a new file. The browser sends settings, not a
 * URL: the chain is rebuilt here, and the source must be one of our samples or
 * a handle, so this can't be used to copy any URL on the internet into the account.
 */
export async function saveCopy(source: string, settings: Partial<ISettings>): Promise<SaveResult> {
  if (!hasFilestackKey()) return { ok: false, error: 'Set NEXT_PUBLIC_FILESTACK_API_KEY to save copies.' };
  const allowed = HANDLE.test(source) || SAMPLES.some((s) => s.source === source);
  if (!allowed) return { ok: false, error: 'That image is not one this editor knows.' };

  const tasks = buildTasks(settings);
  let handle = '';
  try {
    const response = await fetch(`https://www.filestackapi.com/api/store/S3?key=${FILESTACK_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ url: fsUrl(source, tasks) }),
      cache: 'no-store',
    });
    const body = (await response.json().catch(() => ({}))) as { url?: string };
    handle = body.url?.split('/').pop() ?? '';
    if (!response.ok || !HANDLE.test(handle)) {
      return { ok: false, error: `Filestack answered ${response.status}. The copy was not saved.` };
    }
  } catch {
    return { ok: false, error: 'Could not reach Filestack.' };
  }

  const copy: ISavedCopy = { id: `cpy_${randomBytes(6).toString('hex')}`, handle, tasks: tasks.join('/'), createdAt: Date.now() };
  const client = await db();
  await client.execute({
    sql: 'INSERT INTO saved_copies (id, source, tasks, handle, created_at) VALUES (?, ?, ?, ?, ?)',
    args: [copy.id, source, copy.tasks, copy.handle, copy.createdAt],
  });
  revalidatePath('/');
  return { ok: true, copy };
}
