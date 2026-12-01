/**
 * Filestack URL builders. Safe to import from server and client: the only
 * environment variable read here is the public API key.
 *
 * Processing API: https://www.filestack.com/docs/api/processing/
 *
 * Every face task runs on the same working size (WORK). detect_faces numbers
 * the faces it finds, and blur_faces and crop_faces take those numbers, so all
 * three have to see the same image or the numbers stop lining up.
 */
export const CDN = 'https://cdn.filestackcontent.com';

export const FILESTACK_API_KEY = process.env.NEXT_PUBLIC_FILESTACK_API_KEY ?? '';

export function hasFilestackKey(): boolean {
  return FILESTACK_API_KEY.length > 0;
}

/** The working size every face task runs at. Release copies are stored at this size. */
export const WORK = 'resize=width:1600,fit:max';

/** Seeded photos are public URLs; uploads are handles. */
export function isUrlSource(source: string): boolean {
  return /^https?:\/\//.test(source);
}

/**
 * `https://cdn.filestackcontent.com/<tasks>/<handle>`, or, for a public URL,
 * `https://cdn.filestackcontent.com/<apikey>/<tasks>/<url>`. Filestack needs the
 * key in the path to know whose account an outside URL is processed under.
 */
export function fsUrl(source: string, tasks: string[] = []): string {
  if (!source) return '';
  if (isUrlSource(source) && !hasFilestackKey()) return source; // degrade: show the photo unprocessed
  const parts = [CDN];
  if (isUrlSource(source)) parts.push(FILESTACK_API_KEY);
  parts.push(...tasks, source);
  return parts.join('/');
}

/** A square-ish crop for grids. */
export function thumbUrl(source: string, width = 480, height = 360): string {
  return fsUrl(source, [`resize=width:${width},height:${height},fit:crop,align:faces`]);
}

/** The photo at working size, which is what the face boxes are measured against. */
export function workUrl(source: string): string {
  return fsUrl(source, [WORK]);
}

/** Face boxes as JSON. Read on the server; see lib/actions/photos.ts. */
export function detectFacesUrl(source: string): string {
  return fsUrl(source, [WORK, 'detect_faces=export:true']);
}

/** The photo with the given faces blurred. This is what a release copy is stored from. */
export function blurFacesUrl(source: string, faces: number[]): string {
  if (faces.length === 0) return workUrl(source);
  return fsUrl(source, [WORK, `blur_faces=faces:[${faces.join(',')}],type:oval,amount:20,blur:20`]);
}

/** A headshot of one face, framed with room around it. */
export function headshotUrl(source: string, face: number, width = 360, height = 450): string {
  return fsUrl(source, [WORK, `crop_faces=faces:${face},mode:thumb,width:${width},height:${height}`]);
}

/** A proof: smaller, and marked so it can't be used as the final print. */
export function proofUrl(deliver: string, proofHandle: string | null, width = 1200): string {
  const tasks = [`resize=width:${width},fit:max`];
  if (proofHandle) tasks.push(`watermark=file:${proofHandle},size:100,position:[middle,center]`);
  return fsUrl(deliver, tasks);
}

/**
 * One contact sheet from many photos. collage takes the photo in the path as
 * the first image and appends `files` in order after it.
 */
export function contactSheetUrl(items: string[], proofHandle: string | null): string {
  if (items.length === 0) return '';
  const [base, ...rest] = items;
  const tasks = [`collage=files:[${rest.join(',')}],width:1600,height:1200,margin:12,color:white,fit:crop`];
  if (proofHandle) tasks.push(`watermark=file:${proofHandle},size:100,position:[middle,center]`);
  if (rest.length === 0) tasks[0] = 'resize=width:1600,fit:max';
  return fsUrl(base, tasks);
}

/** Every photo for one family in one download. zip takes handles and URLs together. */
export function zipUrl(items: string[], filename: string): string {
  if (items.length === 0 || !hasFilestackKey()) return '';
  return `${CDN}/${FILESTACK_API_KEY}/zip/content=filename:"${filename}"/[${items.join(',')}]`;
}
