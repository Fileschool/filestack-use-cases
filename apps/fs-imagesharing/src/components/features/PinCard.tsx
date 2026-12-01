'use client';

import { useState } from 'react';
import { Clock } from 'lucide-react';

import { pinSrcSet, pinUrl } from '@/lib/filestack';
import { left } from '@/lib/time';
import type { IPin } from '@/interfaces/pin.interface';

/** One tile. width/height come from imagesize, so the column never jumps when it loads. */
export function PinCard({ pin, now, mine, onOpen }: { pin: IPin; now: number; mine: boolean; onOpen: () => void }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <article className="pin-in">
      <button
        type="button"
        onClick={onOpen}
        className="group relative block w-full overflow-hidden rounded-2xl text-left"
        aria-label={`Open “${pin.caption || 'Untitled'}”`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Filestack serves every size */}
        <img
          src={pinUrl(pin.source, 480)}
          srcSet={pinSrcSet(pin.source)}
          sizes="(min-width: 1100px) 25vw, (min-width: 640px) 33vw, 50vw"
          width={pin.width ?? undefined}
          height={pin.height ?? undefined}
          alt={pin.caption || 'A photo on the board'}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={`h-auto w-full transition duration-500 group-hover:scale-[1.03] ${loaded ? 'opacity-100' : 'skeleton opacity-90'}`}
          style={pin.width && pin.height ? { aspectRatio: `${pin.width} / ${pin.height}` } : undefined}
        />
        {pin.expiresAt && (
          <span className="pill absolute top-2 left-2 bg-black/60 text-white backdrop-blur">
            <Clock className="size-3" aria-hidden /> {left(pin.expiresAt, now)}
          </span>
        )}
        {mine && <span className="pill absolute top-2 right-2" style={{ background: 'var(--accent)', color: '#fff' }}>Yours</span>}
      </button>
      {(pin.caption || pin.author) && (
        <div className="px-1 pt-2">
          {pin.caption && <p className="text-sm leading-snug font-semibold">{pin.caption}</p>}
          <p className="mt-0.5 text-xs" style={{ color: 'var(--brand-500)' }}>
            {pin.author || 'Anonymous'}
            {pin.kind === 'sample' && ' · sample'}
          </p>
        </div>
      )}
    </article>
  );
}
