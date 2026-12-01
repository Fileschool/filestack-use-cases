'use client';

import { useState, useTransition } from 'react';
import { Check, Copy, Save } from 'lucide-react';

import { saveCopy } from '@/lib/actions/save';
import { hasFilestackKey } from '@/lib/filestack';
import type { ISettings } from '@/interfaces/edit.interface';

/** The URL, one chip per task, plus copy and save. */
export function UrlBar({ url, tasks, source, settings }: { url: string; tasks: string[]; source: string; settings: ISettings }) {
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function save() {
    setMessage(null);
    start(async () => {
      const result = await saveCopy(source, settings);
      setMessage(result.ok ? `Saved as a new file: ${result.copy.handle}` : result.error);
    });
  }

  return (
    <div className="card p-4">
      <p className="label">The URL, task by task</p>
      <ol className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
        <li style={{ color: 'var(--brand-500)' }}>cdn.filestackcontent.com</li>
        {tasks.map((task, i) => (
          <li key={`${task}-${i}`} className="flex items-center gap-1.5">
            <span style={{ color: 'var(--brand-400)' }}>/</span>
            <span className="rounded-md px-1.5 py-0.5" style={{ background: 'color-mix(in srgb, var(--accent) 12%, transparent)', color: 'var(--accent)' }}>{task}</span>
          </li>
        ))}
        <li style={{ color: 'var(--brand-400)' }}>/</li>
        <li style={{ color: 'var(--brand-500)' }}>{source.length > 24 ? 'image' : source}</li>
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={copy} disabled={!hasFilestackKey()}>
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? 'Copied' : 'Copy URL'}
        </button>
        <button type="button" className="btn-primary" onClick={save} disabled={pending || !hasFilestackKey()}>
          <Save className="size-4" aria-hidden /> {pending ? 'Saving…' : 'Save a copy'}
        </button>
      </div>
      {message && <p className="mt-2 text-xs" role="status" style={{ color: 'var(--brand-600)' }}>{message}</p>}
    </div>
  );
}
