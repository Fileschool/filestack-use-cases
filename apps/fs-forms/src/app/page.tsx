import Link from 'next/link';
import { FileText, Inbox, Lock, Plus } from 'lucide-react';

import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { BRAND } from '@/lib/copy';
import { listForms } from '@/lib/data';
import { currentOwner } from '@/lib/owner';
import { SITE } from '@/lib/seo';
import { ago } from '@/lib/time';
import type { IForm } from '@/interfaces/form.interface';
import { DemoAbout, JsonLd } from '@repo/seo/components';

export const dynamic = 'force-dynamic';

function FormRow({ form }: { form: IForm }) {
  return (
    <Link href={`/forms/${form.id}`} className="card flex items-center gap-4 p-4 transition hover:border-[var(--brand-400)]">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
        <FileText className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{form.title}</span>
        <span className="block text-xs muted">
          {form.fields.length} question{form.fields.length === 1 ? '' : 's'} + file input · created {ago(form.createdAt)}
        </span>
      </span>
      {form.closed && (
        <span className="pill" style={{ background: 'var(--brand-100)', color: 'var(--brand-600)' }}>
          <Lock className="size-3" aria-hidden /> Closed
        </span>
      )}
      <span className="flex items-center gap-1.5 text-sm font-semibold">
        <Inbox className="size-4 muted" aria-hidden /> {form.responseCount}
      </span>
    </Link>
  );
}

export default async function HomePage() {
  const { mine, sample } = await listForms(await currentOwner());

  return (
    <div className="min-h-screen">
      <Masthead>
        <Link href="/new" className="btn-primary">
          <Plus className="size-4" aria-hidden /> New form
        </Link>
      </Masthead>

      <main className="mx-auto w-full max-w-6xl px-4 pt-10 pb-16 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl">{BRAND.hero.headline}</h1>
          <p className="mt-3 leading-7 muted">{BRAND.hero.sub}</p>
        </div>

        <section className="mt-10">
          <h2 className="text-sm font-semibold tracking-wide uppercase muted">Your forms</h2>
          {mine.length === 0 ? (
            <div className="card mt-3 flex flex-col items-start gap-3 p-6">
              <p className="font-semibold">You haven’t made a form yet.</p>
              <p className="text-sm muted">Forms you create in this browser show up here, with their responses.</p>
              <Link href="/new" className="btn-primary">
                <Plus className="size-4" aria-hidden /> Create your first form
              </Link>
            </div>
          ) : (
            <div className="mt-3 grid gap-3">{mine.map((form) => <FormRow key={form.id} form={form} />)}</div>
          )}
        </section>

        {sample.length > 0 && (
          <section className="mt-10">
            <h2 className="text-sm font-semibold tracking-wide uppercase muted">Example form, open to everyone</h2>
            <div className="mt-3 grid gap-3">{sample.map((form) => <FormRow key={form.id} form={form} />)}</div>
          </section>
        )}
      </main>

      <JsonLd site={SITE} />
      <DemoAbout site={SITE} />
      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
