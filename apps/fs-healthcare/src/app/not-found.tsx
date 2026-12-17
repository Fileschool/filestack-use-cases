import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-screen max-w-md place-content-center gap-3 px-6 text-center">
      <h1 className="font-display text-2xl">Check-in not found</h1>
      <p className="text-sm muted">It may be more than 24 hours old.</p>
      <Link href="/" className="btn-primary mx-auto">Back to the front desk</Link>
    </main>
  );
}
