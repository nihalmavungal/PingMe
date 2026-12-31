import { describe, expect, it } from 'vitest';
import LZString from 'lz-string';
import {
  buildCompactPayload,
  decodeProfilePayload,
  encodeProfileForSharing,
  encodeProfilePayload,
  evaluateQrSize,
  extractEncodedPayloadFromScan,
  MAX_ENCODED_LENGTH,
} from '@/services/qrCodec';
import { DEFAULT_SHARING_PREFERENCES, type Profile } from '@/types';

const sampleProfile: Profile = {
  id: 'me',
  fullName: 'Arjun Menon',
  avatar: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  bio: 'Embedded systems developer building robotics tools.',
  designation: 'Firmware Engineer',
  organisation: 'OpenRobotic',
  phone: '+91 98765 43210',
  email: 'arjun@example.com',
  location: 'Kochi, India',
  website: 'https://arjun.dev',
  socialLinks: [
    { id: '1', platform: 'github', url: 'https://github.com/arjunmenon', share: true },
    { id: '2', platform: 'linkedin', url: 'https://linkedin.com/in/arjun-hidden', share: false },
    { id: '3', platform: 'custom', label: 'Notes', url: 'https://notes.arjun.dev', share: true },
  ],
  sharingPreferences: { ...DEFAULT_SHARING_PREFERENCES },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('qrCodec', () => {
  it('encodes and decodes a full profile round-trip without avatar', () => {
    const result = encodeProfileForSharing(sampleProfile, {
      baseUrl: 'https://example.github.io/pingme',
    });

    expect(result.url).toMatch(/^https:\/\/example\.github\.io\/pingme\/#\/p\/.+/);
    expect(result.payload.v).toBe(1);
    expect(JSON.stringify(result.payload)).not.toContain('data:image');
    // Hidden link should be excluded
    expect(result.payload.s).toHaveLength(2);

    const extracted = extractEncodedPayloadFromScan(result.url);
    expect(extracted).toBe(result.encoded);

    const decoded = decodeProfilePayload(extracted!);
    expect(decoded.fullName).toBe('Arjun Menon');
    // Automatically resolves GitHub avatar when no explicit avatarUrl is provided
    expect(decoded.avatar).toBe('https://github.com/arjunmenon.png?size=200');
    expect(decoded.designation).toBe('Firmware Engineer');
    expect(decoded.organisation).toBe('OpenRobotic');
    expect(decoded.phone).toBe('+91 98765 43210');
    expect(decoded.email).toBe('arjun@example.com');
    expect(decoded.website).toBe('https://arjun.dev');
    expect(decoded.socialLinks).toHaveLength(2);
    expect(decoded.socialLinks[0].platform).toBe('github');
    expect(decoded.socialLinks[1].label).toBe('Notes');
  });

  it('respects sharing preference toggles', () => {
    const payload = buildCompactPayload(sampleProfile, {
      ...DEFAULT_SHARING_PREFERENCES,
      phone: false,
      email: false,
      bio: false,
      socialLinks: false,
    });
    expect(payload.p).toBeUndefined();
    expect(payload.e).toBeUndefined();
    expect(payload.b).toBeUndefined();
    expect(payload.s).toBeUndefined();
    expect(payload.n).toBe('Arjun Menon');
  });

  it('rejects unsafe URLs inside social links and payload', () => {
    const malicious = {
      v: 1,
      n: 'Evil',
      s: [['cu', 'javascript:alert(1)']],
    };
    const encoded = LZString.compressToEncodedURIComponent(JSON.stringify(malicious));
    expect(() => decodeProfilePayload(encoded)).toThrow();
  });

  it('rejects invalid, empty, corrupted, and wrong-version payloads', () => {
    expect(() => decodeProfilePayload('')).toThrow();
    expect(() => decodeProfilePayload('not-valid-lzstring!!!')).toThrow();

    const wrongVersion = LZString.compressToEncodedURIComponent(JSON.stringify({ v: 99, n: 'Test' }));
    expect(() => decodeProfilePayload(wrongVersion)).toThrow();

    const oversized = 'a'.repeat(MAX_ENCODED_LENGTH + 1);
    expect(() => decodeProfilePayload(oversized)).toThrow();
  });

  it('evaluates QR density warnings accurately', () => {
    expect(evaluateQrSize('a'.repeat(200), 'a'.repeat(150)).level).toBe('good');
    expect(evaluateQrSize('a'.repeat(800), 'a'.repeat(700)).level).toBe('moderate');
    expect(evaluateQrSize('a'.repeat(1300), 'a'.repeat(1200)).level).toBe('large');
    expect(evaluateQrSize('a'.repeat(5000), 'a'.repeat(4200)).level).toBe('too_large');
  });

  it('encodes explicit https avatarUrl and rejects unsafe avatar schemes', () => {
    const withUrl = {
      ...sampleProfile,
      avatarUrl: 'https://example.com/photo.jpg',
    };
    const encoded = encodeProfileForSharing(withUrl);
    expect(encoded.payload.a).toBe('https://example.com/photo.jpg');
    expect(decodeProfilePayload(encoded.encoded).avatar).toBe('https://example.com/photo.jpg');

    const unsafe = LZString.compressToEncodedURIComponent(
      JSON.stringify({ v: 1, n: 'Bad', a: 'javascript:alert(1)' }),
    );
    expect(() => decodeProfilePayload(unsafe)).toThrow();
  });

  it('does not extract payloads from arbitrary URLs', () => {
    expect(extractEncodedPayloadFromScan('https://evil.example.com/phish')).toBeNull();
    expect(extractEncodedPayloadFromScan('mailto:test@example.com')).toBeNull();
    const encoded = encodeProfilePayload({ v: 1, n: 'Fathima' });
    expect(extractEncodedPayloadFromScan(`#/p/${encoded}`)).toBe(encoded);
  });
});
