export type FieldType = 'short' | 'long' | 'email' | 'number' | 'date' | 'select' | 'checkbox';

/** One question on a form. The file input is not a field: every form has exactly one. */
export interface IField {
  id: string;
  type: FieldType;
  label: string;
  required: boolean;
  /** Choices, for select fields only. */
  options?: string[];
}

export type FileAccept = 'images' | 'documents' | 'any';

/** The file input every form ends with. */
export interface IFileInput {
  label: string;
  hint: string;
  accept: FileAccept;
  required: boolean;
  /** 1 to 5. */
  maxFiles: number;
}

export interface IForm {
  id: string;
  slug: string;
  owner: string;
  title: string;
  description: string;
  fields: IField[];
  file: IFileInput;
  closed: boolean;
  createdAt: number;
  responseCount: number;
}

/** A file attached to a response, as Filestack describes it (not as the browser claimed). */
export interface IResponseFile {
  id: string;
  /** A Filestack handle, or a public URL for the seeded sample responses. */
  source: string;
  filename: string;
  mimetype: string;
  size: number;
  width: number | null;
  height: number | null;
}

export interface IResponse {
  id: string;
  formId: string;
  /** Field id -> answer. Checkboxes are "yes" or "". */
  answers: Record<string, string>;
  files: IResponseFile[];
  createdAt: number;
}

/** What the picker hands back for one uploaded file. */
export interface IUpload {
  handle: string;
  filename: string;
  mimetype: string;
  size: number;
}

/** What the builder sends to the server. */
export interface IFormDraft {
  title: string;
  description: string;
  fields: IField[];
  file: IFileInput;
}
