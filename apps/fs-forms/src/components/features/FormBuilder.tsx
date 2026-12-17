'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Paperclip, Plus, Trash2, X } from 'lucide-react';

import { createForm } from '@/lib/actions/forms';
import { ACCEPT, FIELD_TYPES, LIMITS } from '@/lib/fields';
import { useBuilder } from '@/store/builderStore';
import type { FileAccept, IField } from '@/interfaces/form.interface';

function FieldEditor({ field, index, count }: { field: IField; index: number; count: number }) {
  const { updateField, removeField, moveField } = useBuilder();
  const options = field.options ?? [];

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_11rem]">
          <input
            className="input"
            placeholder="Question"
            aria-label={`Question ${index + 1}`}
            value={field.label}
            maxLength={LIMITS.label}
            onChange={(e) => updateField(field.id, { label: e.target.value })}
          />
          <select
            className="input"
            aria-label="Answer type"
            value={field.type}
            onChange={(e) => {
              const type = e.target.value as IField['type'];
              updateField(field.id, { type, options: type === 'select' ? (options.length >= 2 ? options : ['', '']) : undefined });
            }}
          >
            {FIELD_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
          </select>
        </div>
        <div className="flex shrink-0 items-center">
          <button type="button" className="btn-ghost" aria-label="Move up" disabled={index === 0} onClick={() => moveField(field.id, -1)}><ArrowUp className="size-4" /></button>
          <button type="button" className="btn-ghost" aria-label="Move down" disabled={index === count - 1} onClick={() => moveField(field.id, 1)}><ArrowDown className="size-4" /></button>
          <button type="button" className="btn-ghost" aria-label="Remove question" onClick={() => removeField(field.id)}><Trash2 className="size-4" /></button>
        </div>
      </div>

      {field.type === 'select' && (
        <div className="mt-3 grid gap-2 pl-1">
          {options.map((option, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-xs muted w-5 text-right">{i + 1}.</span>
              <input
                className="input"
                placeholder={`Choice ${i + 1}`}
                value={option}
                maxLength={LIMITS.option}
                onChange={(e) => updateField(field.id, { options: options.map((o, j) => (j === i ? e.target.value : o)) })}
              />
              <button type="button" className="btn-ghost" aria-label="Remove choice" disabled={options.length <= 2}
                onClick={() => updateField(field.id, { options: options.filter((_, j) => j !== i) })}>
                <X className="size-4" />
              </button>
            </div>
          ))}
          {options.length < LIMITS.options && (
            <button type="button" className="btn-ghost w-fit" onClick={() => updateField(field.id, { options: [...options, ''] })}>
              <Plus className="size-4" /> Add a choice
            </button>
          )}
        </div>
      )}

      <label className="mt-3 flex w-fit items-center gap-2 text-sm">
        <input type="checkbox" checked={field.required} onChange={(e) => updateField(field.id, { required: e.target.checked })} />
        Required
      </label>
    </div>
  );
}

/** The builder. Everything here is a draft until the server rebuilds and saves it. */
export function FormBuilder() {
  const router = useRouter();
  const { title, description, fields, file, setTitle, setDescription, addField, setFile, reset } = useBuilder();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await createForm({ title, description, fields, file });
      if (!result.ok) return setError(result.error);
      reset();
      router.push(`/forms/${result.id}`);
    });
  }

  return (
    <div className="mt-6 grid gap-4">
      <div className="card grid gap-3 p-5" style={{ borderTop: '4px solid var(--accent)' }}>
        <input className="input font-display !text-xl" placeholder="Form title" aria-label="Form title" value={title} maxLength={LIMITS.title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="input" placeholder="What is this form for? (optional)" aria-label="Description" value={description} maxLength={LIMITS.description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      {fields.map((field, i) => <FieldEditor key={field.id} field={field} index={i} count={fields.length} />)}

      {fields.length < LIMITS.fields && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm muted">Add a question:</span>
          {FIELD_TYPES.map((t) => (
            <button key={t.type} type="button" className="btn-secondary !py-1.5 !text-xs" onClick={() => addField(t.type)}>
              <Plus className="size-3.5" aria-hidden /> {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="card p-5" style={{ borderColor: 'var(--accent)', background: 'color-mix(in srgb, var(--accent-soft) 45%, var(--surface))' }}>
        <div className="flex items-center gap-2">
          <Paperclip className="size-4" style={{ color: 'var(--accent)' }} aria-hidden />
          <h2 className="font-semibold">File input</h2>
          <span className="pill ml-auto" style={{ background: 'var(--accent)', color: '#fff' }}>On every form</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="file-label">Label</label>
            <input id="file-label" className="input" value={file.label} maxLength={LIMITS.label} onChange={(e) => setFile({ label: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="file-hint">Hint (optional)</label>
            <input id="file-hint" className="input" placeholder="e.g. A clear photo of the receipt" value={file.hint} maxLength={LIMITS.label} onChange={(e) => setFile({ hint: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="file-accept">Accepts</label>
            <select id="file-accept" className="input" value={file.accept} onChange={(e) => setFile({ accept: e.target.value as FileAccept })}>
              {(Object.keys(ACCEPT) as FileAccept[]).map((k) => <option key={k} value={k}>{ACCEPT[k].label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="file-max">Up to</label>
            <select id="file-max" className="input" value={file.maxFiles} onChange={(e) => setFile({ maxFiles: Number(e.target.value) })}>
              {Array.from({ length: LIMITS.maxFiles }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} file{n === 1 ? '' : 's'}</option>)}
            </select>
          </div>
        </div>
        <label className="mt-3 flex w-fit items-center gap-2 text-sm">
          <input type="checkbox" checked={file.required} onChange={(e) => setFile({ required: e.target.checked })} />
          Required
        </label>
      </div>

      {error && <p className="text-sm font-semibold" style={{ color: 'var(--danger)' }} role="alert">{error}</p>}
      <div className="flex justify-end">
        <button type="button" className="btn-primary" onClick={save} disabled={pending}>
          {pending ? 'Saving…' : 'Save and get the link'}
        </button>
      </div>
    </div>
  );
}
