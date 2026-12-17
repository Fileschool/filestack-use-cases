import type { FieldType, FileAccept, IField, IFileInput, IFormDraft } from '@/interfaces/form.interface';

export const FIELD_TYPES: { type: FieldType; label: string }[] = [
  { type: 'short', label: 'Short answer' },
  { type: 'long', label: 'Paragraph' },
  { type: 'email', label: 'Email' },
  { type: 'number', label: 'Number' },
  { type: 'date', label: 'Date' },
  { type: 'select', label: 'Dropdown' },
  { type: 'checkbox', label: 'Checkbox' },
];

export const LIMITS = {
  title: 120,
  description: 600,
  label: 140,
  option: 80,
  options: 20,
  fields: 20,
  answerShort: 300,
  answerLong: 5000,
  maxFiles: 5,
  /** Per file. The picker enforces it in the browser; the server checks Filestack's figure. */
  maxFileBytes: 20 * 1024 * 1024,
} as const;

/** What each "accept" setting allows, as picker accept values and as a server-side check. */
export const ACCEPT: Record<FileAccept, { label: string; picker: string[] | undefined; allows: (mime: string) => boolean }> = {
  images: {
    label: 'Images only',
    picker: ['image/*'],
    allows: (mime) => mime.startsWith('image/'),
  },
  documents: {
    label: 'Images and PDFs',
    picker: ['image/*', 'application/pdf'],
    allows: (mime) => mime.startsWith('image/') || mime === 'application/pdf',
  },
  any: {
    label: 'Any file',
    picker: undefined,
    allows: () => true,
  },
};

export const DEFAULT_FILE_INPUT: IFileInput = {
  label: 'Attach a photo',
  hint: '',
  accept: 'images',
  required: true,
  maxFiles: 1,
};

const tidy = (value: unknown, max: number) =>
  (typeof value === 'string' ? value : '').replace(/\s+/g, ' ').trim().slice(0, max);

const tidyBlock = (value: unknown, max: number) =>
  (typeof value === 'string' ? value : '').replace(/\r\n/g, '\n').trim().slice(0, max);

const TYPES = new Set(FIELD_TYPES.map((t) => t.type));

/**
 * The builder's draft, rebuilt from scratch on the server. Nothing the browser
 * sent is stored as-is: unknown types, empty labels and extra keys are dropped.
 */
export function sanitizeDraft(draft: IFormDraft): { ok: true; value: IFormDraft } | { ok: false; error: string } {
  const title = tidy(draft?.title, LIMITS.title);
  if (!title) return { ok: false, error: 'Give the form a title.' };

  const fields: IField[] = [];
  for (const raw of Array.isArray(draft?.fields) ? draft.fields.slice(0, LIMITS.fields) : []) {
    const type = TYPES.has(raw?.type) ? raw.type : null;
    const label = tidy(raw?.label, LIMITS.label);
    if (!type || !label) continue;
    const field: IField = { id: `f${fields.length + 1}`, type, label, required: Boolean(raw.required) };
    if (type === 'select') {
      const options = [...new Set((raw.options ?? []).map((o) => tidy(o, LIMITS.option)).filter(Boolean))].slice(0, LIMITS.options);
      if (options.length < 2) return { ok: false, error: `"${label}" needs at least two choices.` };
      field.options = options;
    }
    fields.push(field);
  }

  const accept: FileAccept = draft?.file?.accept in ACCEPT ? draft.file.accept : 'images';
  const maxFiles = Math.min(LIMITS.maxFiles, Math.max(1, Math.round(Number(draft?.file?.maxFiles) || 1)));
  const file: IFileInput = {
    label: tidy(draft?.file?.label, LIMITS.label) || DEFAULT_FILE_INPUT.label,
    hint: tidy(draft?.file?.hint, LIMITS.label),
    accept,
    required: Boolean(draft?.file?.required),
    maxFiles,
  };

  return { ok: true, value: { title, description: tidyBlock(draft?.description, LIMITS.description), fields, file } };
}

/** Checks one answer against its field. Returns the stored value, or an error. */
export function checkAnswer(field: IField, raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const isLong = field.type === 'long';
  const value =
    field.type === 'checkbox'
      ? raw === 'yes' || raw === true ? 'yes' : ''
      : isLong
        ? tidyBlock(raw, LIMITS.answerLong)
        : tidy(raw, LIMITS.answerShort);

  if (!value) return field.required ? { ok: false, error: `"${field.label}" is required.` } : { ok: true, value: '' };

  switch (field.type) {
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? { ok: true, value } : { ok: false, error: `"${field.label}" isn't an email address.` };
    case 'number':
      return Number.isFinite(Number(value)) ? { ok: true, value } : { ok: false, error: `"${field.label}" must be a number.` };
    case 'date':
      return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
        ? { ok: true, value }
        : { ok: false, error: `"${field.label}" must be a date.` };
    case 'select':
      return field.options?.includes(value) ? { ok: true, value } : { ok: false, error: `Pick one of the choices for "${field.label}".` };
    default:
      return { ok: true, value };
  }
}

/** The answer to show in a table cell or a heading: the first short field that has one. */
export function headline(fields: IField[], answers: Record<string, string>): string {
  const first = fields.find((f) => (f.type === 'short' || f.type === 'email') && answers[f.id]);
  return first ? answers[first.id] : 'Response';
}
