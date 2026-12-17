import type { Client } from 'filestack-js';

import { FILESTACK_API_KEY } from '@/lib/filestack';

let clientPromise: Promise<Client> | null = null;

export function getFilestackClient(): Promise<Client> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Filestack client can only be initialized on client-side'));
  }
  clientPromise ??= import('filestack-js').then((mod) => mod.init(FILESTACK_API_KEY));
  return clientPromise;
}

/**
 * Photos for a print book. No imageMax here on purpose: shrinking a photo in
 * the browser would throw away exactly the pixels a print needs.
 */
export async function pickPhotos(max: number): Promise<{ handle: string; filename: string }[]> {
  const client = await getFilestackClient();
  return new Promise((resolve, reject) => {
    client
      .picker({
        accept: ['image/jpeg', 'image/png', 'image/heic', 'image/webp'],
        maxFiles: max,
        maxSize: 40 * 1024 * 1024,
        fromSources: ['local_file_system', 'googledrive', 'url'],
        uploadInBackground: false,
        onUploadDone: (r) => resolve((r.filesUploaded ?? []).map((f) => ({ handle: f.handle, filename: f.filename ?? 'photo' }))),
        onCancel: () => resolve([]),
        onFileUploadFailed: (_f, e) => reject(e),
      })
      .open()
      .catch(reject);
  });
}
