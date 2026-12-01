'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { X } from 'lucide-react';

import { discardUpload, sharePin } from '@/lib/actions/pins';
import { BRAND } from '@/lib/copy';
import { fsUrl } from '@/lib/filestack';
import { useBoardStore } from '@/store/boardStore';
import type { IUpload } from '@/interfaces/pin.interface';

/** Caption and name for a photo that is already uploaded but not yet posted. */
export function ComposeSheet({ upload, onClose }: { upload: IUpload; onClose: () => void }) {
  const [caption, setCaption] = useState('');
  const [author, setAuthor] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const own = useBoardStore((s) => s.own);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function cancel() {
    // Uploaded but never posted: don't leave it in storage.
    void discardUpload(upload.handle);
    onClose();
  }

  function post(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    start(async () => {
      const result = await sharePin({ handle: upload.handle, caption, author });
      if (!result.ok) return setError(result.error);
      own(result.id, result.token);
      onClose();
    });
  }

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) cancel();
      }}
      className="m-auto w-[min(92vw,28rem)] rounded-3xl p-0 backdrop:bg-black/50"
      style={{ background: 'var(--surface)', color: 'var(--ink)' }}
      aria-labelledby="compose-title"
    >
      <form onSubmit={post} className="p-5">
        <div className="flex items-center justify-between">
          <h2 id="compose-title" className="font-display text-lg">Pin it to the board</h2>
          <button type="button" onClick={cancel} disabled={pending} className="rounded-full p-1.5" aria-label="Cancel and delete the upload">
            <X className="size-4" aria-hidden />
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- Filestack resize URL */}
        <img
          src={fsUrl(upload.handle, ['rotate=deg:exif', 'resize=width:800,fit:max'])}
          alt="The photo you uploaded"
          className="mt-4 max-h-72 w-full rounded-2xl object-contain"
          style={{ background: 'var(--brand-100)' }}
        />
        <label className="mt-4 block text-xs font-semibold" htmlFor="caption">Caption</label>
        <input id="caption" className="input mt-1" maxLength={140} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="What is it?" autoFocus />
        <label className="mt-3 block text-xs font-semibold" htmlFor="author">Your name <span style={{ color: 'var(--brand-500)' }}>(optional)</span></label>
        <input id="author" className="input mt-1" maxLength={40} value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Anonymous" />
        <ul className="mt-4 space-y-1 text-xs" style={{ color: 'var(--brand-600)' }}>
          {BRAND.rules.map((rule) => <li key={rule}>· {rule}</li>)}
        </ul>
        {error && <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--accent)' }} role="alert">{error}</p>}
        <button type="submit" className="btn-primary mt-5 w-full" disabled={pending}>
          {pending ? 'Cleaning and pinning…' : 'Post for 48 hours'}
        </button>
      </form>
    </dialog>
  );
}
