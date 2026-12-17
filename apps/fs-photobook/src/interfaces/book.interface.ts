export interface IPhoto {
  handle: string;
  filename: string;
  width: number;
  height: number;
  /** The handle this copy was upscaled from, if it was. */
  upscaledFrom?: string;
  /** How many times larger than the upload it is, after upscaling (2, 4…). */
  scale?: number;
}

export interface IFinishedBook {
  pdf: string;
  pages: number;
  /** Wall-clock time the server spent storing pages and building the PDF. */
  ms: number;
}
