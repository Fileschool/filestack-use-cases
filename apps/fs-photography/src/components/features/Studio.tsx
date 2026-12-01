'use client';

import { useEffect } from 'react';

import { ContactSheet } from '@/components/features/ContactSheet';
import { FaceReview } from '@/components/features/FaceReview';
import { FamiliesPanel } from '@/components/features/FamiliesPanel';
import { PhotoGrid } from '@/components/features/PhotoGrid';
import { PublishBar } from '@/components/features/PublishBar';
import { useStudioStore } from '@/store/studioStore';
import type { IStudioData } from '@/interfaces/shoot.interface';

/** The photographer's screen. Data comes from the server; only the selection lives here. */
export function Studio({ data }: { data: IStudioData }) {
  const { selectedId, select } = useStudioStore();
  const selected = data.photos.find((p) => p.id === selectedId) ?? null;

  // Open the first photo on arrival, and recover if the selected one disappears after a reset.
  useEffect(() => {
    if (!selected && data.photos.length > 0) select(data.photos[0].id);
  }, [selected, data.photos, select]);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <PublishBar data={data} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          {selected ? (
            <FaceReview key={selected.id} photo={selected} families={data.families} />
          ) : (
            <div className="card grid min-h-64 place-items-center p-8 text-center text-sm" style={{ color: 'var(--brand-500)' }}>
              Upload a photo to start reviewing faces.
            </div>
          )}
          <PhotoGrid photos={data.photos} families={data.families} copies={data.copies} />
        </div>

        <aside className="space-y-6">
          <FamiliesPanel families={data.families} photos={data.photos} />
          <ContactSheet data={data} />
        </aside>
      </div>
    </div>
  );
}
