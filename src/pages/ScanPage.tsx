import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  Globe,
  Lock,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Star,
} from 'lucide-react';
import { SparkleBurst } from '@/components/common/Doodles';
import { useActiveEvent, useConnections, useEvents } from '@/hooks/useAppData';
import { createConnection, mergeIntoConnection, type ConnectionInput } from '@/db/connectionService';
import { decodeProfilePayload, extractEncodedPayloadFromScan } from '@/services/qrCodec';
import { isSingleVCard, parseVCards } from '@/services/vcard';
import { findDuplicateMatches } from '@/services/duplicates';
import { getPlatformLabel } from '@/lib/socialPlatforms';
import { sanitizeHref, toLocalDateTimeInput } from '@/lib/utils';
import type { DecodedProfile, DuplicateMatch } from '@/types';
import { QrScannerView } from '@/components/qr/QrScannerView';
import { Avatar } from '@/components/common/Avatar';
import { SocialIcon } from '@/components/common/SocialIcon';
import { DuplicateDialog } from '@/components/common/DuplicateDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

export function ScanPage() {
  const { connections } = useConnections();
  const { events } = useEvents();
  const activeEvent = useActiveEvent();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [scannedProfile, setScannedProfile] = useState<DecodedProfile | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatch[]>([]);
  const [pendingPayload, setPendingPayload] = useState<ConnectionInput | null>(null);

  // User's private context fields (only these are editable when saving someone else's card)
  const [eventId, setEventId] = useState<string>('');
  const [metAt, setMetAt] = useState<string>(toLocalDateTimeInput());
  const [tagsInput, setTagsInput] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isFavourite, setIsFavourite] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const resetContextFields = () => {
    setEventId(activeEvent?.id ?? '');
    setMetAt(toLocalDateTimeInput());
    setTagsInput('');
    setNotes('');
    setIsFavourite(false);
  };

  const handleDecodedRaw = (raw: string) => {
    setScanError(null);
    const trimmed = raw.trim();
    if (!trimmed) return;

    // 1. Check for PingMe encoded URL/payload
    const encoded = extractEncodedPayloadFromScan(trimmed);
    if (encoded) {
      try {
        const decoded = decodeProfilePayload(encoded);
        resetContextFields();
        setScannedProfile(decoded);
        return;
      } catch (err) {
        setScanError(err instanceof Error ? err.message : 'Invalid PingMe QR code.');
        return;
      }
    }

    // 2. Check for standard vCard QR code
    if (isSingleVCard(trimmed)) {
      const parsed = parseVCards(trimmed);
      if (parsed.length > 0) {
        resetContextFields();
        setScannedProfile(parsed[0]);
        return;
      }
    }

    // 3. Reject arbitrary URLs or unsupported QR codes without navigating
    setScanError(
      'This QR code is not a recognised PingMe profile or vCard. For safety, PingMe never automatically opens external links.',
    );
  };

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedProfile) return;

    const parsedTags = Array.from(
      new Set(
        tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    );

    // Keep the sender's pushed profile details intact (read-only); attach only user's remarks/event
    const payload: ConnectionInput = {
      fullName: scannedProfile.fullName,
      avatar: scannedProfile.avatar,
      bio: scannedProfile.bio,
      designation: scannedProfile.designation,
      organisation: scannedProfile.organisation,
      phone: scannedProfile.phone,
      email: scannedProfile.email,
      location: scannedProfile.location,
      website: scannedProfile.website,
      socialLinks: scannedProfile.socialLinks,
      eventId: eventId || null,
      metAt: metAt ? new Date(metAt).toISOString() : new Date().toISOString(),
      tags: parsedTags,
      notes: notes.trim() || undefined,
      isFavourite,
    };

    const matches = findDuplicateMatches(payload, connections);
    if (matches.length > 0) {
      setPendingPayload(payload);
      setDuplicateMatches(matches);
      return;
    }

    setSaving(true);
    try {
      const created = await createConnection(payload);
      toast({
        title: 'Connection saved!',
        description: `${created.fullName} added to your directory.`,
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
    toast({ title: 'Connections merged!', description: `Updated ${merged.fullName}.`, variant: 'success' });
    navigate(`/connections/${merged.id}`);
  };

  const handleKeepBoth = async () => {
    if (!pendingPayload) return;
    const created = await createConnection(pendingPayload);
    setDuplicateMatches([]);
    setPendingPayload(null);
    toast({
      title: 'Connection saved!',
      description: `Kept both entries for ${created.fullName}.`,
      variant: 'success',
    });
    navigate(`/connections/${created.id}`);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleDecodedRaw(manualInput);
  };

  const safeWebsite = sanitizeHref(scannedProfile?.website);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <div className="flex items-start gap-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Scan QR</h1>
          <SparkleBurst color="#DFC5F5" className="-mt-1 h-6 w-6" />
        </div>
        <p className="text-sm text-[var(--muted-fg)] mt-1">
          Scan a PingMe card, a return exchange QR, or a vCard QR.
          {activeEvent ? ` New saves default to ${activeEvent.name}.` : ''}
        </p>
      </div>

      {!scannedProfile ? (
        <>
          <Card>
            <CardContent className="p-5 sm:p-6 space-y-5">
              <QrScannerView active={!scannedProfile} onScan={handleDecodedRaw} />

              {scanError && (
                <div className="flex items-start gap-2.5 rounded-2xl border-2 border-[var(--border)] bg-[var(--peach)] px-3.5 py-3 text-xs font-semibold text-[#171717]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{scanError}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <ClipboardPaste className="h-4 w-4" />
                Manual import
              </CardTitle>
              <CardDescription className="text-xs">
                No camera? Paste a PingMe profile link or raw vCard text here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleManualSubmit} className="space-y-3">
                <Textarea
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="https://nihalmavungal.github.io/PingMe/#/p/... or BEGIN:VCARD..."
                  className="min-h-[84px] font-mono text-xs"
                />
                <Button type="submit" variant="secondary" disabled={!manualInput.trim()}>
                  Validate &amp; preview
                </Button>
              </form>
            </CardContent>
          </Card>
        </>
      ) : (
        <div className="space-y-5">
          {/* Header with Rescan */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-lime-600 shrink-0" />
              <h2 className="font-display text-xl font-bold">Card detected!</h2>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setScannedProfile(null);
                setScanError(null);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Rescan
            </Button>
          </div>

          {/* Read-only preview of their pushed profile details */}
          <div className="rounded-3xl border-2 border-[var(--border)] bg-[var(--lavender)] p-5 text-[#171717] shadow-[5px_5px_0px_var(--shadow-color)] space-y-4">
            <div className="flex items-center gap-4">
              <Avatar
                src={scannedProfile.avatar}
                name={scannedProfile.fullName}
                size="xl"
                className="border-[#171717] shadow-[2px_2px_0px_#171717]"
              />
              <div className="min-w-0 flex-1">
                <Badge variant="default" className="mb-1 text-[10px] py-0 bg-[#FFFCF6]">
                  <Lock className="h-2.5 w-2.5" /> Shared details (read-only)
                </Badge>
                <h3 className="font-display text-2xl font-bold tracking-tight truncate">
                  {scannedProfile.fullName}
                </h3>
                {(scannedProfile.designation || scannedProfile.organisation) && (
                  <p className="text-sm font-semibold text-[#171717]/80 truncate">
                    {[scannedProfile.designation, scannedProfile.organisation]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>

            {scannedProfile.bio && (
              <p className="text-sm leading-relaxed border-t-2 border-[#171717]/15 pt-3">
                {scannedProfile.bio}
              </p>
            )}

            {(scannedProfile.phone || scannedProfile.email || scannedProfile.location || safeWebsite) && (
              <div className="grid gap-2 border-t-2 border-[#171717]/15 pt-3 text-sm font-semibold">
                {scannedProfile.phone && (
                  <p className="flex items-center gap-2 truncate">
                    <Phone className="h-4 w-4 shrink-0" />
                    <span className="truncate">{scannedProfile.phone}</span>
                  </p>
                )}
                {scannedProfile.email && (
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="h-4 w-4 shrink-0" />
                    <span className="truncate">{scannedProfile.email}</span>
                  </p>
                )}
                {scannedProfile.location && (
                  <p className="flex items-center gap-2 truncate">
                    <MapPin className="h-4 w-4 shrink-0" />
                    <span className="truncate">{scannedProfile.location}</span>
                  </p>
                )}
                {safeWebsite && (
                  <p className="flex items-center gap-2 truncate">
                    <Globe className="h-4 w-4 shrink-0" />
                    <span className="truncate">{scannedProfile.website}</span>
                  </p>
                )}
              </div>
            )}

            {scannedProfile.socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2 border-t-2 border-[#171717]/15 pt-3">
                {scannedProfile.socialLinks.map((link) => (
                  <Badge key={link.id} variant="default" className="bg-[#FFFCF6] py-1 px-2.5">
                    <SocialIcon platform={link.platform} className="h-3.5 w-3.5" />
                    <span>{getPlatformLabel(link.platform, link.label)}</span>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Private user remarks & event ONLY */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-lg">Add your remarks</CardTitle>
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
              <CardDescription className="text-xs">
                Their details stay as shared. Only you can see the event, tags, and remarks you add here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleConfirmSave} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="sc-event">Event where you met</Label>
                    <select
                      id="sc-event"
                      value={eventId}
                      onChange={(e) => setEventId(e.target.value)}
                      className="mt-1 flex h-11 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] px-3.5 text-base sm:text-sm font-medium text-[var(--fg)] focus:outline-none focus:shadow-[3px_3px_0px_var(--shadow-color)]"
                    >
                      <option value="">No event</option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="sc-met">Date &amp; time met</Label>
                    <Input
                      id="sc-met"
                      type="datetime-local"
                      value={metAt}
                      onChange={(e) => setMetAt(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="sc-tags">Tags (comma separated)</Label>
                  <Input
                    id="sc-tags"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="hardware, hackathon, design"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="sc-notes">Remarks / How we met</Label>
                  <Textarea
                    id="sc-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Met near the demo booth. Chatted about robotics & ESP32..."
                    className="mt-1"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" onClick={() => setScannedProfile(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Confirm & Save'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      <DuplicateDialog
        open={duplicateMatches.length > 0}
        onOpenChange={(open) => {
          if (!open) {
            setDuplicateMatches([]);
            setPendingPayload(null);
          }
        }}
        matches={duplicateMatches}
        incomingName={pendingPayload?.fullName ?? ''}
        onMerge={handleMerge}
        onKeepBoth={handleKeepBoth}
      />
    </div>
  );
}
