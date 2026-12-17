import Link from 'next/link';
import { after } from 'next/server';
import { ChevronRight, ScanFace, Users } from 'lucide-react';

import { IntakeForm } from '@/components/features/IntakeForm';
import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { BRAND } from '@/lib/copy';
import { listIntakes, sweepExpired } from '@/lib/data';
import { thumbUrl } from '@/lib/filestack';
import { SITE } from '@/lib/seo';
import { ago } from '@/lib/time';
import type { IIntake } from '@/interfaces/intake.interface';
import { DemoAbout, JsonLd } from '@repo/seo/components';

export const dynamic = 'force-dynamic';

const STATUS_LABEL = { waiting: 'Waiting', checked_in: 'Checked in', needs_card: 'Needs new card photo' } as const;
const STATUS_CLASS = { waiting: 'pill-warn', checked_in: 'pill-ok', needs_card: 'pill-muted' } as const;

function QueueRow({ intake }: { intake: IIntake }) {
  const hidden = intake.photos.filter((p) => p.facesHidden && (p.faces ?? 0) > 0).length;
  return (
    <li>
      <Link href={`/intakes/${intake.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-[var(--brand-50)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- Filestack CDN thumbnail */}
        <img src={thumbUrl(intake.cardSource, 40)} alt="" className="h-10 w-14 rounded-lg object-cover" style={{ background: 'var(--brand-100)' }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{intake.name}</span>
          <span className="block truncate text-xs muted">
            {intake.reason} · {ago(intake.createdAt)}
            {intake.photos.length > 0 && ` · ${intake.photos.length} photo${intake.photos.length === 1 ? '' : 's'}`}
            {hidden > 0 && ' · faces hidden'}
          </span>
        </span>
        <span className={`pill ${STATUS_CLASS[intake.status]}`}>{STATUS_LABEL[intake.status]}</span>
        <ChevronRight className="size-4 muted" aria-hidden />
      </Link>
    </li>
  );
}

/** The check-in and the front desk on one page: the patient's side on the left, the queue on the right. */
export default async function HomePage() {
  const intakes = await listIntakes();
  after(() => sweepExpired());

  return (
    <div className="min-h-screen">
      <Masthead />
      <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-label="Patient check-in">
          <p className="mb-3 text-xs font-semibold tracking-wide uppercase muted">Patient’s phone</p>
          <IntakeForm />
        </section>

        <section aria-label="Front desk">
          <p className="mb-3 text-xs font-semibold tracking-wide uppercase muted">Front desk</p>
          <div className="card overflow-hidden">
            <div className="flex items-center gap-2 border-b px-4 py-3" style={{ borderColor: 'var(--brand-200)' }}>
              <Users className="size-4 muted" aria-hidden />
              <h2 className="font-semibold">Today’s check-ins</h2>
              <span className="pill pill-muted ml-auto">{intakes.length}</span>
            </div>
            {intakes.length === 0 ? (
              <div className="p-8 text-center">
                <ScanFace className="mx-auto size-8 muted" aria-hidden />
                <p className="mt-2 font-semibold">Nobody has checked in yet.</p>
                <p className="mt-1 text-sm muted">Use the sample files on the left, then open the check-in here to see what staff see.</p>
              </div>
            ) : (
              <ul className="divide-y" style={{ borderColor: 'var(--brand-100)' }}>{intakes.map((i) => <QueueRow key={i.id} intake={i} />)}</ul>
            )}
          </div>
          <p className="mt-3 text-xs muted">Check-ins disappear after 24 hours.</p>
        </section>
      </main>

      <JsonLd site={SITE} />
      <DemoAbout site={SITE} />
      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
