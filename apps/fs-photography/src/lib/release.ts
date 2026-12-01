/**
 * Who sees which faces. Pure functions, used by the studio (to know which
 * release copies to make) and by the gallery (to pick what to deliver).
 *
 * The rule: a child whose family has not given photo consent is blurred in
 * every copy that leaves the studio, except the copies delivered to that
 * child's own family.
 */
import type { IFamily, IPhoto, IReleaseCopy } from '@/interfaces/shoot.interface';

/** Faces to blur for one viewer. `viewerId` null means the public contact sheet. */
export function hiddenFaces(photo: IPhoto, families: IFamily[], viewerId: string | null): number[] {
  const noConsent = new Set(families.filter((f) => !f.consent).map((f) => f.id));
  return Object.entries(photo.faceFamilies)
    .filter(([, familyId]) => noConsent.has(familyId) && familyId !== viewerId)
    .map(([face]) => Number(face))
    .sort((a, b) => a - b);
}

export function facesKey(faces: number[]): string {
  return [...faces].sort((a, b) => a - b).join(',');
}

/** Every distinct set of faces this photo has to be released with, contact sheet included. */
export function neededKeys(photo: IPhoto, families: IFamily[]): string[] {
  const viewers: (string | null)[] = [null, ...photo.familyIds];
  const keys = new Set(viewers.map((v) => facesKey(hiddenFaces(photo, families, v))));
  keys.delete('');
  return [...keys];
}

/**
 * What a viewer gets for this photo: the original when nothing needs hiding,
 * the matching release copy when something does, or null if that copy has not
 * been made yet (so nothing unblurred can leak before publishing). A photo
 * nobody has run face detection on is never delivered: it hasn't been checked.
 */
export function deliverable(
  photo: IPhoto,
  families: IFamily[],
  copies: IReleaseCopy[],
  viewerId: string | null,
): string | null {
  if (photo.faces === null) return null;
  const key = facesKey(hiddenFaces(photo, families, viewerId));
  if (key === '') return photo.source;
  return copies.find((c) => c.photoId === photo.id && c.facesKey === key)?.handle ?? null;
}

/** Release copies still to make, across the whole shoot. */
export function missingCopies(
  photos: IPhoto[],
  families: IFamily[],
  copies: IReleaseCopy[],
): { photo: IPhoto; faces: number[]; key: string }[] {
  return photos.flatMap((photo) =>
    neededKeys(photo, families)
      .filter((key) => !copies.some((c) => c.photoId === photo.id && c.facesKey === key))
      .map((key) => ({ photo, key, faces: key.split(',').map(Number) })),
  );
}
