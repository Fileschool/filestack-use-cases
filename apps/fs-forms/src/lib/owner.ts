import 'server-only';

import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * There are no accounts. The browser that builds a form gets a random owner id
 * in an httpOnly cookie, and only that browser can see the form's responses.
 */
const COOKIE = 'sf_owner';
const OWNER = /^own_[A-Za-z0-9_-]{20,40}$/;

/** The current browser's owner id, if it has one. Read-only, so safe in pages. */
export async function currentOwner(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value ?? '';
  return OWNER.test(value) ? value : null;
}

/** The current owner id, creating one. Only callable from a Server Action. */
export async function ensureOwner(): Promise<string> {
  const existing = await currentOwner();
  if (existing) return existing;
  const owner = `own_${randomBytes(18).toString('base64url')}`;
  (await cookies()).set(COOKIE, owner, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return owner;
}

/** The sample form's console is open to everyone, read-only. */
export function canView(formOwner: string, owner: string | null): boolean {
  return formOwner === 'sample' || (owner !== null && formOwner === owner);
}
