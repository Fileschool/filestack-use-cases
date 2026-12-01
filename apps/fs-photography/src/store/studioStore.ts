import { create } from 'zustand';

interface IStudioState {
  /** The photo open in the face review panel. */
  selectedId: string | null;
  select: (id: string | null) => void;
}

export const useStudioStore = create<IStudioState>((set) => ({
  selectedId: null,
  select: (id) => set({ selectedId: id }),
}));
