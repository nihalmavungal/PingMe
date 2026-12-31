import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, CloudUpload, FolderOpen, Link2, Loader2, Sparkles, Trash2 } from 'lucide-react';
import type { SharingPreferences, SocialLink } from '@/types';
import { DEFAULT_SHARING_PREFERENCES } from '@/types';
import { compressAvatarDataUrlForQr, compressAvatarFile, isSafeUrl } from '@/lib/utils';
import { extractGitHubAvatarUrl } from '@/lib/socialPlatforms';
import { useSettings } from '@/hooks/useAppData';
import {
  listPingMeDrivePhotos,
  normalizeSharedPhotoUrl,
  requestDriveAccessToken,
  resolveGoogleClientId,
  uploadPhotoToDrive,
  type DrivePhotoItem,
} from '@/services/googleDrive';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Avatar } from './Avatar';
import {
  buildSocialLinkFromDraft,
  SocialLinksEditor,
  type PendingSocialDraft,
} from './SocialLinksEditor';

export interface ProfileFormValues {
  fullName: string;
  avatar?: string;
  avatarUrl?: string;
  embedMiniAvatarInQr?: boolean;
  qrAvatarThumbnail?: string;
  bio: string;
  designation: string;
  organisation: string;
  phone: string;
  email: string;
  location: string;
  website: string;
  socialLinks: SocialLink[];
  sharingPreferences: SharingPreferences;
}

interface ProfileFormProps {
  initialValues?: Partial<ProfileFormValues>;
  submitLabel?: string;
  showSharingControls?: boolean;
  onSubmit: (values: ProfileFormValues) => Promise<void> | void;
  secondaryAction?: React.ReactNode;
}

export function ProfileForm({
  initialValues,
  submitLabel = 'Save profile',
  showSharingControls = false,
  onSubmit,
  secondaryAction,
}: ProfileFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const driveFileInputRef = useRef<HTMLInputElement>(null);
  const pendingDraftRef = useRef<PendingSocialDraft | null>(null);
  const { settings } = useSettings();
  const googleClientId = resolveGoogleClientId(settings.googleClientId);

  const [fullName, setFullName] = useState(initialValues?.fullName ?? '');
  const [avatar, setAvatar] = useState<string | undefined>(initialValues?.avatar);
  const [avatarUrl, setAvatarUrl] = useState(initialValues?.avatarUrl ?? '');
  const [driveConverted, setDriveConverted] = useState(false);
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveMessage, setDriveMessage] = useState<string | null>(null);
  const [driveSetupOpen, setDriveSetupOpen] = useState(false);
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);
  const [drivePhotos, setDrivePhotos] = useState<DrivePhotoItem[]>([]);
  const [embedMiniAvatarInQr, setEmbedMiniAvatarInQr] = useState(
    Boolean(initialValues?.embedMiniAvatarInQr),
  );
  const [qrAvatarThumbnail, setQrAvatarThumbnail] = useState<string | undefined>(
    initialValues?.qrAvatarThumbnail,
  );
  const [bio, setBio] = useState(initialValues?.bio ?? '');
  const [designation, setDesignation] = useState(initialValues?.designation ?? '');
  const [organisation, setOrganisation] = useState(initialValues?.organisation ?? '');
  const [phone, setPhone] = useState(initialValues?.phone ?? '');
  const [email, setEmail] = useState(initialValues?.email ?? '');
  const [location, setLocation] = useState(initialValues?.location ?? '');
  const [website, setWebsite] = useState(initialValues?.website ?? '');
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(initialValues?.socialLinks ?? []);
  const [prefs, setPrefs] = useState<SharingPreferences>({
    ...DEFAULT_SHARING_PREFERENCES,
    ...(initialValues?.sharingPreferences ?? {}),
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePendingDraftChange = useCallback((draft: PendingSocialDraft | null) => {
    pendingDraftRef.current = draft;
  }, []);

  const githubAvatarSuggestion = extractGitHubAvatarUrl(socialLinks);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file, 320);
      setAvatar(dataUrl);
      const mini = await compressAvatarDataUrlForQr(dataUrl, 48);
      setQrAvatarThumbnail(mini);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAvatarUrlChange = (raw: string) => {
    const { url, convertedFromDrive } = normalizeSharedPhotoUrl(raw);
    setAvatarUrl(url);
    setDriveConverted(convertedFromDrive);
    if (error) setError(null);
  };

  const handleDriveUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!googleClientId) {
      e.target.value = '';
      setDriveSetupOpen(true);
      return;
    }

    setDriveBusy(true);
    setDriveMessage('Signing in to Google Drive...');
    setError(null);
    try {
      const token = await requestDriveAccessToken(googleClientId);
      setDriveMessage('Uploading photo to your Drive...');
      const uploaded = await uploadPhotoToDrive(file, token);
      setAvatarUrl(uploaded.url);
      setAvatar(uploaded.previewDataUrl);
      const mini = await compressAvatarDataUrlForQr(uploaded.previewDataUrl, 48);
      setQrAvatarThumbnail(mini);
      setDriveConverted(false);
      setPrefs((prev) => ({ ...prev, avatar: true }));
      setDriveMessage('Uploaded to your Drive (PingMe folder)!');
    } catch (err) {
      setDriveMessage(null);
      setError(err instanceof Error ? err.message : 'Google Drive upload failed.');
    } finally {
      setDriveBusy(false);
      e.target.value = '';
    }
  };

  const handleOpenDrivePicker = async () => {
    if (!googleClientId) {
      setDriveSetupOpen(true);
      return;
    }

    setDriveBusy(true);
    setDriveMessage('Loading your Drive photos...');
    setError(null);
    try {
      const token = await requestDriveAccessToken(googleClientId);
      const photos = await listPingMeDrivePhotos(token);
      setDrivePhotos(photos);
      setDrivePickerOpen(true);
      setDriveMessage(null);
    } catch (err) {
      setDriveMessage(null);
      setError(err instanceof Error ? err.message : 'Could not open Google Drive.');
    } finally {
      setDriveBusy(false);
    }
  };

  const handleToggleMiniQr = async (checked: boolean) => {
    setEmbedMiniAvatarInQr(checked);
    if (checked && avatar && !qrAvatarThumbnail) {
      const mini = await compressAvatarDataUrlForQr(avatar, 48);
      setQrAvatarThumbnail(mini);
    }
  };

  const togglePref = (key: keyof SharingPreferences) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    const { url: cleanAvatarUrl } = normalizeSharedPhotoUrl(avatarUrl);
    if (cleanAvatarUrl && (!/^https:\/\//i.test(cleanAvatarUrl) || !isSafeUrl(cleanAvatarUrl))) {
      setError('Shared photo URL must start with https://');
      return;
    }

    let normalizedWebsite = website.trim();
    if (normalizedWebsite && !/^(https?:|mailto:|tel:)/i.test(normalizedWebsite)) {
      normalizedWebsite = `https://${normalizedWebsite}`;
    }

    // Automatically commit any link left typed in the SocialLinksEditor draft input
    let finalLinks = [...socialLinks];
    if (pendingDraftRef.current) {
      const committed = buildSocialLinkFromDraft(pendingDraftRef.current);
      if (committed) {
        finalLinks = [...finalLinks, committed];
        setSocialLinks(finalLinks);
        pendingDraftRef.current = null;
      }
    }

    setSaving(true);
    try {
      let thumb = qrAvatarThumbnail;
      if (embedMiniAvatarInQr && avatar && !thumb) {
        thumb = await compressAvatarDataUrlForQr(avatar, 48);
      }

      await onSubmit({
        fullName: fullName.trim(),
        avatar,
        avatarUrl: cleanAvatarUrl || undefined,
        embedMiniAvatarInQr,
        qrAvatarThumbnail: thumb,
        bio: bio.trim(),
        designation: designation.trim(),
        organisation: organisation.trim(),
        phone: phone.trim(),
        email: email.trim(),
        location: location.trim(),
        website: normalizedWebsite,
        socialLinks: finalLinks,
        sharingPreferences: prefs,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const previewAvatar = avatar || (avatarUrl.trim() ? avatarUrl.trim() : githubAvatarSuggestion);

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar src={previewAvatar} name={fullName || 'You'} size="xl" />
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-3.5 w-3.5" />
                {avatar ? 'Change photo' : 'Upload photo'}
              </Button>
              {avatar && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAvatar(undefined);
                    setQrAvatarThumbnail(undefined);
                    setEmbedMiniAvatarInQr(false);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  Remove
                </Button>
              )}
            </div>
            <p className="text-xs text-[var(--muted-fg)]">
              Want others to see your photo when scanning your QR? Add a public{' '}
              <strong>https://</strong> photo URL below, link your GitHub account, or toggle mini QR
              embedding.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
        </div>

        {/* Shareable Photo Options */}
        <div className="rounded-2xl border-2 border-[var(--border)] bg-[var(--muted)]/40 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="pf-avatar-url" className="flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" />
              Shared photo URL (optional)
            </Label>
            {showSharingControls && (
              <ShareToggle
                checked={prefs.avatar !== false}
                onChange={() => togglePref('avatar')}
                label="Share photo"
              />
            )}
          </div>
          <Input
            id="pf-avatar-url"
            type="url"
            value={avatarUrl}
            onChange={(e) => handleAvatarUrlChange(e.target.value)}
            placeholder="Paste any https:// or Google Drive share link"
          />

          {driveConverted && (
            <Badge variant="accent" className="text-[11px]">
              Google Drive share link converted automatically!
            </Badge>
          )}

          {driveMessage && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg)]">
              {driveBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{driveMessage}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={driveBusy}
              onClick={() => {
                if (!googleClientId) {
                  setDriveSetupOpen(true);
                  return;
                }
                driveFileInputRef.current?.click();
              }}
            >
              <CloudUpload className="h-3.5 w-3.5" />
              Upload to Drive
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={driveBusy}
              onClick={handleOpenDrivePicker}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Pick from Drive
            </Button>
            {githubAvatarSuggestion && avatarUrl !== githubAvatarSuggestion && (
              <Button
                type="button"
                variant="lavender"
                size="sm"
                onClick={() => {
                  setAvatarUrl(githubAvatarSuggestion);
                  setDriveConverted(false);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Use GitHub photo
              </Button>
            )}
          </div>
          <input
            ref={driveFileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleDriveUploadFile}
          />
          <p className="text-[11px] text-[var(--muted-fg)]">
            Tip: Or upload manually to Google Drive → Share → <em>Anyone with the link</em> → paste
            the link above. PingMe converts it automatically!
          </p>
          {avatar && (
            <div className="flex items-center justify-between gap-3 border-t border-[var(--border)]/20 pt-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold">Embed mini photo inside QR</p>
                <p className="text-[11px] text-[var(--muted-fg)]">
                  Tiny 48×48 thumbnail for offline sharing. Makes QR denser — best if no photo URL is set.
                </p>
              </div>
              <Switch
                checked={embedMiniAvatarInQr}
                onCheckedChange={handleToggleMiniQr}
                aria-label="Embed mini photo inside QR"
              />
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="pf-name">Full name *</Label>
          <Input
            id="pf-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Rivera"
            className="mt-1.5"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="pf-bio">Short bio</Label>
            {showSharingControls && (
              <ShareToggle checked={prefs.bio} onChange={() => togglePref('bio')} label="Share bio" />
            )}
          </div>
          <Textarea
            id="pf-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="What you build, study, or love talking about..."
            maxLength={320}
            className="mt-1.5 min-h-[76px]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="pf-role">Designation</Label>
            {showSharingControls && (
              <ShareToggle
                checked={prefs.designation}
                onChange={() => togglePref('designation')}
                label="Share designation"
              />
            )}
          </div>
          <Input
            id="pf-role"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Product Engineer"
            className="mt-1.5"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="pf-org">Organisation or college</Label>
            {showSharingControls && (
              <ShareToggle
                checked={prefs.organisation}
                onChange={() => togglePref('organisation')}
                label="Share organisation"
              />
            )}
          </div>
          <Input
            id="pf-org"
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
            placeholder="Acme Labs"
            className="mt-1.5"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="pf-phone">Phone number</Label>
            {showSharingControls && (
              <ShareToggle checked={prefs.phone} onChange={() => togglePref('phone')} label="Share phone" />
            )}
          </div>
          <Input
            id="pf-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="mt-1.5"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="pf-email">Email address</Label>
            {showSharingControls && (
              <ShareToggle checked={prefs.email} onChange={() => togglePref('email')} label="Share email" />
            )}
          </div>
          <Input
            id="pf-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@example.com"
            className="mt-1.5"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="pf-location">Location</Label>
            {showSharingControls && (
              <ShareToggle
                checked={prefs.location}
                onChange={() => togglePref('location')}
                label="Share location"
              />
            )}
          </div>
          <Input
            id="pf-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Munnar, Kerala"
            className="mt-1.5"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="pf-web">Website or portfolio</Label>
            {showSharingControls && (
              <ShareToggle
                checked={prefs.website}
                onChange={() => togglePref('website')}
                label="Share website"
              />
            )}
          </div>
          <Input
            id="pf-web"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            placeholder="https://alexrivera.dev"
            className="mt-1.5"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <Label className="text-sm font-bold text-[var(--fg)]">Social links</Label>
            <p className="text-xs text-[var(--muted-fg)]">
              Add Instagram, LinkedIn, GitHub, X, WhatsApp &amp; more. They appear on your shared card!
            </p>
          </div>
          {showSharingControls && (
            <ShareToggle
              checked={prefs.socialLinks !== false}
              onChange={() => togglePref('socialLinks')}
              label="Share social links"
            />
          )}
        </div>
        <SocialLinksEditor
          value={socialLinks}
          onChange={setSocialLinks}
          showShareToggle={showSharingControls}
          onPendingDraftChange={handlePendingDraftChange}
        />
      </div>

      {error && (
        <div className="rounded-2xl border-2 border-[var(--border)] bg-[var(--peach)] px-3.5 py-2.5 text-sm font-semibold text-[#171717]">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {secondaryAction}
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </Button>
      </div>

      {/* Google Drive not yet configured dialog */}
      <Dialog open={driveSetupOpen} onOpenChange={setDriveSetupOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Connect Google Drive</DialogTitle>
            <DialogDescription>
              Direct one-tap Drive upload needs a free Google Cloud OAuth Client ID.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm text-[var(--muted-fg)] leading-relaxed">
            <p>
              <strong className="text-[var(--fg)]">Works right now with zero setup:</strong> Upload
              your photo to Google Drive → <em>Share → Anyone with the link</em> → copy link and
              paste it into <strong>Shared photo URL</strong>. PingMe auto-converts it!
            </p>
            <p>
              <strong className="text-[var(--fg)]">Want one-tap upload?</strong> Add a free Google
              OAuth Client ID in{' '}
              <Link
                to="/settings"
                onClick={() => setDriveSetupOpen(false)}
                className="font-semibold text-[var(--fg)] underline underline-offset-4"
              >
                Settings → Google Drive
              </Link>{' '}
              (or set <code>VITE_GOOGLE_CLIENT_ID</code> when building).
            </p>
          </div>
          <div className="flex justify-end">
            <Button type="button" onClick={() => setDriveSetupOpen(false)}>
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Google Drive photo picker dialog */}
      <Dialog open={drivePickerOpen} onOpenChange={setDrivePickerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pick a photo from Drive</DialogTitle>
            <DialogDescription>
              Showing images previously uploaded to your Drive through PingMe.
            </DialogDescription>
          </DialogHeader>
          {drivePhotos.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-[var(--muted-fg)]">
                No PingMe photos found in your Google Drive yet.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setDrivePickerOpen(false);
                  driveFileInputRef.current?.click();
                }}
              >
                <CloudUpload className="h-3.5 w-3.5" />
                Upload one now
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 max-h-64 overflow-y-auto py-1">
              {drivePhotos.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAvatarUrl(item.directUrl);
                    setDriveConverted(false);
                    setPrefs((prev) => ({ ...prev, avatar: true }));
                    setDrivePickerOpen(false);
                    setDriveMessage('Photo selected from Google Drive!');
                  }}
                  className="group relative aspect-square overflow-hidden rounded-2xl border-2 border-[var(--border)] bg-[var(--muted)] cursor-pointer hover:shadow-[3px_3px_0px_var(--shadow-color)] transition-shadow"
                  title={item.name}
                >
                  <img
                    src={item.thumbnailUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </form>
  );
}

function ShareToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <span className="text-[11px] font-medium text-[var(--muted-fg)]">
        {checked ? 'Shared' : 'Private'}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} className="scale-75 origin-right" />
    </div>
  );
}
