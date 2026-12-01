export type Aspect = 'original' | '1:1' | '4:5' | '16:9';
export type Look = 'none' | 'monochrome' | 'sepia' | 'blur' | 'sharpen' | 'vignette';
export type Format = 'webp' | 'jpg' | 'png';

/** Everything the controls can set. The URL is derived from this, never edited by hand. */
export interface ISettings {
  width: number;
  aspect: Aspect;
  rotate: 0 | 90 | 180 | 270;
  flip: boolean;
  flop: boolean;
  look: Look;
  strength: number;
  radius: number;
  border: number;
  format: Format;
  quality: number;
}

export interface ISavedCopy {
  id: string;
  handle: string;
  tasks: string;
  createdAt: number;
}
