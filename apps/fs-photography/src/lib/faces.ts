import type { IFaceBox } from '@/interfaces/filestack.interface';

const num = (value: unknown): number | null => {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** Finds the list of faces wherever it sits in the response. */
function faceList(body: unknown): unknown[] {
  if (Array.isArray(body)) return body;
  if (body && typeof body === 'object') {
    for (const key of ['faces', 'data', 'results']) {
      const value = (body as Record<string, unknown>)[key];
      if (Array.isArray(value)) return value;
    }
  }
  return [];
}

/**
 * Normalises the `detect_faces=export:true` response into numbered boxes.
 * Filestack numbers faces from 1. When an entry carries its own id we keep it,
 * because that id is what blur_faces and crop_faces expect; otherwise we fall
 * back to the order of the list.
 */
export function parseFaces(body: unknown): IFaceBox[] {
  return faceList(body)
    .map((entry, position) => {
      const e = (entry ?? {}) as Record<string, unknown>;
      const x = num(e.x);
      const y = num(e.y);
      const width = num(e.width ?? e.w);
      const height = num(e.height ?? e.h);
      if (x === null || y === null || width === null || height === null) return null;
      return { index: num(e.id) ?? position + 1, x, y, width, height };
    })
    .filter((face): face is IFaceBox => face !== null)
    .sort((a, b) => a.index - b.index);
}
