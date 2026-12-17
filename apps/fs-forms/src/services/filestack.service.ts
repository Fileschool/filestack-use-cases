import type { Client, PickerFileMetadata } from 'filestack-js';

import { FILESTACK_API_KEY } from '@/lib/filestack';
import { ACCEPT, LIMITS } from '@/lib/fields';
import type { IFileInput, IUpload } from '@/interfaces/form.interface';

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
    filename: file.filename ?? 'upload',
    mimetype: file.mimetype ?? 'application/octet-stream',
    size: file.size ?? 0,
  };
}

/**
 * Opens the picker with the form's own rules: its accept setting, and as many
 * files as the form still has room for. Files go straight from the browser to
 * Filestack; the response only carries their handles.
 */
export async function pickFiles(input: IFileInput, room: number): Promise<IUpload[]> {
  const client = await getFilestackClient();
  return new Promise<IUpload[]>((resolve, reject) => {
    client
      .picker({
        accept: ACCEPT[input.accept].picker,
        maxFiles: Math.max(1, room),
        maxSize: LIMITS.maxFileBytes,
        fromSources: ['local_file_system', 'webcam', 'url', 'googledrive', 'onedrive'],
        uploadInBackground: false,
        onUploadDone: (response) => resolve((response.filesUploaded ?? []).map(toUpload)),
        onCancel: () => resolve([]),
        onFileUploadFailed: (_file, error) => reject(error),
      })
      .open()
      .catch(reject);
  });
}
