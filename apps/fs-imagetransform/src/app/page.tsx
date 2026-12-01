import { Editor } from '@/components/features/Editor';
import { SavedStrip } from '@/components/features/SavedStrip';
import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { BRAND } from '@/lib/copy';
import { listSaved } from '@/lib/data';
import { SITE } from '@/lib/seo';
import { DemoAbout, JsonLd } from '@repo/seo/components';

export const dynamic = 'force-dynamic';

export default async function EditorPage() {
  const copies = await listSaved();

  return (
    <div className="min-h-screen">
      <Masthead />
      <main className="mx-auto w-full max-w-7xl px-4 pt-8 pb-16 sm:px-6">
        <div className="mb-6 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl">{BRAND.headline}</h1>
          <p className="mt-3 leading-7" style={{ color: 'var(--brand-600)' }}>{BRAND.sub}</p>
        </div>
        <Editor />
        <SavedStrip copies={copies} />
      </main>
      <JsonLd site={SITE} />
      <DemoAbout site={SITE} />
      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
