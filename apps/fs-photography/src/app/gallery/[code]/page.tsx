import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { GalleryView } from '@/components/features/GalleryView';
import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { BRAND } from '@/lib/copy';
import { getGallery } from '@/lib/data';
import { noindex } from '@repo/seo';

/** A family's private gallery stays out of search results. */
export const metadata: Metadata = noindex;
export const dynamic = 'force-dynamic';

export default async function GalleryPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const data = await getGallery(decodeURIComponent(code));
  if (!data) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      <Masthead area="Family gallery" />
      <main className="flex-1">
        {data.shoot.publishedAt ? (
          <GalleryView data={data} />
        ) : (
          <div className="mx-auto max-w-xl px-5 py-24 text-center">
            <h1 className="font-display text-3xl">{data.family.name}</h1>
            <p className="mt-3 text-sm" style={{ color: 'var(--brand-600)' }}>
              Your gallery isn&apos;t published yet. The photographer is still reviewing the shoot.
            </p>
            <Link href="/demo" className="btn-secondary mt-6">Open the studio to publish it</Link>
          </div>
        )}
      </main>
      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
