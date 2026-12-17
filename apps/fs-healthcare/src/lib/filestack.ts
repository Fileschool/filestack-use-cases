/**
 * Filestack URL builders. Safe to import from server and client: the only
 * environment variable read here is the public API key.
 *
 * Processing API: https://www.filestack.com/docs/api/processing/
 */
export const CDN = 'https://cdn.filestackcontent.com';
export const API = 'https://www.filestackapi.com/api';

export const FILESTACK_API_KEY = process.env.NEXT_PUBLIC_FILESTACK_API_KEY ?? '';

export function hasFilestackKey(): boolean {
  return FILESTACK_API_KEY.length > 0;
}

/** Handles are short base62-ish ids. Anything else is not a file of ours. */
export const HANDLE = /^[A-Za-z0-9_-]{8,64}$/;

export function fsUrl(handle: string, tasks: string[] = []): string {
  return [CDN, ...tasks, handle].join('/');
}

/** A region in pixels of the EXIF-rotated image: [x, y, width, height]. */
export type Box = [number, number, number, number];

/** Every image is turned upright first, so detected boxes and masks use the same coordinates. */
export const UPRIGHT = 'rotate=deg:exif';

/** pixelate_faces left part of a face visible in our test, so faces are masked as padded boxes instead. */
export const FACE_PADDING = 0.25;
export const PIXEL_SIZE = 40;

export function maskTask(boxes: Box[]): string {
  const objects = boxes.map((b) => `[${b.map((n) => Math.round(n)).join(',')}]`).join(',');
  return `partial_pixelate=objects:[${objects}],amount:${PIXEL_SIZE}`;
}

/**
 * The copy staff see: upright, the given regions pixelated, and the EXIF data
 * (GPS, device) stripped. Stored as a new file, so the unmasked original is
 * never what the front desk opens.
 */
export function safeCopyUrl(handle: string, boxes: Box[]): string {
  return fsUrl(handle, [UPRIGHT, ...(boxes.length ? [maskTask(boxes)] : []), 'output=strip:true']);
}

/** Display size for the front desk. */
export function viewUrl(handle: string, width = 1200): string {
  return fsUrl(handle, [UPRIGHT, `resize=width:${width},fit:max`, 'output=format:webp,quality:82']);
}

export function thumbUrl(handle: string, size = 64): string {
  return fsUrl(handle, [UPRIGHT, `resize=width:${size * 2},height:${size * 2},fit:crop,align:center`, 'output=format:webp,quality:70']);
}
