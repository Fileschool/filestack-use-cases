import 'server-only';

import { createClient, type Client } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

import { SCHEMA_STATEMENTS } from './schema';

const DEFAULT_LOCAL_URL = 'file:.data/retouch.db';

/** Turso when configured, a local libSQL file otherwise. Same queries either way. */
function connect(): Client {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  if (tursoUrl) return createClient({ url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN });

  const url = process.env.LOCAL_DATABASE_URL ?? DEFAULT_LOCAL_URL;
  if (url.startsWith('file:')) mkdirSync(dirname(url.slice('file:'.length)), { recursive: true });
  return createClient({ url });
}

const cache = globalThis as unknown as {
  __retouchClient?: Client;
  __retouchReady?: Promise<Client>;
};

async function migrate(client: Client): Promise<Client> {
  for (const sql of SCHEMA_STATEMENTS) await client.execute(sql);

  return client;
}

/** A migrated database client. */
export function db(): Promise<Client> {
  if (!cache.__retouchReady) {
    cache.__retouchClient ??= connect();
    cache.__retouchReady = migrate(cache.__retouchClient).catch((error) => {
      cache.__retouchReady = undefined;
      throw error;
    });
  }
  return cache.__retouchReady;
}
