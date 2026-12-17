'use client';

import { useState, useSyncExternalStore, useTransition } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Download, ImagePlus, Sparkles, Trash2, Wand2 } from 'lucide-react';

import { addSamplePhotos, makeBook, measurePhotos, upscalePhoto } from '@/lib/actions/book';
import { PER_PAGE, PRINT_DPI, SIZES, WARN_DPI, chunk, printDpi, quality, type BookSize, type PerPage } from '@/lib/book';
import { downloadUrl, hasFilestackKey, pagePreviewUrl, thumbUrl } from '@/lib/filestack';
import { pickPhotos } from '@/services/filestack.service';
import { useBook } from '@/store/bookStore';
import type { IPhoto } from '@/interfaces/book.interface';

const BADGE = {
  good: { label: 'Prints sharp', className: 'pill-ok' },
  ok: { label: 'Prints OK', className: 'pill-warn' },
  low: { label: 'Too small', className: 'pill-bad' },
} as const;

function PhotoCard({ photo, index, count }: { photo: IPhoto; index: number; count: number }) {
  const { size, perPage, replace, remove, move } = useBook();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState<string | null>(null);
  const dpi = printDpi(photo.width, photo.height, size, perPage);
  const q = quality(dpi);

  return (
    <li className="card overflow-hidden">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- Filestack CDN thumbnail */}
        <img src={thumbUrl(photo.handle)} alt={photo.filename} className="aspect-square w-full object-cover" />
        <span className="absolute top-2 left-2 grid size-6 place-items-center rounded-full text-xs font-bold" style={{ background: 'var(--surface)' }}>{index + 1}</span>
        {pending && <div className="absolute inset-0 grid place-items-center text-sm font-semibold" style={{ background: 'rgba(255,255,255,.75)' }}>Upscaling…</div>}
      </div>
      <div className="p-3">
        <div className="flex items-center gap-2">
          <span className={`pill ${BADGE[q].className}`}>{BADGE[q].label}</span>
          <span className="ml-auto font-mono text-xs muted">{dpi} dpi</span>
        </div>
        <p className="mt-1.5 truncate text-xs muted">{photo.width} × {photo.height} px{photo.scale && ` · upscaled ×${photo.scale}`}</p>
        <div className="mt-2 flex items-center gap-1">
          {q === 'low' && photo.width * photo.height <= 4_000_000 && (
            <button type="button" className="btn-primary !px-2.5 !py-1 !text-xs whitespace-nowrap" disabled={pending}
              onClick={() => startTransition(async () => {
                setFailed(null);
                const result = await upscalePhoto({ handle: photo.handle, filename: photo.filename, scale: photo.scale });
                if (result.ok) replace(photo.handle, result.photo); else setFailed(result.error);
              })}>
              <Wand2 className="size-3.5" aria-hidden /> {photo.scale ? 'Upscale again' : 'Upscale'}
            </button>
          )}
          {failed && <span className="text-xs" style={{ color: 'var(--danger)' }}>{failed}</span>}
          <span className="ml-auto flex">
            <button type="button" className="btn-ghost" aria-label="Move earlier" disabled={index === 0} onClick={() => move(photo.handle, -1)}><ArrowLeft className="size-3.5" /></button>
            <button type="button" className="btn-ghost" aria-label="Move later" disabled={index === count - 1} onClick={() => move(photo.handle, 1)}><ArrowRight className="size-3.5" /></button>
            <button type="button" className="btn-ghost" aria-label="Remove photo" onClick={() => remove(photo.handle)}><Trash2 className="size-3.5" /></button>
          </span>
        </div>
      </div>
    </li>
  );
}

/** The whole product on one page: photos, print checks, layout, preview and the PDF. */
export function BookBuilder() {
  const { photos, size, perPage, finished, add, setSize, setPerPage, setFinished, clear } = useBook();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [making, startMaking] = useTransition();

  // The draft comes from localStorage, which the server render can't see: wait for it to load.
  const ready = useSyncExternalStore(
    (onChange) => useBook.persist.onFinishHydration(onChange),
    () => useBook.persist.hasHydrated(),
    () => false,
  );

  async function addPhotos() {
    setError(null);
    setBusy('Uploading…');
    try {
      const picked = await pickPhotos(24 - photos.length);
      if (picked.length) {
        setBusy('Measuring…');
        add(await measurePhotos(picked));
      }
    } catch {
      setError('That upload failed.');
    } finally {
      setBusy(null);
    }
  }

  async function samples() {
    setError(null);
    setBusy('Adding samples…');
    try {
      add(await addSamplePhotos());
    } finally {
      setBusy(null);
    }
  }

  const pages = chunk(photos, perPage);
  const lows = photos.filter((p) => quality(printDpi(p.width, p.height, size, perPage)) === 'low').length;

  if (!hasFilestackKey()) return <div className="card p-6 text-sm">Set NEXT_PUBLIC_FILESTACK_API_KEY to build a book.</div>;
  if (!ready) return <div className="card h-64 animate-pulse" />;

  return (
    <div className="grid gap-8">
      <section className="card grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="size">Book size</label>
            <select id="size" className="input" value={size} onChange={(e) => setSize(e.target.value as BookSize)}>
              {(Object.keys(SIZES) as BookSize[]).map((k) => <option key={k} value={k}>{SIZES[k].label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="per-page">Photos per page</label>
            <select id="per-page" className="input" value={perPage} onChange={(e) => setPerPage(Number(e.target.value) as PerPage)}>
              {PER_PAGE.map((n) => <option key={n} value={n}>{n === 1 ? 'One, full page' : `${n}, as a collage`}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={samples} disabled={!!busy || photos.length >= 24}><Sparkles className="size-4" aria-hidden /> Sample photos</button>
          <button type="button" className="btn-primary" onClick={addPhotos} disabled={!!busy || photos.length >= 24}><ImagePlus className="size-4" aria-hidden /> {busy ?? 'Add photos'}</button>
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="font-display text-2xl">Your photos</h2>
          <span className="text-sm muted">{photos.length} of 24 · checked against {PRINT_DPI} dpi, warned below {WARN_DPI}</span>
          {photos.length > 0 && <button type="button" className="btn-ghost ml-auto !text-xs" onClick={clear}>Start again</button>}
        </div>
        {lows > 0 && (
          <p className="mt-3 rounded-xl px-3 py-2 text-sm pill-bad">
            {lows} photo{lows === 1 ? ' is' : 's are'} too small for {perPage === 1 ? 'a full page' : 'this layout'} and will print soft. Upscale {lows === 1 ? 'it' : 'them'}, or put more photos on each page.
          </p>
        )}
        {photos.length === 0 ? (
          <div className="card mt-3 p-10 text-center">
            <BookOpen className="mx-auto size-8 muted" aria-hidden />
            <p className="mt-2 font-semibold">Add the photos for your book.</p>
            <p className="mt-1 text-sm muted">Or try the sample photos: one of them is deliberately too small, so you can see the warning and the fix.</p>
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {photos.map((p, i) => <PhotoCard key={p.handle} photo={p} index={i} count={photos.length} />)}
          </ul>
        )}
      </section>

      {photos.length > 0 && (
        <section>
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="font-display text-2xl">Pages</h2>
            <span className="text-sm muted">{pages.length} page{pages.length === 1 ? '' : 's'} · {SIZES[size].label} · each preview is rendered by Filestack</span>
          </div>
          <ol className="mt-3 flex gap-4 overflow-x-auto pb-3">
            {pages.map((group, i) => (
              <li key={group.map((g) => g.handle).join()} className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- Filestack CDN render */}
                <img src={pagePreviewUrl(group.map((g) => g.handle), size)} alt={`Page ${i + 1}`} className="h-56 w-auto rounded-md shadow-md" style={{ background: 'var(--surface)' }} />
                <p className="mt-1.5 text-center text-xs muted">Page {i + 1}</p>
              </li>
            ))}
          </ol>

          <div className="card mt-4 flex flex-wrap items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{finished ? 'Your print file is ready.' : 'Make the print file'}</p>
              <p className="text-sm muted">
                {finished
                  ? `${finished.pages} pages at ${PRINT_DPI} dpi, built in ${(finished.ms / 1000).toFixed(1)} s.`
                  : 'Each page is rendered at full print size and stored, then joined into one PDF with pdfcreate.'}
              </p>
            </div>
            {finished ? (
              <a href={downloadUrl(finished.pdf)} className="btn-primary"><Download className="size-4" aria-hidden /> Download PDF</a>
            ) : (
              <button type="button" className="btn-primary" disabled={making || pages.length < 2}
                onClick={() => startMaking(async () => {
                  setError(null);
                  const result = await makeBook({ handles: photos.map((p) => p.handle), size, perPage });
                  if (result.ok) setFinished(result.book); else setError(result.error);
                })}>
                <BookOpen className="size-4" aria-hidden /> {making ? 'Building the PDF…' : 'Make the print PDF'}
              </button>
            )}
          </div>
        </section>
      )}
      {error && <p className="text-sm font-semibold" style={{ color: 'var(--danger)' }} role="alert">{error}</p>}
    </div>
  );
}
