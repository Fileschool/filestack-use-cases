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

export function isUrlSource(source: string): boolean {
  return /^https?:\/\//.test(source);
}

/**
 * `<CDN>/<tasks>/<handle>`, or `<CDN>/<apikey>/<tasks>/<url>` for a public URL
 * (the seeded sample photos). Filestack needs the key in the path to know whose
 * account an outside URL is processed under.
 */
export function fsUrl(source: string, tasks: string[] = []): string {
  if (!source) return '';
  if (isUrlSource(source) && !hasFilestackKey()) return source;
  const parts = [CDN];
  if (isUrlSource(source)) parts.push(FILESTACK_API_KEY);
  parts.push(...tasks, source);
  return parts.join('/');
}

export const isImage = (mime: string) => mime.startsWith('image/');
export const isPdf = (mime: string) => mime === 'application/pdf';

/** A square thumbnail. PDFs get their first page rendered, other files get none. */
export function thumbUrl(source: string, mimetype: string, size = 96): string | null {
  const square = `resize=width:${size * 2},height:${size * 2},fit:crop`;
  if (isImage(mimetype)) return fsUrl(source, [square, 'output=format:webp,quality:75']);
  if (isPdf(mimetype)) return fsUrl(source, ['output=format:jpg,page:1', square]);
  return null;
}

/** The large preview on a response's page. */
export function previewUrl(source: string, mimetype: string, width = 1600): string | null {
  const fit = `resize=width:${width},fit:max`;
  if (isImage(mimetype)) return fsUrl(source, ['rotate=deg:exif', fit, 'output=format:webp,quality:85']);
  if (isPdf(mimetype)) return fsUrl(source, ['output=format:jpg,page:1', fit]);
  return null;
}

/** The original file, as a download. Sample photos link to their source URL. */
export function downloadUrl(source: string): string {
  return isUrlSource(source) ? source : `${API}/file/${source}?dl=true`;
}

/** The original file, opened in the browser. */
export function originalUrl(source: string): string {
  return isUrlSource(source) ? source : `${CDN}/${source}`;
}

/** Every file of one response in a single zip, built by Filestack on request. */
export function zipUrl(sources: string[]): string | null {
  const handles = sources.filter((s) => HANDLE.test(s));
  if (handles.length === 0) return null;
  return `${CDN}/zip/[${handles.join(',')}]`;
}
