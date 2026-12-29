import { Icon } from "@/components/ui/Icon";
import { formatCachedAt } from "@/utils/offlineCache";
import "./states.css";

/** Small label under a panel that is showing saved (not live) data. */
export function OfflineNote({ cachedAt }: { cachedAt: string }) {
  return (
    <p className="fk-offlinenote">
      <Icon name="offline" size={14} />
      No connection. Showing the last update from {formatCachedAt(cachedAt)}.
    </p>
  );
}
