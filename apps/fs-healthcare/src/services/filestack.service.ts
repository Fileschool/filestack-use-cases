import type { Client, PickerFileMetadata } from 'filestack-js';

import { FILESTACK_API_KEY } from '@/lib/filestack';
import type { IUpload } from '@/interfaces/intake.interface';

let clientPromise: Promise<Client> | null = null;

/** filestack-js touches `window` on import, so it is loaded lazily, in the browser only. */
export function getFilestackClient(): Promise<Client> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Filestack client can only be initialized on client-side'));
  }
  clientPromise ??= import('filestack-js').then((mod) => mod.init(FILESTACK_API_KEY));
  return clientPromise;
}

function toUpload(file: PickerFileMetadata): IUpload {
  return { handle: file.handle, filename: file.filename ?? 'photo', mimetype: file.mimetype ?? 'image/jpeg', size: file.size ?? 0 };
}

/**
 * Photos only, and the camera first: on a phone, the patient photographs the
 * card where they stand. imageMax keeps a 12 MP photo to a readable 2000 px.
 */
export async function pickPhotos(max: number): Promise<IUpload[]> {
  const client = await getFilestackClient();
  return new Promise<IUpload[]>((resolve, reject) => {
    client
      .picker({
        accept: ['image/*'],
        maxFiles: max,
        maxSize: 15 * 1024 * 1024,
        imageMax: [2000, 2000],
        fromSources: ['local_file_system', 'webcam', 'googledrive'],
        uploadInBackground: false,
        onUploadDone: (response) => resolve((response.filesUploaded ?? []).map(toUpload)),
        onCancel: () => resolve([]),
        onFileUploadFailed: (_file, error) => reject(error),
      })
      .open()
      .catch(reject);
  });
}

/** Uploads one of the bundled sample files, so nobody has to use a real card. */
export async function uploadSample(path: string, filename: string): Promise<IUpload> {
  const client = await getFilestackClient();
  const blob = await (await fetch(path)).blob();
  const file = new File([blob], filename, { type: blob.type || 'image/png' });
  const result = await client.upload(file);
  return { handle: result.handle, filename, mimetype: file.type, size: file.size };
}
