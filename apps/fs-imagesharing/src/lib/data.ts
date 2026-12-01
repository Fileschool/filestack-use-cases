import 'server-only';

import type { Row } from '@libsql/client';

import { db } from './db';
import type { IPin } from '@/interfaces/pin.interface';

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const num = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));

function toPin(row: Row): IPin {
  return {
    id: text(row.id),
    source: text(row.source),
    kind: row.kind === 'sample' ? 'sample' : 'user',
    caption: text(row.caption),
    author: text(row.author),
    width: num(row.width),
    height: num(row.height),
    createdAt: Number(row.created_at),
    expiresAt: num(row.expires_at),
  };
}

/**
 * Newest first. Expired rows are filtered here as well as swept, so a photo
 * past its 48 hours is never shown even if the sweep hasn't run yet.
 */
export async function listPins(now = Date.now()): Promise<IPin[]> {
  const client = await db();
  const { rows } = await client.execute({
    sql: `SELECT * FROM pins WHERE expires_at IS NULL OR expires_at > ? ORDER BY created_at DESC LIMIT 200`,
    args: [now],
  });
  return rows.map(toPin);
}
