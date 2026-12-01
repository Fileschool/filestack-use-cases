import { after } from 'next/server';

import { Board } from '@/components/features/Board';
import { ShareButton } from '@/components/features/ShareButton';
import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { BRAND } from '@/lib/copy';
import { listPins } from '@/lib/data';
import { hasFilestackKey } from '@/lib/filestack';
import { SITE } from '@/lib/seo';
import { storeSamples, sweepExpired } from '@/lib/sweep';
import { DemoAbout, JsonLd } from '@repo/seo/components';

export const dynamic = 'force-dynamic';

export default async function BoardPage() {
  const pins = await listPins();

  // Housekeeping after the response is sent, so nobody waits on it.
  after(async () => {
    await sweepExpired();
    if (hasFilestackKey()) await storeSamples();
  });

  return (
    <div className="min-h-screen">
      <Masthead>
        <ShareButton />
      </Masthead>

      <main id="board" className="mx-auto w-full max-w-7xl px-4 pt-8 pb-16 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl">{BRAND.hero.headline}</h1>
          <p className="mt-3 text-base leading-7" style={{ color: 'var(--brand-600)' }}>{BRAND.hero.sub}</p>
        </div>
        <Board pins={pins} />
      </main>

      <JsonLd site={SITE} />
      <DemoAbout site={SITE} />
      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
