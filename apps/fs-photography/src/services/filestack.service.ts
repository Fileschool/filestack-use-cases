import type { Client, PickerFileMetadata, PickerOptions } from 'filestack-js';

import { FILESTACK_API_KEY } from '@/lib/filestack';
import type { IStoredFile } from '@/interfaces/filestack.interface';

let clientPromise: Promise<Client> | null = null;

/**
 * Loads filestack-js lazily. The SDK touches `window` on import, so it must
 * never be pulled into a server render.
 */
export function getFilestackClient(): Promise<Client> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Filestack client can only be initialized on client-side'));
  }
  clientPromise ??= import('filestack-js').then((mod) => mod.init(FILESTACK_API_KEY));
  return clientPromise;
}

export function formatPickerMetadata(file: PickerFileMetadata): IStoredFile {
  return {
    url: file.url,
    handle: file.handle,
    filename: file.filename ?? 'upload',
    mimetype: file.mimetype ?? 'application/octet-stream',
    size: file.size ?? 0,
    uploadedAt: new Date().toISOString(),
  };
}

/** Opens the picker and resolves with whatever was uploaded. */
export async function pickFiles(options: Partial<PickerOptions> = {}): Promise<IStoredFile[]> {
  const client = await getFilestackClient();

  return new Promise<IStoredFile[]>((resolve, reject) => {
    client
      .picker({
        fromSources: ['local_file_system', 'url', 'googledrive', 'dropbox', 'onedrive'],
        ...options,
        onUploadDone: (response) => {
          resolve((response.filesUploaded ?? []).map(formatPickerMetadata));
        },
        onCancel: () => resolve([]),
        onFileUploadFailed: (_file, error) => reject(error),
      })
      .open()
      .catch(reject);
  });
}

/** Uploads a generated image (a canvas export) as a file in its own right. */
export async function uploadImageBlob(blob: Blob, filename: string): Promise<string> {
  const client = await getFilestackClient();
  const file = new File([blob], filename, { type: blob.type || 'image/png' });
  const result = await client.upload(file);
  return result.handle;
}

/**
 * Stores the output of a processing URL as a new file and returns its handle.
 * This is how a release copy is made: the blurred version becomes a file of
 * its own, so it can be zipped, put in a collage and served without ever
 * pointing back at the unblurred original.
 */
export async function storeProcessedUrl(url: string): Promise<string> {
  const client = await getFilestackClient();
  // storeURL resolves with an untyped object. The REST store response has no
  // handle field, only a CDN url ending in the handle, so accept either.
  const result = (await client.storeURL(url)) as { handle?: string; url?: string };
  const handle = result?.handle ?? result?.url?.split('/').pop();
  if (!handle) throw new Error('Filestack did not return a handle for the stored copy.');
  return handle;
}
