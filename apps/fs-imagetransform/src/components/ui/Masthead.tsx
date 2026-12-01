import { SlidersHorizontal } from 'lucide-react';

import { FilestackStrip } from '@/components/ui/FilestackStrip';
import { BRAND } from '@/lib/copy';

export function Masthead() {
  return (
    <>
      <FilestackStrip features={BRAND.filestack.features} />
      <header className="border-b" style={{ borderColor: 'var(--brand-200)' }}>
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <span className="grid size-9 place-items-center rounded-xl" style={{ background: 'var(--accent)', color: '#fff' }}>
            <SlidersHorizontal className="size-4" aria-hidden />
          </span>
          <span className="font-display text-xl">{BRAND.name}</span>
          <span className="hidden text-xs sm:inline" style={{ color: 'var(--brand-500)' }}>{BRAND.tagline}</span>
        </div>
      </header>
    </>
  );
}
