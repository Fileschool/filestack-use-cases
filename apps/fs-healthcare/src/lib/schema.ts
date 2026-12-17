/**
 * Two tables. An intake is one patient's check-in: their details, the
 * insurance card, the photo ID and what was read from them. Clinical photos
 * are rows of their own; staff only ever see the safe copy.
 */
export const LIFETIME_MS = 24 * 60 * 60 * 1000;

export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS intakes (
    id               TEXT PRIMARY KEY,
    kind             TEXT NOT NULL DEFAULT 'patient' CHECK (kind IN ('sample', 'patient')),
    name             TEXT NOT NULL,
    dob              TEXT NOT NULL,
    reason           TEXT NOT NULL,
    notes            TEXT NOT NULL DEFAULT '',
    card_source      TEXT NOT NULL,
    card_status      TEXT NOT NULL DEFAULT 'unread' CHECK (card_status IN ('read', 'unread', 'failed')),
    card_text        TEXT NOT NULL DEFAULT '',
    member_id        TEXT NOT NULL DEFAULT '',
    group_no         TEXT NOT NULL DEFAULT '',
    id_source        TEXT NOT NULL,
    id_faces         INTEGER,
    status           TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'checked_in', 'needs_card')),
    created_at       INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_intakes_created ON intakes(created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS photos (
    id               TEXT PRIMARY KEY,
    intake_id        TEXT NOT NULL REFERENCES intakes(id) ON DELETE CASCADE,
    original_source  TEXT NOT NULL,
    safe_source      TEXT NOT NULL,
    faces            INTEGER,
    faces_hidden     INTEGER NOT NULL DEFAULT 0,
    masked_regions   INTEGER NOT NULL DEFAULT 0,
    note             TEXT NOT NULL DEFAULT '',
    position         INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS idx_photos_intake ON photos(intake_id, position)`,
];

/** No seeded patient: the check-in form has a "use sample files" button instead. */
export function seedStatements(): string[] {
  return [];
}
