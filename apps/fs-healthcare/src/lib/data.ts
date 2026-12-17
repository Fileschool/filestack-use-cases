import 'server-only';

import type { Row } from '@libsql/client';

import { db } from './db';
import { LIFETIME_MS } from './schema';
import type { CardStatus, IClinicalPhoto, IIntake, IntakeStatus } from '@/interfaces/intake.interface';

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const num = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));

function toPhoto(row: Row): IClinicalPhoto {
  return {
    id: text(row.id),
    safeSource: text(row.safe_source),
    faces: num(row.faces),
    facesHidden: Number(row.faces_hidden) === 1,
    maskedRegions: Number(row.masked_regions ?? 0),
  };
}

function toIntake(row: Row, photos: IClinicalPhoto[]): IIntake {
  return {
    id: text(row.id),
    name: text(row.name),
    dob: text(row.dob),
    reason: text(row.reason),
    notes: text(row.notes),
    cardSource: text(row.card_source),
    cardStatus: text(row.card_status) as CardStatus,
    cardText: text(row.card_text),
    memberId: text(row.member_id),
    groupNo: text(row.group_no),
    idSource: text(row.id_source),
    idFaces: num(row.id_faces),
    status: text(row.status) as IntakeStatus,
    createdAt: Number(row.created_at),
    photos,
  };
}

/** Check-ins from the last 24 hours, newest first. Older ones are hidden and swept. */
export async function listIntakes(now = Date.now()): Promise<IIntake[]> {
  const client = await db();
  const { rows } = await client.execute({ sql: `SELECT * FROM intakes WHERE created_at > ? ORDER BY created_at DESC LIMIT 100`, args: [now - LIFETIME_MS] });
  if (rows.length === 0) return [];
  const ids = rows.map((r) => text(r.id));
  const { rows: photoRows } = await client.execute({
    sql: `SELECT * FROM photos WHERE intake_id IN (${ids.map(() => '?').join(',')}) ORDER BY position`,
    args: ids,
  });
  return rows.map((row) => toIntake(row, photoRows.filter((p) => p.intake_id === row.id).map(toPhoto)));
}

export async function getIntake(id: string, now = Date.now()): Promise<IIntake | null> {
  const client = await db();
  const { rows } = await client.execute({ sql: `SELECT * FROM intakes WHERE id = ? AND created_at > ?`, args: [id, now - LIFETIME_MS] });
  if (!rows[0]) return null;
  const { rows: photoRows } = await client.execute({ sql: `SELECT * FROM photos WHERE intake_id = ? ORDER BY position`, args: [id] });
  return toIntake(rows[0], photoRows.map(toPhoto));
}

/** Removes expired check-ins from the database. Their files stay in storage unless deletes are signed. */
export async function sweepExpired(now = Date.now()): Promise<void> {
  const client = await db();
  await client.batch(
    [
      { sql: `DELETE FROM photos WHERE intake_id IN (SELECT id FROM intakes WHERE created_at <= ?)`, args: [now - LIFETIME_MS] },
      { sql: `DELETE FROM intakes WHERE created_at <= ?`, args: [now - LIFETIME_MS] },
    ],
    'write',
  );
}
