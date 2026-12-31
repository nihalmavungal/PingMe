import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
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
import { applyThemeToDocument } from '@/hooks/useTheme';
import { setTheme } from '@/db/settingsService';
import {
  createBackupPayload,
  exportConnectionsToCsv,
  parseAndValidateBackup,
  restoreBackup,
  wipeAllLocalData,
} from '@/db/backupService';
import { clearDriveAccessToken } from '@/services/googleDrive';
import { generateMultipleVCards } from '@/services/vcard';
import { downloadTextFile, formatDateTime } from '@/lib/utils';
import type { BackupData } from '@/types';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  const navigate = useNavigate();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupData | null>(null);
  const [wipeOpen, setWipeOpen] = useState(false);

  const activeTheme: 'light' | 'dark' = settings.theme === 'dark' ? 'dark' : 'light';

  const handleThemeChange = async (mode: 'light' | 'dark') => {
    try {
      await setTheme(mode);
    } catch {
      applyThemeToDocument(mode);
      toast({ title: 'Could not persist theme', variant: 'error' });
    }
  };

  const handleExportJson = async () => {
    const payload = await createBackupPayload();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `machaa-backup-${dateStamp}.json`,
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
    downloadTextFile(`machaa-connections-${dateStamp}.csv`, csv, 'text/csv;charset=utf-8');
    toast({ title: 'CSV exported', variant: 'success' });
  };

  const handleExportAllVCards = () => {
    if (connections.length === 0) {
      toast({ title: 'No connections to export' });
      return;
    }
    const vcf = generateMultipleVCards(connections);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`machaa-connections-${dateStamp}.vcf`, vcf, 'text/vcard;charset=utf-8');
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
    clearDriveAccessToken();
    applyThemeToDocument('light');
    try {
      localStorage.removeItem('pingme-theme');
    } catch {
      // ignore
    }
    setWipeOpen(false);
    toast({ title: 'All local data deleted', variant: 'success' });
    navigate('/', { replace: true });
  };

  const THEME_OPTIONS: { value: 'light' | 'dark'; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
  ];

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <div className="flex items-start gap-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Settings</h1>
          <SparkleBurst color="#D4FA38" className="-mt-1 h-6 w-6" />
        </div>
      </div>

      {/* Appearance: Light & Dark only */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose Light or Dark theme.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
              const active = activeTheme === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleThemeChange(value)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[var(--border)] p-3.5 text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[#171717] shadow-[3px_3px_0px_var(--shadow-color)]'
                      : 'bg-[var(--card)] text-[var(--fg)] hover:bg-[var(--muted)]'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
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
            <CardTitle>App &amp; offline status</CardTitle>
            <Badge variant={isOnline ? 'accent' : 'warning'}>
              {isOnline ? 'Online' : 'Offline'}
            </Badge>
          </div>
          <CardDescription>
            Install machaa! on your home screen for fast, offline access at conferences and meetups.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {isInstalled ? (
            <div className="flex items-center gap-2 text-sm text-lime-600 dark:text-lime-400">
              <CheckCircle2 className="h-4 w-4" />
              machaa! is installed as a standalone app.
            </div>
          ) : canInstall ? (
            <Button onClick={promptInstall}>
              <Smartphone className="h-4 w-4" />
              Install machaa!
            </Button>
          ) : (
            <p className="text-xs text-[var(--muted-fg)] leading-relaxed">
              To install: on iOS Safari tap <strong>Share → Add to Home Screen</strong>. On Android
              Chrome or desktop browsers, open the browser menu and select{' '}
              <strong>Install app</strong>.
            </p>
          )}
          <p className="text-xs text-[var(--muted-fg)] leading-relaxed border-t border-[var(--border)]/20 pt-3">
            Once loaded and cached, profile editing, QR generation, scanning, and connections work
            completely offline. Note: another person opening your shared link for the first time on
            their own phone may need internet access to load machaa!.
          </p>
        </CardContent>
      </Card>

      {/* Backup & Restore */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-lime-500" />
              Backup &amp; restore
            </CardTitle>
            <Badge variant="outline">
              Last backup: {settings.lastBackupAt ? formatDateTime(settings.lastBackupAt) : 'Never'}
            </Badge>
          </div>
          <CardDescription>
            Marannu pokalle! Since Machaa has no cloud database, regular local backups protect your
            network.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border-2 border-[var(--border)] bg-[var(--peach)] px-3.5 py-3 text-xs font-medium text-[#171717]">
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

      {/* Privacy & Security notice */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-lime-500" />
            Privacy &amp; security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs text-[var(--muted-fg)] leading-relaxed">
          <p>
            • All profile data, connections, events, and notes are stored locally in IndexedDB on
            this device. No data is transmitted to external servers.
          </p>
          <p>
            • Shared QR codes use URL-safe compression (<code>lz-string</code>), not encryption.
            Anyone with the QR code or link can read the fields you marked as shareable.
          </p>
          <p>
            • machaa! is open-source software licensed under AGPL-3.0 with zero analytics or
            tracking.{' '}
            <Link to="/privacy" className="font-semibold text-[var(--fg)] underline underline-offset-4">
              Read full Privacy Policy
            </Link>
          </p>
        </CardContent>
      </Card>

      {/* Danger zone */}
      <Card>
        <CardHeader>
          <CardTitle className="text-red-600 dark:text-red-400">Danger zone</CardTitle>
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
