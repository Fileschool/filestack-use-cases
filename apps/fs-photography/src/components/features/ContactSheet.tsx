'use client';

import { useState } from 'react';

import { contactSheetUrl } from '@/lib/filestack';
import { deliverable } from '@/lib/release';
import type { IStudioData } from '@/interfaces/shoot.interface';

/**
 * The public contact sheet: every cleared photo in one collage, with the
 * no-consent children blurred and the PROOF mark across it. It is built from
 * the same files a viewer would get, so it can't show more than they can.
 */
export function ContactSheet({ data }: { data: IStudioData }) {
  const [loaded, setLoaded] = useState<string | null>(null);
  const items = data.photos
    .map((photo) => deliverable(photo, data.families, data.copies, null))
    .filter((item): item is string => item !== null)
    .slice(0, 12);
  const url = contactSheetUrl(items, data.shoot.proofHandle);
  const left = data.photos.length - items.length;

  return (
    <section className="card p-4" aria-label="Contact sheet">
      <p className="label">Contact sheet · collage</p>
      {items.length === 0 ? (
        <p className="mt-3 text-sm" style={{ color: 'var(--brand-500)' }}>
          Nothing is cleared yet. Review faces and publish to build the sheet.
        </p>
      ) : (
        <>
          <a href={url} target="_blank" rel="noreferrer" className="mt-3 block overflow-hidden rounded-lg" style={{ background: 'var(--brand-100)' }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Filestack collage output */}
            <img
              src={url}
              alt={`Contact sheet of ${items.length} photos`}
              className={`aspect-[4/3] w-full object-cover ${loaded === url ? '' : 'skeleton'}`}
              onLoad={() => setLoaded(url)}
            />
          </a>
          <p className="mt-2 text-xs" style={{ color: 'var(--brand-500)' }}>
            {items.length} photos{left > 0 ? `, ${left} still waiting for review or publishing` : ''}.
            {!data.shoot.proofHandle && ' The PROOF mark is added once you publish.'}
          </p>
        </>
      )}
    </section>
  );
}
