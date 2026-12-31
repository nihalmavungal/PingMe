import { z } from 'zod';
import { isSafeUrl } from '@/lib/utils';

export const SOCIAL_PLATFORM_VALUES = [
  'linkedin',
  'instagram',
  'github',
  'whatsapp',
  'telegram',
  'x',
  'facebook',
  'youtube',
  'discord',
  'website',
  'custom',
] as const;

export const safeUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL is too long')
  .refine((val) => val === '' || isSafeUrl(val), {
    message: 'Only http, https, mailto, and tel URLs are allowed.',
  });

export const socialLinkSchema = z.object({
  id: z.string().min(1).max(100),
  platform: z.enum(SOCIAL_PLATFORM_VALUES),
  label: z.string().trim().max(40).optional(),
  url: z
    .string()
    .trim()
    .min(1, 'URL is required')
    .max(500, 'URL is too long')
    .refine((val) => isSafeUrl(val), {
      message: 'Only http, https, mailto, and tel URLs are allowed.',
    }),
  share: z.boolean().optional(),
});

export const sharingPreferencesSchema = z.object({
  avatar: z.boolean().optional().default(true),
  bio: z.boolean(),
  designation: z.boolean(),
  organisation: z.boolean(),
  phone: z.boolean(),
  email: z.boolean(),
  location: z.boolean(),
  website: z.boolean(),
  socialLinks: z.boolean(),
});

export const profileSchema = z.object({
  id: z.string().min(1).max(100),
  fullName: z.string().trim().min(1, 'Full name is required').max(100),
  avatar: z.string().max(400_000).optional(),
  avatarUrl: safeUrlSchema.optional(),
  embedMiniAvatarInQr: z.boolean().optional(),
  qrAvatarThumbnail: z.string().max(2800).optional(),
  bio: z.string().trim().max(400).optional(),
  designation: z.string().trim().max(100).optional(),
  organisation: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email('Invalid email address').max(160).or(z.literal('')).optional(),
  location: z.string().trim().max(120).optional(),
  website: safeUrlSchema.optional(),
  socialLinks: z.array(socialLinkSchema).max(20),
  sharingPreferences: sharingPreferencesSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const connectionSchema = z.object({
  id: z.string().min(1).max(100),
  fullName: z.string().trim().min(1, 'Full name is required').max(100),
  avatar: z.string().max(400_000).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email('Invalid email address').max(160).or(z.literal('')).optional(),
  organisation: z.string().trim().max(120).optional(),
  designation: z.string().trim().max(100).optional(),
  location: z.string().trim().max(120).optional(),
  website: safeUrlSchema.optional(),
  bio: z.string().trim().max(400).optional(),
  socialLinks: z.array(socialLinkSchema).max(20),
  notes: z.string().max(5000).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(30),
  eventId: z.string().max(100).nullable().optional(),
  metAt: z.string(),
  isFavourite: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const eventSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1, 'Event name is required').max(120),
  location: z.string().trim().max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  createdAt: z.string(),
});

export const compactSocialTupleSchema = z
  .array(z.string().max(500))
  .min(2)
  .max(3)
  .refine((arr) => isSafeUrl(arr[1]), {
    message: 'Invalid or unsafe social link URL.',
  });

export const isSafeAvatarValue = (val: string): boolean => {
  if (val === '') return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val) && val.length <= 2800) {
    return true;
  }
  return /^https:\/\//i.test(val) && isSafeUrl(val);
};

export const compactProfilePayloadSchema = z.object({
  v: z.literal(1),
  n: z.string().trim().min(1, 'Name is missing').max(100),
  a: z
    .string()
    .trim()
    .max(2800)
    .refine(isSafeAvatarValue, { message: 'Invalid or unsafe avatar value' })
    .optional(),
  b: z.string().trim().max(400).optional(),
  d: z.string().trim().max(100).optional(),
  o: z.string().trim().max(120).optional(),
  p: z.string().trim().max(40).optional(),
  e: z.string().trim().max(160).optional(),
  l: z.string().trim().max(120).optional(),
  w: z
    .string()
    .trim()
    .max(500)
    .refine((val) => val === '' || isSafeUrl(val), { message: 'Unsafe website URL' })
    .optional(),
  s: z.array(compactSocialTupleSchema).max(15).optional(),
});

export const settingsSchema = z.object({
  id: z.string().optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  activeEventId: z.string().max(100).nullable().optional(),
  onboardingCompleted: z.boolean().optional(),
  databaseVersion: z.number().int().positive().optional(),
  sharingPreferences: sharingPreferencesSchema.optional(),
  lastBackupAt: z.string().nullable().optional(),
  publicBaseUrl: z.string().max(500).nullable().optional(),
  googleClientId: z.string().max(250).nullable().optional(),
});

export const backupSchema = z.object({
  app: z.enum(['Machaa', 'PingMe', 'MetYou']),
  version: z.literal(1),
  exportedAt: z.string(),
  profile: profileSchema.nullable(),
  connections: z.array(connectionSchema).max(10_000),
  events: z.array(eventSchema).max(1_000),
  settings: settingsSchema.optional().default({}),
});
