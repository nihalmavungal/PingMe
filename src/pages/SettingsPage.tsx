import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Monitor,
  Moon,
  Shield,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useConnections, useEvents, useSettings } from '@/hooks/useAppData';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { setTheme, updateSettings } from '@/db/settingsService';
import {
  createBackupPayload,
  exportConnectionsToCsv,
  parseAndValidateBackup,
  restoreBackup,
  wipeAllLocalData,
} from '@/db/backupService';
import { generateMultipleVCards } from '@/services/vcard';
import { downloadTextFile, formatDateTime } from '@/lib/utils';
import type { BackupData, ThemeMode } from '@/types';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { SparkleBurst } from '@/components/common/Doodles';

export function SettingsPage() {
  const { settings } = useSettings();
  const { connections } = useConnections();
  const { events } = useEvents();
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();
  const isOnline = useOnlineStatus();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupData | null>(null);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [baseUrlInput, setBaseUrlInput] = useState(settings.publicBaseUrl ?? '');
  const [googleClientIdInput, setGoogleClientIdInput] = useState(settings.googleClientId ?? '');

  const handleExportJson = async () => {
    const payload = await createBackupPayload();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `pingme-backup-${dateStamp}.json`,
      JSON.stringify(payload, null, 2),
      'application/json',
    );
    toast({
      title: 'Backup exported',
      description: 'Store this file securely — it contains personal contact details.',
      variant: 'success',
    });
  };

  const handleExportCsv = () => {
    if (connections.length === 0) {
      toast({ title: 'No connections to export' });
      return;
    }
    const csv = exportConnectionsToCsv(connections, events);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`pingme-connections-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
    toast({ title: 'CSV exported', variant: 'success' });
  };

  const handleExportAllVCards = () => {
    if (connections.length === 0) {
      toast({ title: 'No connections to export' });
      return;
    }
    const vcf = generateMultipleVCards(connections);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`pingme-connections-${dateStamp}.vcf`, vcf, 'text/vcard;charset=utf-8');
    toast({ title: 'vCard bundle exported', variant: 'success' });
  };

  const handleImportSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validated = parseAndValidateBackup(text);
      setPendingBackup(validated);
    } catch (err) {
      toast({
        title: 'Invalid backup file',
        description: err instanceof Error ? err.message : 'Validation failed.',
        variant: 'error',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleRestore = async (mode: 'merge' | 'replace') => {
    if (!pendingBackup) return;
    const result = await restoreBackup(pendingBackup, mode);
    setPendingBackup(null);
    toast({
      title: mode === 'merge' ? 'Backup merged' : 'Backup restored',
      description: `${result.connectionsImported} added, ${result.connectionsMerged} merged, ${result.eventsImported} events.`,
      variant: 'success',
    });
  };

  const handleWipe = async () => {
    await wipeAllLocalData();
    toast({ title: 'All local data deleted' });
  };

  const handleSaveBaseUrl = async () => {
    const trimmed = baseUrlInput.trim().replace(/\/+$/, '');
    if (trimmed && !/^https?:\/\//i.test(trimmed)) {
      toast({
        title: 'Invalid URL',
        description: 'Base URL must start with http:// or https://',
        variant: 'error',
      });
      return;
    }
    await updateSettings({ publicBaseUrl: trimmed || null });
    toast({ title: 'Share URL base saved', variant: 'success' });
  };

  const handleSaveGoogleClientId = async () => {
    const trimmed = googleClientIdInput.trim();
    if (trimmed && !trimmed.endsWith('.apps.googleusercontent.com')) {
      toast({
        title: 'Check Client ID',
        description: 'Google OAuth Web Client IDs end with .apps.googleusercontent.com',
        variant: 'error',
      });
      return;
    }
    await updateSettings({ googleClientId: trimmed || null });
    toast({
      title: trimmed ? 'Google Drive Client ID saved' : 'Google Drive Client ID cleared',
      variant: 'success',
    });
  };

  const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <div className="flex items-start gap-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Settings</h1>
          <SparkleBurst color="#D4FA38" className="-mt-1 h-6 w-6" />
        </div>
      </div>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose your preferred theme.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
              const active = settings.theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTheme(value)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[var(--border)] p-3 text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[#171717] shadow-[3px_3px_0px_var(--shadow-color)]'
                      : 'bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--muted)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* PWA & Offline */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>App & offline status</CardTitle>
            <Badge variant={isOnline ? 'accent' : 'warning'}>
              {isOnline ? 'Online' : 'Offline'}
            </Badge>
          </div>
          <CardDescription>
            Install PingMe on your home screen for fast, offline access at conferences and meetups.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {isInstalled ? (
            <div className="flex items-center gap-2 text-sm text-lime-600 dark:text-lime-400">
              <CheckCircle2 className="h-4 w-4" />
              PingMe is installed as a standalone app.
            </div>
          ) : canInstall ? (
            <Button onClick={promptInstall}>
              <Smartphone className="h-4 w-4" />
              Install PingMe
            </Button>
          ) : (
            <p className="text-xs text-[var(--muted-fg)] leading-relaxed">
              To install: on iOS Safari tap <strong>Share → Add to Home Screen</strong>. On Android
              Chrome or desktop browsers, open the browser menu and select{' '}
              <strong>Install app</strong>.
            </p>
          )}
          <p className="text-xs text-[var(--muted-fg)] leading-relaxed border-t border-[var(--border)] pt-3">
            Once loaded and cached, profile editing, QR generation, scanning, and connections work
            completely offline. Note: another person opening your shared link for the first time on
            their own phone may need internet access to load the PingMe web app.
          </p>
        </CardContent>
      </Card>

      {/* Backup & Restore */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-lime-500" />
              Backup & restore
            </CardTitle>
            <Badge variant="outline">
              Last backup: {settings.lastBackupAt ? formatDateTime(settings.lastBackupAt) : 'Never'}
            </Badge>
          </div>
          <CardDescription>
            Since PingMe has no cloud database, regular local backups protect your network.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Clearing browser storage or uninstalling the app may permanently erase your data.
              Exported JSON, CSV, and vCard backups contain personal contact information — keep them
              in a safe place.
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Button onClick={handleExportJson}>
              <Download className="h-4 w-4" />
              Export JSON backup
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" />
              Restore JSON backup
            </Button>
            <Button variant="secondary" onClick={handleExportCsv}>
              <FileSpreadsheet className="h-4 w-4" />
              Export connections CSV
            </Button>
            <Button variant="secondary" onClick={handleExportAllVCards}>
              <Download className="h-4 w-4" />
              Export all vCards (.vcf)
            </Button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportSelect}
          />
        </CardContent>
      </Card>

      {/* Self-hosting share base URL */}
      <Card>
        <CardHeader>
          <CardTitle>Custom share URL base (optional)</CardTitle>
          <CardDescription>
            Override the base URL used inside your QR codes if you self-host PingMe on a custom
            domain or GitHub Pages path.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <Label htmlFor="base-url" className="sr-only">
              Base URL
            </Label>
            <Input
              id="base-url"
              value={baseUrlInput}
              onChange={(e) => setBaseUrlInput(e.target.value)}
              placeholder={typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://example.github.io/pingme'}
            />
          </div>
          <Button variant="outline" onClick={handleSaveBaseUrl}>
            Save URL
          </Button>
        </CardContent>
      </Card>

      {/* Optional Google Drive OAuth Client ID */}
      <Card>
        <CardHeader>
          <CardTitle>Google Drive photo upload (optional)</CardTitle>
          <CardDescription>
            Paste your Google Cloud OAuth Web Client ID to enable one-tap uploads to each
            user&apos;s own Google Drive (`drive.file` scope). Pasting Drive share links already
            works with zero setup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <Label htmlFor="google-client-id" className="sr-only">
                Google OAuth Client ID
              </Label>
              <Input
                id="google-client-id"
                value={googleClientIdInput}
                onChange={(e) => setGoogleClientIdInput(e.target.value)}
                placeholder="123456789-abc.apps.googleusercontent.com"
              />
            </div>
            <Button variant="outline" onClick={handleSaveGoogleClientId}>
              Save ID
            </Button>
          </div>
          {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
            <p className="text-[11px] font-medium text-[var(--muted-fg)]">
              Built-in Client ID is active for this deployment (leave blank to use default).
            </p>
          )}
        </CardContent>
      </Card>

      {/* Privacy & Security notice */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-lime-500" />
            Privacy & security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-[var(--muted-fg)] leading-relaxed">
          <p>
            • All profile data, connections, events, and notes are stored locally in IndexedDB on
            this device. No data is transmitted to external servers.
          </p>
          <p>
            • Shared QR codes use URL-safe compression (`lz-string`), not encryption. Anyone with
            the QR code or link can read the fields you marked as shareable.
          </p>
          <p>
            • PingMe is open-source software licensed under AGPL-3.0 with zero analytics or
            tracking.{' '}
            <Link to="/privacy" className="font-semibold text-[var(--fg)] underline underline-offset-4">
              Read full Privacy Policy
            </Link>
          </p>
        </CardContent>
      </Card>

      {/* Danger zone */}
      <Card className="border-red-500/30">
        <CardHeader>
          <CardTitle className="text-red-500">Danger zone</CardTitle>
          <CardDescription>
            Permanently erase your profile, connections, events, and settings from this browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => setWipeOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete all local data
          </Button>
        </CardContent>
      </Card>

      {/* Restore mode choice dialog */}
      <Dialog open={Boolean(pendingBackup)} onOpenChange={(open) => !open && setPendingBackup(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Restore backup</DialogTitle>
            <DialogDescription>
              Found {pendingBackup?.connections.length ?? 0} connections and{' '}
              {pendingBackup?.events.length ?? 0} events exported on{' '}
              {pendingBackup ? formatDateTime(pendingBackup.exportedAt) : ''}. Choose how to restore:
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => handleRestore('merge')}>
              Merge with existing
            </Button>
            <Button variant="destructive" onClick={() => handleRestore('replace')}>
              Replace all data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={wipeOpen}
        onOpenChange={setWipeOpen}
        title="Delete all local data?"
        description="This action cannot be undone. Make sure you have exported a JSON backup first if you want to keep your connections."
        confirmLabel="Yes, delete everything"
        destructive
        onConfirm={handleWipe}
      />
    </div>
  );
}
