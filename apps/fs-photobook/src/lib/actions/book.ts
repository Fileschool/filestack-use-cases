'use server';

import { HANDLE, hasFilestackKey, fsUrl, pageUrl, pdfUrl } from '@/lib/filestack';
import { imageSize, renderAndStore, storeFromUrl, uploadedAt } from '@/lib/filestack.server';
import { PER_PAGE, SIZES, chunk, type BookSize, type PerPage } from '@/lib/book';
import type { IFinishedBook, IPhoto } from '@/interfaces/book.interface';

const MAX_PHOTOS = 24;
/** A handle older than this was uploaded by someone else; this app only works on fresh uploads and its own copies. */
const FRESH_MS = 2 * 60 * 60 * 1000;

async function isFresh(handle: string): Promise<boolean> {
  if (!HANDLE.test(handle)) return false;
  const at = await uploadedAt(handle);
  return at !== null && Date.now() - at < FRESH_MS;
}

/** Measures freshly uploaded photos with imagesize. Anything that isn't a fresh image is dropped. */
export async function measurePhotos(files: { handle: string; filename: string }[]): Promise<IPhoto[]> {
  if (!hasFilestackKey()) return [];
  const measured = await Promise.all(
    (Array.isArray(files) ? files : []).slice(0, MAX_PHOTOS).map(async (f) => {
      if (!(await isFresh(String(f.handle)))) return null;
      const size = await imageSize(f.handle);
      return size ? { handle: f.handle, filename: String(f.filename ?? 'photo').slice(0, 120), ...size } : null;
    }),
  );
  return measured.filter((p): p is IPhoto => p !== null);
}

/** Sample photos from Unsplash, copied into Filestack. The last one is deliberately small. */
const SAMPLES: [string, string, number][] = [
  ['1501785888041-af3ef285b470', 'lake.jpg', 3000],
  ['1507525428034-b723cf961d3e', 'beach.jpg', 3000],
  ['1470071459604-3b5ec3a7fe05', 'hills.jpg', 3000],
  ['1509042239860-f550ce710b93', 'coffee.jpg', 2400],
  ['1518791841217-8f162f1e1131', 'cat.jpg', 2400],
  ['1447752875215-b2761acb3c5d', 'bridge-small.jpg', 640],
];

export async function addSamplePhotos(): Promise<IPhoto[]> {
  if (!hasFilestackKey()) return [];
  const stored = await Promise.all(
    SAMPLES.map(async ([id, filename, width]) => {
      const handle = await storeFromUrl(`https://images.unsplash.com/photo-${id}?w=${width}&q=85&fm=jpg`);
      return handle ? { handle, filename } : null;
    }),
  );
  return measurePhotos(stored.filter((s): s is { handle: string; filename: string } => s !== null));
}

/** upscale refuses larger inputs: "Maximum allowed size for upscale task is 4000000 pixels". */
const UPSCALE_MAX_PIXELS = 4_000_000;

export type UpscaleResult = { ok: true; photo: IPhoto } | { ok: false; error: string };

/**
 * Doubles a photo's resolution with the upscale task and stores the result as
 * a new file. The original stays as it was.
 */
export async function upscalePhoto(photo: { handle: string; filename: string; scale?: number }): Promise<UpscaleResult> {
  if (!(await isFresh(String(photo?.handle)))) return { ok: false, error: 'This photo has expired. Add it again.' };
  const before = await imageSize(photo.handle);
  if (!before) return { ok: false, error: 'Could not measure the photo.' };
  if (before.width * before.height > UPSCALE_MAX_PIXELS) return { ok: false, error: 'Too large to upscale (4 MP limit).' };

  const handle = await renderAndStore(fsUrl(photo.handle, ['rotate=deg:exif', 'upscale']));
  if (!handle) return { ok: false, error: 'Filestack could not upscale it.' };
  const size = await imageSize(handle);
  return size ? { ok: true, photo: { handle, filename: photo.filename, upscaledFrom: photo.handle, scale: (Number(photo.scale) || 1) * 2, ...size } } : { ok: false, error: 'Could not measure the result.' };
}

export type MakeResult = { ok: true; book: IFinishedBook } | { ok: false; error: string };

/**
 * Builds the print file. Each page is rendered by the CDN and stored as an
 * image of its own, then pdfcreate joins the stored pages into one PDF, which
 * is stored too so the download link keeps working.
 */
export async function makeBook(input: { handles: string[]; size: BookSize; perPage: PerPage }): Promise<MakeResult> {
  if (!hasFilestackKey()) return { ok: false, error: 'Set NEXT_PUBLIC_FILESTACK_API_KEY to make a book.' };
  const size: BookSize = input?.size in SIZES ? input.size : 'square';
  const perPage: PerPage = PER_PAGE.includes(input?.perPage) ? input.perPage : 1;
  const handles = [...new Set(Array.isArray(input?.handles) ? input.handles.map(String) : [])].slice(0, MAX_PHOTOS);
  if (Math.ceil(handles.length / perPage) < 2) return { ok: false, error: 'A book needs at least two pages. Add photos or put fewer on each page.' };

  const fresh = await Promise.all(handles.map(isFresh));
  if (fresh.includes(false)) return { ok: false, error: 'Some photos have expired. Add them again.' };

  const started = Date.now();
  const pages = await Promise.all(chunk(handles, perPage).map((group) => renderAndStore(pageUrl(group, size))));
  if (pages.includes(null)) return { ok: false, error: 'Filestack could not render one of the pages.' };

  const pageHandles = pages as string[];
  // pdfcreate needs at least two sources, which the two-page minimum above guarantees.
  const pdf = await renderAndStore(pdfUrl(pageHandles), 'foliobound-book.pdf');
  if (!pdf) return { ok: false, error: 'Filestack could not build the PDF.' };

  return { ok: true, book: { pdf, pages: pageHandles.length, ms: Date.now() - started } };
}
