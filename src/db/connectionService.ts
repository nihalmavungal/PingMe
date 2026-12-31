import { db, PRIMARY_SETTINGS_ID, type PingMeDatabase } from './database';
import type { Connection, SocialLink } from '@/types';
import { connectionSchema } from '@/schemas';
import { createId } from '@/lib/utils';
import { mergeConnectionData } from '@/services/duplicates';

export type ConnectionInput = {
  fullName: string;
  avatar?: string;
  phone?: string;
  email?: string;
  organisation?: string;
  designation?: string;
  location?: string;
  website?: string;
  bio?: string;
  socialLinks?: SocialLink[];
  notes?: string;
  tags?: string[];
  eventId?: string | null;
  metAt?: string;
  isFavourite?: boolean;
};

export async function listConnections(database: PingMeDatabase = db): Promise<Connection[]> {
  return database.connections.orderBy('metAt').reverse().toArray();
}

export async function getConnection(id: string, database: PingMeDatabase = db): Promise<Connection | undefined> {
  return database.connections.get(id);
}

export async function createConnection(
  input: ConnectionInput,
  database: PingMeDatabase = db,
): Promise<Connection> {
  const now = new Date().toISOString();
  let eventId = input.eventId;

  // Automatically associate with active event when eventId is undefined
  if (eventId === undefined) {
    const settings = await database.settings.get(PRIMARY_SETTINGS_ID);
    eventId = settings?.activeEventId ?? null;
  }

  const candidate: Connection = {
    id: createId(),
    fullName: input.fullName.trim(),
    avatar: input.avatar,
    phone: input.phone?.trim() || undefined,
    email: input.email?.trim() || undefined,
    organisation: input.organisation?.trim() || undefined,
    designation: input.designation?.trim() || undefined,
    location: input.location?.trim() || undefined,
    website: input.website?.trim() || undefined,
    bio: input.bio?.trim() || undefined,
    socialLinks: input.socialLinks ?? [],
    notes: input.notes?.trim() || undefined,
    tags: Array.from(new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean))),
    eventId: eventId ?? null,
    metAt: input.metAt || now,
    isFavourite: Boolean(input.isFavourite),
    createdAt: now,
    updatedAt: now,
  };

  const validated = connectionSchema.parse(candidate);
  await database.connections.add(validated);
  return validated;
}

export async function updateConnection(
  id: string,
  updates: Partial<ConnectionInput>,
  database: PingMeDatabase = db,
): Promise<Connection> {
  const existing = await database.connections.get(id);
  if (!existing) {
    throw new Error('Connection not found.');
  }

  const merged: Connection = {
    ...existing,
    fullName: updates.fullName !== undefined ? updates.fullName.trim() : existing.fullName,
    avatar: updates.avatar !== undefined ? updates.avatar : existing.avatar,
    phone: updates.phone !== undefined ? updates.phone.trim() || undefined : existing.phone,
    email: updates.email !== undefined ? updates.email.trim() || undefined : existing.email,
    organisation: updates.organisation !== undefined ? updates.organisation.trim() || undefined : existing.organisation,
    designation: updates.designation !== undefined ? updates.designation.trim() || undefined : existing.designation,
    location: updates.location !== undefined ? updates.location.trim() || undefined : existing.location,
    website: updates.website !== undefined ? updates.website.trim() || undefined : existing.website,
    bio: updates.bio !== undefined ? updates.bio.trim() || undefined : existing.bio,
    socialLinks: updates.socialLinks !== undefined ? updates.socialLinks : existing.socialLinks,
    notes: updates.notes !== undefined ? updates.notes.trim() || undefined : existing.notes,
    tags:
      updates.tags !== undefined
        ? Array.from(new Set(updates.tags.map((t) => t.trim()).filter(Boolean)))
        : existing.tags,
    eventId: updates.eventId !== undefined ? updates.eventId : existing.eventId,
    metAt: updates.metAt !== undefined ? updates.metAt : existing.metAt,
    isFavourite: updates.isFavourite !== undefined ? updates.isFavourite : existing.isFavourite,
    updatedAt: new Date().toISOString(),
  };

  const validated = connectionSchema.parse(merged);
  await database.connections.put(validated);
  return validated;
}

export async function mergeIntoConnection(
  existingId: string,
  incoming: Partial<ConnectionInput>,
  database: PingMeDatabase = db,
): Promise<Connection> {
  const existing = await database.connections.get(existingId);
  if (!existing) throw new Error('Existing connection not found.');
  const merged = mergeConnectionData(existing, incoming);
  const validated = connectionSchema.parse(merged);
  await database.connections.put(validated);
  return validated;
}

export async function toggleFavourite(id: string, database: PingMeDatabase = db): Promise<boolean> {
  const existing = await database.connections.get(id);
  if (!existing) return false;
  const next = !existing.isFavourite;
  await database.connections.update(id, {
    isFavourite: next,
    updatedAt: new Date().toISOString(),
  });
  return next;
}

export async function deleteConnection(id: string, database: PingMeDatabase = db): Promise<void> {
  await database.connections.delete(id);
}
