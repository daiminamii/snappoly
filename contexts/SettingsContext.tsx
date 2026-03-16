import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppSettings } from '../types/Settings';
import { DEFAULT_SETTINGS } from '../types/Settings';

const STORAGE_KEY = '@snappoly/settings';

interface SettingsContextValue {
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetSettings: () => void;
  isLoaded: boolean;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  updateSettings: () => {},
  resetSettings: () => {},
  isLoaded: false,
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  // AsyncStorage から読み込み
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => {
        if (json) {
          const saved = JSON.parse(json) as Partial<AppSettings>;
          setSettings({ ...DEFAULT_SETTINGS, ...saved });
        }
      })
      .catch(() => {})
      .finally(() => setIsLoaded(true));
  }, []);

  // 部分更新 + 永続化
  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [],
  );

  // デフォルトにリセット
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS)).catch(() => {});
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings, isLoaded }}>
      {children}
    </SettingsContext.Provider>
  );
}

/** 設定値の読み取り */
export function useSettings(): AppSettings {
  return useContext(SettingsContext).settings;
}

/** 設定の部分更新 */
export function useUpdateSettings(): (partial: Partial<AppSettings>) => void {
  return useContext(SettingsContext).updateSettings;
}

/** 設定のリセット */
export function useResetSettings(): () => void {
  return useContext(SettingsContext).resetSettings;
}

/** 設定のロード完了状態 */
export function useSettingsLoaded(): boolean {
  return useContext(SettingsContext).isLoaded;
}
