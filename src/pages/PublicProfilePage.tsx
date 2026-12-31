import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Repeat2,
  ShieldCheck,
} from 'lucide-react';
import { decodeProfilePayload } from '@/services/qrCodec';
import { generateVCard } from '@/services/vcard';
import { getPlatformLabel } from '@/lib/socialPlatforms';
import { copyToClipboard, downloadTextFile, sanitizeHref, slugifyFilename } from '@/lib/utils';
import { Avatar } from '@/components/common/Avatar';
import { SocialIcon } from '@/components/common/SocialIcon';
import { LimeStrokes, PingMeWordmark } from '@/components/common/Doodles';
import { ReturnExchangeModal } from '@/components/qr/ReturnExchangeModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function PublicProfilePage() {
  const [copied, setCopied] = useState(false);
  const [exchangeOpen, setExchangeOpen] = useState(false);

  const { payload } = useParams<{ payload: string }>();

  const decodedResult = useMemo(() => {
    if (!payload) {
      return { ok: false as const, error: 'Missing profile data in link.' };
    }
    try {
      const data = decodeProfilePayload(payload);
      return { ok: true as const, data };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Unable to decode this profile link.',
      };
    }
  }, [payload]);

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(window.location.href);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  if (!decodedResult.ok) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--peach)] text-[#171717]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-bold">Invalid profile link</h1>
            <p className="text-sm text-[var(--muted-fg)]">{decodedResult.error}</p>
            <Button asChild variant="outline">
              <Link to="/">Go to PingMe</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const profile = decodedResult.data;
  const safeWebsite = sanitizeHref(profile.website);

  const handleSaveVCard = () => {
    const vcf = generateVCard({
      fullName: profile.fullName,
      designation: profile.designation,
      organisation: profile.organisation,
      phone: profile.phone,
      email: profile.email,
      location: profile.location,
      website: profile.website,
      bio: profile.bio,
      socialLinks: profile.socialLinks,
    });
    downloadTextFile(`${slugifyFilename(profile.fullName)}.vcf`, vcf, 'text/vcard;charset=utf-8');
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg)] text-[var(--fg)] px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:py-12">
      <div className="mx-auto max-w-md space-y-5">
        {/* Slightly tilted lavender hero card */}
        <div className="relative rounded-3xl border-2 border-[var(--border)] bg-[var(--lavender)] p-6 text-[#171717] shadow-[5px_5px_0px_var(--shadow-color)] -rotate-[0.8deg]">
          <LimeStrokes className="absolute right-4 top-4 h-6 w-7" />
          <div className="flex flex-col items-center text-center space-y-3">
            <Avatar
              src={profile.avatar}
              name={profile.fullName}
              size="xl"
              className="border-[#171717] shadow-[3px_3px_0px_#171717]"
            />
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                {profile.fullName}
              </h1>
              {(profile.designation || profile.organisation) && (
                <p className="text-sm font-semibold text-[#171717]/80 mt-0.5">
                  {[profile.designation, profile.organisation].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
            {profile.bio && (
              <p className="text-sm leading-relaxed max-w-xs">{profile.bio}</p>
            )}
          </div>
        </div>

        {/* Primary actions */}
        <div className="space-y-2.5">
          <Button size="lg" className="w-full" onClick={handleSaveVCard}>
            <Download className="h-4.5 w-4.5" />
            Save Contact (.vcf)
          </Button>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="peach" className="px-3 text-xs sm:text-sm" onClick={() => setExchangeOpen(true)}>
              <Repeat2 className="h-4 w-4 shrink-0" />
              <span className="truncate">Share Details</span>
            </Button>
            <Button variant="outline" className="px-3 text-xs sm:text-sm" onClick={handleCopyLink}>
              {copied ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
              <span className="truncate">{copied ? 'Copied!' : 'Copy Link'}</span>
            </Button>
          </div>
        </div>

        {/* Contact info */}
        {(profile.phone || profile.email || profile.location || safeWebsite) && (
          <Card>
            <CardContent className="p-4 space-y-2.5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[var(--muted-fg)]">
                Contact
              </p>
              {profile.phone && (
                <a
                  href={`tel:${profile.phone}`}
                  className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold neo-press"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--accent)] text-[#171717]">
                    <Phone className="h-4 w-4" />
                  </span>
                  <span className="truncate">{profile.phone}</span>
                </a>
              )}
              {profile.email && (
                <a
                  href={`mailto:${profile.email}`}
                  className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold neo-press"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--soft-blue)] text-[#171717]">
                    <Mail className="h-4 w-4" />
                  </span>
                  <span className="truncate">{profile.email}</span>
                </a>
              )}
              {safeWebsite && (
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold neo-press"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--peach)] text-[#171717]">
                    <Globe className="h-4 w-4" />
                  </span>
                  <span className="truncate flex-1">{profile.website}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              )}
              {profile.location && (
                <div className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--lavender)] text-[#171717]">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <span className="truncate">{profile.location}</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Social links */}
        {profile.socialLinks.length > 0 && (
          <Card>
            <CardContent className="p-4 space-y-2.5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[var(--muted-fg)]">
                Links
              </p>
              {profile.socialLinks.map((link) => {
                const href = sanitizeHref(link.url);
                if (!href) return null;
                return (
                  <a
                    key={link.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-semibold neo-press"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#171717] bg-[var(--accent)] text-[#171717]">
                      <SocialIcon platform={link.platform} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{getPlatformLabel(link.platform, link.label)}</p>
                      <p className="text-[11px] font-normal text-[var(--muted-fg)] truncate">
                        {link.url}
                      </p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                );
              })}
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col items-center gap-2 pt-2 text-center">
          <Badge variant="default" className="gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Decoded locally · Zero server
          </Badge>
          <Link to="/" className="pt-1 hover:opacity-80 transition-opacity">
            <PingMeWordmark size="sm" />
          </Link>
        </div>
      </div>

      <ReturnExchangeModal
        open={exchangeOpen}
        onOpenChange={setExchangeOpen}
        recipientName={profile.fullName}
      />
    </div>
  );
}
