import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PingMeDatabase } from '@/db/database';
import {
  createConnection,
  deleteConnection,
  getConnection,
  listConnections,
  updateConnection,
} from '@/db/connectionService';
import { createEvent, setActiveEvent } from '@/db/eventService';

describe('connections & events database services', () => {
  let testDb: PingMeDatabase;

  beforeEach(() => {
    testDb = new PingMeDatabase(`PingMeTest-${Math.random().toString(36).slice(2)}`);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates, edits, lists, and deletes a connection', async () => {
    const created = await createConnection(
      {
        fullName: 'Ananya Rao',
        email: 'ananya@example.com',
        designation: 'Systems Engineer',
        tags: ['rust', 'linux'],
      },
      testDb,
    );

    expect(created.id).toBeTruthy();
    expect(created.fullName).toBe('Ananya Rao');

    const updated = await updateConnection(
      created.id,
      { notes: 'Met at FOSS Meetup', isFavourite: true },
      testDb,
    );
    expect(updated.notes).toBe('Met at FOSS Meetup');
    expect(updated.isFavourite).toBe(true);

    const all = await listConnections(testDb);
    expect(all).toHaveLength(1);

    await deleteConnection(created.id, testDb);
    expect(await getConnection(created.id, testDb)).toBeUndefined();
  });

  it('automatically associates new connections with the active event', async () => {
    const ev = await createEvent(
      {
        name: 'IEDC Summit',
        location: 'Kochi',
        startDate: '2026-10-12T00:00:00.000Z',
      },
      testDb,
    );
    await setActiveEvent(ev.id, testDb);

    const conn = await createConnection({ fullName: 'Arjun', designation: 'Embedded dev' }, testDb);
    expect(conn.eventId).toBe(ev.id);
  });
});
