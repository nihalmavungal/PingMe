import type { Connection, DecodedProfile, SocialLink } from '@/types';
import { createId, isSafeUrl } from '@/lib/utils';
import { PLATFORM_BY_ID } from '@/lib/socialPlatforms';

interface VCardInput {
  fullName: string;
  designation?: string;
  organisation?: string;
  phone?: string;
  email?: string;
  location?: string;
  website?: string;
  bio?: string;
  notes?: string;
  socialLinks?: SocialLink[];
}

export function escapeVCardValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function unescapeVCardValue(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

function splitName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: parts[0] ?? '', last: '' };
  return {
    first: parts.slice(0, -1).join(' '),
    last: parts[parts.length - 1],
  };
}

export function generateVCard(input: VCardInput): string {
  const lines: string[] = ['BEGIN:VCARD', 'VERSION:3.0'];

  const fullName = input.fullName.trim() || 'Unknown';
  const { first, last } = splitName(fullName);
  lines.push(`FN:${escapeVCardValue(fullName)}`);
  lines.push(`N:${escapeVCardValue(last)};${escapeVCardValue(first)};;;`);

  if (input.organisation?.trim()) {
    lines.push(`ORG:${escapeVCardValue(input.organisation.trim())}`);
  }
  if (input.designation?.trim()) {
    lines.push(`TITLE:${escapeVCardValue(input.designation.trim())}`);
  }
  if (input.phone?.trim()) {
    lines.push(`TEL;TYPE=CELL:${input.phone.trim().replace(/[\r\n]/g, '')}`);
  }
  if (input.email?.trim()) {
    lines.push(`EMAIL;TYPE=INTERNET:${input.email.trim().replace(/[\r\n]/g, '')}`);
  }
  if (input.location?.trim()) {
    lines.push(`ADR;TYPE=HOME:;;${escapeVCardValue(input.location.trim())};;;;`);
  }
  if (input.website?.trim() && isSafeUrl(input.website)) {
    lines.push(`URL:${input.website.trim()}`);
  }

  const noteParts: string[] = [];
  if (input.bio?.trim()) noteParts.push(input.bio.trim());
  if (input.notes?.trim()) noteParts.push(input.notes.trim());
  if (input.socialLinks && input.socialLinks.length > 0) {
    const safeLinks = input.socialLinks.filter((l) => isSafeUrl(l.url));
    safeLinks.forEach((link) => {
      const label = (link.label?.trim() || PLATFORM_BY_ID[link.platform]?.label || 'Link').toUpperCase().replace(/[^A-Z0-9-]/g, '');
      lines.push(`URL;TYPE=${label || 'LINK'}:${link.url.trim()}`);
    });
  }
  if (noteParts.length > 0) {
    lines.push(`NOTE:${escapeVCardValue(noteParts.join('\n\n'))}`);
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function generateMultipleVCards(contacts: Connection[]): string {
  return contacts.map((c) => generateVCard(c)).join('\r\n');
}

function unfoldVCardLines(raw: string): string[] {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');
  const unfolded: string[] = [];
  for (const line of rawLines) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && unfolded.length > 0) {
      unfolded[unfolded.length - 1] += line.slice(1);
    } else if (line.trim()) {
      unfolded.push(line);
    }
  }
  return unfolded;
}

function guessPlatformFromUrl(url: string): SocialLink['platform'] {
  const lower = url.toLowerCase();
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('instagram.com')) return 'instagram';
  if (lower.includes('github.com')) return 'github';
  if (lower.includes('wa.me') || lower.includes('whatsapp.com')) return 'whatsapp';
  if (lower.includes('t.me') || lower.includes('telegram.')) return 'telegram';
  if (lower.includes('x.com') || lower.includes('twitter.com')) return 'x';
  if (lower.includes('facebook.com')) return 'facebook';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('discord.')) return 'discord';
  return 'website';
}

export function parseVCards(raw: string): DecodedProfile[] {
  const lines = unfoldVCardLines(raw);
  const cards: DecodedProfile[] = [];
  let current: DecodedProfile | null = null;

  for (const line of lines) {
    const upper = line.toUpperCase();
    if (upper === 'BEGIN:VCARD') {
      current = {
        version: 1,
        fullName: '',
        socialLinks: [],
      };
      continue;
    }
    if (upper === 'END:VCARD') {
      if (current && current.fullName.trim()) {
        cards.push(current);
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const rawKey = line.slice(0, colonIdx);
    const rawValue = line.slice(colonIdx + 1).trim();
    if (!rawValue) continue;

    const keyName = rawKey.split(';')[0].toUpperCase();
    const value = unescapeVCardValue(rawValue);

    switch (keyName) {
      case 'FN':
        current.fullName = value.trim();
        break;
      case 'N':
        if (!current.fullName) {
          const parts = value.split(';').map((p) => p.trim());
          const combined = [parts[1], parts[0]].filter(Boolean).join(' ');
          if (combined) current.fullName = combined;
        }
        break;
      case 'ORG':
        current.organisation = value.split(';')[0].trim();
        break;
      case 'TITLE':
        current.designation = value.trim();
        break;
      case 'TEL':
        if (!current.phone) current.phone = value.trim();
        break;
      case 'EMAIL':
        if (!current.email) current.email = value.trim();
        break;
      case 'ADR': {
        const parts = value.split(';').map((p) => p.trim()).filter(Boolean);
        if (parts.length > 0 && !current.location) {
          current.location = parts.join(', ');
        }
        break;
      }
      case 'URL': {
        const candidate = rawValue.trim();
        if (!isSafeUrl(candidate)) break;
        const typeParam = rawKey.toUpperCase();
        const isGenericWebsite = !typeParam.includes('TYPE=') && !current.website;
        if (isGenericWebsite && guessPlatformFromUrl(candidate) === 'website') {
          current.website = candidate;
        } else {
          current.socialLinks.push({
            id: createId(),
            platform: guessPlatformFromUrl(candidate),
            url: candidate,
            share: true,
          });
        }
        break;
      }
      case 'NOTE':
        if (!current.bio) current.bio = value.trim().slice(0, 400);
        break;
    }
  }

  return cards;
}

export function isSingleVCard(raw: string): boolean {
  const upper = raw.trim().toUpperCase();
  return upper.includes('BEGIN:VCARD') && upper.includes('END:VCARD');
}
