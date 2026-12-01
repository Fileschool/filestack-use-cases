import 'server-only';

import { db } from './db';
import type { ISavedCopy } from '@/interfaces/edit.interface';

export async function listSaved(limit = 8): Promise<ISavedCopy[]> {
  const client = await db();
  const { rows } = await client.execute({ sql: 'SELECT * FROM saved_copies ORDER BY created_at DESC LIMIT ?', args: [limit] });
  return rows.map((row) => ({
    id: String(row.id),
    handle: String(row.handle),
    tasks: String(row.tasks),
    createdAt: Number(row.created_at),
  }));
}
