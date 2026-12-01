'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import { ExternalLink } from 'lucide-react';

import { setConsent } from '@/lib/actions/studio';
import type { IFamily, IPhoto } from '@/interfaces/shoot.interface';

/** The consent list the school sent over, and each family's gallery. */
export function FamiliesPanel({ families, photos }: { families: IFamily[]; photos: IPhoto[] }) {
  const [pending, start] = useTransition();

  return (
    <section className="card p-4" aria-label="Families" aria-busy={pending}>
      <p className="label">Families · photo consent</p>
      <ul className="mt-3 divide-y" style={{ borderColor: 'var(--brand-200)' }}>
        {families.map((family) => {
          const count = photos.filter((p) => p.familyIds.includes(family.id)).length;
          return (
            <li key={family.id} className="py-3" style={{ borderColor: 'var(--brand-200)' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{family.name}</span>
                <label className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--ok)]"
                    checked={family.consent}
                    disabled={pending}
                    onChange={(e) => start(async () => { await setConsent(family.id, e.target.checked); })}
                  />
                  Consent
                </label>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs" style={{ color: 'var(--brand-500)' }}>
                <span>
                  <span className="font-mono">{family.code}</span> · {count} photos
                </span>
                <Link href={`/gallery/${family.code}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--accent)' }}>
                  Gallery <ExternalLink className="size-3" aria-hidden />
                </Link>
              </div>
              {!family.consent && (
                <p className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                  No photo consent: blurred outside their own gallery
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
