import type { Client } from 'filestack-js';

import { FILESTACK_API_KEY } from '@/lib/filestack';

let clientPromise: Promise<Client> | null = null;

export function getFilestackClient(): Promise<Client> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Filestack runs in the browser only'));
  clientPromise ??= import('filestack-js').then((mod) => mod.init(FILESTACK_API_KEY));
  return clientPromise;
}

/** One image from the picker. Resolves with its handle, or null if cancelled. */
export async function pickImage(): Promise<string | null> {
  const client = await getFilestackClient();
  return new Promise((resolve, reject) => {
    client
      .picker({
        accept: ['image/*'],
        maxFiles: 1,
        maxSize: 20 * 1024 * 1024,
        fromSources: ['local_file_system', 'url', 'googledrive', 'dropbox'],
        onUploadDone: (res) => resolve(res.filesUploaded?.[0]?.handle ?? null),
        onCancel: () => resolve(null),
        onFileUploadFailed: (_f, error) => reject(error),
      })
      .open()
      .catch(reject);
  });
}
