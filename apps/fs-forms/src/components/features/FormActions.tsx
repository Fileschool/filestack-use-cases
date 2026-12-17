'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Trash2, Unlock } from 'lucide-react';

import { deleteForm, setFormClosed } from '@/lib/actions/forms';

/** Close or reopen the form, or delete it with its responses. */
export function FormActions({ id, closed }: { id: string; closed: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <button type="button" className="btn-secondary" disabled={pending} onClick={() => startTransition(async () => void (await setFormClosed(id, !closed)))}>
        {closed ? <Unlock className="size-4" aria-hidden /> : <Lock className="size-4" aria-hidden />} {closed ? 'Reopen' : 'Stop responses'}
      </button>
      <button
        type="button"
        className="btn-ghost"
        disabled={pending}
        aria-label="Delete form"
        onClick={() => {
          if (!window.confirm('Delete this form and all of its responses?')) return;
          startTransition(async () => {
            if ((await deleteForm(id)).ok) router.push('/');
          });
        }}
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  );
}
