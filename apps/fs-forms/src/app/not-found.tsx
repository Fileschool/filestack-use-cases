import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-screen max-w-md place-content-center gap-3 px-6 text-center">
      <h1 className="font-display text-2xl">Nothing here</h1>
      <p className="text-sm muted">The form or response doesn’t exist, or it belongs to a different browser.</p>
      <Link href="/" className="btn-primary mx-auto">Back to your forms</Link>
    </main>
  );
}
