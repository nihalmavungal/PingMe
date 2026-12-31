import LZString from 'lz-string';
import type {
  CompactProfilePayload,
  CompactSocialTuple,
  DecodedProfile,
  Profile,
  SharingPreferences,
  SocialLink,
} from '@/types';
import { DEFAULT_SHARING_PREFERENCES } from '@/types';
import { extractGitHubAvatarUrl, PLATFORM_BY_CODE, PLATFORM_BY_ID } from '@/lib/socialPlatforms';
import { createId, isSafeUrl } from '@/lib/utils';
import { compactProfilePayloadSchema } from '@/schemas';

export const MAX_ENCODED_LENGTH = 4096;
export const QR_WARN_LENGTH = 700;
export const QR_CRITICAL_LENGTH = 1200;

export interface QrSizeInfo {
  encodedLength: number;
  urlLength: number;
  level: 'good' | 'moderate' | 'large' | 'too_large';
  message?: string;
}

export function buildCompactPayload(
  profile: Pick<
    Profile,
    | 'fullName'
    | 'avatarUrl'
    | 'embedMiniAvatarInQr'
    | 'qrAvatarThumbnail'
    | 'bio'
    | 'designation'
    | 'organisation'
    | 'phone'
    | 'email'
    | 'location'
    | 'website'
    | 'socialLinks'
  >,
  prefs: SharingPreferences = DEFAULT_SHARING_PREFERENCES,
): CompactProfilePayload {
  const payload: CompactProfilePayload = {
    v: 1,
    n: profile.fullName.trim(),
  };

  if (prefs.avatar !== false) {
    if (profile.avatarUrl?.trim() && /^https:\/\//i.test(profile.avatarUrl.trim()) && isSafeUrl(profile.avatarUrl)) {
      payload.a = profile.avatarUrl.trim();
    } else if (profile.embedMiniAvatarInQr && profile.qrAvatarThumbnail && profile.qrAvatarThumbnail.length <= 2800) {
      payload.a = profile.qrAvatarThumbnail;
    }
  }

  if (prefs.bio && profile.bio?.trim()) payload.b = profile.bio.trim();
  if (prefs.designation && profile.designation?.trim()) payload.d = profile.designation.trim();
  if (prefs.organisation && profile.organisation?.trim()) payload.o = profile.organisation.trim();
  if (prefs.phone && profile.phone?.trim()) payload.p = profile.phone.trim();
  if (prefs.email && profile.email?.trim()) payload.e = profile.email.trim();
  if (prefs.location && profile.location?.trim()) payload.l = profile.location.trim();
  if (prefs.website && profile.website?.trim() && isSafeUrl(profile.website)) {
    payload.w = profile.website.trim();
  }

  if (prefs.socialLinks !== false && Array.isArray(profile.socialLinks) && profile.socialLinks.length > 0) {
    const shareable = profile.socialLinks
      .filter((link) => link.share !== false && link.url.trim() && isSafeUrl(link.url))
      .map((link): CompactSocialTuple => {
        const code = PLATFORM_BY_ID[link.platform]?.code ?? 'cu';
        const customLabel = link.label?.trim();
        if (customLabel) return [code, link.url.trim(), customLabel];
        return [code, link.url.trim()];
      });
    if (shareable.length > 0) {
      payload.s = shareable;
    }
  }

  return payload;
}

export function encodeProfilePayload(payload: CompactProfilePayload): string {
  const json = JSON.stringify(payload);
  return LZString.compressToEncodedURIComponent(json);
}

export function buildPublicProfileUrl(encoded: string, customBaseUrl?: string | null): string {
  let base = customBaseUrl?.trim();
  if (!base && typeof window !== 'undefined') {
    const cleanPath = window.location.pathname.replace(/\/+$/, '');
    base = `${window.location.origin}${cleanPath}`;
  }
  if (!base) {
    base = 'https://example.github.io/pingme';
  }
  // Remove trailing slash or hash
  base = base.replace(/#.*$/, '').replace(/\/+$/, '');
  return `${base}/#/p/${encoded}`;
}

export function evaluateQrSize(url: string, encoded: string): QrSizeInfo {
  const urlLength = url.length;
  const encodedLength = encoded.length;

  if (encodedLength > MAX_ENCODED_LENGTH) {
    return {
      encodedLength,
      urlLength,
      level: 'too_large',
      message:
        'Encoded profile exceeds the safe size limit. Turn off some fields or shorten your bio and links before sharing.',
    };
  }
  if (urlLength > QR_CRITICAL_LENGTH) {
    return {
      encodedLength,
      urlLength,
      level: 'large',
      message:
        'This QR code is very dense and may be difficult to scan on older phone cameras. Consider hiding optional fields or extra links.',
    };
  }
  if (urlLength > QR_WARN_LENGTH) {
    return {
      encodedLength,
      urlLength,
      level: 'moderate',
      message:
        'This QR code is getting moderately dense. For fastest scanning in dim event lighting, keep only essential fields visible.',
    };
  }
  return {
    encodedLength,
    urlLength,
    level: 'good',
  };
}

export function encodeProfileForSharing(
  profile: Profile,
  options?: { baseUrl?: string | null; prefs?: SharingPreferences },
): { payload: CompactProfilePayload; encoded: string; url: string; size: QrSizeInfo } {
  const prefs = options?.prefs ?? profile.sharingPreferences ?? DEFAULT_SHARING_PREFERENCES;
  const payload = buildCompactPayload(profile, prefs);
  const encoded = encodeProfilePayload(payload);
  const url = buildPublicProfileUrl(encoded, options?.baseUrl);
  const size = evaluateQrSize(url, encoded);
  return { payload, encoded, url, size };
}

export function decodeProfilePayload(encoded: string): DecodedProfile {
  const trimmed = encoded.trim();
  if (!trimmed) {
    throw new Error('Empty profile payload.');
  }
  if (trimmed.length > MAX_ENCODED_LENGTH) {
    throw new Error('Profile payload exceeds the maximum allowed size.');
  }

  const decompressed = LZString.decompressFromEncodedURIComponent(trimmed);
  if (!decompressed) {
    throw new Error('Could not decompress profile data. The QR code may be damaged or invalid.');
  }

  if (decompressed.length > MAX_ENCODED_LENGTH * 4) {
    throw new Error('Decoded profile payload is unexpectedly large.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decompressed);
  } catch {
    throw new Error('Decoded profile data is not valid JSON.');
  }

  const result = compactProfilePayloadSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new Error(firstIssue?.message || 'Invalid profile data structure.');
  }

  const data = result.data;
  const socialLinks: SocialLink[] = (data.s ?? []).map((tuple) => {
    const platform = PLATFORM_BY_CODE[tuple[0]] ?? 'custom';
    return {
      id: createId(),
      platform,
      url: tuple[1],
      label: tuple[2],
      share: true,
    };
  });

  const resolvedAvatar = data.a || extractGitHubAvatarUrl(socialLinks);

  return {
    version: data.v,
    fullName: data.n,
    avatar: resolvedAvatar,
    bio: data.b,
    designation: data.d,
    organisation: data.o,
    phone: data.p,
    email: data.e,
    location: data.l,
    website: data.w,
    socialLinks,
  };
}

/**
 * Extracts an encoded PingMe payload from a scanned QR string or full URL.
 * Supports:
 *   - https://host/path/#/p/ENCODED
 *   - #/p/ENCODED
 *   - /p/ENCODED
 * Returns null if the string does not look like a PingMe profile URL.
 */
export function extractEncodedPayloadFromScan(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Match hash fragment #/p/PAYLOAD
  const hashMatch = trimmed.match(/#\/p\/([^?\s#]+)/);
  if (hashMatch && hashMatch[1]) {
    return decodeSafeComponent(hashMatch[1]);
  }

  // Match bare /p/PAYLOAD if someone pasted just the path
  if (trimmed.startsWith('/p/')) {
    const part = trimmed.slice(3).split(/[?#\s]/)[0];
    return part ? decodeSafeComponent(part) : null;
  }

  return null;
}

function decodeSafeComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function decodedProfileToConnectionDraft(decoded: DecodedProfile) {
  return {
    fullName: decoded.fullName,
    avatar: decoded.avatar,
    bio: decoded.bio ?? '',
    designation: decoded.designation ?? '',
    organisation: decoded.organisation ?? '',
    phone: decoded.phone ?? '',
    email: decoded.email ?? '',
    location: decoded.location ?? '',
    website: decoded.website ?? '',
    socialLinks: decoded.socialLinks.map((s) => ({ ...s, id: createId() })),
  };
}
