import { describe, expect, it } from 'vitest';
import { findDuplicateMatches, mergeConnectionData } from '@/services/duplicates';
import type { Connection } from '@/types';

const baseConnection: Connection = {
  id: 'c1',
  fullName: 'Rahul Kumar',
  phone: '+91 98765 43210',
  email: 'rahul@startup.io',
  organisation: 'LaunchPad',
  designation: 'Founder',
  socialLinks: [{ id: 's1', platform: 'github', url: 'https://github.com/rahulk' }],
  tags: ['founder'],
  notes: 'Met at pitch night.',
  eventId: null,
  metAt: '2026-02-01T10:00:00.000Z',
  isFavourite: false,
  createdAt: '2026-02-01T10:00:00.000Z',
  updatedAt: '2026-02-01T10:00:00.000Z',
};

describe('duplicate detection', () => {
  it('detects matching phone numbers across formatting differences', () => {
    const matches = findDuplicateMatches({ phone: '98765-43210' }, [baseConnection]);
    expect(matches).toHaveLength(1);
    expect(matches[0].reasons).toContain('phone');
  });

  it('detects matching emails case-insensitively', () => {
    const matches = findDuplicateMatches({ email: '  RAHUL@STARTUP.IO ' }, [baseConnection]);
    expect(matches).toHaveLength(1);
    expect(matches[0].reasons).toContain('email');
  });

  it('detects matching social URLs ignoring protocol and trailing slash', () => {
    const matches = findDuplicateMatches(
      { socialLinks: [{ id: 'x', platform: 'github', url: 'http://www.github.com/rahulk/' }] },
      [baseConnection],
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].reasons).toContain('social');
  });

  it('returns empty array when no fields match', () => {
    const matches = findDuplicateMatches(
      { phone: '1234567890', email: 'other@example.com' },
      [baseConnection],
    );
    expect(matches).toHaveLength(0);
  });

  it('merges contact fields, tags, notes, and unique social links', () => {
    const merged = mergeConnectionData(baseConnection, {
      location: 'Bengaluru',
      tags: ['founder', 'robotics'],
      notes: 'Follow up about seed round.',
      socialLinks: [
        { id: 's2', platform: 'github', url: 'https://github.com/rahulk/' },
        { id: 's3', platform: 'linkedin', url: 'https://linkedin.com/in/rahulk' },
      ],
      isFavourite: true,
    });
    expect(merged.location).toBe('Bengaluru');
    expect(merged.tags).toEqual(['founder', 'robotics']);
    expect(merged.socialLinks).toHaveLength(2);
    expect(merged.notes).toContain('Met at pitch night.');
    expect(merged.notes).toContain('Follow up about seed round.');
    expect(merged.isFavourite).toBe(true);
  });
});
