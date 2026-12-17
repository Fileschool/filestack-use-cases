'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';

import { db } from '@/lib/db';
import { getFormBySlug } from '@/lib/data';
import { ACCEPT, LIMITS, checkAnswer } from '@/lib/fields';
import { HANDLE, hasFilestackKey, isImage } from '@/lib/filestack';
import { fileFacts, imageSize } from '@/lib/filestack.server';

export type SubmitResult = { ok: true } | { ok: false; error: string };

/** A handle must have been uploaded recently to be attached: older files belong to someone else's response. */
const FRESH_MS = 30 * 60 * 1000;
const MAX_RESPONSES_PER_FORM = 1000;

/**
 * The respondent's files are already in Filestack: the picker sent them from
 * the browser. This checks every answer against the form, then asks Filestack
 * what each handle actually is before saving anything.
 */
export async function submitResponse(input: { slug: string; answers: Record<string, unknown>; handles: string[] }): Promise<SubmitResult> {
  const form = await getFormBySlug(String(input?.slug ?? ''));
  if (!form) return { ok: false, error: 'This form no longer exists.' };
  if (form.closed) return { ok: false, error: 'This form has stopped taking responses.' };
  if (form.responseCount >= MAX_RESPONSES_PER_FORM) return { ok: false, error: 'This form has reached its response limit.' };

  const answers: Record<string, string> = {};
  for (const field of form.fields) {
    const result = checkAnswer(field, input.answers?.[field.id]);
    if (!result.ok) return result;
    answers[field.id] = result.value;
  }

  const handles = [...new Set(Array.isArray(input.handles) ? input.handles.map(String) : [])];
  if (handles.length === 0 && form.file.required) return { ok: false, error: `Add a file for "${form.file.label}".` };
  if (handles.length > form.file.maxFiles) return { ok: false, error: `"${form.file.label}" takes at most ${form.file.maxFiles} file(s).` };
  if (handles.length > 0 && !hasFilestackKey()) return { ok: false, error: 'File uploads need NEXT_PUBLIC_FILESTACK_API_KEY.' };

  const client = await db();
  const files = [];
  for (const handle of handles) {
    if (!HANDLE.test(handle)) return { ok: false, error: 'One of the files is not a Filestack upload.' };
    const { rows } = await client.execute({ sql: `SELECT 1 FROM response_files WHERE source = ?`, args: [handle] });
    if (rows.length > 0) return { ok: false, error: 'One of the files is already attached to another response.' };

    const facts = await fileFacts(handle);
    if (!facts || Date.now() - facts.uploaded > FRESH_MS) return { ok: false, error: 'One of the uploads has expired. Remove it and add it again.' };
    if (!ACCEPT[form.file.accept].allows(facts.mimetype)) return { ok: false, error: `${facts.filename} isn't a file type this form accepts.` };
    if (facts.size > LIMITS.maxFileBytes) return { ok: false, error: `${facts.filename} is over the 20 MB limit.` };

    const size = isImage(facts.mimetype) ? await imageSize(handle) : { width: null, height: null };
    files.push({ handle, ...facts, ...size });
  }

  const id = `rsp_${randomBytes(6).toString('hex')}`;
  await client.batch(
    [
      { sql: `INSERT INTO responses (id, form_id, answers, created_at) VALUES (?, ?, ?, ?)`, args: [id, form.id, JSON.stringify(answers), Date.now()] },
      ...files.map((file, position) => ({
        sql: `INSERT INTO response_files (id, response_id, source, filename, mimetype, size, width, height, position)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [`fil_${randomBytes(6).toString('hex')}`, id, file.handle, file.filename.slice(0, 200), file.mimetype, file.size, file.width, file.height, position],
      })),
    ],
    'write',
  );

  revalidatePath(`/forms/${form.id}`);
  return { ok: true };
}
