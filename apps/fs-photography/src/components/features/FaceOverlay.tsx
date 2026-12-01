'use client';

import { useState } from 'react';

import type { IFaceBox } from '@/interfaces/filestack.interface';
import type { IFamily, IPhoto } from '@/interfaces/shoot.interface';

/**
 * The photo at working size with the detect_faces boxes drawn over it. The
 * boxes are in pixels of that image, so they're placed as percentages of its
 * natural size and stay put at any display width.
 */
export function FaceOverlay({
  src,
  faces,
  photo,
  families,
}: {
  src: string;
  faces: IFaceBox[];
  photo: IPhoto;
  families: IFamily[];
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loading = loadedSrc !== src;

  return (
    <div className="relative flex justify-center" style={{ background: '#0d0b08' }}>
      <div className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element -- Filestack serves and sizes this image */}
      <img
        src={src}
        alt={photo.filename}
        className="block max-h-[34rem] w-auto max-w-full transition-opacity"
        style={{ opacity: loading ? 0.35 : 1 }}
        onLoad={(e) => {
          setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight });
          setLoadedSrc(src);
        }}
        onError={() => setLoadedSrc(src)}
      />
      {size && faces.length > 0 && (
        <div className="pointer-events-none absolute inset-0">
          {faces.map((face) => {
            const family = families.find((f) => f.id === photo.faceFamilies[face.index]);
            const color = !family ? 'var(--amber)' : family.consent ? 'var(--ok)' : 'var(--accent)';
            return (
              <div
                key={face.index}
                className="absolute rounded-md border-2"
                style={{
                  left: `${(face.x / size.w) * 100}%`,
                  top: `${(face.y / size.h) * 100}%`,
                  width: `${(face.width / size.w) * 100}%`,
                  height: `${(face.height / size.h) * 100}%`,
                  borderColor: color,
                }}
              >
                <span className="absolute -top-6 left-0 rounded px-1.5 py-0.5 text-[11px] font-bold text-white" style={{ background: color }}>
                  {face.index}
                </span>
              </div>
            );
          })}
        </div>
      )}
      </div>
      {loading && (
        <p className="absolute inset-x-0 top-4 text-center text-xs font-semibold text-white/80" role="status">
          Filestack is processing…
        </p>
      )}
    </div>
  );
}
