'use client';

import { useState, useTransition } from 'react';
import { ScanFace } from 'lucide-react';

import { DeliveryPicker } from '@/components/features/DeliveryPicker';
import { FaceList } from '@/components/features/FaceList';
import { FaceOverlay } from '@/components/features/FaceOverlay';
import { TaskChip } from '@/components/ui/TaskChip';
import { detectFaces } from '@/lib/actions/studio';
import { blurFacesUrl, hasFilestackKey, workUrl } from '@/lib/filestack';
import { hiddenFaces } from '@/lib/release';
import type { IFamily, IPhoto } from '@/interfaces/shoot.interface';

type View = 'original' | 'sheet';

/** One photo: find the faces, say whose they are, and check what the public copy hides. */
export function FaceReview({ photo, families }: { photo: IPhoto; families: IFamily[] }) {
  const [view, setView] = useState<View>('original');
  const [error, setError] = useState<string | null>(null);
  const [detecting, startDetect] = useTransition();

  const hidden = hiddenFaces(photo, families, null);
  const src = view === 'sheet' ? blurFacesUrl(photo.source, hidden) : workUrl(photo.source);
  const task =
    view === 'sheet' && hidden.length > 0
      ? `blur_faces=faces:[${hidden.join(',')}],type:oval`
      : photo.faces === null
        ? 'detect_faces=export:true'
        : `detect_faces → ${photo.faces.length} faces`;

  function runDetect() {
    setError(null);
    startDetect(async () => {
      const result = await detectFaces(photo.id);
      if (result.error) setError(result.error);
    });
  }

  return (
    <section className="card overflow-hidden" aria-label={`Review ${photo.filename}`}>
      <div className="flex flex-wrap items-center gap-3 border-b p-4" style={{ borderColor: 'var(--brand-200)' }}>
        <div className="min-w-0">
          <p className="label">Face review</p>
          <h2 className="truncate font-semibold">{photo.filename}</h2>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border p-0.5 text-xs font-semibold" style={{ borderColor: 'var(--brand-300)' }} role="group" aria-label="Preview">
            {(['original', 'sheet'] as View[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className="rounded-full px-3 py-1.5"
                style={view === v ? { background: 'var(--ink)', color: 'var(--paper)' } : { color: 'var(--brand-600)' }}
              >
                {v === 'original' ? 'Original' : 'Public copy'}
              </button>
            ))}
          </div>
          <button type="button" className="btn-primary" onClick={runDetect} disabled={detecting || !hasFilestackKey()}>
            <ScanFace className="size-4" aria-hidden />
            {detecting ? 'Finding faces…' : photo.faces === null ? 'Find faces' : 'Find again'}
          </button>
        </div>
      </div>

      <FaceOverlay src={src} faces={view === 'original' ? photo.faces ?? [] : []} photo={photo} families={families} />

      <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3" style={{ borderColor: 'var(--brand-200)' }}>
        <TaskChip task={task} state={detecting ? 'running' : photo.faces === null ? 'idle' : 'done'} />
        {view === 'sheet' && hidden.length === 0 && (
          <span className="text-xs" style={{ color: 'var(--brand-500)' }}>Nobody in this photo needs hiding.</span>
        )}
        {error && <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>{error}</span>}
      </div>

      {photo.faces !== null && (
        <div className="grid gap-6 border-t p-4 md:grid-cols-[minmax(0,1fr)_14rem]" style={{ borderColor: 'var(--brand-200)' }}>
          <FaceList photo={photo} families={families} />
          <DeliveryPicker photo={photo} families={families} />
        </div>
      )}
    </section>
  );
}
