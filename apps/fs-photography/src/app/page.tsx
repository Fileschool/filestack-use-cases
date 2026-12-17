import { Studio } from '@/components/features/Studio';
import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { FindGalleryForm } from '@/forms/FindGalleryForm';
import { BRAND } from '@/lib/copy';
import { getStudio } from '@/lib/data';
import { SITE } from '@/lib/seo';
import { DemoAbout, JsonLd } from '@repo/seo/components';

export const dynamic = 'force-dynamic';

/** The studio is the first page: review faces, set consent, publish. Parents' gallery lookup sits under it. */
export default async function StudioPage() {
  const data = await getStudio();

  return (
    <div className="flex min-h-screen flex-col">
      <Masthead area="Studio · face review and publishing" />
      <main className="flex-1">
        {data ? <Studio data={data} /> : <p className="p-10 text-center text-sm">The studio could not load its shoot.</p>}

        <section id="gallery" className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
          <div className="card grid gap-4 p-6 sm:grid-cols-[1fr_minmax(0,24rem)] sm:items-center">
            <div>
              <h2 className="font-display text-2xl">{BRAND.gallery.title}</h2>
              <p className="mt-2 text-sm" style={{ color: 'var(--brand-600)' }}>{BRAND.gallery.body} Publish the shoot above first.</p>
            </div>
            <FindGalleryForm />
          </div>
        </section>
      </main>

      <JsonLd site={SITE} />
      <DemoAbout site={SITE} />
      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
