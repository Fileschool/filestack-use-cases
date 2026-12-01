/**
 * The board has one table. Samples never expire; everything a visitor posts
 * carries an expires_at 48 hours after it was posted.
 */
export const LIFETIME_MS = 48 * 60 * 60 * 1000;

export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS pins (
    id          TEXT PRIMARY KEY,
    source      TEXT NOT NULL,
    kind        TEXT NOT NULL CHECK (kind IN ('sample', 'user')),
    caption     TEXT NOT NULL DEFAULT '',
    author      TEXT NOT NULL DEFAULT '',
    width       INTEGER,
    height      INTEGER,
    owner_hash  TEXT,
    created_at  INTEGER NOT NULL,
    expires_at  INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS idx_pins_created ON pins(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_pins_expires ON pins(expires_at)`,
];

/** Unsplash photos (free under the Unsplash License). Stored into Filestack on first run. */
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}`;

// [id, unsplash id, caption, author, width, height]: sizes are the aspect ratio.
const SAMPLES: [string, string, string, string, number, number][] = [
  ['smp_01', '1509042239860-f550ce710b93', 'Three flat whites and a fern', 'Ada', 200, 300],
  ['smp_02', '1500530855697-b586d89ba3ee', 'The road into the red rocks', 'Tomi', 200, 300],
  ['smp_03', '1501785888041-af3ef285b470', 'Boat on a green lake', 'Ines', 200, 133],
  ['smp_04', '1543852786-1cf6624b9987', 'She has opinions', 'Kofi', 200, 300],
  ['smp_05', '1519681393784-d120267933ba', 'Milky Way over the ridge', 'Ada', 200, 133],
  ['smp_06', '1512621776951-a57141f2eefd', 'Lunch, technically', 'Mira', 200, 133],
  ['smp_07', '1447752875215-b2761acb3c5d', 'Bridge into the forest', 'Tomi', 200, 133],
  ['smp_08', '1516035069371-29a1b244cc32', 'The kit, cleaned for once', 'Jun', 200, 250],
  ['smp_09', '1507525428034-b723cf961d3e', 'Low tide at six', 'Ines', 200, 133],
  ['smp_10', '1480714378408-67cf0d13bc1b', 'Downtown at golden hour', 'Kofi', 200, 133],
  ['smp_11', '1518791841217-8f162f1e1131', 'Sunday mode', 'Mira', 200, 133],
  ['smp_12', '1470071459604-3b5ec3a7fe05', 'Clouds rolling over the hills', 'Jun', 200, 119],
];

const q = (value: string) => `'${value.replace(/'/g, "''")}'`;

export function seedStatements(now = Date.now()): string[] {
  return SAMPLES.map(
    ([id, photo, caption, author, w, h], i) =>
      `INSERT INTO pins (id, source, kind, caption, author, width, height, created_at)
       VALUES (${q(id)}, ${q(unsplash(photo))}, 'sample', ${q(caption)}, ${q(author)}, ${w}, ${h}, ${now - (i + 1) * 3_600_000})`,
  );
}
