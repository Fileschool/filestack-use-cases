import 'server-only';

import { createHmac } from 'node:crypto';

import { FILESTACK_API_KEY, HANDLE, hasFilestackKey, imageSizeUrl } from './filestack';

const API = 'https://www.filestackapi.com/api';
const SECRET = process.env.FILESTACK_APP_SECRET ?? '';

export function canDelete(): boolean {
  return hasFilestackKey() && SECRET.length > 0;
}

/**
 * A policy that allows one call on one file for one minute. Deleting always
 * needs a signed policy, even with Security off, so the app secret stays here.
 */
function sign(handle: string, call: string[]): { policy: string; signature: string } {
  const policy = Buffer.from(
    JSON.stringify({ expiry: Math.floor(Date.now() / 1000) + 60, handle, call }),
  ).toString('base64url'); // Filestack policies are Base64URL-encoded
  const signature = createHmac('sha256', SECRET).update(policy).digest('hex');
  return { policy, signature };
}

/** Deletes a file from Filestack storage. Returns false if it could not. */
export async function removeFile(handle: string): Promise<boolean> {
  if (!canDelete() || !HANDLE.test(handle)) return false;
  const { policy, signature } = sign(handle, ['remove']);
  const url = `${API}/file/${handle}?key=${FILESTACK_API_KEY}&policy=${policy}&signature=${signature}`;
  try {
    const response = await fetch(url, { method: 'DELETE', cache: 'no-store' });
    // 404 means it is already gone, which is the outcome we wanted.
    return response.ok || response.status === 404;
  } catch {
    return false;
  }
}

/** Copies a public URL into Filestack storage and returns the new handle. */
export async function storeFromUrl(url: string): Promise<string | null> {
  if (!hasFilestackKey()) return null;
  try {
    const response = await fetch(`${API}/store/S3?key=${FILESTACK_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ url }),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { url?: string };
    const handle = body.url?.split('/').pop() ?? '';
    return HANDLE.test(handle) ? handle : null;
  } catch {
    return null;
  }
}

/**
 * When the file was uploaded, in epoch ms. A handle sent by the browser is a
 * claim, not proof of ownership; checking it was uploaded minutes ago stops a
 * visitor from posting (and so deleting) a file that isn't theirs.
 */
export async function uploadedAt(handle: string): Promise<number | null> {
  if (!hasFilestackKey() || !HANDLE.test(handle)) return null;
  try {
    const response = await fetch(`${API}/file/${handle}/metadata?uploaded=true`, { cache: 'no-store' });
    if (!response.ok) return null;
    const body = (await response.json()) as { uploaded?: unknown };
    const at = Number(body.uploaded);
    return at > 0 ? at : null;
  } catch {
    return null;
  }
}

/** Width and height from the imagesize task, or nulls if it fails. */
export async function imageSize(source: string): Promise<{ width: number | null; height: number | null }> {
  try {
    const response = await fetch(imageSizeUrl(source), { cache: 'no-store' });
    if (!response.ok) return { width: null, height: null };
    const body = (await response.json()) as { width?: unknown; height?: unknown };
    const width = Number(body.width);
    const height = Number(body.height);
    return width > 0 && height > 0 ? { width, height } : { width: null, height: null };
  } catch {
    return { width: null, height: null };
  }
}
