'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';

import { ComposeSheet } from '@/components/features/ComposeSheet';
import { hasFilestackKey } from '@/lib/filestack';
import { pickPhoto } from '@/services/filestack.service';
import type { IUpload } from '@/interfaces/pin.interface';

/** The only control on the board: pick a photo, then caption it. */
export function ShareButton() {
  const [busy, setBusy] = useState(false);
  const [upload, setUpload] = useState<IUpload | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!hasFilestackKey()) {
    return (
      <span className="pill" style={{ background: 'var(--brand-100)', color: 'var(--brand-600)' }}>
        Set NEXT_PUBLIC_FILESTACK_API_KEY to post
      </span>
    );
  }

  async function choose() {
    setError(null);
    setBusy(true);
    try {
      setUpload(await pickPhoto());
    } catch {
      setError('That upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {error && <span className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>{error}</span>}
      <button type="button" className="btn-primary" onClick={choose} disabled={busy}>
        <Plus className="size-4" aria-hidden /> {busy ? 'Opening…' : 'Share a photo'}
      </button>
      {upload && <ComposeSheet upload={upload} onClose={() => setUpload(null)} />}
    </div>
  );
}
