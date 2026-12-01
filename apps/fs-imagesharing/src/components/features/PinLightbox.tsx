'use client';

import { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';

import { removePin } from '@/lib/actions/pins';
import { pinUrl } from '@/lib/filestack';
import { ago, left } from '@/lib/time';
import { useBoardStore } from '@/store/boardStore';
import type { IPin } from '@/interfaces/pin.interface';

export function PinLightbox({ pin, now, onClose }: { pin: IPin; now: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const token = useBoardStore((s) => s.owned[pin.id]);
  const forget = useBoardStore((s) => s.forget);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function takeDown() {
    if (!token) return;
    setRemoving(true);
    const result = await removePin(pin.id, token);
    if (result.ok) {
      forget(pin.id);
      onClose();
    } else setRemoving(false);
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      className="m-auto max-h-[92vh] w-[min(94vw,64rem)] overflow-hidden rounded-3xl p-0 backdrop:bg-black/70"
      style={{ background: 'var(--surface)', color: 'var(--ink)' }}
    >
      <div className="grid md:grid-cols-[1fr_18rem]">
        <div className="grid place-items-center bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element -- Filestack resize URL */}
          <img src={pinUrl(pin.source, 1400)} alt={pin.caption || 'A photo on the board'} className="max-h-[80vh] w-auto object-contain" />
        </div>
        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-xl leading-tight">{pin.caption || 'Untitled'}</h2>
            <button type="button" onClick={onClose} className="rounded-full p-1.5" aria-label="Close">
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <p className="text-sm" style={{ color: 'var(--brand-600)' }}>
            {pin.author || 'Anonymous'} · {ago(pin.createdAt, now)}
          </p>
          <p className="text-xs" style={{ color: 'var(--brand-500)' }}>
            {pin.expiresAt
              ? `Comes down in ${left(pin.expiresAt, now).replace(' left', '')}. The file is then deleted from storage.`
              : 'A sample photo. It stays on the board.'}
          </p>
          {token && (
            <button type="button" className="btn-secondary mt-auto" onClick={takeDown} disabled={removing}>
              <Trash2 className="size-4" aria-hidden /> {removing ? 'Taking it down…' : 'Take it down now'}
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
