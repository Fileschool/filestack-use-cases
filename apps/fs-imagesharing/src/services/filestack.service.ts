import type { Client, PickerFileMetadata } from 'filestack-js';

import { FILESTACK_API_KEY } from '@/lib/filestack';
import type { IUpload } from '@/interfaces/pin.interface';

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
  return {
    handle: file.handle,
    filename: file.filename ?? 'photo',
    mimetype: file.mimetype ?? 'image/jpeg',
    size: file.size ?? 0,
  };
}

/**
 * One photo, straight from the browser to Filestack. imageMax (JPEG, PNG and BMP only) shrinks a 12 MP
 * phone photo to 2400 px before it is sent, which is plenty for a board and
 * saves the visitor's data plan.
 */
export async function pickPhoto(): Promise<IUpload | null> {
  const client = await getFilestackClient();
  return new Promise<IUpload | null>((resolve, reject) => {
    client
      .picker({
        accept: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/gif'],
        maxFiles: 1,
        maxSize: 15 * 1024 * 1024,
        imageMax: [2400, 2400],
        fromSources: ['local_file_system', 'url', 'webcam', 'googledrive', 'dropbox'],
        transformations: { crop: true, rotate: true, circle: false },
        onUploadDone: (response) => {
          const file = response.filesUploaded?.[0];
          resolve(file ? toUpload(file) : null);
        },
        onCancel: () => resolve(null),
        onFileUploadFailed: (_file, error) => reject(error),
      })
      .open()
      .catch(reject);
  });
}
