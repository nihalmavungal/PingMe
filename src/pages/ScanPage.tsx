import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ClipboardPaste, RotateCcw } from 'lucide-react';
import { SparkleBurst } from '@/components/common/Doodles';
import { useActiveEvent, useConnections, useEvents } from '@/hooks/useAppData';
import { createConnection, mergeIntoConnection } from '@/db/connectionService';
import {
  decodedProfileToConnectionDraft,
  decodeProfilePayload,
  extractEncodedPayloadFromScan,
} from '@/services/qrCodec';
import { isSingleVCard, parseVCards } from '@/services/vcard';
import { findDuplicateMatches } from '@/services/duplicates';
import type { DecodedProfile, DuplicateMatch } from '@/types';
import { QrScannerView } from '@/components/qr/QrScannerView';
import { ContactForm, type ContactFormValues } from '@/components/common/ContactForm';
import { DuplicateDialog } from '@/components/common/DuplicateDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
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
  const [pendingValues, setPendingValues] = useState<ContactFormValues | null>(null);

  const handleDecodedRaw = (raw: string) => {
    setScanError(null);
    const trimmed = raw.trim();
    if (!trimmed) return;

    // 1. Check for PingMe encoded URL/payload
    const encoded = extractEncodedPayloadFromScan(trimmed);
    if (encoded) {
      try {
        const decoded = decodeProfilePayload(encoded);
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
        setScannedProfile(parsed[0]);
        return;
      }
    }

    // 3. Reject arbitrary URLs or unsupported QR codes without navigating
    setScanError(
      'This QR code is not a recognised PingMe profile or vCard. For safety, PingMe never automatically opens external links.',
    );
  };

  const handleSaveDraft = async (values: ContactFormValues) => {
    const matches = findDuplicateMatches(values, connections);
    if (matches.length > 0) {
      setPendingValues(values);
      setDuplicateMatches(matches);
      return;
    }
    const created = await createConnection(values);
    toast({ title: 'Connection saved', description: `${created.fullName} added.`, variant: 'success' });
    navigate(`/connections/${created.id}`);
  };

  const handleMerge = async (existingId: string) => {
    if (!pendingValues) return;
    const merged = await mergeIntoConnection(existingId, pendingValues);
    setDuplicateMatches([]);
    setPendingValues(null);
    toast({ title: 'Connections merged', description: `Updated ${merged.fullName}.`, variant: 'success' });
    navigate(`/connections/${merged.id}`);
  };

  const handleKeepBoth = async () => {
    if (!pendingValues) return;
    const created = await createConnection(pendingValues);
    setDuplicateMatches([]);
    setPendingValues(null);
    toast({ title: 'Connection saved', description: `Kept both entries for ${created.fullName}.`, variant: 'success' });
    navigate(`/connections/${created.id}`);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleDecodedRaw(manualInput);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <div className="flex items-start gap-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Scan QR</h1>
          <SparkleBurst color="#DFC5F5" className="-mt-1 h-6 w-6" />
        </div>
        <p className="text-sm text-[var(--muted-fg)] mt-1">
          Scan a PingMe card, a return exchange QR, or a vCard QR.
          {activeEvent ? ` New saves will link to ${activeEvent.name}.` : ''}
        </p>
      </div>

      {!scannedProfile ? (
        <>
          <Card>
            <CardContent className="p-5 sm:p-6 space-y-5">
              <QrScannerView active={!scannedProfile} onScan={handleDecodedRaw} />

              {scanError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{scanError}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <ClipboardPaste className="h-4 w-4 text-lime-500" />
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
                  placeholder="https://example.github.io/pingme/#/p/... or BEGIN:VCARD..."
                  className="min-h-[84px] font-mono text-xs"
                />
                <Button type="submit" variant="secondary" disabled={!manualInput.trim()}>
                  Validate & preview
                </Button>
              </form>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-lime-500" />
                Review contact before saving
              </CardTitle>
              <CardDescription>
                Add private notes or tags to remember how you met {scannedProfile.fullName}.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setScannedProfile(null);
                setScanError(null);
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Rescan
            </Button>
          </CardHeader>
          <CardContent>
            <ContactForm
              initialValues={decodedProfileToConnectionDraft(scannedProfile)}
              events={events}
              defaultEventId={activeEvent?.id ?? null}
              submitLabel="Confirm & save"
              onSubmit={handleSaveDraft}
              onCancel={() => setScannedProfile(null)}
            />
          </CardContent>
        </Card>
      )}

      <DuplicateDialog
        open={duplicateMatches.length > 0}
        onOpenChange={(open) => {
          if (!open) {
            setDuplicateMatches([]);
            setPendingValues(null);
          }
        }}
        matches={duplicateMatches}
        incomingName={pendingValues?.fullName ?? ''}
        onMerge={handleMerge}
        onKeepBoth={handleKeepBoth}
      />
    </div>
  );
}
