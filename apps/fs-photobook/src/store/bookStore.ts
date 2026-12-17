'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { BookSize, PerPage } from '@/lib/book';
import type { IFinishedBook, IPhoto } from '@/interfaces/book.interface';

interface BookState {
  photos: IPhoto[];
  size: BookSize;
  perPage: PerPage;
  finished: IFinishedBook | null;
  add: (photos: IPhoto[]) => void;
  replace: (handle: string, photo: IPhoto) => void;
  remove: (handle: string) => void;
  move: (handle: string, by: -1 | 1) => void;
  setSize: (size: BookSize) => void;
  setPerPage: (perPage: PerPage) => void;
  setFinished: (book: IFinishedBook | null) => void;
  clear: () => void;
}

/** The draft lives in this browser. Any change to the photos or layout makes the last PDF out of date. */
export const useBook = create<BookState>()(
  persist(
    (set) => ({
      photos: [],
      size: 'square',
      perPage: 1,
      finished: null,
      add: (photos) => set((s) => ({ photos: [...s.photos, ...photos.filter((p) => !s.photos.some((q) => q.handle === p.handle))].slice(0, 24), finished: null })),
      replace: (handle, photo) => set((s) => ({ photos: s.photos.map((p) => (p.handle === handle ? photo : p)), finished: null })),
      remove: (handle) => set((s) => ({ photos: s.photos.filter((p) => p.handle !== handle), finished: null })),
      move: (handle, by) =>
        set((s) => {
          const i = s.photos.findIndex((p) => p.handle === handle);
          const j = i + by;
          if (i < 0 || j < 0 || j >= s.photos.length) return s;
          const photos = [...s.photos];
          [photos[i], photos[j]] = [photos[j], photos[i]];
          return { photos, finished: null };
        }),
      setSize: (size) => set({ size, finished: null }),
      setPerPage: (perPage) => set({ perPage, finished: null }),
      setFinished: (finished) => set({ finished }),
      clear: () => set({ photos: [], finished: null }),
    }),
    { name: 'foliobound-draft' },
  ),
);
