import { useEffect, useState } from "react";
import { getPhotoUrl } from "@/store/photoStore";
import type { CatchLog } from "../types";

/**
 * Resolves a catch's photo to something an <img> can show: the IndexedDB blob's object URL
 * when it has a photoId, or the legacy inline data: URL for older catches.
 */
export function usePhotoSrc(entry: Pick<CatchLog, "photoId" | "photoDataUrl"> | null | undefined): string | undefined {
  const [src, setSrc] = useState<string | undefined>(entry?.photoDataUrl);

  useEffect(() => {
    let alive = true;
    if (!entry) { setSrc(undefined); return; }
    if (entry.photoDataUrl && !entry.photoId) { setSrc(entry.photoDataUrl); return; }
    if (!entry.photoId) { setSrc(undefined); return; }
    getPhotoUrl(entry.photoId)
      .then((url) => { if (alive) setSrc(url ?? entry.photoDataUrl); })
      .catch(() => { if (alive) setSrc(entry.photoDataUrl); });
    return () => { alive = false; };
  }, [entry?.photoId, entry?.photoDataUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  return src;
}

/** True when a catch has a photo of either kind. */
export const hasPhoto = (c: Pick<CatchLog, "photoId" | "photoDataUrl">) => Boolean(c.photoId || c.photoDataUrl);
