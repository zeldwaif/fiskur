import { useEffect, useRef, useState } from "react";
import { PageContainer } from "@/components/layout";
import { Panel, SectionHeader, DataRow, Badge, Button, Toggle, Icon } from "@/components/ui";
import { themes } from "@/theme/themes";
import { useTheme } from "@/theme/ThemeProvider";
import { featureFlags } from "@/app/featureFlags";
import { appConfig } from "@/app/config";
import { useAppStore } from "@/store/appStore";
import { usePreferences, type Units } from "@/store/preferences";
import { estimateStorage } from "@/store/photoStore";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { cx } from "@/utils/cx";
import { downloadBackup, downloadCatchCsv, readBackup, eraseAllData } from "./dataTransfer";
import "./settings.css";

function formatBytes(n: number): string {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

const UNIT_OPTIONS: { id: Units; label: string; detail: string }[] = [
  { id: "metric", label: "Metric", detail: "cm · kg · °C · km/h" },
  { id: "imperial", label: "Imperial", detail: "in · lb · °F · mph" },
];

export function SettingsPage() {
  const { themeId, setThemeId } = useTheme();
  const { units, alwaysShowIntro, setPreference } = usePreferences();
  const store = useAppStore();
  const online = useOnlineStatus();
  const fileRef = useRef<HTMLInputElement>(null);

  const [storage, setStorage] = useState<{ usedBytes: number; quotaBytes: number } | null>(null);
  const [busy, setBusy] = useState<null | "backup" | "restore">(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);

  useEffect(() => {
    estimateStorage().then(setStorage).catch(() => setStorage(null));
  }, [store.catches.length]);

  const photoCount = store.catches.filter((c) => c.photoId || c.photoDataUrl).length;
  const userData = { savedLocations: store.savedLocations, catches: store.catches, profile: store.profile, friends: store.friends };

  async function handleBackup() {
    setBusy("backup");
    setMessage(null);
    try {
      await downloadBackup(userData);
      setMessage({ kind: "ok", text: "Backup downloaded. Keep it somewhere safe, like cloud storage." });
    } catch {
      setMessage({ kind: "error", text: "Couldn't build the backup. Try again." });
    } finally {
      setBusy(null);
    }
  }

  async function handleRestore(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("restore");
    setMessage(null);
    try {
      const data = await readBackup(file);
      store.replaceData(data);
      setMessage({ kind: "ok", text: `Restored ${data.catches.length} catches and ${data.savedLocations.length} saved spots.` });
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error ? err.message : "Couldn't restore that file." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <PageContainer>
      <div className="fk-settings">
        <SectionHeader title="Settings" />

        <Panel>
          <h3 className="fk-settings__title">Appearance</h3>
          <div className="fk-choicegrid" role="radiogroup" aria-label="Theme">
            {themes.filter((t) => t.available).map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={themeId === t.id}
                className={cx("fk-choice", themeId === t.id && "fk-choice--on")}
                onClick={() => setThemeId(t.id)}
              >
                <span className={`fk-choice__swatch fk-choice__swatch--${t.id}`} aria-hidden="true" />
                <span className="fk-choice__text">
                  <span className="fk-choice__label">{t.label}</span>
                  <span className="fk-choice__detail">{t.description}</span>
                </span>
                {themeId === t.id && <Icon name="check" size={18} className="fk-choice__check" />}
              </button>
            ))}
          </div>
        </Panel>

        <Panel>
          <h3 className="fk-settings__title">Units</h3>
          <p className="fk-settings__note">Changes how lengths, weights, temperature and wind are shown and entered. Saved catches aren't changed.</p>
          <div className="fk-choicegrid" role="radiogroup" aria-label="Units">
            {UNIT_OPTIONS.map((u) => (
              <button
                key={u.id}
                type="button"
                role="radio"
                aria-checked={units === u.id}
                className={cx("fk-choice", units === u.id && "fk-choice--on")}
                onClick={() => setPreference("units", u.id)}
              >
                <span className="fk-choice__text">
                  <span className="fk-choice__label">{u.label}</span>
                  <span className="fk-choice__detail">{u.detail}</span>
                </span>
                {units === u.id && <Icon name="check" size={18} className="fk-choice__check" />}
              </button>
            ))}
          </div>
        </Panel>

        <Panel>
          <h3 className="fk-settings__title">Start-up</h3>
          <div className="fk-settings__row">
            <span className="fk-settings__rowtext">
              <span className="fk-settings__rowlabel">Show the intro screen every time</span>
              <span className="fk-settings__note">Off by default, so Fiskur opens straight to the map after your first visit.</span>
            </span>
            <Toggle checked={alwaysShowIntro} onChange={(v) => setPreference("alwaysShowIntro", v)} label="Show the intro screen every time" />
          </div>
        </Panel>

        <Panel>
          <h3 className="fk-settings__title">Your data</h3>
          <p className="fk-settings__note">
            Everything is stored on this device only. Photos are kept in the browser's database, so they no longer
            run into the old 5 MB limit. Download a backup to move to a new phone or keep a copy.
          </p>
          <DataRow label="Catches" value={store.catches.length} />
          <DataRow label="Catch photos" value={photoCount} />
          <DataRow label="Saved spots" value={store.savedLocations.length} />
          {storage && <DataRow label="Storage used" value={`${formatBytes(storage.usedBytes)} of ${formatBytes(storage.quotaBytes)}`} />}

          <div className="fk-settings__actions">
            <Button onClick={handleBackup} disabled={busy !== null}>
              <Icon name="download" size={18} /> {busy === "backup" ? "Preparing…" : "Download backup"}
            </Button>
            <Button variant="secondary" onClick={() => downloadCatchCsv(store.catches)} disabled={store.catches.length === 0}>
              <Icon name="download" size={18} /> Catch log (CSV)
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy !== null}>
              <Icon name="upload" size={18} /> {busy === "restore" ? "Restoring…" : "Restore backup"}
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="fk-settings__file" onChange={handleRestore} />
          </div>
          {message && (
            <p className={cx("fk-settings__message", message.kind === "error" && "fk-settings__message--error")} role="status">
              {message.text}
            </p>
          )}

          <div className="fk-settings__danger">
            {confirmErase ? (
              <>
                <span className="fk-settings__note">This deletes every catch, photo, spot and setting on this device. It can't be undone.</span>
                <div className="fk-settings__actions">
                  <Button variant="danger" onClick={() => eraseAllData()}>
                    <Icon name="trash" size={18} /> Yes, delete everything
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmErase(false)}>Cancel</Button>
                </div>
              </>
            ) : (
              <Button variant="danger" onClick={() => setConfirmErase(true)}>
                <Icon name="trash" size={18} /> Delete all data
              </Button>
            )}
          </div>
        </Panel>

        <Panel>
          <h3 className="fk-settings__title">Offline</h3>
          <div className="fk-settings__row">
            <span className="fk-settings__rowtext">
              <span className="fk-settings__rowlabel">{online ? "You're online" : "You're offline"}</span>
              <span className="fk-settings__note">
                Logging catches, photos and saved spots all work with no signal. Map tiles you've already viewed are cached,
                and Conditions shows the last weather it fetched, labelled with the time.
              </span>
            </span>
            <Badge variant={online ? "primary" : "muted"}>{online ? "Online" : "Offline"}</Badge>
          </div>
        </Panel>

        <Panel>
          <h3 className="fk-settings__title">About</h3>
          <DataRow label="App" value={appConfig.appName} />
          <DataRow label="Made" value={appConfig.creatorCredit} />
          <details className="fk-settings__dev">
            <summary>Developer details</summary>
            {Object.entries(featureFlags).map(([k, v]) => (
              <DataRow key={k} label={k} value={v ? <Badge variant="primary">On</Badge> : <Badge>Off</Badge>} />
            ))}
          </details>
        </Panel>
      </div>
    </PageContainer>
  );
}
