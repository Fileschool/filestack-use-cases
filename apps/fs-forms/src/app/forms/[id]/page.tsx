import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, FileText, Inbox, Paperclip } from 'lucide-react';

import { FormActions } from '@/components/features/FormActions';
import { ShareLink } from '@/components/features/ShareLink';
import { Masthead } from '@/components/ui/Masthead';
import { getForm, listResponses } from '@/lib/data';
import { headline } from '@/lib/fields';
import { thumbUrl } from '@/lib/filestack';
import { canView, currentOwner } from '@/lib/owner';
import { ago } from '@/lib/time';
import { noindex } from '@repo/seo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = noindex;

export default async function FormConsolePage(props: PageProps<'/forms/[id]'>) {
  const { id } = await props.params;
  const [form, owner] = await Promise.all([getForm(id), currentOwner()]);
  if (!form || !canView(form.owner, owner)) notFound();

  const responses = await listResponses(form.id);
  const isSample = form.owner === 'sample';
  const columns = form.fields.filter((f) => f.type !== 'long' && f.type !== 'checkbox').slice(0, 3);

  return (
    <div className="min-h-screen pb-20">
      <Masthead>
        <Link href={`/f/${form.slug}`} className="btn-secondary" target="_blank">Open the form</Link>
      </Masthead>

      <main className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
        <Link href="/" className="btn-ghost -ml-2"><ArrowLeft className="size-4" aria-hidden /> All forms</Link>
        <div className="mt-2 flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl sm:text-3xl">{form.title}</h1>
            <p className="mt-1 text-sm muted">
              {form.fields.length} question{form.fields.length === 1 ? '' : 's'} · file input “{form.file.label}”, up to {form.file.maxFiles}
              {isSample && ' · example form, read-only'}
            </p>
          </div>
          {!isSample && <FormActions id={form.id} closed={form.closed} />}
        </div>

        <ShareLink slug={form.slug} closed={form.closed} />

        <section className="mt-8">
          <h2 className="flex items-center gap-2 text-sm font-semibold tracking-wide uppercase muted">
            <Inbox className="size-4" aria-hidden /> {responses.length} response{responses.length === 1 ? '' : 's'}
          </h2>

          {responses.length === 0 ? (
            <div className="card mt-3 p-8 text-center">
              <p className="font-semibold">No responses yet.</p>
              <p className="mt-1 text-sm muted">Share the link above. Responses appear here as soon as they’re submitted.</p>
            </div>
          ) : (
            <div className="card mt-3 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs muted" style={{ borderColor: 'var(--brand-200)' }}>
                    <th className="px-4 py-3 font-semibold">Files</th>
                    {columns.map((c) => <th key={c.id} className="px-4 py-3 font-semibold">{c.label}</th>)}
                    <th className="px-4 py-3 font-semibold">Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {responses.map((r) => {
                    const href = `/forms/${form.id}/responses/${r.id}`;
                    return (
                      <tr key={r.id} className="border-b last:border-0 transition hover:bg-[var(--brand-50)]" style={{ borderColor: 'var(--brand-100)' }}>
                        <td className="px-4 py-2.5">
                          <Link href={href} className="flex items-center gap-1.5" aria-label={`Open response from ${headline(form.fields, r.answers)}`}>
                            {r.files.length === 0 && <span className="text-xs muted">None</span>}
                            {r.files.slice(0, 3).map((f) => {
                              const thumb = thumbUrl(f.source, f.mimetype, 44);
                              return thumb ? (
                                // eslint-disable-next-line @next/next/no-img-element -- Filestack CDN thumbnail
                                <img key={f.id} src={thumb} alt="" className="size-11 rounded-lg object-cover checker" loading="lazy" />
                              ) : (
                                <span key={f.id} className="grid size-11 place-items-center rounded-lg" style={{ background: 'var(--brand-100)' }}><FileText className="size-4 muted" /></span>
                              );
                            })}
                            {r.files.length > 3 && <span className="text-xs font-semibold muted">+{r.files.length - 3}</span>}
                          </Link>
                        </td>
                        {columns.map((c, i) => (
                          <td key={c.id} className="max-w-[16rem] truncate px-4 py-2.5">
                            {i === 0 ? <Link href={href} className="font-semibold hover:underline">{r.answers[c.id] || '—'}</Link> : r.answers[c.id] || <span className="muted">—</span>}
                          </td>
                        ))}
                        <td className="px-4 py-2.5 whitespace-nowrap muted">{ago(r.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="mt-6 flex items-center gap-1.5 text-xs muted">
          <Paperclip className="size-3.5" aria-hidden /> Files are checked with Filestack when a response is submitted: the name, type and size shown are Filestack’s.
        </p>
      </main>
    </div>
  );
}
