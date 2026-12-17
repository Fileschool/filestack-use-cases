import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, ExternalLink, FileArchive, FileText } from 'lucide-react';

import { Masthead } from '@/components/ui/Masthead';
import { getForm, getResponse } from '@/lib/data';
import { headline } from '@/lib/fields';
import { downloadUrl, originalUrl, previewUrl, zipUrl } from '@/lib/filestack';
import { canView, currentOwner } from '@/lib/owner';
import { fullDate } from '@/lib/time';
import { formatBytes } from '@/lib/utils';
import type { IField, IResponseFile } from '@/interfaces/form.interface';
import { noindex } from '@repo/seo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = noindex;

function Answer({ field, value }: { field: IField; value: string }) {
  const shown = field.type === 'checkbox' ? (value === 'yes' ? 'Yes' : 'No') : value;
  return (
    <div className="border-b py-3 last:border-0" style={{ borderColor: 'var(--brand-100)' }}>
      <dt className="text-xs font-semibold muted">{field.label}</dt>
      <dd className="mt-1 whitespace-pre-line break-words">
        {shown ? field.type === 'email' ? <a href={`mailto:${shown}`} className="underline underline-offset-2">{shown}</a> : shown : <span className="muted">No answer</span>}
      </dd>
    </div>
  );
}

function FileCard({ file }: { file: IResponseFile }) {
  const preview = previewUrl(file.source, file.mimetype);
  const facts = [
    file.mimetype,
    file.size > 0 ? formatBytes(file.size) : null,
    file.width && file.height ? `${file.width} × ${file.height} px` : null,
  ].filter(Boolean);

  return (
    <figure className="card overflow-hidden">
      {preview ? (
        <a href={originalUrl(file.source)} target="_blank" rel="noreferrer" className="block checker">
          {/* eslint-disable-next-line @next/next/no-img-element -- Filestack CDN preview */}
          <img src={preview} alt={file.filename} className="mx-auto max-h-[70vh] w-auto" />
        </a>
      ) : (
        <div className="grid h-48 place-items-center" style={{ background: 'var(--brand-100)' }}>
          <FileText className="size-10 muted" aria-hidden />
        </div>
      )}
      <figcaption className="flex flex-wrap items-center gap-3 p-4">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{file.filename}</span>
          <span className="block text-xs muted">{facts.join(' · ')}{file.mimetype === 'application/pdf' && ' · preview shows page 1'}</span>
        </span>
        <a href={originalUrl(file.source)} target="_blank" rel="noreferrer" className="btn-secondary !py-1.5 !text-xs"><ExternalLink className="size-3.5" aria-hidden /> Open</a>
        <a href={downloadUrl(file.source)} className="btn-secondary !py-1.5 !text-xs"><Download className="size-3.5" aria-hidden /> Download</a>
      </figcaption>
    </figure>
  );
}

export default async function ResponsePage(props: PageProps<'/forms/[id]/responses/[rid]'>) {
  const { id, rid } = await props.params;
  const [form, owner] = await Promise.all([getForm(id), currentOwner()]);
  if (!form || !canView(form.owner, owner)) notFound();
  const found = await getResponse(form.id, rid);
  if (!found) notFound();

  const { response, newer, older, index, total } = found;
  const zip = response.files.length > 1 ? zipUrl(response.files.map((f) => f.source)) : null;
  const base = `/forms/${form.id}/responses`;

  return (
    <div className="min-h-screen pb-20">
      <Masthead />
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/forms/${form.id}`} className="btn-ghost -ml-2"><ArrowLeft className="size-4" aria-hidden /> {form.title}</Link>
          <span className="ml-auto text-xs muted">Response {total - index} of {total}</span>
          {newer ? <Link href={`${base}/${newer}`} className="btn-secondary !px-2.5" aria-label="Newer response"><ChevronLeft className="size-4" /></Link> : <span className="btn-secondary !px-2.5 opacity-40"><ChevronLeft className="size-4" /></span>}
          {older ? <Link href={`${base}/${older}`} className="btn-secondary !px-2.5" aria-label="Older response"><ChevronRight className="size-4" /></Link> : <span className="btn-secondary !px-2.5 opacity-40"><ChevronRight className="size-4" /></span>}
        </div>

        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section className="grid content-start gap-4">
            <div className="flex items-center gap-3">
              <h1 className="font-display min-w-0 flex-1 truncate text-2xl">{headline(form.fields, response.answers)}</h1>
              {zip && <a href={zip} className="btn-secondary"><FileArchive className="size-4" aria-hidden /> All files (.zip)</a>}
            </div>
            <p className="-mt-3 text-sm muted">{form.file.label} · {response.files.length} file{response.files.length === 1 ? '' : 's'}</p>
            {response.files.length === 0 ? (
              <div className="card p-8 text-center text-sm muted">No file was attached to this response.</div>
            ) : (
              response.files.map((file) => <FileCard key={file.id} file={file} />)
            )}
          </section>

          <aside className="card h-fit p-5 lg:sticky lg:top-20">
            <p className="text-xs muted">Submitted {fullDate(response.createdAt)}</p>
            <dl className="mt-2">{form.fields.map((f) => <Answer key={f.id} field={f} value={response.answers[f.id] ?? ''} />)}</dl>
          </aside>
        </div>
      </main>
    </div>
  );
}
