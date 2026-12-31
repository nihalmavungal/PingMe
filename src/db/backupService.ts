import {
  db,
  createDefaultSettings,
  ensureSettings,
  PRIMARY_PROFILE_ID,
  PRIMARY_SETTINGS_ID,
  CURRENT_DB_VERSION,
  type PingMeDatabase,
} from './database';
import type { BackupData, Connection, NetworkingEvent } from '@/types';
import { backupSchema } from '@/schemas';
import { mergeConnectionData } from '@/services/duplicates';
import { findDuplicateMatches } from '@/services/duplicates';

export const MAX_IMPORT_BYTES = 15 * 1024 * 1024;

export interface RestoreResult {
  mode: 'merge' | 'replace';
  connectionsImported: number;
  connectionsMerged: number;
  eventsImported: number;
  profileUpdated: boolean;
}

export async function createBackupPayload(database: PingMeDatabase = db): Promise<BackupData> {
  const [profile, connections, events, settings] = await Promise.all([
    database.profile.get(PRIMARY_PROFILE_ID),
    database.connections.toArray(),
    database.events.toArray(),
    ensureSettings(database),
  ]);

  const exportedAt = new Date().toISOString();
  await database.settings.update(PRIMARY_SETTINGS_ID, { lastBackupAt: exportedAt });

  return {
    app: 'Machaa',
    version: 1,
    exportedAt,
    profile: profile ?? null,
    connections,
    events,
    settings: {
      theme: settings.theme,
      activeEventId: settings.activeEventId,
      onboardingCompleted: settings.onboardingCompleted,
      sharingPreferences: settings.sharingPreferences,
      publicBaseUrl: settings.publicBaseUrl,
      databaseVersion: CURRENT_DB_VERSION,
    },
  };
}

export function parseAndValidateBackup(rawJson: string): BackupData {
  if (rawJson.length > MAX_IMPORT_BYTES) {
    throw new Error('Backup file is too large (maximum 15 MB).');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  const result = backupSchema.safeParse(parsed);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path?.join('.') || 'root';
    throw new Error(`Invalid backup format at "${path}": ${issue?.message ?? 'Unknown error'}`);
  }

  return result.data as BackupData;
}

export async function restoreBackup(
  backup: BackupData,
  mode: 'merge' | 'replace',
  database: PingMeDatabase = db,
): Promise<RestoreResult> {
  let connectionsImported = 0;
  let connectionsMerged = 0;
  let eventsImported = 0;
  let profileUpdated = false;

  await database.transaction(
    'rw',
    database.profile,
    database.connections,
    database.events,
    database.settings,
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          database.profile.clear(),
          database.connections.clear(),
          database.events.clear(),
        ]);

        if (backup.profile) {
          await database.profile.put({ ...backup.profile, id: PRIMARY_PROFILE_ID });
          profileUpdated = true;
        }
        if (backup.events.length > 0) {
          await database.events.bulkPut(backup.events);
          eventsImported = backup.events.length;
        }
        if (backup.connections.length > 0) {
          await database.connections.bulkPut(backup.connections);
          connectionsImported = backup.connections.length;
        }

        const currentSettings = await ensureSettings(database);
        await database.settings.put({
          ...currentSettings,
          ...backup.settings,
          id: PRIMARY_SETTINGS_ID,
          onboardingCompleted: Boolean(backup.profile) || Boolean(backup.settings?.onboardingCompleted),
          databaseVersion: CURRENT_DB_VERSION,
        });
      } else {
        // Merge mode
        const existingProfile = await database.profile.get(PRIMARY_PROFILE_ID);
        if (!existingProfile && backup.profile) {
          await database.profile.put({ ...backup.profile, id: PRIMARY_PROFILE_ID });
          profileUpdated = true;
        }

        const existingEvents = await database.events.toArray();
        const existingEventIds = new Set(existingEvents.map((e) => e.id));
        const newEvents: NetworkingEvent[] = backup.events.filter((e) => !existingEventIds.has(e.id));
        if (newEvents.length > 0) {
          await database.events.bulkPut(newEvents);
          eventsImported = newEvents.length;
        }

        const existingConnections = await database.connections.toArray();
        const byId = new Map<string, Connection>(existingConnections.map((c) => [c.id, c]));

        for (const incoming of backup.connections) {
          const sameId = byId.get(incoming.id);
          if (sameId) {
            const merged = mergeConnectionData(sameId, incoming);
            await database.connections.put(merged);
            byId.set(merged.id, merged);
            connectionsMerged++;
            continue;
          }

          const dupes = findDuplicateMatches(incoming, Array.from(byId.values()));
          if (dupes.length > 0) {
            const merged = mergeConnectionData(dupes[0].existing, incoming);
            await database.connections.put(merged);
            byId.set(merged.id, merged);
            connectionsMerged++;
          } else {
            await database.connections.put(incoming);
            byId.set(incoming.id, incoming);
            connectionsImported++;
          }
        }
      }
    },
  );

  return {
    mode,
    connectionsImported,
    connectionsMerged,
    eventsImported,
    profileUpdated,
  };
}

function escapeCsvCell(value?: string | number | boolean | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportConnectionsToCsv(connections: Connection[], events: NetworkingEvent[]): string {
  const eventMap = new Map(events.map((e) => [e.id, e.name]));
  const headers = [
    'Full Name',
    'Designation',
    'Organisation',
    'Phone',
    'Email',
    'Location',
    'Website',
    'Social Links',
    'Event',
    'Met At',
    'Tags',
    'Favourite',
    'Notes',
  ];

  const rows = connections.map((c) => [
    escapeCsvCell(c.fullName),
    escapeCsvCell(c.designation),
    escapeCsvCell(c.organisation),
    escapeCsvCell(c.phone),
    escapeCsvCell(c.email),
    escapeCsvCell(c.location),
    escapeCsvCell(c.website),
    escapeCsvCell(c.socialLinks.map((l) => l.url).join(' | ')),
    escapeCsvCell(c.eventId ? eventMap.get(c.eventId) ?? '' : ''),
    escapeCsvCell(c.metAt),
    escapeCsvCell(c.tags.join(', ')),
    escapeCsvCell(c.isFavourite ? 'Yes' : 'No'),
    escapeCsvCell(c.notes),
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

export async function wipeAllLocalData(database: PingMeDatabase = db): Promise<void> {
  await database.transaction(
    'rw',
    database.profile,
    database.connections,
    database.events,
    database.settings,
    async () => {
      await Promise.all([
        database.profile.clear(),
        database.connections.clear(),
        database.events.clear(),
        database.settings.clear(),
      ]);
      await database.settings.put(createDefaultSettings());
    },
  );
}
