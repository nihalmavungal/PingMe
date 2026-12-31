import { useLiveQuery } from 'dexie-react-hooks';
import { db, PRIMARY_PROFILE_ID, PRIMARY_SETTINGS_ID, createDefaultSettings } from '@/db/database';
import type { AppSettings, Connection, NetworkingEvent, Profile } from '@/types';

export function useProfile(): { profile: Profile | undefined; loading: boolean } {
  const result = useLiveQuery(async () => {
    const profile = await db.profile.get(PRIMARY_PROFILE_ID);
    return { profile: profile ?? null };
  }, []);
  return {
    profile: result?.profile ?? undefined,
    loading: result === undefined,
  };
}

export function useSettings(): { settings: AppSettings; loading: boolean } {
  const result = useLiveQuery(async () => {
    const s = await db.settings.get(PRIMARY_SETTINGS_ID);
    return s ?? createDefaultSettings();
  }, []);
  return {
    settings: result ?? createDefaultSettings(),
    loading: result === undefined,
  };
}

export function useConnections(): { connections: Connection[]; loading: boolean } {
  const result = useLiveQuery(() => db.connections.orderBy('metAt').reverse().toArray(), []);
  return {
    connections: result ?? [],
    loading: result === undefined,
  };
}

export function useConnection(id?: string): { connection: Connection | undefined; loading: boolean } {
  const result = useLiveQuery(async () => {
    if (!id) return null;
    const item = await db.connections.get(id);
    return item ?? null;
  }, [id]);
  return {
    connection: result ?? undefined,
    loading: result === undefined,
  };
}

export function useEvents(): { events: NetworkingEvent[]; loading: boolean } {
  const result = useLiveQuery(() => db.events.orderBy('startDate').reverse().toArray(), []);
  return {
    events: result ?? [],
    loading: result === undefined,
  };
}

export function useActiveEvent(): NetworkingEvent | undefined {
  const { settings } = useSettings();
  const { events } = useEvents();
  if (!settings.activeEventId) return undefined;
  return events.find((e) => e.id === settings.activeEventId);
}
