import type { CatchVerification } from "./verification";

/** A single logged catch. */
export interface CatchLog {
  id: string;
  /** Species id from the species reference list, or a free-text fallback. */
  speciesId: string;
  speciesName: string;
  /** Length in centimetres (store canonical metric; display can convert). */
  lengthCm?: number;
  /** Weight in kilograms. */
  weightKg?: number;
  /** ISO datetime the fish was caught. */
  caughtAt: string;
  /** Where it was caught. */
  lat?: number;
  lng?: number;
  locationName?: string;
  notes?: string;
  /** Whether the fish was released. */
  released: boolean;
  /** ISO timestamp of when the log was created. */
  createdAt: string;
  /** Id of the photo blob in IndexedDB (see store/photoStore.ts). */
  photoId?: string;
  /**
   * Legacy: photos used to be stored inline as data: URLs. Still read for old catches and
   * as a fallback when IndexedDB is unavailable; migrated to `photoId` on startup.
   */
  photoDataUrl?: string;
  /**
   * Result of cross-checking the photo's EXIF against the logged position and time.
   * Absent for catches logged without a photo, or logged before this feature existed.
   */
  verification?: CatchVerification;
}

export interface NewCatchLog {
  speciesId: string;
  speciesName: string;
  lengthCm?: number;
  weightKg?: number;
  caughtAt: string;
  lat?: number;
  lng?: number;
  locationName?: string;
  notes?: string;
  released: boolean;
  photoId?: string;
  photoDataUrl?: string;
  verification?: CatchVerification;
}

export function isCatchLogArray(value: unknown): value is CatchLog[] {
  return (
    Array.isArray(value) &&
    value.every(
      (v) =>
        v &&
        typeof v === "object" &&
        typeof (v as CatchLog).id === "string" &&
        typeof (v as CatchLog).speciesName === "string" &&
        typeof (v as CatchLog).caughtAt === "string",
    )
  );
}
