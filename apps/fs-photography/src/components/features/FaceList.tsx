'use client';

import { useTransition } from 'react';

import { assignFace } from '@/lib/actions/studio';
import { headshotUrl } from '@/lib/filestack';
import type { IFamily, IPhoto } from '@/interfaces/shoot.interface';

/**
 * One row per detected face: the crop_faces headshot, and whose child it is.
 * Filestack finds faces but doesn't know who anyone is, so this is the
 * photographer's call, made against the consent list.
 */
export function FaceList({ photo, families }: { photo: IPhoto; families: IFamily[] }) {
  const [pending, start] = useTransition();
  const faces = photo.faces ?? [];

  if (faces.length === 0) {
    return (
      <p className="text-sm" style={{ color: 'var(--brand-500)' }}>
        No faces found. This photo can be delivered as it is.
      </p>
    );
  }

  return (
    <div>
      <p className="label">Faces · whose child is this?</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2" aria-busy={pending}>
        {faces.map((face) => {
          const familyId = photo.faceFamilies[face.index] ?? '';
          const family = families.find((f) => f.id === familyId);
          return (
            <li key={face.index} className="flex gap-3 rounded-xl border p-2" style={{ borderColor: 'var(--brand-200)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- crop_faces output from Filestack */}
              <img
                src={headshotUrl(photo.source, face.index, 120, 150)}
                alt={`Face ${face.index}`}
                className="h-[75px] w-[60px] shrink-0 rounded-lg object-cover"
                style={{ background: 'var(--brand-100)' }}
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <label htmlFor={`face-${photo.id}-${face.index}`} className="text-xs font-semibold">
                  Face {face.index}
                </label>
                <select
                  id={`face-${photo.id}-${face.index}`}
                  className="input mt-1 !py-1.5 text-xs"
                  value={familyId}
                  disabled={pending}
                  onChange={(e) => start(async () => { await assignFace(photo.id, face.index, e.target.value || null); })}
                >
                  <option value="">Not a pupil / unknown</option>
                  {families.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}{f.consent ? '' : ' (no consent)'}
                    </option>
                  ))}
                </select>
                {family && !family.consent && (
                  <p className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                    Blurred for everyone except {family.name.replace(/^The /, 'the ')}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
