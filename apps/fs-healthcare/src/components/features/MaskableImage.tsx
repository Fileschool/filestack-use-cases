'use client';

import { useRef, useState, useTransition } from 'react';
import { EyeOff, X } from 'lucide-react';

import { maskRegion, type FractionBox } from '@/lib/actions/intake';

/**
 * Shows an image with a "hide an area" mode: drag a box, and the server
 * pixelates that region and stores the result as the copy staff see.
 */
export function MaskableImage({ src, alt, intakeId, target }: { src: string; alt: string; intakeId: string; target: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [start, setStart] = useState<[number, number] | null>(null);
  const [box, setBox] = useState<FractionBox | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function point(e: React.PointerEvent): [number, number] {
    const r = frame.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  }

  function save() {
    if (!box) return;
    setError(null);
    startTransition(async () => {
      const result = await maskRegion({ intakeId, target, box });
      if (!result.ok) return setError(result.error ?? 'Could not hide that area.');
      setBox(null);
      setEditing(false);
    });
  }

  return (
    <div>
      <div
        ref={frame}
        className="relative overflow-hidden rounded-xl select-none"
        style={{ cursor: editing ? 'crosshair' : 'default', touchAction: editing ? 'none' : 'auto', background: 'var(--brand-100)' }}
        onPointerDown={(e) => { if (!editing) return; const p = point(e); setStart(p); setBox([p[0], p[1], 0, 0]); (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => { if (!editing || !start) return; const p = point(e); setBox([Math.min(start[0], p[0]), Math.min(start[1], p[1]), Math.abs(p[0] - start[0]), Math.abs(p[1] - start[1])]); }}
        onPointerUp={() => setStart(null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Filestack CDN image */}
        <img src={src} alt={alt} className="block w-full" draggable={false} />
        {editing && <div className="pointer-events-none absolute inset-0" style={{ background: 'rgba(14,42,37,.15)' }} />}
        {box && box[2] > 0 && (
          <div className="pointer-events-none absolute border-2" style={{
            left: `${box[0] * 100}%`, top: `${box[1] * 100}%`, width: `${box[2] * 100}%`, height: `${box[3] * 100}%`,
            borderColor: 'var(--accent)', background: 'color-mix(in srgb, var(--accent) 25%, transparent)',
          }} />
        )}
        {pending && <div className="absolute inset-0 grid place-items-center text-sm font-semibold" style={{ background: 'rgba(255,255,255,.7)' }}>Pixelating…</div>}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {editing ? (
          <>
            <span className="text-xs muted">Drag over the area to hide.</span>
            <button type="button" className="btn-primary !py-1.5 !text-xs ml-auto" onClick={save} disabled={!box || box[2] < 0.01 || pending}>Hide this area</button>
            <button type="button" className="btn-ghost !text-xs" onClick={() => { setEditing(false); setBox(null); }}><X className="size-3.5" /> Cancel</button>
          </>
        ) : (
          <button type="button" className="btn-ghost !text-xs" onClick={() => setEditing(true)}><EyeOff className="size-3.5" aria-hidden /> Hide an area</button>
        )}
        {error && <span className="text-xs font-semibold" style={{ color: 'var(--danger)' }}>{error}</span>}
      </div>
    </div>
  );
}
