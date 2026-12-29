import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_THEME_ID, themes } from "./themes";
import { loadPersisted, savePersisted, storageKeys } from "@/store/persistence";

interface ThemeContextValue {
  themeId: string;
  setThemeId: (id: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isKnownTheme(value: unknown): value is string {
  return typeof value === "string" && themes.some((t) => t.id === value && t.available);
}

/**
 * Holds the active theme and mirrors it onto <html data-theme>. The choice is persisted,
 * and index.html reads the same key before first paint so a reload never flashes the
 * wrong palette.
 */
export function ThemeProvider({ children, initial = DEFAULT_THEME_ID }: { children: ReactNode; initial?: string }) {
  const [themeId, setThemeId] = useState(() => loadPersisted(storageKeys.theme, isKnownTheme, initial));

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeId);
    savePersisted(storageKeys.theme, themeId);
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--color-background").trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg || "#08131e");
  }, [themeId]);

  const value = useMemo(() => ({ themeId, setThemeId }), [themeId]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
