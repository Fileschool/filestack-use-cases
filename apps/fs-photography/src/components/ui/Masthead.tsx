import Link from 'next/link';
import { Aperture } from 'lucide-react';

import { FilestackStrip } from '@/components/ui/FilestackStrip';
import { BRAND } from '@/lib/copy';

/** The Filestack strip, then Shutterline's own header. Used on every page. */
export function Masthead({ area }: { area?: string }) {
  return (
    <>
      <FilestackStrip features={BRAND.filestack.features} />
      <header className="border-b" style={{ borderColor: 'var(--brand-200)' }}>
        <div className="mx-auto flex w-full max-w-6xl items-center gap-8 px-5 py-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-full" style={{ background: 'var(--accent)', color: '#fff' }}>
              <Aperture className="size-5" aria-hidden />
            </span>
            <span>
              <span className="font-display block text-xl leading-none">{BRAND.name}</span>
              <span className="mt-1 block text-[11px]" style={{ color: 'var(--brand-500)' }}>
                {area ?? BRAND.tagline}
              </span>
            </span>
          </Link>
          <nav className="ml-auto hidden items-center gap-6 text-sm lg:flex" aria-label="Main">
            {BRAND.nav.map((item) => (
              <span key={item} style={{ color: 'var(--brand-600)' }}>
                {item}
              </span>
            ))}
          </nav>
          <a href="#gallery" className="btn-secondary ml-auto shrink-0 lg:ml-0">
            Find a gallery
          </a>
        </div>
      </header>
    </>
  );
}
