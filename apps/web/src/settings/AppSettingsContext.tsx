import { useEffect, useMemo, useState, type ReactNode } from "react";
import { apiClient } from "../api/client";
import { defaultUserSettings, type UserSettings } from "../types/domain";
import { AppSettingsContext, type AppSettingsContextValue } from "./appSettingsContextValue";

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(defaultUserSettings);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiClient
      .getSettings()
      .then((loaded) => {
        if (mounted) setSettings({ ...defaultUserSettings, ...loaded });
      })
      .catch(() => {
        if (mounted) setSettings(defaultUserSettings);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      settings,
      isLoading,
      async saveSettings(input) {
        const saved = await apiClient.updateSettings(input);
        setSettings({ ...defaultUserSettings, ...saved });
      }
    }),
    [settings, isLoading]
  );

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}
