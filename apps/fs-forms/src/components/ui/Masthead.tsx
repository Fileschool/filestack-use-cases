import Link from 'next/link';
import { Layers } from 'lucide-react';

import { FilestackStrip } from '@/components/ui/FilestackStrip';
import { BRAND } from '@/lib/copy';

/** The Filestack strip and the app bar. Pages pass their own actions on the right. */
export function Masthead({ children, showFilestack = true }: { children?: React.ReactNode; showFilestack?: boolean }) {
  return (
    <>
      {showFilestack && <FilestackStrip features={BRAND.filestack.features} />}
      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ borderColor: 'var(--brand-200)', background: 'color-mix(in srgb, var(--paper) 88%, transparent)' }}>
        <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg" style={{ background: 'var(--accent)', color: '#fff' }}>
              <Layers className="size-4" aria-hidden />
            </span>
            <span className="font-display text-lg">{BRAND.name}</span>
          </Link>
          <span className="hidden text-xs sm:inline muted">{BRAND.tagline}</span>
          <div className="ml-auto flex items-center gap-2">{children}</div>
        </div>
      </header>
    </>
  );
}
