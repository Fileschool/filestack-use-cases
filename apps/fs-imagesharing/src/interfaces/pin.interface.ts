/** One photo on the board. */
export interface IPin {
  id: string;
  /** A Filestack handle, or a public URL for a sample not yet stored. */
  source: string;
  kind: 'sample' | 'user';
  caption: string;
  author: string;
  /** Pixel size from Filestack's imagesize task, so the grid can reserve space. */
  width: number | null;
  height: number | null;
  createdAt: number;
  /** Epoch ms. Null for samples, which never expire. */
  expiresAt: number | null;
}

/** What the picker hands back for one uploaded file. */
export interface IUpload {
  handle: string;
  filename: string;
  mimetype: string;
  size: number;
}
