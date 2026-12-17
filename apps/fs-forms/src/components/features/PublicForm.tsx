'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2, FileText, Paperclip, Upload, X } from 'lucide-react';

import { submitResponse } from '@/lib/actions/responses';
import { ACCEPT } from '@/lib/fields';
import { hasFilestackKey, thumbUrl } from '@/lib/filestack';
import { formatBytes } from '@/lib/utils';
import { pickFiles } from '@/services/filestack.service';
import type { IField, IForm, IUpload } from '@/interfaces/form.interface';

function Question({ field, value, onChange }: { field: IField; value: string; onChange: (v: string) => void }) {
  const id = `q_${field.id}`;
  const label = (
    <span>
      {field.label}
      {field.required && <span style={{ color: 'var(--danger)' }}> *</span>}
    </span>
  );

  if (field.type === 'checkbox') {
    return (
      <label className="card flex items-center gap-3 p-5 text-sm font-medium">
        <input type="checkbox" checked={value === 'yes'} onChange={(e) => onChange(e.target.checked ? 'yes' : '')} />
        {label}
      </label>
    );
  }

  const common = { id, className: 'input', value, required: field.required, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return (
    <div className="card p-5">
      <label className="label !text-sm !text-[var(--ink)]" htmlFor={id}>{label}</label>
      {field.type === 'long' ? (
        <textarea {...common} />
      ) : field.type === 'select' ? (
        <select {...common}>
          <option value="">Choose…</option>
          {field.options?.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input
          {...common}
          type={field.type === 'email' ? 'email' : field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
          inputMode={field.type === 'number' ? 'decimal' : undefined}
        />
      )}
    </div>
  );
}

function UploadChip({ file, onRemove }: { file: IUpload; onRemove: () => void }) {
  const thumb = thumbUrl(file.handle, file.mimetype, 48);
  return (
    <li className="flex items-center gap-3 rounded-xl border p-2 pr-3" style={{ borderColor: 'var(--brand-200)', background: 'var(--surface)' }}>
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element -- Filestack CDN thumbnail
        <img src={thumb} alt="" className="size-12 rounded-lg object-cover checker" />
      ) : (
        <span className="grid size-12 place-items-center rounded-lg" style={{ background: 'var(--brand-100)' }}><FileText className="size-5 muted" /></span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{file.filename}</span>
        <span className="block text-xs muted">{formatBytes(file.size)}</span>
      </span>
      <button type="button" className="btn-ghost" aria-label={`Remove ${file.filename}`} onClick={onRemove}><X className="size-4" /></button>
    </li>
  );
}

/** The respondent's side. Files go to Filestack first; the submit only carries their handles. */
export function PublicForm({ form }: { form: IForm }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<IUpload[]>([]);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const room = form.file.maxFiles - files.length;

  async function addFiles() {
    setError(null);
    setPicking(true);
    try {
      const added = await pickFiles(form.file, room);
      setFiles((current) => [...current, ...added].slice(0, form.file.maxFiles));
    } catch {
      setError('That upload failed. Try again.');
    } finally {
      setPicking(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await submitResponse({ slug: form.slug, answers, handles: files.map((f) => f.handle) });
      if (!result.ok) return setError(result.error);
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  if (done) {
    return (
      <div className="card mt-4 p-8 text-center">
        <CheckCircle2 className="mx-auto size-10" style={{ color: 'var(--ok)' }} aria-hidden />
        <h2 className="font-display mt-3 text-xl">Thanks, your response is in.</h2>
        <p className="mt-1 text-sm muted">
          {files.length > 0 ? `Your ${files.length === 1 ? 'file was' : `${files.length} files were`} attached.` : 'You can close this page.'}
        </p>
      </div>
    );
  }

  return (
    <form className="mt-4 grid gap-4" onSubmit={submit}>
      {form.fields.map((field) => (
        <Question key={field.id} field={field} value={answers[field.id] ?? ''} onChange={(v) => setAnswers((a) => ({ ...a, [field.id]: v }))} />
      ))}

      <div className="card p-5" style={{ borderColor: 'color-mix(in srgb, var(--accent) 45%, var(--brand-200))' }}>
        <p className="label !text-sm !text-[var(--ink)]">
          <Paperclip className="mr-1.5 inline size-4" style={{ color: 'var(--accent)' }} aria-hidden />
          {form.file.label}
          {form.file.required && <span style={{ color: 'var(--danger)' }}> *</span>}
        </p>
        <p className="text-xs muted">
          {[form.file.hint, ACCEPT[form.file.accept].label, `up to ${form.file.maxFiles} file${form.file.maxFiles === 1 ? '' : 's'}, 20 MB each`].filter(Boolean).join(' · ')}
        </p>

        {files.length > 0 && (
          <ul className="mt-3 grid gap-2">
            {files.map((file) => <UploadChip key={file.handle} file={file} onRemove={() => setFiles((fs) => fs.filter((f) => f.handle !== file.handle))} />)}
          </ul>
        )}

        {room > 0 && (
          hasFilestackKey() ? (
            <button type="button" className="btn-secondary mt-3" onClick={addFiles} disabled={picking}>
              <Upload className="size-4" aria-hidden /> {picking ? 'Opening…' : files.length ? 'Add another' : 'Choose file'}
            </button>
          ) : (
            <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--warn)' }}>Set NEXT_PUBLIC_FILESTACK_API_KEY to accept files.</p>
          )
        )}
      </div>

      {error && <p className="text-sm font-semibold" style={{ color: 'var(--danger)' }} role="alert">{error}</p>}
      <div>
        <button type="submit" className="btn-primary" disabled={pending || picking}>{pending ? 'Sending…' : 'Submit'}</button>
      </div>
    </form>
  );
}
