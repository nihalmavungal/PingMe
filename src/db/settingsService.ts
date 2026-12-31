import { db, ensureSettings, PRIMARY_SETTINGS_ID, type PingMeDatabase } from './database';
import type { AppSettings, ThemeMode } from '@/types';
import { applyThemeToDocument } from '@/hooks/useTheme';

export async function getSettings(database: PingMeDatabase = db): Promise<AppSettings> {
  return ensureSettings(database);
}

export async function updateSettings(
  partial: Partial<Omit<AppSettings, 'id'>>,
  database: PingMeDatabase = db,
): Promise<AppSettings> {
  const current = await ensureSettings(database);
  const next: AppSettings = { ...current, ...partial, id: PRIMARY_SETTINGS_ID };
  await database.settings.put(next);
  return next;
}

export async function setTheme(theme: ThemeMode, database: PingMeDatabase = db): Promise<void> {
  const resolved: 'light' | 'dark' = theme === 'dark' ? 'dark' : 'light';
  applyThemeToDocument(resolved);
  await updateSettings({ theme: resolved }, database);
}

export async function markOnboardingCompleted(database: PingMeDatabase = db): Promise<void> {
  await updateSettings({ onboardingCompleted: true }, database);
}
