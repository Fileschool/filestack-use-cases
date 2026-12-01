'use client';

import { useTransition } from 'react';

import { setPhotoFamilies } from '@/lib/actions/studio';
import type { IFamily, IPhoto } from '@/interfaces/shoot.interface';

/** Which families' galleries this photo goes into. */
export function DeliveryPicker({ photo, families }: { photo: IPhoto; families: IFamily[] }) {
  const [pending, start] = useTransition();
  const inPhoto = new Set(Object.values(photo.faceFamilies));

  function toggle(id: string, on: boolean) {
    const next = on ? [...photo.familyIds, id] : photo.familyIds.filter((f) => f !== id);
    start(async () => { await setPhotoFamilies(photo.id, next); });
  }

  return (
    <fieldset aria-busy={pending}>
      <legend className="label">Deliver to</legend>
      <div className="mt-3 space-y-2">
        {families.map((family) => {
          const forced = inPhoto.has(family.id);
          return (
            <label key={family.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-[var(--accent)]"
                checked={photo.familyIds.includes(family.id)}
                disabled={pending || forced}
                onChange={(e) => toggle(family.id, e.target.checked)}
              />
              <span>{family.name}</span>
              {forced && <span className="text-[11px]" style={{ color: 'var(--brand-500)' }}>(in the photo)</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
