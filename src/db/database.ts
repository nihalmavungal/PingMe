import Dexie, { type Table } from 'dexie';
import type { AppSettings, Connection, NetworkingEvent, Profile } from '@/types';
import { DEFAULT_SHARING_PREFERENCES } from '@/types';

export const CURRENT_DB_VERSION = 2;
export const PRIMARY_PROFILE_ID = 'me';
export const PRIMARY_SETTINGS_ID = 'app-settings';

export class PingMeDatabase extends Dexie {
  profile!: Table<Profile, string>;
  connections!: Table<Connection, string>;
  events!: Table<NetworkingEvent, string>;
  settings!: Table<AppSettings, string>;

  constructor(name = 'PingMeDB') {
    super(name);

    // v1: initial schema
    this.version(1).stores({
      profile: 'id',
      connections: 'id, fullName, eventId, isFavourite, metAt, createdAt, *tags',
      events: 'id, name, startDate, createdAt',
      settings: 'id',
    });

    // v2: adds website index-free support & ensures lastBackupAt / publicBaseUrl / updatedAt defaults
    this.version(2)
      .stores({
        profile: 'id',
        connections: 'id, fullName, email, phone, eventId, isFavourite, metAt, createdAt, *tags',
        events: 'id, name, startDate, createdAt',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        await tx
          .table('settings')
          .toCollection()
          .modify((setting: AppSettings) => {
            setting.databaseVersion = 2;
            if (!setting.sharingPreferences) {
              setting.sharingPreferences = { ...DEFAULT_SHARING_PREFERENCES };
            }
            if (setting.lastBackupAt === undefined) {
              setting.lastBackupAt = null;
            }
          });

        await tx
          .table('connections')
          .toCollection()
          .modify((conn: Connection) => {
            if (!Array.isArray(conn.tags)) conn.tags = [];
            if (!Array.isArray(conn.socialLinks)) conn.socialLinks = [];
            if (typeof conn.isFavourite !== 'boolean') conn.isFavourite = false;
          });
      });
  }
}

export const db = new PingMeDatabase();

export function createDefaultSettings(): AppSettings {
  return {
    id: PRIMARY_SETTINGS_ID,
    theme: 'light',
    activeEventId: null,
    onboardingCompleted: false,
    databaseVersion: CURRENT_DB_VERSION,
    sharingPreferences: { ...DEFAULT_SHARING_PREFERENCES },
    lastBackupAt: null,
    publicBaseUrl: null,
  };
}

export async function ensureSettings(database: PingMeDatabase = db): Promise<AppSettings> {
  const existing = await database.settings.get(PRIMARY_SETTINGS_ID);
  if (existing) return existing;
  const defaults = createDefaultSettings();
  await database.settings.put(defaults);
  return defaults;
}
