'use client';

import { useState } from 'react';
import { Upload } from 'lucide-react';

import { fsUrl, hasFilestackKey } from '@/lib/filestack';
import { SAMPLES } from '@/lib/schema';
import { pickImage } from '@/services/filestack.service';
import { useEditorStore } from '@/store/editorStore';

/** Choose a sample or upload your own. */
export function SourceBar() {
  const source = useEditorStore((s) => s.source);
  const setSource = useEditorStore((s) => s.setSource);
  const [busy, setBusy] = useState(false);

  async function upload() {
    setBusy(true);
    try {
      const handle = await pickImage();
      if (handle) setSource(handle);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {SAMPLES.map((sample) => (
        <button
          key={sample.source}
          type="button"
          onClick={() => setSource(sample.source)}
          aria-pressed={source === sample.source}
          className="size-12 overflow-hidden rounded-xl border-2 transition"
          style={{ borderColor: source === sample.source ? 'var(--accent)' : 'transparent' }}
          title={sample.label}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Filestack thumbnail */}
          <img src={fsUrl(sample.source, ['resize=width:96,height:96,fit:crop'])} alt={sample.label} className="size-full object-cover" />
        </button>
      ))}
      <button type="button" className="btn-secondary" onClick={upload} disabled={busy || !hasFilestackKey()}>
        <Upload className="size-4" aria-hidden /> {busy ? 'Opening…' : 'Upload your own'}
      </button>
      {!hasFilestackKey() && (
        <span className="text-xs" style={{ color: 'var(--brand-500)' }}>Set NEXT_PUBLIC_FILESTACK_API_KEY to transform images.</span>
      )}
    </div>
  );
}
