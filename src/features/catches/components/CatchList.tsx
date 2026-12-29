import { useState } from "react";
import { Badge, IconButton } from "@/components/ui";
import { EmptyState } from "@/components/feedback";
import { useCatchLog } from "../hooks/useCatchLog";
import { PhotoLightbox } from "./PhotoLightbox";
import type { CatchLog } from "../types";
import { VERIFICATION_LABEL } from "../verification";
import { usePhotoSrc, hasPhoto } from "../hooks/usePhotoSrc";
import { usePreferences, type Units } from "@/store/preferences";
import { formatLength, formatWeight } from "@/utils/units";

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function measures(c: CatchLog, units: Units): string {
  const parts: string[] = [];
  if (typeof c.lengthCm === "number") parts.push(formatLength(c.lengthCm, units));
  if (typeof c.weightKg === "number") parts.push(formatWeight(c.weightKg, units));
  return parts.join(" · ");
}

function Thumb({ entry, onOpen }: { entry: CatchLog; onOpen: () => void }) {
  const src = usePhotoSrc(entry);
  if (!src) return null;
  return (
    <button type="button" className="fk-catchrow__thumbbtn" onClick={onOpen} aria-label={`View ${entry.speciesName} photo full size`}>
      <img className="fk-catchrow__thumb" src={src} alt="" />
    </button>
  );
}

function CatchPhotoLightbox({ entry, onClose }: { entry: CatchLog; onClose: () => void }) {
  const src = usePhotoSrc(entry);
  if (!src) return null;
  return <PhotoLightbox src={src} alt={`${entry.speciesName} catch photo`} onClose={onClose} />;
}

function CatchRow({ entry, onOpenPhoto }: { entry: CatchLog; onOpenPhoto: (entry: CatchLog) => void }) {
  const { removeCatch } = useCatchLog();
  const { units } = usePreferences();
  const m = measures(entry, units);
  return (
    <li className="fk-catchrow">
      {hasPhoto(entry) && <Thumb entry={entry} onOpen={() => onOpenPhoto(entry)} />}
      <div className="fk-catchrow__main">
        <div className="fk-catchrow__top">
          <span className="fk-catchrow__species">{entry.speciesName}</span>
          <Badge>{entry.released ? "Released" : "Kept"}</Badge>
          {entry.verification && (
            <span className={`fk-verifytag fk-verifytag--${entry.verification.level}`}>
              {VERIFICATION_LABEL[entry.verification.level]}
            </span>
          )}
        </div>
        <span className="fk-catchrow__meta">
          {formatWhen(entry.caughtAt)}
          {m && ` · ${m}`}
          {entry.locationName && ` · ${entry.locationName}`}
        </span>
        {entry.notes && <span className="fk-catchrow__notes">{entry.notes}</span>}
      </div>
      <IconButton label="Delete catch" onClick={() => removeCatch(entry.id)}>×</IconButton>
    </li>
  );
}

export function CatchList() {
  const { catches } = useCatchLog();
  const [viewing, setViewing] = useState<CatchLog | null>(null);

  if (catches.length === 0) {
    return <EmptyState title="No catches logged yet" message="Log your first catch and it will appear here, newest first." />;
  }
  return (
    <>
      <ul className="fk-catchlist">
        {catches.map((c) => (
          <CatchRow key={c.id} entry={c} onOpenPhoto={setViewing} />
        ))}
      </ul>
      {viewing && hasPhoto(viewing) && <CatchPhotoLightbox entry={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
