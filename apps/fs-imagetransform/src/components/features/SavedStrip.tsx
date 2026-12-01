import { fsUrl } from '@/lib/filestack';
import type { ISavedCopy } from '@/interfaces/edit.interface';

/** Copies stored with "Save a copy". Each is a file of its own, served by its handle. */
export function SavedStrip({ copies }: { copies: ISavedCopy[] }) {
  if (copies.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="label">Saved copies</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {copies.map((copy) => (
          <li key={copy.id}>
            <a href={fsUrl(copy.handle)} target="_blank" rel="noreferrer" className="block" title={copy.tasks}>
              {/* eslint-disable-next-line @next/next/no-img-element -- Filestack thumbnail */}
              <img src={fsUrl(copy.handle, ['resize=width:240,height:240,fit:max'])} alt="A saved copy" className="checker aspect-square w-full rounded-xl object-contain" />
              <span className="mt-1 block truncate font-mono text-[10px]" style={{ color: 'var(--brand-500)' }}>{copy.handle}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
