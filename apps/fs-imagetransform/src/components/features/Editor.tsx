'use client';

import { useMemo } from 'react';

import { Controls } from '@/components/features/Controls';
import { Preview } from '@/components/features/Preview';
import { SourceBar } from '@/components/features/SourceBar';
import { UrlBar } from '@/components/features/UrlBar';
import { useDebounced } from '@/hooks/useDebounced';
import { fsUrl } from '@/lib/filestack';
import { buildTasks } from '@/lib/recipe';
import { useEditorStore } from '@/store/editorStore';

export function Editor() {
  const source = useEditorStore((s) => s.source);
  const settings = useEditorStore((s) => s.settings);
  // The chips follow every change; the image only follows once the settings settle.
  const tasks = useMemo(() => buildTasks(settings), [settings]);
  const settled = useDebounced(settings);
  const url = useMemo(() => fsUrl(source, buildTasks(settled)), [source, settled]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4">
        <SourceBar />
        <Preview key={source} source={source} url={url} />
        <UrlBar url={fsUrl(source, tasks)} tasks={tasks} source={source} settings={settings} />
      </div>
      <aside className="card h-fit p-5 lg:sticky lg:top-6">
        <Controls />
      </aside>
    </div>
  );
}
