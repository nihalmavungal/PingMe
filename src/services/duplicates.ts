import type { Connection, DuplicateMatch, DuplicateReason, SocialLink } from '@/types';
import { normalizeEmail, normalizePhone, normalizeUrlForMatch } from '@/lib/utils';

export interface DuplicateCandidate {
  id?: string;
  phone?: string;
  email?: string;
  website?: string;
  socialLinks?: SocialLink[];
}

export function findDuplicateMatches(
  candidate: DuplicateCandidate,
  existingConnections: Connection[],
): DuplicateMatch[] {
  const candidatePhone = normalizePhone(candidate.phone);
  const candidateEmail = normalizeEmail(candidate.email);
  const candidateSocials = new Set<string>();

  if (candidate.website) {
    const norm = normalizeUrlForMatch(candidate.website);
    if (norm) candidateSocials.add(norm);
  }
  for (const link of candidate.socialLinks ?? []) {
    const norm = normalizeUrlForMatch(link.url);
    if (norm) candidateSocials.add(norm);
  }

  const matches: DuplicateMatch[] = [];

  for (const existing of existingConnections) {
    if (candidate.id && existing.id === candidate.id) continue;
    const reasons: DuplicateReason[] = [];

    const existingPhone = normalizePhone(existing.phone);
    if (candidatePhone.length >= 6 && existingPhone.length >= 6) {
      const aDigits = candidatePhone.replace(/^\+/, '');
      const bDigits = existingPhone.replace(/^\+/, '');
      if (aDigits === bDigits || aDigits.endsWith(bDigits) || bDigits.endsWith(aDigits)) {
        reasons.push('phone');
      }
    }

    const existingEmail = normalizeEmail(existing.email);
    if (candidateEmail && existingEmail && candidateEmail === existingEmail) {
      reasons.push('email');
    }

    if (candidateSocials.size > 0) {
      const existingSocials: string[] = [];
      if (existing.website) existingSocials.push(normalizeUrlForMatch(existing.website));
      for (const link of existing.socialLinks ?? []) {
        existingSocials.push(normalizeUrlForMatch(link.url));
      }
      if (existingSocials.some((s) => s && candidateSocials.has(s))) {
        reasons.push('social');
      }
    }

    if (reasons.length > 0) {
      matches.push({ existing, reasons });
    }
  }

  return matches;
}

export function mergeConnectionData(existing: Connection, incoming: Partial<Connection>): Connection {
  const seenUrls = new Set(existing.socialLinks.map((l) => normalizeUrlForMatch(l.url)));
  const mergedLinks: SocialLink[] = [...existing.socialLinks];
  for (const link of incoming.socialLinks ?? []) {
    const norm = normalizeUrlForMatch(link.url);
    if (norm && !seenUrls.has(norm)) {
      seenUrls.add(norm);
      mergedLinks.push(link);
    }
  }

  const mergedTags = Array.from(
    new Set([...(existing.tags ?? []), ...(incoming.tags ?? [])].map((t) => t.trim()).filter(Boolean)),
  );

  const notesParts = [existing.notes?.trim(), incoming.notes?.trim()].filter(Boolean) as string[];
  const mergedNotes =
    notesParts.length === 2 && notesParts[0] !== notesParts[1]
      ? `${notesParts[0]}\n\n---\n${notesParts[1]}`
      : notesParts[0] ?? '';

  return {
    ...existing,
    fullName: incoming.fullName?.trim() || existing.fullName,
    avatar: existing.avatar || incoming.avatar,
    phone: existing.phone || incoming.phone,
    email: existing.email || incoming.email,
    organisation: existing.organisation || incoming.organisation,
    designation: existing.designation || incoming.designation,
    location: existing.location || incoming.location,
    website: existing.website || incoming.website,
    bio: existing.bio || incoming.bio,
    socialLinks: mergedLinks,
    tags: mergedTags,
    notes: mergedNotes,
    eventId: existing.eventId ?? incoming.eventId ?? null,
    isFavourite: existing.isFavourite || Boolean(incoming.isFavourite),
    updatedAt: new Date().toISOString(),
  };
}
