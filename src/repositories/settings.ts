import { getDb, notifyChange } from '@/database/core';
import { DEFAULT_ACCENT } from '@/constants/theme';
import { isColor } from '@/domain/colors';
import type { NotificationPreferences } from '@/domain/notificationPlan';

export interface Settings {
  name: string;
  theme: 'auto' | 'light' | 'dark';
  accentLight: string;
  accentDark: string;
  notifications: NotificationPreferences;
  /** A pessoa já respondeu ao convite do passeio guiado. */
  tourSeen: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  theme: 'auto',
  accentLight: DEFAULT_ACCENT,
  accentDark: DEFAULT_ACCENT,
  notifications: {
    enabled: { reminder: true, event: true, medication: true, task: true },
    hideHealthDetails: true,
  },
  tourSeen: false,
};

export async function loadSettings(): Promise<Settings> {
  const rows = await getDb().getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings', []);
  const s: Settings = { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)])) };
  if (!isColor(s.accentLight)) s.accentLight = DEFAULT_ACCENT;
  if (!isColor(s.accentDark)) s.accentDark = DEFAULT_ACCENT;
  return s;
}

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
  await getDb().runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, JSON.stringify(value)]);
  notifyChange();
}
