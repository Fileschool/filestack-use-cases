import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CreditCard, IdCard, ScanFace, ShieldCheck } from 'lucide-react';

import { MaskableImage } from '@/components/features/MaskableImage';
import { StatusButtons } from '@/components/features/StatusButtons';
import { Masthead } from '@/components/ui/Masthead';
import { getIntake } from '@/lib/data';
import { viewUrl } from '@/lib/filestack';
import { canReadCards } from '@/lib/filestack.server';
import { fullDate } from '@/lib/time';
import { noindex } from '@repo/seo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = noindex;

function age(dob: string): number {
  const d = new Date(dob);
  const now = new Date();
  return now.getFullYear() - d.getFullYear() - (now < new Date(now.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0);
}

export default async function IntakePage(props: PageProps<'/intakes/[id]'>) {
  const { id } = await props.params;
  const intake = await getIntake(id);
  if (!intake) notFound();

  const faceNote =
    intake.idFaces === null ? 'Face check failed' : intake.idFaces === 1 ? '1 face found' : `${intake.idFaces} faces found: check this is a photo ID`;

  return (
    <div className="min-h-screen pb-16">
      <Masthead />
      <main className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6">
        <Link href="/" className="btn-ghost -ml-2"><ArrowLeft className="size-4" aria-hidden /> Front desk</Link>

        <div className="mt-3 flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl">{intake.name}</h1>
            <p className="mt-1 text-sm muted">
              Born {intake.dob} (age {age(intake.dob)}) · {intake.reason} · checked in {fullDate(intake.createdAt)}
            </p>
          </div>
          <StatusButtons id={intake.id} status={intake.status} />
        </div>
        {intake.notes && <p className="card mt-4 p-4 text-sm leading-6"><span className="font-semibold">Patient’s note: </span>{intake.notes}</p>}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><CreditCard className="size-4" style={{ color: 'var(--accent)' }} aria-hidden /> Insurance card</h2>
            {intake.cardStatus === 'read' ? (
              <dl className="mt-3 grid grid-cols-2 gap-3 rounded-xl p-3 text-sm" style={{ background: 'var(--accent-soft)' }}>
                <div><dt className="text-xs muted">Member ID</dt><dd className="font-mono font-semibold">{intake.memberId || 'Not found'}</dd></div>
                <div><dt className="text-xs muted">Group</dt><dd className="font-mono font-semibold">{intake.groupNo || 'Not found'}</dd></div>
              </dl>
            ) : (
              <p className="mt-3 rounded-xl px-3 py-2 text-xs pill-warn">
                {canReadCards()
                  ? 'The card could not be read. Type the member ID from the image.'
                  : 'Not read: card reading uses ocr and doc_detection, which need FILESTACK_APP_SECRET to sign the request.'}
              </p>
            )}
            <div className="mt-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- Filestack CDN image */}
              <img src={viewUrl(intake.cardSource, 1000)} alt="Insurance card" className="w-full rounded-xl" />
            </div>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <IdCard className="size-4" style={{ color: 'var(--accent)' }} aria-hidden /> Photo ID
              <span className={`pill ml-auto ${intake.idFaces === 1 ? 'pill-ok' : 'pill-warn'}`}><ScanFace className="size-3" aria-hidden /> {faceNote}</span>
            </h2>
            <div className="mt-3"><MaskableImage src={viewUrl(intake.idSource, 1000)} alt="Photo ID" intakeId={intake.id} target="id" /></div>
          </section>
        </div>

        <section className="card mt-6 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4" style={{ color: 'var(--accent)' }} aria-hidden /> Photos of the problem</h2>
          {intake.photos.length === 0 ? (
            <p className="mt-2 text-sm muted">No photos were added.</p>
          ) : (
            <div className="mt-4 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {intake.photos.map((photo, i) => (
                <figure key={photo.id}>
                  <MaskableImage src={viewUrl(photo.safeSource, 900)} alt={`Clinical photo ${i + 1}`} intakeId={intake.id} target={photo.id} />
                  <figcaption className="mt-1 flex flex-wrap gap-1.5">
                    {photo.facesHidden ? (
                      <span className="pill pill-ok">{photo.faces ? `${photo.faces} face${photo.faces === 1 ? '' : 's'} pixelated` : 'No faces found'}</span>
                    ) : (
                      <span className="pill pill-warn">Patient chose not to hide faces</span>
                    )}
                    <span className="pill pill-muted">EXIF removed</span>
                    {photo.maskedRegions > 0 && <span className="pill pill-muted">{photo.maskedRegions} area{photo.maskedRegions === 1 ? '' : 's'} hidden by staff</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs muted">These are stored copies. The originals the patient uploaded are never shown here.</p>
        </section>
      </main>
    </div>
  );
}
