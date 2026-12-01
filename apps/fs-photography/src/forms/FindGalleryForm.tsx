'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

/** A parent types the code from the card their child brought home. */
export function FindGalleryForm() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        const clean = code.trim().toUpperCase();
        if (!/^[A-Z]{3}-\d{4}$/.test(clean)) {
          setError('Gallery codes look like OKA-2741.');
          return;
        }
        router.push(`/gallery/${clean}`);
      }}
    >
      <label htmlFor="gallery-code" className="sr-only">Gallery code</label>
      <input
        id="gallery-code"
        className="input sm:max-w-56"
        placeholder="OKA-2741"
        autoComplete="off"
        value={code}
        onChange={(e) => { setCode(e.target.value); setError(null); }}
        aria-invalid={error !== null}
        aria-describedby={error ? 'gallery-code-error' : undefined}
      />
      <button type="submit" className="btn-primary">
        Open gallery <ArrowRight className="size-4" aria-hidden />
      </button>
      {error && <p id="gallery-code-error" className="text-xs font-semibold sm:self-center" style={{ color: 'var(--accent)' }}>{error}</p>}
    </form>
  );
}
