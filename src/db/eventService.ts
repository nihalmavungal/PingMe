import { db, PRIMARY_SETTINGS_ID, ensureSettings, type PingMeDatabase } from './database';
import type { NetworkingEvent } from '@/types';
import { eventSchema } from '@/schemas';
import { createId } from '@/lib/utils';

export type EventInput = {
  name: string;
  location?: string;
  description?: string;
  startDate: string;
  endDate?: string;
};

export async function listEvents(database: PingMeDatabase = db): Promise<NetworkingEvent[]> {
  return database.events.orderBy('startDate').reverse().toArray();
}

export async function createEvent(input: EventInput, database: PingMeDatabase = db): Promise<NetworkingEvent> {
  const now = new Date().toISOString();
  const candidate: NetworkingEvent = {
    id: createId(),
    name: input.name.trim(),
    location: input.location?.trim() || undefined,
    description: input.description?.trim() || undefined,
    startDate: input.startDate || now,
    endDate: input.endDate || undefined,
    createdAt: now,
  };
  const validated = eventSchema.parse(candidate);
  await database.events.add(validated);
  return validated;
}

export async function updateEvent(
  id: string,
  updates: Partial<EventInput>,
  database: PingMeDatabase = db,
): Promise<NetworkingEvent> {
  const existing = await database.events.get(id);
  if (!existing) throw new Error('Event not found.');
  const candidate: NetworkingEvent = {
    ...existing,
    name: updates.name !== undefined ? updates.name.trim() : existing.name,
    location: updates.location !== undefined ? updates.location.trim() || undefined : existing.location,
    description: updates.description !== undefined ? updates.description.trim() || undefined : existing.description,
    startDate: updates.startDate !== undefined ? updates.startDate : existing.startDate,
    endDate: updates.endDate !== undefined ? updates.endDate || undefined : existing.endDate,
  };
  const validated = eventSchema.parse(candidate);
  await database.events.put(validated);
  return validated;
}

export async function deleteEvent(id: string, database: PingMeDatabase = db): Promise<void> {
  await database.transaction('rw', database.events, database.connections, database.settings, async () => {
    await database.events.delete(id);
    // Clear active event if deleted
    const settings = await database.settings.get(PRIMARY_SETTINGS_ID);
    if (settings?.activeEventId === id) {
      await database.settings.update(PRIMARY_SETTINGS_ID, { activeEventId: null });
    }
    // Unlink connections referencing the deleted event without deleting contacts
    await database.connections.where('eventId').equals(id).modify({ eventId: null });
  });
}

export async function setActiveEvent(eventId: string | null, database: PingMeDatabase = db): Promise<void> {
  await ensureSettings(database);
  await database.settings.update(PRIMARY_SETTINGS_ID, { activeEventId: eventId });
}
