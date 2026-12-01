import { create } from 'zustand';

import { DEFAULTS } from '@/lib/recipe';
import { SAMPLES } from '@/lib/schema';
import type { ISettings } from '@/interfaces/edit.interface';

interface IEditorState {
  source: string;
  settings: ISettings;
  setSource: (source: string) => void;
  set: (patch: Partial<ISettings>) => void;
  apply: (preset: Partial<ISettings>) => void;
  reset: () => void;
}

export const useEditorStore = create<IEditorState>((set) => ({
  source: SAMPLES[0].source,
  settings: DEFAULTS,
  setSource: (source) => set({ source }),
  set: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  // A preset starts from the defaults, so it looks the same whatever was set before.
  apply: (preset) => set({ settings: { ...DEFAULTS, ...preset } }),
  reset: () => set({ settings: DEFAULTS }),
}));
