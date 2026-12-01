'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { PinCard } from '@/components/features/PinCard';
import { PinLightbox } from '@/components/features/PinLightbox';
import { useBoardStore } from '@/store/boardStore';
import type { IPin } from '@/interfaces/pin.interface';

/** How often the board checks for other people's photos. */
const REFRESH_MS = 20_000;

export function Board({ pins }: { pins: IPin[] }) {
  const router = useRouter();
  const owned = useBoardStore((s) => s.owned);
  const openId = useBoardStore((s) => s.openId);
  const open = useBoardStore((s) => s.open);
  const [now, setNow] = useState(() => Date.now());

  // Everyone sees everyone's photos: re-fetch the server render while the tab is visible.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setNow(Date.now());
      router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [router]);

  const current = pins.find((p) => p.id === openId);

  if (pins.length === 0) {
    return <p className="py-24 text-center text-sm" style={{ color: 'var(--brand-500)' }}>The board is empty. Be the first to pin something.</p>;
  }

  return (
    <>
      <div className="masonry">
        {pins.map((pin) => (
          <PinCard key={pin.id} pin={pin} now={now} mine={Boolean(owned[pin.id])} onOpen={() => open(pin.id)} />
        ))}
      </div>
      {current && <PinLightbox key={current.id} pin={current} now={now} onClose={() => open(null)} />}
    </>
  );
}
