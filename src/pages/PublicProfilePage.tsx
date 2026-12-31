import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Repeat2,
  ShieldCheck,
  Star,
  UserPlus,
} from 'lucide-react';
import { useActiveEvent, useConnections, useEvents } from '@/hooks/useAppData';
import { createConnection, mergeIntoConnection, type ConnectionInput } from '@/db/connectionService';
import { decodeProfilePayload } from '@/services/qrCodec';
import { generateVCard } from '@/services/vcard';
import { findDuplicateMatches } from '@/services/duplicates';
import { getPlatformLabel } from '@/lib/socialPlatforms';
import { copyToClipboard, downloadTextFile, sanitizeHref, slugifyFilename } from '@/lib/utils';
import type { DuplicateMatch } from '@/types';
import { Avatar } from '@/components/common/Avatar';
import { SocialIcon } from '@/components/common/SocialIcon';
import { EventPickerField } from '@/components/common/EventPickerField';
import { DuplicateDialog } from '@/components/common/DuplicateDialog';
import { LimeStrokes, MachaaWordmark } from '@/components/common/Doodles';
import { ReturnExchangeModal } from '@/components/qr/ReturnExchangeModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Label, Textarea } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';

export function PublicProfilePage() {
  const { payload } = useParams<{ payload: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { connections } = useConnections();
  const { events } = useEvents();
  const activeEvent = useActiveEvent();

  const [copied, setCopied] = useState(false);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [saveSheetOpen, setSaveSheetOpen] = useState(false);
  const [eventId, setEventId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [isFavourite, setIsFavourite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([]);
  const [pendingPayload, setPendingPayload] = useState<ConnectionInput | null>(null);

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

  const existingMatch = useMemo(() => {
    if (!decodedResult.ok) return undefined;
    const matches = findDuplicateMatches(decodedResult.data, connections);
    return matches[0]?.existing;
  }, [decodedResult, connections]);

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(window.location.href);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  if (!decodedResult.ok) {
    return (
      <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--peach)] text-[#171717]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-bold">Invalid profile link</h1>
            <p className="text-sm text-[var(--muted-fg)]">{decodedResult.error}</p>
            <Button asChild variant="outline">
              <Link to="/">Go to machaa!</Link>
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

  const openSaveSheet = () => {
    setEventId(activeEvent?.id ?? '');
    setTagsInput('');
    setNotes('');
    setIsFavourite(false);
    setSaveSheetOpen(true);
  };

  const handleSaveToPingMe = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTags = Array.from(
      new Set(
        tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    );

    const connectionData: ConnectionInput = {
      fullName: profile.fullName,
      avatar: profile.avatar,
      bio: profile.bio,
      designation: profile.designation,
      organisation: profile.organisation,
      phone: profile.phone,
      email: profile.email,
      location: profile.location,
      website: profile.website,
      socialLinks: profile.socialLinks,
      eventId: eventId || null,
      metAt: new Date().toISOString(),
      tags: parsedTags,
      notes: notes.trim() || undefined,
      isFavourite,
    };

    const matches = findDuplicateMatches(connectionData, connections);
    if (matches.length > 0) {
      setPendingPayload(connectionData);
      setDuplicateMatches(matches);
      return;
    }

    setSaving(true);
    try {
      const created = await createConnection(connectionData);
      setSaveSheetOpen(false);
      toast({
        title: 'Ini marakkanda!',
        description: `${created.fullName} added to your connections.`,
        variant: 'success',
      });
      navigate(`/connections/${created.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleMerge = async (existingId: string) => {
    if (!pendingPayload) return;
    const merged = await mergeIntoConnection(existingId, pendingPayload);
    setDuplicateMatches([]);
    setPendingPayload(null);
    setSaveSheetOpen(false);
    toast({ title: 'Connections merged!', description: `Updated ${merged.fullName}.`, variant: 'success' });
    navigate(`/connections/${merged.id}`);
  };

  const handleKeepBoth = async () => {
    if (!pendingPayload) return;
    const created = await createConnection(pendingPayload);
    setDuplicateMatches([]);
    setPendingPayload(null);
    setSaveSheetOpen(false);
    toast({ title: 'Ini marakkanda!', description: `Added ${created.fullName}.`, variant: 'success' });
    navigate(`/connections/${created.id}`);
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

        {/* Primary actions — works whether opened via camera or in-app scanner */}
        <div className="space-y-2.5">
          {existingMatch ? (
            <Button size="lg" variant="lavender" className="w-full" asChild>
              <Link to={`/connections/${existingMatch.id}`}>
                <CheckCircle2 className="h-4.5 w-4.5" />
                Saved in Machaa · View
              </Link>
            </Button>
          ) : (
            <Button size="lg" className="w-full" onClick={openSaveSheet}>
              <UserPlus className="h-4.5 w-4.5" />
              Save to machaa!
            </Button>
          )}

          <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <Button
              variant="peach"
              className="px-2.5 text-xs sm:text-sm"
              onClick={() => setExchangeOpen(true)}
            >
              <Repeat2 className="h-4 w-4 shrink-0" />
              <span className="truncate">Share Back</span>
            </Button>
            <Button
              variant="outline"
              className="px-2.5 text-xs sm:text-sm"
              onClick={handleSaveVCard}
            >
              <Download className="h-4 w-4 shrink-0" />
              <span className="truncate">Phone (.vcf)</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopyLink}
              aria-label={copied ? 'Link copied' : 'Copy profile link'}
              title="Copy link"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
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
            <MachaaWordmark size="sm" />
          </Link>
        </div>
      </div>

      {/* Save directly to PingMe bottom sheet (remarks + event only; sender's details stay read-only) */}
      <Dialog open={saveSheetOpen} onOpenChange={setSaveSheetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2 pr-8">
              <div>
                <DialogTitle>Save {profile.fullName}</DialogTitle>
                <DialogDescription>
                  Add where you met &amp; any remarks. Their shared details stay as-is.
                </DialogDescription>
              </div>
              <Button
                type="button"
                variant={isFavourite ? 'default' : 'outline'}
                size="icon-sm"
                onClick={() => setIsFavourite((v) => !v)}
                aria-label={isFavourite ? 'Remove from favourites' : 'Mark as favourite'}
              >
                <Star className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
              </Button>
            </div>
          </DialogHeader>

          <form onSubmit={handleSaveToPingMe} className="space-y-4">
            <EventPickerField
              id="pp-event"
              label="Event where you met"
              value={eventId}
              onChange={setEventId}
              events={events}
            />

            <div>
              <Label htmlFor="pp-tags">Tags (comma separated)</Label>
              <Input
                id="pp-tags"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="hardware, design, hackathon"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="pp-notes">Remarks / How we met</Label>
              <Textarea
                id="pp-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add a quick note so you remember this conversation..."
                className="mt-1 min-h-[76px]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setSaveSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                <UserPlus className="h-4 w-4" />
                {saving ? 'Saving...' : 'Confirm & Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ReturnExchangeModal
        open={exchangeOpen}
        onOpenChange={setExchangeOpen}
        recipientName={profile.fullName}
      />

      <DuplicateDialog
        open={duplicateMatches.length > 0}
        onOpenChange={(open) => {
          if (!open) {
            setDuplicateMatches([]);
            setPendingPayload(null);
          }
        }}
        matches={duplicateMatches}
        incomingName={profile.fullName}
        onMerge={handleMerge}
        onKeepBoth={handleKeepBoth}
      />
    </div>
  );
}
