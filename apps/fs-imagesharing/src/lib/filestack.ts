/**
 * Filestack URL builders. Safe to import from server and client: the only
 * environment variable read here is the public API key.
 *
 * Processing API: https://www.filestack.com/docs/api/processing/
 */
export const CDN = 'https://cdn.filestackcontent.com';

export const FILESTACK_API_KEY = process.env.NEXT_PUBLIC_FILESTACK_API_KEY ?? '';

export function hasFilestackKey(): boolean {
  return FILESTACK_API_KEY.length > 0;
}

/** Handles are short base62-ish ids. Anything else is not a file of ours. */
export const HANDLE = /^[A-Za-z0-9_-]{8,64}$/;

export function isUrlSource(source: string): boolean {
  return /^https?:\/\//.test(source);
}

/**
 * `<CDN>/<tasks>/<handle>`, or `<CDN>/<apikey>/<tasks>/<url>` for a public URL.
 * Filestack needs the key in the path to know whose account an outside URL is
 * processed under.
 */
export function fsUrl(source: string, tasks: string[] = []): string {
  if (!source) return '';
  if (isUrlSource(source) && !hasFilestackKey()) return source; // degrade: show it unprocessed
  const parts = [CDN];
  if (isUrlSource(source)) parts.push(FILESTACK_API_KEY);
  parts.push(...tasks, source);
  return parts.join('/');
}

/** Every photo on the board is served through this chain: resized, as WebP. */
export function pinUrl(source: string, width: number): string {
  return fsUrl(source, [`resize=width:${width},fit:max`, 'output=format:webp,quality:80']);
}

/**
 * The copy that goes on the board. Phone photos carry EXIF, often with GPS.
 * Stripping it only at delivery isn't enough: anyone can delete the task chain
 * from a CDN URL and fetch the original by its handle. So the server stores
 * this cleaned version as a new file and deletes the original.
 * rotate=deg:exif runs first so the photo keeps its orientation once the
 * EXIF orientation flag is gone. output=strip:true removes the EXIF data.
 * (no_metadata returned the file unchanged in our test, GPS included.)
 */
export function cleanCopyUrl(handle: string): string {
  return fsUrl(handle, ['rotate=deg:exif', 'output=strip:true']);
}

/** Grid widths. The browser picks one from srcset; each is one cached CDN derivative. */
export const GRID_WIDTHS = [320, 480, 720] as const;

export function pinSrcSet(source: string): string {
  return GRID_WIDTHS.map((w) => `${pinUrl(source, w)} ${w}w`).join(', ');
}

/** The pixel size of a stored file, as JSON: {"width":…,"height":…}. */
export function imageSizeUrl(source: string): string {
  return fsUrl(source, ['imagesize']);
}
