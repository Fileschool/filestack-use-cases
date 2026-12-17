import 'server-only';

import { createHmac } from 'node:crypto';

import { API, CDN, FACE_PADDING, FILESTACK_API_KEY, HANDLE, UPRIGHT, fsUrl, hasFilestackKey, type Box } from './filestack';

const SECRET = process.env.FILESTACK_APP_SECRET ?? '';

/** OCR and document detection reject unsigned requests. Everything else here works without the secret. */
export function canReadCards(): boolean {
  return hasFilestackKey() && SECRET.length > 0;
}

/** When the file was uploaded, in epoch ms, and its type. */
export async function uploadFacts(handle: string): Promise<{ uploaded: number; mimetype: string } | null> {
  if (!hasFilestackKey() || !HANDLE.test(handle)) return null;
  try {
    const response = await fetch(`${API}/file/${handle}/metadata?uploaded=true&mimetype=true`, { cache: 'no-store' });
    if (!response.ok) return null;
    const body = (await response.json()) as { uploaded?: unknown; mimetype?: unknown };
    const uploaded = Number(body.uploaded);
    return uploaded > 0 ? { uploaded, mimetype: typeof body.mimetype === 'string' ? body.mimetype : '' } : null;
  } catch {
    return null;
  }
}

/** Copies the output of a processing URL into storage and returns the new handle. */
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
 * Every face in the upright image as a box, padded on each side. detect_faces
 * finds the whole face; padding covers hair and jaw, which identify people too.
 */
export async function faceBoxes(handle: string): Promise<Box[] | null> {
  try {
    const response = await fetch(fsUrl(handle, [UPRIGHT, 'detect_faces=export:true']), { cache: 'no-store' });
    if (!response.ok) return null;
    const faces = (await response.json()) as { x: number; y: number; width: number; height: number }[];
    if (!Array.isArray(faces)) return null;
    return faces.map(({ x, y, width, height }) => {
      const dx = width * FACE_PADDING;
      const dy = height * FACE_PADDING;
      return [Math.max(0, x - dx), Math.max(0, y - dy), width + 2 * dx, height + 2 * dy];
    });
  } catch {
    return null;
  }
}

/** Width and height of the upright image. */
export async function imageSize(handle: string): Promise<{ width: number; height: number } | null> {
  try {
    const response = await fetch(fsUrl(handle, [UPRIGHT, 'imagesize']), { cache: 'no-store' });
    if (!response.ok) return null;
    const body = (await response.json()) as { width?: unknown; height?: unknown };
    const width = Number(body.width);
    const height = Number(body.height);
    return width > 0 && height > 0 ? { width, height } : null;
  } catch {
    return null;
  }
}

/** A policy for one file, for ten minutes, signed with the app secret. */
function sign(handle: string): string {
  const policy = Buffer.from(
    JSON.stringify({ expiry: Math.floor(Date.now() / 1000) + 600, handle, call: ['read', 'convert'] }),
  ).toString('base64url');
  const signature = createHmac('sha256', SECRET).update(policy).digest('hex');
  return `security=p:${policy},s:${signature}`;
}

export interface ICardReading {
  text: string;
  memberId: string;
  groupNo: string;
}

/** Member and group numbers, as printed on most US insurance cards. */
export function parseCard(text: string): ICardReading {
  const flat = text.replace(/\r/g, '');
  const after = (label: RegExp) => flat.match(label)?.[1]?.trim().replace(/\s{2,}/g, ' ') ?? '';
  return {
    text: flat.trim(),
    memberId: after(/member\s*(?:id|#|no\.?|number)\s*[:\n]?\s*([A-Z0-9][A-Z0-9 -]{4,24}[A-Z0-9])/i),
    groupNo: after(/group\s*(?:no\.?|#|number)?\s*[:\n]?\s*([A-Z0-9][A-Z0-9-]{2,15})/i),
  };
}

/**
 * Reads the insurance card: doc_detection finds and flattens the card in the
 * photo, then ocr reads it. Both need a signed URL, so this only runs when
 * FILESTACK_APP_SECRET is set.
 */
export async function readCard(handle: string): Promise<ICardReading | null> {
  if (!canReadCards() || !HANDLE.test(handle)) return null;
  try {
    const url = [CDN, sign(handle), UPRIGHT, 'doc_detection=coords:false,preprocess:true', 'ocr', handle].join('/');
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    const body = (await response.json()) as { text?: string };
    return typeof body.text === 'string' ? parseCard(body.text) : null;
  } catch {
    return null;
  }
}
