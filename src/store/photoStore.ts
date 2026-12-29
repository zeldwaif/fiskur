/**
 * Catch photos live in IndexedDB, not localStorage.
 *
 * Why: localStorage holds about 5 MB of strings, and a downscaled catch photo stored as a
 * base64 data: URL is roughly 150–270 KB, so the old design ran out of room somewhere
 * around 20–30 photos. IndexedDB stores real binary Blobs and is allowed hundreds of MB,
 * so the catch log (small JSON) stays in localStorage while the heavy bytes move here.
 *
 * Catches reference a photo by `photoId`. Everything is wrapped so a browser without
 * IndexedDB (rare, some private modes) degrades to the old data-URL path instead of crashing.
 */
const DB_NAME = "fiskur";
const DB_VERSION = 1;
const STORE = "photos";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open photo storage."));
  });
  // A failed open shouldn't poison every later attempt (e.g. after the user leaves private mode).
  dbPromise.catch(() => { dbPromise = null; });
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("Photo storage request failed."));
      }),
  );
}

export function isPhotoStoreAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read photo."));
    reader.readAsDataURL(blob);
  });
}

function newPhotoId(): string {
  return `photo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Stores a photo and returns its id. */
export async function putPhoto(blob: Blob, id: string = newPhotoId()): Promise<string> {
  await run("readwrite", (s) => s.put(blob, id));
  return id;
}

export async function putPhotoFromDataUrl(dataUrl: string): Promise<string> {
  return putPhoto(await dataUrlToBlob(dataUrl));
}

export async function getPhoto(id: string): Promise<Blob | undefined> {
  return run<Blob | undefined>("readonly", (s) => s.get(id) as IDBRequest<Blob | undefined>);
}

export async function deletePhoto(id: string): Promise<void> {
  const url = urlCache.get(id);
  if (url) URL.revokeObjectURL(url);
  urlCache.delete(id);
  await run("readwrite", (s) => s.delete(id));
}

export async function clearPhotos(): Promise<void> {
  urlCache.forEach((url) => URL.revokeObjectURL(url));
  urlCache.clear();
  await run("readwrite", (s) => s.clear());
}

export async function listPhotoIds(): Promise<string[]> {
  const keys = await run<IDBValidKey[]>("readonly", (s) => s.getAllKeys());
  return keys.map(String);
}

/**
 * Object URLs are cached per photo id so the same photo shown in the log, the profile feed
 * and the lightbox doesn't create three separate URLs that each pin the blob in memory.
 */
const urlCache = new Map<string, string>();

export async function getPhotoUrl(id: string): Promise<string | null> {
  const cached = urlCache.get(id);
  if (cached) return cached;
  const blob = await getPhoto(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(id, url);
  return url;
}

/** Rough storage usage for the Settings page, when the browser reports it. */
export async function estimateStorage(): Promise<{ usedBytes: number; quotaBytes: number } | null> {
  if (!navigator.storage?.estimate) return null;
  const { usage, quota } = await navigator.storage.estimate();
  if (usage == null || quota == null) return null;
  return { usedBytes: usage, quotaBytes: quota };
}
