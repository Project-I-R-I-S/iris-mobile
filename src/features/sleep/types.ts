import { ISODateTime, UUID } from '@/api/types';

export interface SleepEntry {
  id: UUID;
  sleptAt: ISODateTime;
  wokeAt: ISODateTime;
  durationMinutes: number;
  /** 1 (poor) .. 5 (great) */
  quality: number | null;
  notes: string | null;
  createdAt: ISODateTime;
}

export interface SleepEntryPayload {
  sleptAt: ISODateTime;
  wokeAt: ISODateTime;
  quality?: number;
  notes?: string;
}

export const QUALITY_LABELS: Record<number, string> = {
  1: 'Awful',
  2: 'Poor',
  3: 'Okay',
  4: 'Good',
  5: 'Great',
};

/** Recommended adult sleep, used as the default target. */
export const SLEEP_TARGET_MINUTES = 8 * 60;
