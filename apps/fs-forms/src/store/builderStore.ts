'use client';

import { create } from 'zustand';

import { DEFAULT_FILE_INPUT } from '@/lib/fields';
import type { FieldType, IField, IFileInput } from '@/interfaces/form.interface';

let nextKey = 1;
const key = () => `draft_${nextKey++}`;

const STARTER: IField[] = [
  { id: key(), type: 'short', label: 'Your name', required: true },
  { id: key(), type: 'email', label: 'Email', required: true },
];

interface BuilderState {
  title: string;
  description: string;
  fields: IField[];
  file: IFileInput;
  setTitle: (title: string) => void;
  setDescription: (description: string) => void;
  addField: (type: FieldType) => void;
  updateField: (id: string, patch: Partial<IField>) => void;
  removeField: (id: string) => void;
  moveField: (id: string, by: -1 | 1) => void;
  setFile: (patch: Partial<IFileInput>) => void;
  reset: () => void;
}

const initial = () => ({ title: '', description: '', fields: STARTER.map((f) => ({ ...f, id: key() })), file: { ...DEFAULT_FILE_INPUT } });

export const useBuilder = create<BuilderState>((set) => ({
  ...initial(),
  setTitle: (title) => set({ title }),
  setDescription: (description) => set({ description }),
  addField: (type) =>
    set((s) => ({
      fields: [...s.fields, { id: key(), type, label: '', required: false, ...(type === 'select' ? { options: ['', ''] } : {}) }],
    })),
  updateField: (id, patch) => set((s) => ({ fields: s.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
  removeField: (id) => set((s) => ({ fields: s.fields.filter((f) => f.id !== id) })),
  moveField: (id, by) =>
    set((s) => {
      const i = s.fields.findIndex((f) => f.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= s.fields.length) return s;
      const fields = [...s.fields];
      [fields[i], fields[j]] = [fields[j], fields[i]];
      return { fields };
    }),
  setFile: (patch) => set((s) => ({ file: { ...s.file, ...patch } })),
  reset: () => set(initial()),
}));
