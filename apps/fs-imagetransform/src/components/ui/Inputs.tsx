'use client';

import { useId } from 'react';

export function Slider({
  label, value, min, max, step = 1, unit = '', onChange,
}: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex justify-between text-xs">
        <label htmlFor={id} className="font-semibold">{label}</label>
        <span className="font-mono" style={{ color: 'var(--brand-500)' }}>{value}{unit}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1.5 w-full" />
    </div>
  );
}

export function Segmented<T extends string>({
  label, value, options, onChange,
}: {
  label: string; value: T; options: T[]; onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="text-xs font-semibold">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button key={option} type="button" role="radio" aria-checked={value === option} className="chip" onClick={() => onChange(option)}>
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
