import Link from 'next/link';
import { HeartPulse } from 'lucide-react';

import { FilestackStrip } from '@/components/ui/FilestackStrip';
import { BRAND } from '@/lib/copy';

export function Masthead({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <FilestackStrip features={BRAND.filestack.features} />
      <header className="border-b" style={{ borderColor: 'var(--brand-200)', background: 'var(--surface)' }}>
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-full" style={{ background: 'var(--accent)', color: '#fff' }}>
              <HeartPulse className="size-5" aria-hidden />
            </span>
            <span>
              <span className="font-display block text-lg leading-none">{BRAND.name}</span>
              <span className="mt-0.5 block text-[11px] muted">{BRAND.tagline}</span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2">{children}</div>
        </div>
      </header>
    </>
  );
}
