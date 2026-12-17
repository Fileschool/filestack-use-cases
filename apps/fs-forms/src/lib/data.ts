import 'server-only';

import type { Row } from '@libsql/client';

import { db } from './db';
import type { FileAccept, IField, IForm, IResponse, IResponseFile } from '@/interfaces/form.interface';

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const num = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));

function json<T>(value: unknown, fallback: T): T {
  try {
    return typeof value === 'string' ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function toForm(row: Row): IForm {
  return {
    id: text(row.id),
    slug: text(row.slug),
    owner: text(row.owner),
    title: text(row.title),
    description: text(row.description),
    fields: json<IField[]>(row.fields, []),
    file: {
      label: text(row.file_label),
      hint: text(row.file_hint),
      accept: (text(row.file_accept) || 'images') as FileAccept,
      required: Number(row.file_required) === 1,
      maxFiles: Number(row.file_max) || 1,
    },
    closed: Number(row.closed) === 1,
    createdAt: Number(row.created_at),
    responseCount: Number(row.response_count ?? 0),
  };
}

function toFile(row: Row): IResponseFile {
  return {
    id: text(row.id),
    source: text(row.source),
    filename: text(row.filename),
    mimetype: text(row.mimetype),
    size: Number(row.size ?? 0),
    width: num(row.width),
    height: num(row.height),
  };
}

const FORM_COLUMNS = `f.*, (SELECT COUNT(*) FROM responses r WHERE r.form_id = f.id) AS response_count`;

export async function listForms(owner: string | null): Promise<{ mine: IForm[]; sample: IForm[] }> {
  const client = await db();
  const { rows } = await client.execute({
    sql: `SELECT ${FORM_COLUMNS} FROM forms f WHERE f.owner = 'sample' OR f.owner = ? ORDER BY f.created_at DESC`,
    args: [owner ?? ''],
  });
  const forms = rows.map(toForm);
  return { mine: forms.filter((f) => f.owner !== 'sample'), sample: forms.filter((f) => f.owner === 'sample') };
}

export async function getForm(id: string): Promise<IForm | null> {
  const client = await db();
  const { rows } = await client.execute({ sql: `SELECT ${FORM_COLUMNS} FROM forms f WHERE f.id = ?`, args: [id] });
  return rows[0] ? toForm(rows[0]) : null;
}

export async function getFormBySlug(slug: string): Promise<IForm | null> {
  const client = await db();
  const { rows } = await client.execute({ sql: `SELECT ${FORM_COLUMNS} FROM forms f WHERE f.slug = ?`, args: [slug] });
  return rows[0] ? toForm(rows[0]) : null;
}

async function filesFor(responseIds: string[]): Promise<Map<string, IResponseFile[]>> {
  const byResponse = new Map<string, IResponseFile[]>();
  if (responseIds.length === 0) return byResponse;
  const client = await db();
  const { rows } = await client.execute({
    sql: `SELECT * FROM response_files WHERE response_id IN (${responseIds.map(() => '?').join(',')}) ORDER BY position`,
    args: responseIds,
  });
  for (const row of rows) {
    const key = text(row.response_id);
    byResponse.set(key, [...(byResponse.get(key) ?? []), toFile(row)]);
  }
  return byResponse;
}

function toResponse(row: Row, files: IResponseFile[]): IResponse {
  return {
    id: text(row.id),
    formId: text(row.form_id),
    answers: json<Record<string, string>>(row.answers, {}),
    files,
    createdAt: Number(row.created_at),
  };
}

export async function listResponses(formId: string): Promise<IResponse[]> {
  const client = await db();
  const { rows } = await client.execute({
    sql: `SELECT * FROM responses WHERE form_id = ? ORDER BY created_at DESC LIMIT 500`,
    args: [formId],
  });
  const files = await filesFor(rows.map((r) => text(r.id)));
  return rows.map((row) => toResponse(row, files.get(text(row.id)) ?? []));
}

/** One response, plus the ids of its neighbours for previous/next links (newest first). */
export async function getResponse(
  formId: string,
  responseId: string,
): Promise<{ response: IResponse; newer: string | null; older: string | null; index: number; total: number } | null> {
  const client = await db();
  const { rows } = await client.execute({
    sql: `SELECT id FROM responses WHERE form_id = ? ORDER BY created_at DESC`,
    args: [formId],
  });
  const ids = rows.map((r) => text(r.id));
  const index = ids.indexOf(responseId);
  if (index === -1) return null;

  const { rows: found } = await client.execute({ sql: `SELECT * FROM responses WHERE id = ?`, args: [responseId] });
  const files = await filesFor([responseId]);
  return {
    response: toResponse(found[0], files.get(responseId) ?? []),
    newer: ids[index - 1] ?? null,
    older: ids[index + 1] ?? null,
    index,
    total: ids.length,
  };
}
