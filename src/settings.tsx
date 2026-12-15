import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { Temporal, type Weekday } from './core';
import { useStoredState } from './storage';

export type Theme = 'system' | 'dark' | 'light';

export interface Settings {
  /** IANA zone, or null to follow the device. */
  readonly timeZone: string | null;
  readonly weekStart: Weekday;
  readonly theme: Theme;
}

const DEFAULTS: Settings = { timeZone: null, weekStart: 1, theme: 'system' };

function isSettings(v: unknown): v is Settings {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    (s.timeZone === null || typeof s.timeZone === 'string') &&
    (s.weekStart === 1 || s.weekStart === 7) &&
    (s.theme === 'system' || s.theme === 'dark' || s.theme === 'light')
  );
}

interface SettingsContextValue {
  readonly settings: Settings;
  /** The zone actually in use (setting or device). */
  readonly timeZone: string;
  readonly deviceTimeZone: string;
  readonly update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useStoredState<Settings>('jt.settings', DEFAULTS, isSettings);
  const deviceTimeZone = useMemo(() => Temporal.Now.timeZoneId(), []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      timeZone: settings.timeZone ?? deviceTimeZone,
      deviceTimeZone,
      update: (patch) => setSettings((prev) => ({ ...prev, ...patch })),
    }),
    [settings, deviceTimeZone, setSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
