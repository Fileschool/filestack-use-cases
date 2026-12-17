'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';

import { db } from '@/lib/db';
import { sanitizeDraft } from '@/lib/fields';
import { getForm } from '@/lib/data';
import { currentOwner, ensureOwner } from '@/lib/owner';
import type { IFormDraft } from '@/interfaces/form.interface';

export type CreateResult = { ok: true; id: string } | { ok: false; error: string };

/** No accounts, so a ceiling per browser. */
const MAX_FORMS_PER_OWNER = 25;

/** A short, readable share slug: "photo-walk-k3x9q2". */
function slugFor(title: string): string {
  const words = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-[^-]*$/, '');
  const suffix = randomBytes(4).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
  return `${words || 'form'}-${suffix}`;
}

export async function createForm(draft: IFormDraft): Promise<CreateResult> {
  const checked = sanitizeDraft(draft);
  if (!checked.ok) return checked;
  const form = checked.value;

  const owner = await ensureOwner();
  const client = await db();
  const { rows } = await client.execute({ sql: `SELECT COUNT(*) AS n FROM forms WHERE owner = ?`, args: [owner] });
  if (Number(rows[0]?.n ?? 0) >= MAX_FORMS_PER_OWNER) {
    return { ok: false, error: `This browser already has ${MAX_FORMS_PER_OWNER} forms. Delete one first.` };
  }

  const id = `frm_${randomBytes(6).toString('hex')}`;
  await client.execute({
    sql: `INSERT INTO forms (id, slug, owner, title, description, fields, file_label, file_hint, file_accept, file_required, file_max, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id,
      slugFor(form.title),
      owner,
      form.title,
      form.description,
      JSON.stringify(form.fields),
      form.file.label,
      form.file.hint,
      form.file.accept,
      form.file.required ? 1 : 0,
      form.file.maxFiles,
      Date.now(),
    ],
  });

  revalidatePath('/');
  return { ok: true, id };
}

async function ownedForm(id: string) {
  const [form, owner] = await Promise.all([getForm(id), currentOwner()]);
  return form && owner && form.owner === owner ? form : null;
}

/** Stops (or restarts) a form taking responses. The share link stays the same. */
export async function setFormClosed(id: string, closed: boolean): Promise<{ ok: boolean }> {
  const form = await ownedForm(id);
  if (!form) return { ok: false };
  const client = await db();
  await client.execute({ sql: `UPDATE forms SET closed = ? WHERE id = ?`, args: [closed ? 1 : 0, id] });
  revalidatePath(`/forms/${id}`);
  revalidatePath(`/f/${form.slug}`);
  return { ok: true };
}

/**
 * Deletes the form and its responses from the database. The files stay in
 * Filestack storage: deleting them needs a signed policy (see the README).
 */
export async function deleteForm(id: string): Promise<{ ok: boolean }> {
  const form = await ownedForm(id);
  if (!form) return { ok: false };
  const client = await db();
  await client.batch(
    [
      { sql: `DELETE FROM response_files WHERE response_id IN (SELECT id FROM responses WHERE form_id = ?)`, args: [id] },
      { sql: `DELETE FROM responses WHERE form_id = ?`, args: [id] },
      { sql: `DELETE FROM forms WHERE id = ?`, args: [id] },
    ],
    'write',
  );
  revalidatePath('/');
  return { ok: true };
}
