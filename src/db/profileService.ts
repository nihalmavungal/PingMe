import { db, PRIMARY_PROFILE_ID, type PingMeDatabase } from './database';
import type { Profile, SharingPreferences, SocialLink } from '@/types';
import { DEFAULT_SHARING_PREFERENCES } from '@/types';
import { profileSchema } from '@/schemas';

export type ProfileInput = {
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
  sharingPreferences?: SharingPreferences;
};

export async function getProfile(database: PingMeDatabase = db): Promise<Profile | undefined> {
  return database.profile.get(PRIMARY_PROFILE_ID);
}

export async function saveProfile(
  input: ProfileInput,
  database: PingMeDatabase = db,
): Promise<Profile> {
  const existing = await database.profile.get(PRIMARY_PROFILE_ID);
  const now = new Date().toISOString();

  const candidate: Profile = {
    id: PRIMARY_PROFILE_ID,
    fullName: input.fullName.trim(),
    avatar: input.avatar,
    avatarUrl: input.avatarUrl?.trim() || undefined,
    embedMiniAvatarInQr: Boolean(input.embedMiniAvatarInQr),
    qrAvatarThumbnail: input.qrAvatarThumbnail || undefined,
    bio: input.bio?.trim() || undefined,
    designation: input.designation?.trim() || undefined,
    organisation: input.organisation?.trim() || undefined,
    phone: input.phone?.trim() || undefined,
    email: input.email?.trim() || undefined,
    location: input.location?.trim() || undefined,
    website: input.website?.trim() || undefined,
    socialLinks: input.socialLinks ?? [],
    sharingPreferences: input.sharingPreferences ?? existing?.sharingPreferences ?? { ...DEFAULT_SHARING_PREFERENCES },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const validated = profileSchema.parse(candidate);
  await database.profile.put(validated);
  return validated;
}

export async function updateSharingPreferences(
  prefs: SharingPreferences,
  database: PingMeDatabase = db,
): Promise<void> {
  const existing = await database.profile.get(PRIMARY_PROFILE_ID);
  if (!existing) return;
  await database.profile.update(PRIMARY_PROFILE_ID, {
    sharingPreferences: prefs,
    updatedAt: new Date().toISOString(),
  });
}
