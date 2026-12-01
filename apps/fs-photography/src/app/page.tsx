import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { FilestackFooter } from '@/components/ui/FilestackFooter';
import { Masthead } from '@/components/ui/Masthead';
import { FindGalleryForm } from '@/forms/FindGalleryForm';
import { BRAND } from '@/lib/copy';
import { fsUrl } from '@/lib/filestack';
import { SITE } from '@/lib/seo';
import { DemoAbout, JsonLd } from '@repo/seo/components';

/** A seeded photo from the shoot, served and cropped by Filestack. */
const HERO = 'https://images.unsplash.com/photo-1588072432836-e10032774350';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Masthead />

      <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div>
          <p className="eyebrow">{BRAND.hero.eyebrow}</p>
          <h1 className="font-display mt-4 text-4xl leading-[1.08] text-balance sm:text-5xl">{BRAND.hero.headline}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8" style={{ color: 'var(--brand-600)' }}>{BRAND.hero.sub}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/demo" className="btn-primary">
              {BRAND.hero.primaryCta} <ArrowRight className="size-4" aria-hidden />
            </Link>
            <a href="#gallery" className="btn-secondary">{BRAND.hero.galleryCta}</a>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- Filestack resize URL */}
        <img
          src={fsUrl(HERO, ['resize=width:1200,height:900,fit:crop,align:faces'])}
          alt="Children at an art table during a school family day"
          className="aspect-[4/3] w-full rounded-3xl object-cover"
          style={{ background: 'var(--brand-100)' }}
        />
      </section>

      <section className="border-y" style={{ borderColor: 'var(--brand-200)', background: 'var(--surface)' }}>
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_18rem]">
          <div>
            <h2 className="font-display text-3xl">{BRAND.how.title}</h2>
            <ol className="mt-8 grid gap-6 sm:grid-cols-2">
              {BRAND.how.steps.map((step, index) => (
                <li key={step.title}>
                  <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>{String(index + 1).padStart(2, '0')}</span>
                  <h3 className="mt-1 font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6" style={{ color: 'var(--brand-600)' }}>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
          <dl className="space-y-5">
            {BRAND.stats.map((stat) => (
              <div key={stat.label} className="border-b pb-4" style={{ borderColor: 'var(--brand-200)' }}>
                <dd className="font-display text-3xl">{stat.value}</dd>
                <dt className="text-sm" style={{ color: 'var(--brand-600)' }}>{stat.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="gallery" className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-2xl">{BRAND.gallery.title}</h2>
          <p className="mt-2 mb-5 text-sm" style={{ color: 'var(--brand-600)' }}>{BRAND.gallery.body}</p>
          <FindGalleryForm />
        </div>
        <div className="card p-6">
          <h2 className="font-display text-2xl">{BRAND.studio.title}</h2>
          <p className="mt-2 mb-5 text-sm" style={{ color: 'var(--brand-600)' }}>{BRAND.studio.body}</p>
          <Link href="/demo" className="btn-secondary">
            {BRAND.studio.cta} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>

      <JsonLd site={SITE} />
      <DemoAbout site={SITE} />

      <FilestackFooter firm={BRAND.legal} blurb={BRAND.filestack.blurb} chain={BRAND.filestack.chain} />
    </div>
  );
}
