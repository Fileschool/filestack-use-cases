'use client';

import { useTransition } from 'react';

import { setStatus } from '@/lib/actions/intake';
import type { IntakeStatus } from '@/interfaces/intake.interface';

const OPTIONS: { value: IntakeStatus; label: string }[] = [
  { value: 'waiting', label: 'Waiting' },
  { value: 'checked_in', label: 'Checked in' },
  { value: 'needs_card', label: 'Ask for a new card photo' },
];

export function StatusButtons({ id, status }: { id: string; status: IntakeStatus }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Check-in status">
      {OPTIONS.map((o) => (
        <button key={o.value} type="button" disabled={pending} aria-pressed={status === o.value}
          className={status === o.value ? 'btn-primary !py-1.5 !text-xs' : 'btn-secondary !py-1.5 !text-xs'}
          onClick={() => startTransition(async () => void (await setStatus(id, o.value)))}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
