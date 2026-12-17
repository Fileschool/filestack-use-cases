import 'server-only';

import { db } from './db';
import { canDelete, removeFile, storeFromUrl } from './filestack.server';
import { isUrlSource } from './filestack';

const cache = globalThis as unknown as { __corkboardSamples?: Promise<number> };

/**
 * Deletes every user photo past its 48 hours: first from Filestack, then from
 * the board. If the Filestack delete fails, the row stays (it is already
 * hidden from the board) and the next sweep tries again.
 */
export async function sweepExpired(now = Date.now()): Promise<{ removed: number; failed: number }> {
  // Without the app secret nothing can be deleted. Keep the rows (expired
  // photos are already hidden) so the files can still be deleted once it's set.
  if (!canDelete()) return { removed: 0, failed: 0 };
  const client = await db();
  const { rows } = await client.execute({
    sql: `SELECT id, source FROM pins WHERE kind = 'user' AND expires_at <= ?`,
    args: [now],
  });

  let removed = 0;
  let failed = 0;
  for (const row of rows) {
    const source = String(row.source);
    const gone = isUrlSource(source) || (await removeFile(source));
    if (!gone) {
      failed += 1;
      continue;
    }
    await client.execute({ sql: 'DELETE FROM pins WHERE id = ?', args: [String(row.id)] });
    removed += 1;
  }
  return { removed, failed };
}

/**
 * Samples are seeded as Unsplash URLs. The first time the board loads with a
 * key, each one is copied into Filestack storage, so from then on every photo
 * on the board, sample or not, is a Filestack file served by handle.
 */
export function storeSamples(): Promise<number> {
  cache.__corkboardSamples ??= (async () => {
    const client = await db();
    const { rows } = await client.execute(`SELECT id, source FROM pins WHERE kind = 'sample'`);
    let stored = 0;
    for (const row of rows) {
      const source = String(row.source);
      if (!isUrlSource(source)) continue;
      // Unsplash serves originals up to 6720 px tall; 2400 px is plenty for the board.
      const handle = await storeFromUrl(`${source}?w=2400&q=85`);
      if (!handle) continue;
      await client.execute({ sql: 'UPDATE pins SET source = ? WHERE id = ?', args: [handle, String(row.id)] });
      stored += 1;
    }
    return stored;
  })().finally(() => {
    // Allow a retry on a later load if some failed.
    setTimeout(() => (cache.__corkboardSamples = undefined), 60_000);
  });
  return cache.__corkboardSamples;
}
