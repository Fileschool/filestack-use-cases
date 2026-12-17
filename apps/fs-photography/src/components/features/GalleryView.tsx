import { Download, Lock } from 'lucide-react';

import { headshotUrl, proofUrl, zipUrl } from '@/lib/filestack';
import type { IGalleryData } from '@/interfaces/shoot.interface';

function slug(text: string): string {
  return text.toLowerCase().replace(/^the /, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

/**
 * What a parent sees. Proofs are watermarked on delivery; the download is the
 * same files without the mark, zipped by Filestack in one request.
 */
export function GalleryView({ data }: { data: IGalleryData }) {
  const { shoot, family, photos } = data;
  const zip = zipUrl(photos.map((p) => p.deliver), `${slug(family.name)}-${slug(shoot.title)}.zip`);
  const headshots = photos.flatMap((p) => p.ownFaces.map((face) => ({ source: p.photo.source, face, id: `${p.photo.id}-${face}` })));

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <p className="eyebrow">{shoot.title} · {shoot.venue}</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">{family.name}</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--brand-600)' }}>
            {photos.length} {photos.length === 1 ? 'photo' : 'photos'} from {shoot.shotOn}, photographed by {shoot.photographer}.
          </p>
        </div>
        {zip && photos.length > 0 && (
          <a href={zip} className="btn-primary" download>
            <Download className="size-4" aria-hidden /> Download all ({photos.length})
          </a>
        )}
      </div>

      {!family.consent && (
        <p className="mt-6 flex items-start gap-2 rounded-xl border p-3 text-sm" style={{ borderColor: 'var(--brand-200)', color: 'var(--brand-600)' }}>
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          You asked us not to publish photos of your child. They are visible here, in your gallery only, and blurred everywhere else.
        </p>
      )}

      {headshots.length > 0 && (
        <section className="mt-10" aria-label="Headshots">
          <h2 className="label">Headshots</h2>
          <ul className="mt-3 flex flex-wrap gap-4">
            {headshots.map((h) => (
              <li key={h.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- crop_faces output */}
                <img src={headshotUrl(h.source, h.face, 360, 450)} alt="Headshot" className="h-56 w-44 rounded-xl object-cover" style={{ background: 'var(--brand-100)' }} loading="lazy" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10" aria-label="Proofs">
        <h2 className="label">Proofs</h2>
        {photos.length === 0 ? (
          <p className="mt-3 text-sm" style={{ color: 'var(--brand-500)' }}>
            Your photos are still being reviewed. Please check back soon.
          </p>
        ) : (
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map(({ photo, deliver }) => (
              <li key={photo.id} className="card overflow-hidden">
                <a href={proofUrl(deliver, shoot.proofHandle, 1600)} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- watermark output */}
                  <img src={proofUrl(deliver, shoot.proofHandle, 800)} alt={photo.filename} className="aspect-[4/3] w-full object-cover" style={{ background: 'var(--brand-100)' }} loading="lazy" />
                </a>
                <p className="px-3 py-2 text-xs" style={{ color: 'var(--brand-600)' }}>{photo.filename}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
