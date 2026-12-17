import 'server-only';

import { API, FILESTACK_API_KEY, HANDLE, fsUrl, hasFilestackKey } from './filestack';

export interface IFileFacts {
  filename: string;
  mimetype: string;
  size: number;
  /** Epoch ms. */
  uploaded: number;
}

/**
 * What Filestack knows about a stored file. The browser also reports a name,
 * type and size, but those are claims; these are what gets saved.
 */
export async function fileFacts(handle: string): Promise<IFileFacts | null> {
  if (!hasFilestackKey() || !HANDLE.test(handle)) return null;
  try {
    const params = new URLSearchParams({ filename: 'true', mimetype: 'true', size: 'true', uploaded: 'true' });
    const response = await fetch(`${API}/file/${handle}/metadata?${params}`, { cache: 'no-store' });
    if (!response.ok) return null;
    const body = (await response.json()) as Record<string, unknown>;
    const uploaded = Number(body.uploaded);
    return {
      filename: typeof body.filename === 'string' && body.filename ? body.filename : 'upload',
      mimetype: typeof body.mimetype === 'string' && body.mimetype ? body.mimetype : 'application/octet-stream',
      size: Number(body.size) || 0,
      uploaded: uploaded > 0 ? uploaded : 0,
    };
  } catch {
    return null;
  }
}

/** Width and height from the imagesize task, or nulls if it fails. */
export async function imageSize(handle: string): Promise<{ width: number | null; height: number | null }> {
  try {
    const response = await fetch(fsUrl(handle, ['imagesize']), { cache: 'no-store' });
    if (!response.ok) return { width: null, height: null };
    const body = (await response.json()) as { width?: unknown; height?: unknown };
    const width = Number(body.width);
    const height = Number(body.height);
    return width > 0 && height > 0 ? { width, height } : { width: null, height: null };
  } catch {
    return { width: null, height: null };
  }
}

export { FILESTACK_API_KEY };
