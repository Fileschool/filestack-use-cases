'use client';

import { useState, useTransition } from 'react';
import { RotateCcw, Send } from 'lucide-react';

import { TaskChip } from '@/components/ui/TaskChip';
import { markPublished, resetStudio, saveProofOverlay, saveReleaseCopy } from '@/lib/actions/studio';
import { BRAND } from '@/lib/copy';
import { blurFacesUrl, hasFilestackKey } from '@/lib/filestack';
import { drawProofOverlay } from '@/lib/proof';
import { missingCopies } from '@/lib/release';
import { storeProcessedUrl, uploadImageBlob } from '@/services/filestack.service';
import { useStudioStore } from '@/store/studioStore';
import type { IStudioData } from '@/interfaces/shoot.interface';

/**
 * Publishing makes the files the galleries point at: the PROOF overlay once,
 * then one stored, blurred copy for every combination of hidden faces a viewer
 * needs. Galleries only ever deliver those copies or untouched originals.
 */
export function PublishBar({ data }: { data: IStudioData }) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetting, startReset] = useTransition();
  const select = useStudioStore((s) => s.select);

  const { shoot, photos, families, copies } = data;
  const missing = missingCopies(photos, families, copies);
  const unreviewed = photos.filter((p) => p.faces === null).length;
  const unassigned = photos.reduce(
    (n, p) => n + (p.faces ?? []).filter((f) => !(f.index in p.faceFamilies)).length,
    0,
  );

  async function publish() {
    setBusy(true);
    setError(null);
    try {
      if (!shoot.proofHandle) {
        setStatus('Uploading the PROOF mark…');
        const handle = await uploadImageBlob(await drawProofOverlay(BRAND.name), 'shutterline-proof.png');
        await saveProofOverlay(handle);
      }
      for (const [i, item] of missing.entries()) {
        setStatus(`Storing release copy ${i + 1} of ${missing.length} (${item.photo.filename})…`);
        const handle = await storeProcessedUrl(blurFacesUrl(item.photo.source, item.faces));
        await saveReleaseCopy(item.photo.id, item.key, handle);
      }
      await markPublished();
      setStatus('Published. Galleries are up to date.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Publishing failed. Please try again.');
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
      <div className="min-w-0">
        <p className="eyebrow">{shoot.venue}</p>
        <h1 className="font-display mt-1 text-2xl">{shoot.title}</h1>
        <p className="mt-1 text-xs" style={{ color: 'var(--brand-500)' }}>
          Shot {shoot.shotOn} by {shoot.photographer} · {photos.length} photos ·{' '}
          {shoot.publishedAt ? `published ${shoot.publishedAt.slice(0, 16)} UTC` : 'not published yet'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <TaskChip task={`${unreviewed} not reviewed`} state={unreviewed > 0 ? 'error' : 'done'} />
        <TaskChip task={`${unassigned} faces unassigned`} state={unassigned > 0 ? 'running' : 'done'} />
        <TaskChip task={`${missing.length} release copies to make`} state={missing.length > 0 ? 'running' : 'done'} />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          className="btn-ghost"
          disabled={busy || resetting}
          onClick={() => startReset(async () => { select(null); await resetStudio(); setStatus(null); })}
        >
          <RotateCcw className="size-4" aria-hidden /> {resetting ? 'Resetting…' : 'Reset demo'}
        </button>
        <button type="button" className="btn-primary" onClick={publish} disabled={busy || !hasFilestackKey()}>
          <Send className="size-4" aria-hidden /> {busy ? 'Publishing…' : 'Publish galleries'}
        </button>
      </div>

      {(status || error) && (
        <p className="w-full text-sm" role="status" style={{ color: error ? 'var(--accent)' : 'var(--brand-600)' }}>
          {error ?? status}
        </p>
      )}
    </section>
  );
}
