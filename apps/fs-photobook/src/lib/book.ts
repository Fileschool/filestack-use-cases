/**
 * The print maths, shared by the browser (previews, warnings) and the server
 * (the pages it actually stores). Everything is in pixels at 300 dpi.
 */
export const PRINT_DPI = 300;
export const WARN_DPI = 200;

export const SIZES = {
  square: { label: '8 × 8 in square', inches: [8, 8] },
  landscape: { label: '11 × 8.5 in landscape', inches: [11, 8.5] },
} as const;
export type BookSize = keyof typeof SIZES;

export const PER_PAGE = [1, 2, 4] as const;
export type PerPage = (typeof PER_PAGE)[number];

export function pagePixels(size: BookSize): [number, number] {
  const [w, h] = SIZES[size].inches;
  return [Math.round(w * PRINT_DPI), Math.round(h * PRINT_DPI)];
}

/** The rough cell a photo fills: the whole page, half of it, or a quarter. */
export function cellInches(size: BookSize, perPage: PerPage): [number, number] {
  const [w, h] = SIZES[size].inches;
  if (perPage === 1) return [w, h];
  if (perPage === 2) return w >= h ? [w / 2, h] : [w, h / 2];
  return [w / 2, h / 2];
}

/**
 * Effective print resolution of a photo cropped to fill its cell. The tighter
 * dimension decides: a wide photo in a square cell is limited by its height.
 */
export function printDpi(width: number, height: number, size: BookSize, perPage: PerPage): number {
  const [cw, ch] = cellInches(size, perPage);
  return Math.floor(Math.min(width / cw, height / ch));
}

export type Quality = 'good' | 'ok' | 'low';
export function quality(dpi: number): Quality {
  return dpi >= PRINT_DPI ? 'good' : dpi >= WARN_DPI ? 'ok' : 'low';
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
