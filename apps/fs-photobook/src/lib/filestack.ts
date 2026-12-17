import { pagePixels, type BookSize } from './book';

/**
 * Filestack URL builders. Safe to import from server and client: the only
 * environment variable read here is the public API key.
 */
export const CDN = 'https://cdn.filestackcontent.com';
export const API = 'https://www.filestackapi.com/api';
export const FILESTACK_API_KEY = process.env.NEXT_PUBLIC_FILESTACK_API_KEY ?? '';

export function hasFilestackKey(): boolean {
  return FILESTACK_API_KEY.length > 0;
}

export const HANDLE = /^[A-Za-z0-9_-]{8,64}$/;

export function fsUrl(handle: string, tasks: string[] = []): string {
  return [CDN, ...tasks, handle].join('/');
}

export function thumbUrl(handle: string, size = 220): string {
  return fsUrl(handle, ['rotate=deg:exif', `resize=width:${size * 2},height:${size * 2},fit:crop`, 'output=format:webp,quality:75']);
}

/**
 * One printed page at full size. One photo is cropped to the page. Several are
 * laid out by collage (fit:crop fills each cell); collage came back a few
 * pixels off the requested size in our tests, so a final resize forces the
 * exact page size the printer expects.
 */
export function pageTasks(handles: string[], size: BookSize): { base: string; tasks: string[] } {
  const [w, h] = pagePixels(size);
  const exact = `resize=width:${w},height:${h},fit:crop`;
  const [first, ...rest] = handles;
  if (rest.length === 0) return { base: first, tasks: ['rotate=deg:exif', exact] };
  const margin = Math.round(w * 0.012);
  return {
    base: first,
    tasks: [`collage=files:[${rest.join(',')}],width:${w},height:${h},margin:${margin},color:FFFFFF,fit:crop`, exact],
  };
}

export function pageUrl(handles: string[], size: BookSize): string {
  const { base, tasks } = pageTasks(handles, size);
  return fsUrl(base, [...tasks, 'output=format:jpg,quality:92']);
}

/** The same page, small, for the preview strip. */
export function pagePreviewUrl(handles: string[], size: BookSize, width = 520): string {
  const { base, tasks } = pageTasks(handles, size);
  return fsUrl(base, [...tasks, `resize=width:${width}`, 'output=format:webp,quality:75']);
}

/** Joins stored page images into one PDF, one page per image. */
export function pdfUrl(pageHandles: string[]): string {
  return `${CDN}/pdfcreate/[${pageHandles.join(',')}]`;
}

export function downloadUrl(handle: string): string {
  return `${API}/file/${handle}?dl=true`;
}
