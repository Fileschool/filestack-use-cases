import 'server-only';

import { createClient, type Client } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

import { SCHEMA_STATEMENTS, seedStatements } from './schema';

const DEFAULT_LOCAL_URL = 'file:.data/stackforms.db';

/**
 * Vercel functions can only write to /tmp, so without Turso the database goes
 * there. It's per instance and wiped on a cold start (the seed runs again),
 * which is fine for a demo; set TURSO_DATABASE_URL to keep data.
 */
function vercelUrl(localUrl: string): string {
  return `file:/tmp/${localUrl.split('/').pop()}`;
}

/** Turso when configured, a local libSQL file otherwise. Same queries either way. */
function connect(): Client {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  if (tursoUrl) return createClient({ url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN });

  const url = process.env.LOCAL_DATABASE_URL ?? (process.env.VERCEL ? vercelUrl(DEFAULT_LOCAL_URL) : DEFAULT_LOCAL_URL);
  if (url.startsWith('file:')) mkdirSync(dirname(url.slice('file:'.length)), { recursive: true });
  return createClient({ url });
}

const cache = globalThis as unknown as {
  __stackformsClient?: Client;
  __stackformsReady?: Promise<Client>;
};

async function migrate(client: Client): Promise<Client> {
  for (const sql of SCHEMA_STATEMENTS) await client.execute(sql);

  const { rows } = await client.execute(`SELECT COUNT(*) AS n FROM forms WHERE owner = 'sample'`);
  if (Number(rows[0]?.n ?? 0) === 0) {
    for (const statement of seedStatements()) await client.execute(statement);
  }
  return client;
}

/** A migrated (and, on first run, seeded) database client. */
export function db(): Promise<Client> {
  if (!cache.__stackformsReady) {
    cache.__stackformsClient ??= connect();
    cache.__stackformsReady = migrate(cache.__stackformsClient).catch((error) => {
      cache.__stackformsReady = undefined;
      throw error;
    });
  }
  return cache.__stackformsReady;
}
