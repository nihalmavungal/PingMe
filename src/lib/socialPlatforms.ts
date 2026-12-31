import type { SocialPlatform } from '@/types';

export interface SocialPlatformMeta {
  id: SocialPlatform;
  code: string;
  label: string;
  placeholder: string;
  baseUrl?: string;
}

export const SOCIAL_PLATFORMS: SocialPlatformMeta[] = [
  { id: 'linkedin', code: 'li', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username', baseUrl: 'https://linkedin.com/in/' },
  { id: 'instagram', code: 'ig', label: 'Instagram', placeholder: 'https://instagram.com/username', baseUrl: 'https://instagram.com/' },
  { id: 'github', code: 'gh', label: 'GitHub', placeholder: 'https://github.com/username', baseUrl: 'https://github.com/' },
  { id: 'whatsapp', code: 'wa', label: 'WhatsApp', placeholder: 'https://wa.me/15551234567', baseUrl: 'https://wa.me/' },
  { id: 'telegram', code: 'tg', label: 'Telegram', placeholder: 'https://t.me/username', baseUrl: 'https://t.me/' },
  { id: 'x', code: 'x', label: 'X / Twitter', placeholder: 'https://x.com/username', baseUrl: 'https://x.com/' },
  { id: 'facebook', code: 'fb', label: 'Facebook', placeholder: 'https://facebook.com/username', baseUrl: 'https://facebook.com/' },
  { id: 'youtube', code: 'yt', label: 'YouTube', placeholder: 'https://youtube.com/@handle', baseUrl: 'https://youtube.com/' },
  { id: 'discord', code: 'dc', label: 'Discord', placeholder: 'https://discord.com/users/id' },
  { id: 'website', code: 'web', label: 'Personal website', placeholder: 'https://yourdomain.com' },
  { id: 'custom', code: 'cu', label: 'Custom link', placeholder: 'https://example.com' },
];

export const PLATFORM_BY_ID: Record<SocialPlatform, SocialPlatformMeta> = SOCIAL_PLATFORMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SocialPlatform, SocialPlatformMeta>,
);

export const PLATFORM_BY_CODE: Record<string, SocialPlatform> = SOCIAL_PLATFORMS.reduce(
  (acc, item) => {
    acc[item.code] = item.id;
    return acc;
  },
  {} as Record<string, SocialPlatform>,
);

export function getPlatformLabel(platform: SocialPlatform, customLabel?: string): string {
  if (customLabel && customLabel.trim()) return customLabel.trim();
  return PLATFORM_BY_ID[platform]?.label ?? 'Link';
}

export function normalizeSocialUrl(platform: SocialPlatform, rawInput: string): string {
  const input = rawInput.trim();
  if (!input) return '';

  if (/^(https?:|mailto:|tel:)/i.test(input)) {
    return input;
  }

  // Handle WhatsApp bare phone numbers
  if (platform === 'whatsapp') {
    const digits = input.replace(/[^\d]/g, '');
    if (digits.length >= 6) return `https://wa.me/${digits}`;
  }

  // Handle @username inputs for platforms with known base URLs
  if (input.startsWith('@')) {
    const handle = input.slice(1);
    if (platform === 'youtube') return `https://youtube.com/@${handle}`;
    const base = PLATFORM_BY_ID[platform]?.baseUrl;
    if (base) return `${base}${handle}`;
  }

  // If it looks like a bare domain (contains a dot and no spaces), prepend https://
  if (/^[^\s]+\.[^\s]+/.test(input)) {
    return `https://${input}`;
  }

  const base = PLATFORM_BY_ID[platform]?.baseUrl;
  if (base) return `${base}${input}`;

  return `https://${input}`;
}

export function extractGitHubAvatarUrl(socialLinks?: { platform: SocialPlatform; url: string }[]): string | undefined {
  if (!socialLinks) return undefined;
  const gh = socialLinks.find((l) => l.platform === 'github' && l.url);
  if (!gh) return undefined;
  try {
    const parsed = new URL(gh.url);
    if (!/^(www\.)?github\.com$/i.test(parsed.hostname)) return undefined;
    const username = parsed.pathname.split('/').filter(Boolean)[0];
    if (!username || !/^[A-Za-z0-9-]+$/.test(username)) return undefined;
    return `https://github.com/${username}.png?size=200`;
  } catch {
    return undefined;
  }
}
