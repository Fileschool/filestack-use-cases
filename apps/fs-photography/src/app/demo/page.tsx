import type { Metadata } from 'next';

import { Studio } from '@/components/features/Studio';
import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { BRAND } from '@/lib/copy';
import { getStudio } from '@/lib/data';
import { SITE } from '@/lib/seo';
import { pageMetadata } from '@repo/seo';

export const metadata: Metadata = pageMetadata(SITE, '/demo');
export const dynamic = 'force-dynamic';

export default async function StudioPage() {
  const data = await getStudio();

  return (
    <div className="flex min-h-screen flex-col">
      <Masthead area="Studio · face review and publishing" />
      <main className="flex-1">
        {data ? (
          <Studio data={data} />
        ) : (
          <p className="p-10 text-center text-sm">The studio could not load its shoot.</p>
        )}
      </main>
      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
