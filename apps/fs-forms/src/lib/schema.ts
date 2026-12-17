/**
 * Three tables. A form stores its questions as JSON; the file input is its own
 * set of columns because every form has exactly one. Response files are rows of
 * their own, with what Filestack reported about each file.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS forms (
    id             TEXT PRIMARY KEY,
    slug           TEXT NOT NULL UNIQUE,
    owner          TEXT NOT NULL,
    title          TEXT NOT NULL,
    description    TEXT NOT NULL DEFAULT '',
    fields         TEXT NOT NULL DEFAULT '[]',
    file_label     TEXT NOT NULL,
    file_hint      TEXT NOT NULL DEFAULT '',
    file_accept    TEXT NOT NULL CHECK (file_accept IN ('images', 'documents', 'any')),
    file_required  INTEGER NOT NULL DEFAULT 1,
    file_max       INTEGER NOT NULL DEFAULT 1,
    closed         INTEGER NOT NULL DEFAULT 0,
    created_at     INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_forms_owner ON forms(owner, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS responses (
    id          TEXT PRIMARY KEY,
    form_id     TEXT NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
    answers     TEXT NOT NULL DEFAULT '{}',
    created_at  INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_responses_form ON responses(form_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS response_files (
    id           TEXT PRIMARY KEY,
    response_id  TEXT NOT NULL REFERENCES responses(id) ON DELETE CASCADE,
    source       TEXT NOT NULL UNIQUE,
    filename     TEXT NOT NULL,
    mimetype     TEXT NOT NULL,
    size         INTEGER NOT NULL DEFAULT 0,
    width        INTEGER,
    height       INTEGER,
    position     INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS idx_files_response ON response_files(response_id, position)`,
];

const q = (value: string) => `'${value.replace(/'/g, "''")}'`;
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}`;

const SAMPLE_FIELDS = [
  { id: 'f1', type: 'short', label: 'Your name', required: true },
  { id: 'f2', type: 'email', label: 'Email', required: true },
  { id: 'f3', type: 'short', label: 'Photo title', required: true },
  { id: 'f4', type: 'select', label: 'Category', required: true, options: ['Street', 'Landscape', 'People', 'Night'] },
  { id: 'f5', type: 'long', label: 'Tell us about the photo', required: false },
  { id: 'f6', type: 'checkbox', label: 'I took this photo myself', required: true },
];

// [response id, unsplash id, name, email, title, category, story, width, height, hours ago]
const SAMPLE_RESPONSES: [string, string, string, string, string, string, string, number, number, number][] = [
  ['rsp_s1', '1519681393784-d120267933ba', 'Ada Mensah', 'ada@example.com', 'Milky Way over the ridge', 'Night', 'Thirty seconds at f/2.8, ISO 3200, from the car park at the top of the pass. My hands were frozen.', 5616, 3744, 3],
  ['rsp_s2', '1480714378408-67cf0d13bc1b', 'Tomi Adeyemi', 'tomi@example.com', 'Downtown at golden hour', 'Street', 'Shot from the footbridge about ten minutes before sunset.', 4000, 2667, 9],
  ['rsp_s3', '1500530855697-b586d89ba3ee', 'Ines Duarte', 'ines@example.com', 'The road into the red rocks', 'Landscape', '', 3648, 5472, 26],
  ['rsp_s4', '1447752875215-b2761acb3c5d', 'Jun Park', 'jun@example.com', 'Bridge into the forest', 'Landscape', 'Early morning, so the mist was still sitting in the trees.', 5184, 3456, 50],
];

/** One public example form with four responses, so the console isn't empty on a first visit. */
export function seedStatements(now = Date.now()): string[] {
  const form = `INSERT INTO forms (id, slug, owner, title, description, fields, file_label, file_hint, file_accept, file_required, file_max, created_at)
    VALUES ('frm_sample', 'photo-walk', 'sample', 'Riverside Photo Walk: submit your entry',
      ${q('One photo per person, taken on the walk. The shortlist goes up on the clubhouse wall in March.')},
      ${q(JSON.stringify(SAMPLE_FIELDS))}, 'Your photo', 'The full-size original, straight from the camera', 'images', 1, 1, ${now - 72 * 3_600_000})`;

  const rows = SAMPLE_RESPONSES.flatMap(([id, photo, name, email, title, category, story, w, h, hoursAgo], i) => {
    const answers = { f1: name, f2: email, f3: title, f4: category, f5: story, f6: 'yes' };
    return [
      `INSERT INTO responses (id, form_id, answers, created_at)
       VALUES (${q(id)}, 'frm_sample', ${q(JSON.stringify(answers))}, ${now - hoursAgo * 3_600_000})`,
      `INSERT INTO response_files (id, response_id, source, filename, mimetype, size, width, height, position)
       VALUES (${q(`fil_s${i + 1}`)}, ${q(id)}, ${q(unsplash(photo))}, ${q(`${title.toLowerCase().replace(/\W+/g, '-')}.jpg`)}, 'image/jpeg', 0, ${w}, ${h}, 0)`,
    ];
  });
  return [form, ...rows];
}
