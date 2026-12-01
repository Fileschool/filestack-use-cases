/** Filestack URL builders. Safe on server and client. */
export const CDN = 'https://cdn.filestackcontent.com';
export const FILESTACK_API_KEY = process.env.NEXT_PUBLIC_FILESTACK_API_KEY ?? '';
export const HANDLE = /^[A-Za-z0-9_-]{8,64}$/;

export function hasFilestackKey(): boolean {
  return FILESTACK_API_KEY.length > 0;
}

export function isUrlSource(source: string): boolean {
  return /^https?:\/\//.test(source);
}

/** `<CDN>/<tasks>/<handle>`, or `<CDN>/<apikey>/<tasks>/<url>` for a public URL. */
export function fsUrl(source: string, tasks: string[] = []): string {
  if (!source) return '';
  if (isUrlSource(source) && !hasFilestackKey()) return source;
  const parts = [CDN];
  if (isUrlSource(source)) parts.push(FILESTACK_API_KEY);
  parts.push(...tasks, source);
  return parts.join('/');
}
