/** A file that lives in Filestack. */
export interface IStoredFile {
  url: string;
  handle: string;
  filename: string;
  mimetype: string;
  size: number;
  uploadedAt?: string;
}

/**
 * One face from `detect_faces=export:true`, in pixels of the image the task ran
 * on. Faces are numbered from 1; that number is what blur_faces and crop_faces
 * take in their `faces` parameter.
 */
export interface IFaceBox {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
}
