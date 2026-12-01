import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface IBoardState {
  /** pin id -> the removal token returned when this browser posted it. */
  owned: Record<string, string>;
  /** The pin open in the lightbox. */
  openId: string | null;
  own: (id: string, token: string) => void;
  forget: (id: string) => void;
  open: (id: string | null) => void;
}

export const useBoardStore = create<IBoardState>()(
  persist(
    (set) => ({
      owned: {},
      openId: null,
      own: (id, token) => set((s) => ({ owned: { ...s.owned, [id]: token } })),
      forget: (id) =>
        set((s) => {
          const owned = { ...s.owned };
          delete owned[id];
          return { owned };
        }),
      open: (id) => set({ openId: id }),
    }),
    { name: 'corkboard-owned', partialize: (s) => ({ owned: s.owned }) },
  ),
);
