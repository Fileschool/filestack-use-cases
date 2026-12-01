'use client';

import { FlipHorizontal2, FlipVertical2, RotateCw } from 'lucide-react';

import { Segmented, Slider } from '@/components/ui/Inputs';
import { PRESETS } from '@/lib/recipe';
import { useEditorStore } from '@/store/editorStore';
import type { Aspect, Format, Look } from '@/interfaces/edit.interface';

const LOOKS: Look[] = ['none', 'monochrome', 'sepia', 'blur', 'sharpen', 'vignette'];

export function Controls() {
  const s = useEditorStore((st) => st.settings);
  const set = useEditorStore((st) => st.set);
  const apply = useEditorStore((st) => st.apply);
  const reset = useEditorStore((st) => st.reset);

  return (
    <div className="space-y-6">
      <section>
        <h2 className="label">Presets</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.name} type="button" className="chip" onClick={() => apply(p.settings)}>{p.name}</button>
          ))}
          <button type="button" className="chip" onClick={reset}>Reset</button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="label">Size</h2>
        <Slider label="Width" value={s.width} min={100} max={2400} step={50} unit="px" onChange={(width) => set({ width })} />
        <Segmented<Aspect> label="Shape" value={s.aspect} options={['original', '1:1', '4:5', '16:9']} onChange={(aspect) => set({ aspect })} />
      </section>

      <section>
        <h2 className="label">Turn</h2>
        <div className="mt-2 flex gap-2">
          <button type="button" className="chip" onClick={() => set({ rotate: ((s.rotate + 90) % 360) as 0 | 90 | 180 | 270 })}>
            <RotateCw className="size-3.5" aria-hidden /> {s.rotate}°
          </button>
          <button type="button" className="chip" aria-pressed={s.flop} onClick={() => set({ flop: !s.flop })}>
            <FlipHorizontal2 className="size-3.5" aria-hidden /> Mirror
          </button>
          <button type="button" className="chip" aria-pressed={s.flip} onClick={() => set({ flip: !s.flip })}>
            <FlipVertical2 className="size-3.5" aria-hidden /> Flip
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="label">Look</h2>
        <Segmented<Look> label="Filter" value={s.look} options={LOOKS} onChange={(look) => set({ look })} />
        {s.look !== 'none' && s.look !== 'monochrome' && (
          <Slider label="Strength" value={s.strength} min={1} max={100} onChange={(strength) => set({ strength })} />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="label">Frame</h2>
        <Slider label="Rounded corners" value={s.radius} min={0} max={400} step={10} unit="px" onChange={(radius) => set({ radius })} />
        <Slider label="White border" value={s.border} min={0} max={80} step={2} unit="px" onChange={(border) => set({ border })} />
      </section>

      <section className="space-y-3">
        <h2 className="label">Output</h2>
        <Segmented<Format> label="Format" value={s.format} options={['webp', 'jpg', 'png']} onChange={(format) => set({ format })} />
        {s.format !== 'png' && (
          <Slider label="Quality" value={s.quality} min={10} max={100} step={5} onChange={(quality) => set({ quality })} />
        )}
      </section>
    </div>
  );
}
