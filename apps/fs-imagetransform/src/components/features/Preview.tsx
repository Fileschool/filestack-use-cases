'use client';

import { useState } from 'react';

import { fsUrl } from '@/lib/filestack';

/**
 * Shows the transformed image. Press and hold to see the original at the same
 * width. The old image stays up until the new one has loaded, so dragging a
 * slider never flashes an empty frame.
 */
export function Preview({ source, url }: { source: string; url: string }) {
  const [shown, setShown] = useState(url);
  const [failed, setFailed] = useState<string | null>(null);
  const [comparing, setComparing] = useState(false);
  const loading = shown !== url && failed !== url;

  return (
    <div className="checker relative grid min-h-[20rem] place-items-center overflow-hidden rounded-3xl p-4">
      {/* Loads off screen, then takes over. */}
      {url !== shown && (
        // eslint-disable-next-line @next/next/no-img-element -- preloading a Filestack URL
        <img src={url} alt="" className="hidden" onLoad={() => { setShown(url); setFailed(null); }} onError={() => setFailed(url)} />
      )}
      {shown && (
        // eslint-disable-next-line @next/next/no-img-element -- Filestack transformation URL
        <img
          src={comparing ? fsUrl(source, ['resize=width:1200,fit:max']) : shown}
          alt={comparing ? 'The original image' : 'The transformed image'}
          className="max-h-[52vh] max-w-full object-contain shadow-xl"
        />
      )}
      <button
        type="button"
        className="chip absolute bottom-3 left-3"
        onPointerDown={() => setComparing(true)}
        onPointerUp={() => setComparing(false)}
        onPointerLeave={() => setComparing(false)}
        onKeyDown={(e) => e.key === ' ' && setComparing(true)}
        onKeyUp={() => setComparing(false)}
      >
        {comparing ? 'Original' : 'Hold to compare'}
      </button>
      {loading && <span className="chip absolute right-3 bottom-3">Transforming…</span>}
      {failed === url && (
        <span className="chip absolute right-3 bottom-3" style={{ color: 'var(--accent)' }}>Filestack couldn’t render this one</span>
      )}
    </div>
  );
}
