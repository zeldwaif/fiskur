import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { AppStoreProvider } from "@/store/appStore";
import { PreferencesProvider } from "@/store/preferences";
import { appConfig } from "./config";

/** Wraps the app in global providers: theme, preferences, store, router. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider initial={appConfig.theme.default}>
      <PreferencesProvider>
        <AppStoreProvider>
          <BrowserRouter>{children}</BrowserRouter>
        </AppStoreProvider>
      </PreferencesProvider>
    </ThemeProvider>
  );
}
