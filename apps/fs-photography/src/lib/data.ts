import 'server-only';

import type { Row } from '@libsql/client';

import { db } from './db';
import { SHOOT_ID } from './schema';
import { deliverable } from './release';
import type { IFaceBox } from '@/interfaces/filestack.interface';
import type {
  IFamily,
  IGalleryData,
  IPhoto,
  IReleaseCopy,
  IShoot,
  IStudioData,
} from '@/interfaces/shoot.interface';

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const nullableText = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;

function json<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value.length === 0) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function toShoot(row: Row): IShoot {
  return {
    id: text(row.id),
    title: text(row.title),
    venue: text(row.venue),
    shotOn: text(row.shot_on),
    photographer: text(row.photographer),
    proofHandle: nullableText(row.proof_handle),
    publishedAt: nullableText(row.published_at),
  };
}

function toFamily(row: Row): IFamily {
  return {
    id: text(row.id),
    shootId: text(row.shoot_id),
    name: text(row.name),
    code: text(row.code),
    consent: Number(row.consent) === 1,
  };
}

function toPhoto(row: Row): IPhoto {
  return {
    id: text(row.id),
    shootId: text(row.shoot_id),
    source: text(row.source),
    filename: text(row.filename),
    faces: json<IFaceBox[] | null>(row.faces, null),
    faceFamilies: json<Record<number, string>>(row.face_families, {}),
    familyIds: json<string[]>(row.family_ids, []),
    createdAt: text(row.created_at),
  };
}

function toCopy(row: Row): IReleaseCopy {
  return { photoId: text(row.photo_id), facesKey: text(row.faces_key), handle: text(row.handle) };
}

/** Everything the studio shows, in four queries. There is one shoot in the demo. */
export async function getStudio(shootId = SHOOT_ID): Promise<IStudioData | null> {
  const client = await db();
  const shoot = await client.execute({ sql: 'SELECT * FROM shoots WHERE id = ?', args: [shootId] });
  if (shoot.rows.length === 0) return null;

  const [families, photos, copies] = await Promise.all([
    client.execute({ sql: 'SELECT * FROM families WHERE shoot_id = ? ORDER BY name', args: [shootId] }),
    client.execute({ sql: 'SELECT * FROM photos WHERE shoot_id = ? ORDER BY created_at', args: [shootId] }),
    client.execute({
      sql: `SELECT c.* FROM release_copies c JOIN photos p ON p.id = c.photo_id WHERE p.shoot_id = ?`,
      args: [shootId],
    }),
  ]);

  return {
    shoot: toShoot(shoot.rows[0]),
    families: families.rows.map(toFamily),
    photos: photos.rows.map(toPhoto),
    copies: copies.rows.map(toCopy),
  };
}

export async function getPhoto(id: string): Promise<IPhoto | null> {
  const client = await db();
  const { rows } = await client.execute({ sql: 'SELECT * FROM photos WHERE id = ?', args: [id] });
  return rows.length > 0 ? toPhoto(rows[0]) : null;
}

/**
 * A family's gallery. Only photos that are cleared for this family come back:
 * reviewed, and either needing nothing hidden or with their release copy made.
 */
export async function getGallery(code: string): Promise<IGalleryData | null> {
  const client = await db();
  const { rows } = await client.execute({
    sql: 'SELECT * FROM families WHERE UPPER(code) = UPPER(?) LIMIT 1',
    args: [code.trim()],
  });
  if (rows.length === 0) return null;

  const family = toFamily(rows[0]);
  const studio = await getStudio(family.shootId);
  if (!studio) return null;

  const photos = studio.photos
    .filter((photo) => photo.familyIds.includes(family.id))
    .map((photo) => ({
      photo,
      deliver: deliverable(photo, studio.families, studio.copies, family.id),
      ownFaces: Object.entries(photo.faceFamilies)
        .filter(([, familyId]) => familyId === family.id)
        .map(([face]) => Number(face)),
    }))
    .filter((item): item is { photo: IPhoto; deliver: string; ownFaces: number[] } => item.deliver !== null);

  return { shoot: studio.shoot, family, photos };
}
