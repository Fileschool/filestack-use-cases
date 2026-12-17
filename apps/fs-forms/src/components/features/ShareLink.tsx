'use client';

import { useSyncExternalStore, useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const noop = () => () => {};

/** The link to send out. Built in the browser so it matches wherever the app is served from. */
export function ShareLink({ slug, closed }: { slug: string; closed: boolean }) {
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => '');
  const [copied, setCopied] = useState(false);
  const url = `${origin}${BASE}/f/${slug}`;

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="card mt-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center" style={{ background: 'color-mix(in srgb, var(--accent-soft) 50%, var(--surface))' }}>
      <Link2 className="hidden size-5 shrink-0 sm:block" style={{ color: 'var(--accent)' }} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold muted">{closed ? 'Share link (closed: people will see a “not taking responses” message)' : 'Share link'}</p>
        <p className="truncate font-mono text-sm">{origin ? url : `/f/${slug}`}</p>
      </div>
      <button type="button" className="btn-primary shrink-0" onClick={copy} disabled={!origin}>
        {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  );
}
