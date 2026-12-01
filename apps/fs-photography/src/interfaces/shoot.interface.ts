import type { IFaceBox } from './filestack.interface';

/** A booking: one event or one school day, photographed once. */
export interface IShoot {
  id: string;
  title: string;
  venue: string;
  shotOn: string;
  photographer: string;
  /** Filestack handle of the "PROOF" overlay, made the first time galleries are published. */
  proofHandle: string | null;
  publishedAt: string | null;
}

/** A household with children at the event, and whether they agreed to photos. */
export interface IFamily {
  id: string;
  shootId: string;
  name: string;
  /** What a parent types to open their gallery. */
  code: string;
  consent: boolean;
}

/**
 * A photograph from the shoot. `source` is a Filestack handle for uploads, or a
 * public https URL for the seeded shoot; lib/filestack.ts builds either.
 */
export interface IPhoto {
  id: string;
  shootId: string;
  source: string;
  filename: string;
  /** null until detect_faces has run. */
  faces: IFaceBox[] | null;
  /** Which family each face belongs to, by face index. Unassigned faces are absent. */
  faceFamilies: Record<number, string>;
  /** Families this photo is delivered to. */
  familyIds: string[];
  createdAt: string;
}

/**
 * A stored copy of a photo with some faces blurred. One photo can need several:
 * a family sees its own child, so the faces hidden from it differ from the ones
 * hidden on the contact sheet.
 */
export interface IReleaseCopy {
  photoId: string;
  /** Sorted face indexes that are blurred in this copy, joined with commas. */
  facesKey: string;
  handle: string;
}

export interface IStudioData {
  shoot: IShoot;
  families: IFamily[];
  photos: IPhoto[];
  copies: IReleaseCopy[];
}

export interface IGalleryPhoto {
  photo: IPhoto;
  /** The handle or URL this family is shown: a release copy, or the original if nothing needs hiding. */
  deliver: string;
  /** Faces in this photo that belong to this family, for headshots. */
  ownFaces: number[];
}

export interface IGalleryData {
  shoot: IShoot;
  family: IFamily;
  photos: IGalleryPhoto[];
}
