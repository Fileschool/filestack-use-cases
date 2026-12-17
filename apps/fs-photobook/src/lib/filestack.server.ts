import 'server-only';

import { API, FILESTACK_API_KEY, HANDLE, fsUrl, hasFilestackKey } from './filestack';

/** When the file was uploaded, in epoch ms. */
export async function uploadedAt(handle: string): Promise<number | null> {
  if (!hasFilestackKey() || !HANDLE.test(handle)) return null;
  try {
    const response = await fetch(`${API}/file/${handle}/metadata?uploaded=true`, { cache: 'no-store' });
    if (!response.ok) return null;
    const at = Number(((await response.json()) as { uploaded?: unknown }).uploaded);
    return at > 0 ? at : null;
  } catch {
    return null;
  }
}

/** Copies the output of a processing URL into storage and returns the new handle. */
export async function storeFromUrl(url: string, filename?: string): Promise<string | null> {
  if (!hasFilestackKey()) return null;
  try {
    const name = filename ? `&filename=${encodeURIComponent(filename)}` : '';
    const response = await fetch(`${API}/store/S3?key=${FILESTACK_API_KEY}${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ url }),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const handle = ((await response.json()) as { url?: string }).url?.split('/').pop() ?? '';
    return HANDLE.test(handle) ? handle : null;
  } catch {
    return null;
  }
}

/** Width and height of the upright image, from the imagesize task. */
export async function imageSize(handle: string): Promise<{ width: number; height: number } | null> {
  try {
    const response = await fetch(fsUrl(handle, ['rotate=deg:exif', 'imagesize']), { cache: 'no-store' });
    if (!response.ok) return null;
    const body = (await response.json()) as { width?: unknown; height?: unknown };
    const width = Number(body.width);
    const height = Number(body.height);
    return width > 0 && height > 0 ? { width, height } : null;
  } catch {
    return null;
  }
}

/**
 * Stores a processing URL whose output is slow to render. In our test the
 * store call gave up on a collage page the CDN took 13 s to render, then
 * worked once the CDN had it cached. So render it first with a plain GET,
 * then store, and retry the store once.
 */
export async function renderAndStore(url: string, filename?: string): Promise<string | null> {
  try {
    const rendered = await fetch(url, { cache: 'no-store' });
    await rendered.arrayBuffer();
    if (!rendered.ok) return null;
  } catch {
    return null;
  }
  return (await storeFromUrl(url, filename)) ?? storeFromUrl(url, filename);
}
