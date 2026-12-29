import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { loadPersisted, savePersisted, storageKeys } from "./persistence";

export type Units = "metric" | "imperial";

export interface Preferences {
  /** Display units. Catches are always stored in cm/kg; this only changes what's shown and typed. */
  units: Units;
  /** Set after the first trip past the landing screen, so it isn't a toll booth on every visit. */
  introSeen: boolean;
  /** Opt back in to the landing screen on every launch. */
  alwaysShowIntro: boolean;
}

export const defaultPreferences: Preferences = {
  units: "metric",
  introSeen: false,
  alwaysShowIntro: false,
};

function isPreferences(value: unknown): value is Partial<Preferences> {
  return !!value && typeof value === "object";
}

interface PreferencesValue extends Preferences {
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(() => ({
    ...defaultPreferences,
    ...loadPersisted(storageKeys.preferences, isPreferences, {}),
  }));

  useEffect(() => {
    savePersisted(storageKeys.preferences, prefs);
  }, [prefs]);

  const value = useMemo<PreferencesValue>(
    () => ({
      ...prefs,
      setPreference: (key, v) => setPrefs((p) => ({ ...p, [key]: v })),
      resetPreferences: () => setPrefs({ ...defaultPreferences, introSeen: true }),
    }),
    [prefs],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
  return ctx;
}
