import { loadPersisted, savePersisted, storageKeys } from "@/store/persistence";

/**
 * Remembers the last good response for each request, so a screen can fall back to it when
 * there's no signal (which is normal on the water) instead of showing an error.
 *
 * This is done in app code rather than in the service worker on purpose: when the app
 * serves cached data it knows it did, and can label it ("as of 3:12 PM"). A service
 * worker that silently answered from cache would make stale weather look live.
 */
interface Entry { data: unknown; savedAt: string }
type CacheMap = Record<string, Entry>;

const MAX_ENTRIES = 12;

function isCacheMap(v: unknown): v is CacheMap {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export interface CachedResult<T> {
  data: T;
  /** Set only when this came from the cache because the network request failed. */
  cachedAt?: string;
}

export async function fetchJsonWithOfflineCache<T>(cacheKey: string, url: string): Promise<CachedResult<T>> {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    const data = (await res.json()) as T;
    const cache = loadPersisted(storageKeys.offlineCache, isCacheMap, {});
    cache[cacheKey] = { data, savedAt: new Date().toISOString() };
    const trimmed = Object.fromEntries(
      Object.entries(cache)
        .sort((a, b) => b[1].savedAt.localeCompare(a[1].savedAt))
        .slice(0, MAX_ENTRIES),
    );
    savePersisted(storageKeys.offlineCache, trimmed);
    return { data };
  } catch (err) {
    const hit = loadPersisted(storageKeys.offlineCache, isCacheMap, {})[cacheKey];
    if (hit) return { data: hit.data as T, cachedAt: hit.savedAt };
    throw err;
  }
}

/** A cache key per ~1 km grid square, so tiny map moves reuse the same entry. */
export function locationKey(kind: string, lat: number, lng: number): string {
  return `${kind}:${lat.toFixed(2)},${lng.toFixed(2)}`;
}

/** "3:12 PM" today, or "Dec 27, 3:12 PM" for anything older. */
export function formatCachedAt(iso: string): string {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
