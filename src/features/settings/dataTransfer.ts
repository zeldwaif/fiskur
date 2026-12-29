import type { UserData } from "@/store/appStore";
import { isCatchLogArray, type CatchLog } from "@/features/catches/types";
import { isSavedLocationArray } from "@/features/locations/types";
import { isProfile, isFriendArray } from "@/features/profile/types";
import { getPhoto, blobToDataUrl, putPhotoFromDataUrl, clearPhotos, isPhotoStoreAvailable } from "@/store/photoStore";
import { userDataKeys } from "@/store/persistence";

/**
 * Backup, restore and erase. Everything in Fiskur lives on this device, so the user needs a
 * way to take it with them: a JSON backup (complete, photos included, can be restored) and
 * a CSV of the catch log (for a spreadsheet).
 */
const BACKUP_FORMAT = "fiskur-backup";
const BACKUP_VERSION = 1;

interface BackupFile extends UserData {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
}

/** Local calendar date (not UTC), so an evening backup isn't stamped with tomorrow. */
function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function download(filename: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Photos are embedded back into each catch as data: URLs, so one file holds everything. */
async function withEmbeddedPhotos(catches: CatchLog[]): Promise<CatchLog[]> {
  return Promise.all(
    catches.map(async (c) => {
      if (!c.photoId) return c;
      try {
        const blob = await getPhoto(c.photoId);
        if (!blob) return { ...c, photoId: undefined };
        return { ...c, photoId: undefined, photoDataUrl: await blobToDataUrl(blob) };
      } catch {
        return { ...c, photoId: undefined };
      }
    }),
  );
}

export async function downloadBackup(data: UserData): Promise<void> {
  const backup: BackupFile = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    savedLocations: data.savedLocations,
    catches: await withEmbeddedPhotos(data.catches),
    profile: data.profile,
    friends: data.friends,
  };
  download(`fiskur-backup-${today()}.json`, JSON.stringify(backup, null, 2), "application/json");
}

function csvCell(value: unknown): string {
  if (value == null) return "";
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadCatchCsv(catches: CatchLog[]): void {
  const header = ["caught_at", "species", "length_cm", "weight_kg", "released", "location", "lat", "lng", "verification", "notes"];
  const rows = catches.map((c) =>
    [c.caughtAt, c.speciesName, c.lengthCm, c.weightKg, c.released ? "yes" : "no", c.locationName, c.lat, c.lng, c.verification?.level, c.notes]
      .map(csvCell)
      .join(","),
  );
  download(`fiskur-catches-${today()}.csv`, [header.join(","), ...rows].join("\n"), "text/csv");
}

/**
 * Reads and validates a backup file. Photos are moved into IndexedDB as they're restored,
 * so a restored log takes the same small amount of localStorage as one built in the app.
 */
export async function readBackup(file: File): Promise<UserData> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  const b = parsed as Partial<BackupFile>;
  if (!b || b.format !== BACKUP_FORMAT) throw new Error("That doesn't look like a Fiskur backup file.");
  if (typeof b.version !== "number" || b.version > BACKUP_VERSION) {
    throw new Error("This backup was made by a newer version of Fiskur.");
  }
  if (!isCatchLogArray(b.catches) || !isSavedLocationArray(b.savedLocations) || !isProfile(b.profile) || !isFriendArray(b.friends)) {
    throw new Error("This backup is incomplete or damaged, so nothing was changed.");
  }

  const catches = await Promise.all(
    b.catches.map(async (c) => {
      if (!c.photoDataUrl || !isPhotoStoreAvailable()) return c;
      try {
        const photoId = await putPhotoFromDataUrl(c.photoDataUrl);
        return { ...c, photoId, photoDataUrl: undefined };
      } catch {
        return c;
      }
    }),
  );

  return { savedLocations: b.savedLocations, catches, profile: b.profile, friends: b.friends };
}

/** Erases everything Fiskur stored on this device, then reloads to a clean start. */
export async function eraseAllData(): Promise<void> {
  for (const key of userDataKeys) {
    try { localStorage.removeItem(key); } catch { /* storage blocked: nothing to remove */ }
  }
  try { await clearPhotos(); } catch { /* no IndexedDB: nothing stored there */ }
  window.location.assign("/");
}
