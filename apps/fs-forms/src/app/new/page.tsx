import type { Metadata } from 'next';
import Link from 'next/link';

import { FormBuilder } from '@/components/features/FormBuilder';
import { Masthead } from '@/components/ui/Masthead';
import { SITE } from '@/lib/seo';
import { pageMetadata } from '@repo/seo';

export const metadata: Metadata = pageMetadata(SITE, '/new');

export default function NewFormPage() {
  return (
    <div className="min-h-screen pb-20">
      <Masthead>
        <Link href="/" className="btn-ghost">Cancel</Link>
      </Masthead>
      <main className="mx-auto w-full max-w-3xl px-4 pt-8 sm:px-6">
        <h1 className="font-display text-2xl">New form</h1>
        <p className="mt-1 text-sm muted">Add your questions. The file input at the end is part of every form; you choose what it accepts.</p>
        <FormBuilder />
      </main>
    </div>
  );
}
