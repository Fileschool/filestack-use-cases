import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Lock } from 'lucide-react';

import { PublicForm } from '@/components/features/PublicForm';
import { FilestackStrip } from '@/components/ui/FilestackStrip';
import { BRAND } from '@/lib/copy';
import { getFormBySlug } from '@/lib/data';
import { noindex } from '@repo/seo';

export const dynamic = 'force-dynamic';
/** Shared forms are other people's pages: never index them. */
export const metadata: Metadata = noindex;

export default async function SharedFormPage(props: PageProps<'/f/[slug]'>) {
  const { slug } = await props.params;
  const form = await getFormBySlug(slug);
  if (!form) notFound();

  return (
    <div className="min-h-screen pb-16">
      <FilestackStrip features={BRAND.filestack.features} />
      <main className="mx-auto w-full max-w-2xl px-4 pt-10 sm:px-6">
        <div className="card p-6" style={{ borderTop: '6px solid var(--accent)' }}>
          <h1 className="font-display text-2xl sm:text-3xl">{form.title}</h1>
          {form.description && <p className="mt-2 whitespace-pre-line leading-7 muted">{form.description}</p>}
        </div>
        {form.closed ? (
          <div className="card mt-4 flex items-center gap-3 p-6">
            <Lock className="size-5 muted" aria-hidden />
            <p className="font-semibold">This form has stopped taking responses.</p>
          </div>
        ) : (
          <PublicForm form={form} />
        )}
        <p className="mt-8 text-center text-xs muted">Made with {BRAND.name}. Never submit passwords or payment details through a form.</p>
      </main>
    </div>
  );
}
