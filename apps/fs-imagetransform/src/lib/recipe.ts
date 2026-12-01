import type { Aspect, ISettings } from '@/interfaces/edit.interface';

/**
 * Settings in, Filestack tasks out. Pure, and shared by the browser (for the
 * preview) and the server (to rebuild the chain before storing a copy), so
 * the server never stores a URL the browser made up.
 *
 * Tasks run left to right, so the order is deliberate:
 *   1. rotate/flip first, so "width" means the width you see;
 *   2. resize, so every later task works on fewer pixels;
 *   3. the look;
 *   4. corners and border, which should frame the final size;
 *   5. output last.
 */
export const DEFAULTS: ISettings = {
  width: 1200,
  aspect: 'original',
  rotate: 0,
  flip: false,
  flop: false,
  look: 'none',
  strength: 50,
  radius: 0,
  border: 0,
  format: 'webp',
  quality: 80,
};

const RATIO: Record<Exclude<Aspect, 'original'>, number> = { '1:1': 1, '4:5': 5 / 4, '16:9': 9 / 16 };

const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Accepts anything (it may have come over the wire) and returns valid settings. */
export function normalise(input: Partial<ISettings>): ISettings {
  const pick = <T,>(value: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(value as T) ? (value as T) : fallback;
  return {
    width: clamp(input.width, 100, 2400, DEFAULTS.width),
    aspect: pick(input.aspect, ['original', '1:1', '4:5', '16:9'] as const, 'original'),
    rotate: pick(input.rotate, [0, 90, 180, 270] as const, 0),
    flip: input.flip === true,
    flop: input.flop === true,
    look: pick(input.look, ['none', 'monochrome', 'sepia', 'blur', 'sharpen', 'vignette'] as const, 'none'),
    strength: clamp(input.strength, 1, 100, DEFAULTS.strength),
    radius: clamp(input.radius, 0, 400, 0),
    border: clamp(input.border, 0, 80, 0),
    format: pick(input.format, ['webp', 'jpg', 'png'] as const, 'webp'),
    quality: clamp(input.quality, 10, 100, DEFAULTS.quality),
  };
}

function lookTask(s: ISettings): string | null {
  switch (s.look) {
    case 'monochrome':
      return 'monochrome';
    case 'sepia':
      return `sepia=tone:${s.strength}`;
    case 'blur':
      return `blur=amount:${Math.max(1, Math.round(s.strength / 5))}`; // Filestack allows 0 to 20; 0 would do nothing
    case 'sharpen':
      return `sharpen=amount:${Math.round(s.strength / 5)}`; // 0 to 20
    case 'vignette':
      return `vignette=amount:${s.strength},blurmode:gaussian`;
    default:
      return null;
  }
}

export function buildTasks(input: Partial<ISettings>): string[] {
  const s = normalise(input);
  const tasks: string[] = [];

  if (s.rotate) tasks.push(`rotate=deg:${s.rotate}`);
  if (s.flip) tasks.push('flip');
  if (s.flop) tasks.push('flop');

  if (s.aspect === 'original') tasks.push(`resize=width:${s.width},fit:max`);
  else tasks.push(`resize=width:${s.width},height:${Math.round(s.width * RATIO[s.aspect])},fit:crop,align:center`);

  const look = lookTask(s);
  if (look) tasks.push(look);

  if (s.radius) tasks.push(`rounded_corners=radius:${s.radius}`);
  if (s.border) tasks.push(`border=width:${s.border},color:FFFFFF`);

  tasks.push(s.format === 'png' ? 'output=format:png' : `output=format:${s.format},quality:${s.quality}`);
  return tasks;
}

/** Ready-made settings, one click each. */
export const PRESETS: { name: string; settings: Partial<ISettings> }[] = [
  { name: 'Square post', settings: { aspect: '1:1', width: 1080 } },
  { name: 'Blog header', settings: { aspect: '16:9', width: 1600, look: 'vignette', strength: 30 } },
  { name: 'Avatar', settings: { aspect: '1:1', width: 400, radius: 200, format: 'png' } },
  { name: 'Old print', settings: { look: 'sepia', strength: 80, border: 24, width: 1000, format: 'jpg' } },
  { name: 'Black and white', settings: { look: 'monochrome', width: 1600 } },
];
