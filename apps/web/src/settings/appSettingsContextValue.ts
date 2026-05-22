import { createContext } from "react";
import type { UserSettings } from "../types/domain";

export interface AppSettingsContextValue {
  settings: UserSettings;
  isLoading: boolean;
  saveSettings(input: UserSettings): Promise<void>;
}

export const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);
