export type SocialPlatform =
  | 'linkedin'
  | 'instagram'
  | 'github'
  | 'whatsapp'
  | 'telegram'
  | 'x'
  | 'facebook'
  | 'youtube'
  | 'discord'
  | 'website'
  | 'custom';

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  label?: string;
  url: string;
  share?: boolean;
}

export interface SharingPreferences {
  avatar: boolean;
  bio: boolean;
  designation: boolean;
  organisation: boolean;
  phone: boolean;
  email: boolean;
  location: boolean;
  website: boolean;
  socialLinks: boolean;
}

export const DEFAULT_SHARING_PREFERENCES: SharingPreferences = {
  avatar: true,
  bio: true,
  designation: true,
  organisation: true,
  phone: true,
  email: true,
  location: true,
  website: true,
  socialLinks: true,
};

export interface Profile {
  id: string;
  fullName: string;
  avatar?: string;
  avatarUrl?: string;
  embedMiniAvatarInQr?: boolean;
  qrAvatarThumbnail?: string;
  bio?: string;
  designation?: string;
  organisation?: string;
  phone?: string;
  email?: string;
  location?: string;
  website?: string;
  socialLinks: SocialLink[];
  sharingPreferences: SharingPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface Connection {
  id: string;
  fullName: string;
  avatar?: string;
  phone?: string;
  email?: string;
  organisation?: string;
  designation?: string;
  location?: string;
  website?: string;
  bio?: string;
  socialLinks: SocialLink[];
  notes?: string;
  tags: string[];
  eventId?: string | null;
  metAt: string;
  isFavourite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NetworkingEvent {
  id: string;
  name: string;
  location?: string;
  description?: string;
  startDate: string;
  endDate?: string;
  createdAt: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface AppSettings {
  id: string;
  theme: ThemeMode;
  activeEventId: string | null;
  onboardingCompleted: boolean;
  databaseVersion: number;
  sharingPreferences: SharingPreferences;
  lastBackupAt?: string | null;
  publicBaseUrl?: string | null;
  googleClientId?: string | null;
}

/**
 * Compact v1 QR payload structure to minimise QR code density.
 * Keys are intentionally short:
 *   v: payload version (1)
 *   n: fullName
 *   b: bio
 *   d: designation
 *   o: organisation
 *   p: phone
 *   e: email
 *   l: location
 *   w: website
 *   s: array of [platformCode, url, optionalLabel]
 */
export interface CompactSocialTuple extends Array<string | undefined> {
  0: string;
  1: string;
  2?: string;
}

export interface CompactProfilePayload {
  v: 1;
  n: string;
  a?: string;
  b?: string;
  d?: string;
  o?: string;
  p?: string;
  e?: string;
  l?: string;
  w?: string;
  s?: CompactSocialTuple[];
}

export interface DecodedProfile {
  version: number;
  fullName: string;
  avatar?: string;
  bio?: string;
  designation?: string;
  organisation?: string;
  phone?: string;
  email?: string;
  location?: string;
  website?: string;
  socialLinks: SocialLink[];
}

export interface BackupData {
  app: 'Machaa' | 'PingMe' | 'MetYou';
  version: 1;
  exportedAt: string;
  profile: Profile | null;
  connections: Connection[];
  events: NetworkingEvent[];
  settings: Partial<AppSettings>;
}

export type DuplicateReason = 'phone' | 'email' | 'social';

export interface DuplicateMatch {
  existing: Connection;
  reasons: DuplicateReason[];
}
