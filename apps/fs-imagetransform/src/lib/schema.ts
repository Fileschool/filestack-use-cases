/** Copies a visitor chose to keep: the tasks that made them and the new file's handle. */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS saved_copies (
    id          TEXT PRIMARY KEY,
    source      TEXT NOT NULL,
    tasks       TEXT NOT NULL,
    handle      TEXT NOT NULL,
    created_at  INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_saved_created ON saved_copies(created_at DESC)`,
];

/** Unsplash photos (free under the Unsplash License), processed by URL. */
export const SAMPLES = [
  { source: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470', label: 'Lake' },
  { source: 'https://images.unsplash.com/photo-1543852786-1cf6624b9987', label: 'Cat' },
  { source: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93', label: 'Coffee' },
];
