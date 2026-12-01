import { Pin } from 'lucide-react';

import { FilestackStrip } from '@/components/ui/FilestackStrip';
import { BRAND } from '@/lib/copy';

export function Masthead({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <FilestackStrip features={BRAND.filestack.features} />
      <header
        className="sticky top-0 z-40 border-b backdrop-blur"
        style={{ borderColor: 'var(--brand-200)', background: 'color-mix(in srgb, var(--paper) 85%, transparent)' }}
      >
        <div className="mx-auto flex w-full max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
          <a href="#board" className="flex items-center gap-2.5">
            <span className="grid size-9 -rotate-12 place-items-center rounded-full" style={{ background: 'var(--accent)', color: '#fff' }}>
              <Pin className="size-4" aria-hidden />
            </span>
            <span className="font-display text-xl">{BRAND.name}</span>
          </a>
          <span className="hidden text-xs sm:inline" style={{ color: 'var(--brand-500)' }}>{BRAND.tagline}</span>
          <div className="ml-auto">{children}</div>
        </div>
      </header>
    </>
  );
}
