'use client';

import { useState } from 'react';

import { Dropzone } from '@/components/features/Dropzone';
import { addPhotos } from '@/lib/actions/studio';
import { thumbUrl } from '@/lib/filestack';
import { hiddenFaces, missingCopies } from '@/lib/release';
import { useStudioStore } from '@/store/studioStore';
import type { IFamily, IPhoto, IReleaseCopy } from '@/interfaces/shoot.interface';

function statusOf(photo: IPhoto, families: IFamily[], copies: IReleaseCopy[]) {
  if (photo.faces === null) return { text: 'Not reviewed', color: 'var(--brand-500)' };
  const unassigned = photo.faces.filter((f) => !(f.index in photo.faceFamilies)).length;
  if (unassigned > 0) return { text: `${unassigned} unassigned`, color: 'var(--amber)' };
  if (missingCopies([photo], families, copies).length > 0) return { text: 'Needs publishing', color: 'var(--amber)' };
  const blurred = hiddenFaces(photo, families, null).length;
  return { text: blurred > 0 ? `Ready · ${blurred} blurred` : 'Ready', color: 'var(--ok)' };
}

/** The whole shoot. Thumbnails are a resize URL each; nothing is generated ahead of time. */
export function PhotoGrid({ photos, families, copies }: { photos: IPhoto[]; families: IFamily[]; copies: IReleaseCopy[] }) {
  const { selectedId, select } = useStudioStore();
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="card p-4" aria-label="The shoot">
      <div className="flex items-baseline justify-between">
        <p className="label">The shoot · {photos.length} photos</p>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {photos.map((photo) => {
          const status = statusOf(photo, families, copies);
          const active = photo.id === selectedId;
          return (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => select(photo.id)}
                aria-pressed={active}
                className="block w-full overflow-hidden rounded-xl border-2 text-left transition"
                style={{ borderColor: active ? 'var(--accent)' : 'transparent', background: 'var(--brand-50)' }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- Filestack resize URL */}
                <img src={thumbUrl(photo.source, 360, 270)} alt={photo.filename} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                <span className="block px-2 py-1.5">
                  <span className="block truncate text-xs font-semibold">{photo.filename}</span>
                  <span className="block text-[11px] font-semibold" style={{ color: status.color }}>{status.text}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4">
        <Dropzone
          accept={['image/*']}
          maxFiles={20}
          label="Add photos to the shoot"
          hint="JPG or PNG, up to 20 at a time"
          onFiles={async (files) => {
            setError(null);
            const result = await addPhotos(files.map((f) => ({ handle: f.handle, filename: f.filename })));
            if (result.error) setError(result.error);
          }}
        />
        {error && <p className="mt-2 text-xs font-semibold" style={{ color: 'var(--accent)' }}>{error}</p>}
      </div>
    </section>
  );
}
