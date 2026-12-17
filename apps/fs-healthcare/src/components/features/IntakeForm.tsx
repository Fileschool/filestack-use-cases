'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, CheckCircle2, CreditCard, IdCard, Sparkles, X } from 'lucide-react';

import { submitIntake } from '@/lib/actions/intake';
import { hasFilestackKey, thumbUrl } from '@/lib/filestack';
import { pickPhotos, uploadSample } from '@/services/filestack.service';
import { REASONS, type IUpload } from '@/interfaces/intake.interface';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const MAX_PHOTOS = 3;

function Slot({
  icon: Icon, title, hint, files, max, onPick, onRemove, busy,
}: {
  icon: typeof Camera; title: string; hint: string; files: IUpload[]; max: number; onPick: () => void; onRemove: (h: string) => void; busy: boolean;
}) {
  return (
    <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--brand-200)' }}>
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Icon className="size-4.5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-xs muted">{hint}</p>
        </div>
        {files.length < max && (
          <button type="button" className="btn-secondary !py-1.5 !text-xs" onClick={onPick} disabled={busy}>
            <Camera className="size-3.5" aria-hidden /> {files.length ? 'Add' : 'Add photo'}
          </button>
        )}
      </div>
      {files.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {files.map((f) => (
            <li key={f.handle} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- Filestack CDN thumbnail */}
              <img src={thumbUrl(f.handle, 64)} alt={f.filename} className="size-16 rounded-xl object-cover" />
              <button type="button" aria-label={`Remove ${f.filename}`} onClick={() => onRemove(f.handle)}
                className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full text-white" style={{ background: 'var(--ink)' }}>
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The patient's side. Photos go to Filestack first; the check-in only carries their handles. */
export function IntakeForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [card, setCard] = useState<IUpload[]>([]);
  const [idDoc, setIdDoc] = useState<IUpload[]>([]);
  const [photos, setPhotos] = useState<IUpload[]>([]);
  const [hideFaces, setHideFaces] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function pick(setter: (f: IUpload[]) => void, current: IUpload[], max: number) {
    setError(null);
    setBusy(true);
    try {
      const added = await pickPhotos(max - current.length);
      setter([...current, ...added].slice(0, max));
    } catch {
      setError('That upload failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function useSamples() {
    setError(null);
    setBusy(true);
    try {
      const [c, i, p] = await Promise.all([
        uploadSample(`${BASE}/samples/insurance-card.png`, 'insurance-card.png'),
        uploadSample(`${BASE}/samples/photo-id.png`, 'photo-id.png'),
        uploadSample(`${BASE}/samples/clinical-neck.jpg`, 'neck.jpg'),
      ]);
      setName('Jordan Reyes');
      setDob('1988-03-14');
      setReason('Skin check');
      setNotes('Itchy patch on the side of my neck for about two weeks. It is getting bigger.');
      setCard([c]);
      setIdDoc([i]);
      setPhotos([p]);
    } catch {
      setError('Could not upload the sample files.');
    } finally {
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await submitIntake({
        name, dob, reason, notes, hideFaces,
        card: card[0]?.handle ?? '', id: idDoc[0]?.handle ?? '', photos: photos.map((p) => p.handle),
      });
      if (!result.ok) return setError(result.error);
      setDone(result.id);
      router.refresh();
    });
  }

  if (done) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="mx-auto size-10" style={{ color: 'var(--ok)' }} aria-hidden />
        <h2 className="font-display mt-3 text-2xl">You’re checked in.</h2>
        <p className="mt-1 text-sm muted">Take a seat. The front desk will call your name.</p>
        <div className="mt-5 flex justify-center gap-2">
          <a href={`${BASE}/intakes/${done}`} className="btn-primary">See it as the front desk</a>
          <button type="button" className="btn-secondary" onClick={() => window.location.reload()}>Check in someone else</button>
        </div>
      </div>
    );
  }

  if (!hasFilestackKey()) {
    return <div className="card p-6 text-sm">Set NEXT_PUBLIC_FILESTACK_API_KEY to accept check-ins.</div>;
  }

  return (
    <form className="card grid gap-4 p-5 sm:p-6" onSubmit={submit}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl">Check in</h2>
          <p className="text-sm muted">Takes about a minute on your phone.</p>
        </div>
        <button type="button" className="btn-secondary !text-xs" onClick={useSamples} disabled={busy || pending}>
          <Sparkles className="size-3.5" aria-hidden /> {busy ? 'Uploading…' : 'Use sample files'}
        </button>
      </div>
      <p className="rounded-xl px-3 py-2 text-xs pill-warn">Demo: please use the sample files, not your real card or ID. Check-ins are visible to anyone using this demo for 24 hours.</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </div>
        <div>
          <label className="label" htmlFor="dob">Date of birth</label>
          <input id="dob" type="date" className="input" value={dob} onChange={(e) => setDob(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="reason">Reason for visit</label>
          <select id="reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} required>
            <option value="">Choose…</option>
            {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="notes">Anything the doctor should know? (optional)</label>
          <textarea id="notes" className="input min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={600} />
        </div>
      </div>

      <Slot icon={CreditCard} title="Insurance card" hint="The front, flat on a table, all four corners in view." files={card} max={1}
        onPick={() => pick(setCard, card, 1)} onRemove={() => setCard([])} busy={busy} />
      <Slot icon={IdCard} title="Photo ID" hint="Driver’s licence or passport photo page." files={idDoc} max={1}
        onPick={() => pick(setIdDoc, idDoc, 1)} onRemove={() => setIdDoc([])} busy={busy} />
      <Slot icon={Camera} title="Photos of the problem (optional)" hint="A rash, a cut, a swelling. Up to three." files={photos} max={MAX_PHOTOS}
        onPick={() => pick(setPhotos, photos, MAX_PHOTOS)} onRemove={(h) => setPhotos((ps) => ps.filter((p) => p.handle !== h))} busy={busy} />

      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" className="mt-1" checked={hideFaces} onChange={(e) => setHideFaces(e.target.checked)} />
        <span><strong>Hide my face in these photos.</strong> <span className="muted">Faces are pixelated before anyone at the clinic sees them. Untick if the problem is on your face.</span></span>
      </label>

      {error && <p className="text-sm font-semibold" style={{ color: 'var(--danger)' }} role="alert">{error}</p>}
      <button type="submit" className="btn-primary" disabled={pending || busy}>{pending ? 'Checking you in…' : 'Check in'}</button>
    </form>
  );
}
