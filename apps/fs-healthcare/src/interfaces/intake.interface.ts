export const REASONS = ['New patient', 'Follow-up', 'Skin check', 'Minor injury'] as const;
export type Reason = (typeof REASONS)[number];

export type IntakeStatus = 'waiting' | 'checked_in' | 'needs_card';
export type CardStatus = 'read' | 'unread' | 'failed';

export interface IClinicalPhoto {
  id: string;
  /** The stored safe copy. The original's handle is kept server-side and never rendered. */
  safeSource: string;
  faces: number | null;
  facesHidden: boolean;
  maskedRegions: number;
}

export interface IIntake {
  id: string;
  name: string;
  dob: string;
  reason: string;
  notes: string;
  cardSource: string;
  cardStatus: CardStatus;
  cardText: string;
  memberId: string;
  groupNo: string;
  idSource: string;
  idFaces: number | null;
  status: IntakeStatus;
  createdAt: number;
  photos: IClinicalPhoto[];
}

/** What the picker hands back for one uploaded file. */
export interface IUpload {
  handle: string;
  filename: string;
  mimetype: string;
  size: number;
}

export interface IIntakeDraft {
  name: string;
  dob: string;
  reason: string;
  notes: string;
  card: string;
  id: string;
  photos: string[];
  hideFaces: boolean;
}
