/**
 * Schema and seed data for the studio.
 *
 * The seed is one finished-looking job: a school family day, four families
 * (two of whom said no to photos), and seven frames already picked out of the
 * shoot. Face detection has not run on them yet; that is the first thing the
 * photographer does in the studio.
 */

export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS shoots (
    id            TEXT PRIMARY KEY,
    title         TEXT NOT NULL,
    venue         TEXT NOT NULL,
    shot_on       TEXT NOT NULL,
    photographer  TEXT NOT NULL,
    proof_handle  TEXT,
    published_at  TEXT
  )`,

  `CREATE TABLE IF NOT EXISTS families (
    id        TEXT PRIMARY KEY,
    shoot_id  TEXT NOT NULL REFERENCES shoots(id) ON DELETE CASCADE,
    name      TEXT NOT NULL,
    code      TEXT NOT NULL UNIQUE,
    consent   INTEGER NOT NULL DEFAULT 1
  )`,

  // faces is the detect_faces JSON, normalised; NULL means detection hasn't run.
  // face_families maps a face number to a family id; family_ids is who gets the photo.
  `CREATE TABLE IF NOT EXISTS photos (
    id             TEXT PRIMARY KEY,
    shoot_id       TEXT NOT NULL REFERENCES shoots(id) ON DELETE CASCADE,
    source         TEXT NOT NULL,
    filename       TEXT NOT NULL,
    faces          TEXT,
    face_families  TEXT NOT NULL DEFAULT '{}',
    family_ids     TEXT NOT NULL DEFAULT '[]',
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  )`,

  // A stored, blurred copy, keyed by which faces are blurred in it.
  `CREATE TABLE IF NOT EXISTS release_copies (
    photo_id   TEXT NOT NULL REFERENCES photos(id) ON DELETE CASCADE,
    faces_key  TEXT NOT NULL,
    handle     TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (photo_id, faces_key)
  )`,

  `CREATE INDEX IF NOT EXISTS idx_photos_shoot ON photos(shoot_id)`,
  `CREATE INDEX IF NOT EXISTS idx_families_shoot ON families(shoot_id)`,
];

const q = (value: string) => `'${value.replace(/'/g, "''")}'`;

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

export const SHOOT_ID = 'sht_hartwell';

const FAMILIES = [
  ['fam_okafor', 'The Okafor family', 'OKA-2741', 1],
  ['fam_lindqvist', 'The Lindqvist family', 'LIN-5180', 0],
  ['fam_reyes', 'The Reyes family', 'REY-3392', 1],
  ['fam_brennan', 'The Brennan family', 'BRE-6625', 0],
] as const;

/** Unsplash photos (free to use under the Unsplash License), processed through Filestack by URL. */
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}`;

const PHOTOS: [string, string, string, string[]][] = [
  ['pho_01', unsplash('1609220136736-443140cffec6'), 'arrivals-okafor.jpg', ['fam_okafor']],
  ['pho_02', unsplash('1588072432836-e10032774350'), 'art-table.jpg', ['fam_lindqvist', 'fam_reyes', 'fam_brennan']],
  ['pho_03', unsplash('1536640712-4d4c36ff0e4e'), 'playground-portrait.jpg', ['fam_reyes']],
  ['pho_04', unsplash('1503454537195-1dcabb73ffb9'), 'face-paint.jpg', ['fam_brennan']],
  ['pho_05', unsplash('1529390079861-591de354faf5'), 'writing-table.jpg', ['fam_okafor', 'fam_lindqvist']],
  ['pho_06', unsplash('1517486808906-6ca8b3f04846'), 'parents-bench.jpg', ['fam_okafor', 'fam_reyes']],
  ['pho_07', unsplash('1543269865-cbf427effbad'), 'pta-volunteers.jpg', ['fam_lindqvist']],
  ['pho_08', unsplash('1522202176988-66273c2fd55f'), 'volunteer-desk.jpg', []],
];

export const SEED_STATEMENTS: string[] = [
  `INSERT INTO shoots (id, title, venue, shot_on, photographer)
   VALUES (${q(SHOOT_ID)}, 'Family Fun Day', 'Hartwell Primary School, Leeds', ${q(daysAgo(2))}, 'Ines Moreau')`,
  ...FAMILIES.map(
    ([id, name, code, consent]) =>
      `INSERT INTO families (id, shoot_id, name, code, consent)
       VALUES (${q(id)}, ${q(SHOOT_ID)}, ${q(name)}, ${q(code)}, ${consent})`,
  ),
  ...PHOTOS.map(
    ([id, source, filename, families], index) =>
      `INSERT INTO photos (id, shoot_id, source, filename, family_ids, created_at)
       VALUES (${q(id)}, ${q(SHOOT_ID)}, ${q(source)}, ${q(filename)}, ${q(JSON.stringify(families))},
         datetime('now', ${q(`-${PHOTOS.length - index} minutes`)}))`,
  ),
];
