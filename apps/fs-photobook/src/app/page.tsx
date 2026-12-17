import { BookBuilder } from '@/components/features/BookBuilder';
import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { BRAND } from '@/lib/copy';
import { SITE } from '@/lib/seo';
import { DemoAbout, JsonLd } from '@repo/seo/components';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Masthead />
      <main className="mx-auto w-full max-w-7xl px-4 pt-8 pb-16 sm:px-6">
        <div className="mb-6 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl">{BRAND.headline}</h1>
          <p className="mt-2 leading-7 muted">{BRAND.sub}</p>
        </div>
        <BookBuilder />
      </main>
      <JsonLd site={SITE} />
      <DemoAbout site={SITE} />
      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
