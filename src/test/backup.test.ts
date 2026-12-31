import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PingMeDatabase } from '@/db/database';
import { saveProfile } from '@/db/profileService';
import { createConnection, listConnections } from '@/db/connectionService';
import { createEvent, listEvents } from '@/db/eventService';
import {
  createBackupPayload,
  exportConnectionsToCsv,
  parseAndValidateBackup,
  restoreBackup,
  wipeAllLocalData,
} from '@/db/backupService';

describe('backup and restore', () => {
  let dbA: PingMeDatabase;
  let dbB: PingMeDatabase;

  beforeEach(() => {
    dbA = new PingMeDatabase(`PingMeBackupA-${Math.random().toString(36).slice(2)}`);
    dbB = new PingMeDatabase(`PingMeBackupB-${Math.random().toString(36).slice(2)}`);
  });

  afterEach(async () => {
    await dbA.delete();
    await dbB.delete();
  });

  it('exports, validates, and restores in replace mode', async () => {
    await saveProfile({ fullName: 'Me', email: 'me@example.com', socialLinks: [] }, dbA);
    const ev = await createEvent({ name: 'Hackathon', startDate: '2026-05-01T00:00:00.000Z' }, dbA);
    await createConnection({ fullName: 'Bob', email: 'bob@example.com', eventId: ev.id }, dbA);

    const payload = await createBackupPayload(dbA);
    const json = JSON.stringify(payload);
    const parsed = parseAndValidateBackup(json);

    expect(parsed.app).toBe('Machaa');
    expect(parsed.connections).toHaveLength(1);

    const legacyParsed = parseAndValidateBackup(
      JSON.stringify({ ...payload, app: 'PingMe' }),
    );
    expect(legacyParsed.app).toBe('PingMe');

    const result = await restoreBackup(parsed, 'replace', dbB);
    expect(result.profileUpdated).toBe(true);
    expect(result.connectionsImported).toBe(1);
    expect(result.eventsImported).toBe(1);

    expect(await listConnections(dbB)).toHaveLength(1);
    expect(await listEvents(dbB)).toHaveLength(1);
  });

  it('merges backups and deduplicates contacts by email', async () => {
    await createConnection({ fullName: 'Bob', email: 'bob@example.com', tags: ['a'] }, dbA);
    await createConnection({ fullName: 'Bob Updated', email: 'bob@example.com', phone: '9876543210', tags: ['b'] }, dbB);
    await createConnection({ fullName: 'Carol', email: 'carol@example.com' }, dbB);

    const backupFromB = await createBackupPayload(dbB);
    const res = await restoreBackup(backupFromB, 'merge', dbA);

    expect(res.connectionsMerged).toBe(1);
    expect(res.connectionsImported).toBe(1);

    const conns = await listConnections(dbA);
    expect(conns).toHaveLength(2);
    const bob = conns.find((c) => c.email === 'bob@example.com');
    expect(bob?.phone).toBe('9876543210');
    expect(bob?.tags).toEqual(expect.arrayContaining(['a', 'b']));
  });

  it('rejects malformed backup JSON and exports CSV safely', async () => {
    expect(() => parseAndValidateBackup('not json')).toThrow();
    expect(() => parseAndValidateBackup(JSON.stringify({ app: 'Wrong', version: 1 }))).toThrow();

    const ev = await createEvent({ name: 'Summit', startDate: '2026-06-01T00:00:00.000Z' }, dbA);
    const conn = await createConnection(
      { fullName: 'Nair, Priya', notes: 'Line "quoted"', eventId: ev.id },
      dbA,
    );
    const csv = exportConnectionsToCsv([conn], [ev]);
    expect(csv).toContain('"Nair, Priya"');
    expect(csv).toContain('"Line ""quoted"""');
    expect(csv).toContain('Summit');

    await wipeAllLocalData(dbA);
    expect(await listConnections(dbA)).toHaveLength(0);
  });
});
