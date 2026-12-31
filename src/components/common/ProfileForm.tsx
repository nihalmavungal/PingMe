import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import type { SharingPreferences, SocialLink } from '@/types';
import { DEFAULT_SHARING_PREFERENCES } from '@/types';
import { compressAvatarFile } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Avatar } from './Avatar';
import { SocialLinksEditor } from './SocialLinksEditor';

export interface ProfileFormValues {
  fullName: string;
  avatar?: string;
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
  const [fullName, setFullName] = useState(initialValues?.fullName ?? '');
  const [avatar, setAvatar] = useState<string | undefined>(initialValues?.avatar);
  const [bio, setBio] = useState(initialValues?.bio ?? '');
  const [designation, setDesignation] = useState(initialValues?.designation ?? '');
  const [organisation, setOrganisation] = useState(initialValues?.organisation ?? '');
  const [phone, setPhone] = useState(initialValues?.phone ?? '');
  const [email, setEmail] = useState(initialValues?.email ?? '');
  const [location, setLocation] = useState(initialValues?.location ?? '');
  const [website, setWebsite] = useState(initialValues?.website ?? '');
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(initialValues?.socialLinks ?? []);
  const [prefs, setPrefs] = useState<SharingPreferences>(
    initialValues?.sharingPreferences ?? { ...DEFAULT_SHARING_PREFERENCES },
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file, 320);
      setAvatar(dataUrl);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load image.');
    } finally {
      e.target.value = '';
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

    let normalizedWebsite = website.trim();
    if (normalizedWebsite && !/^(https?:|mailto:|tel:)/i.test(normalizedWebsite)) {
      normalizedWebsite = `https://${normalizedWebsite}`;
    }

    setSaving(true);
    try {
      await onSubmit({
        fullName: fullName.trim(),
        avatar,
        bio: bio.trim(),
        designation: designation.trim(),
        organisation: organisation.trim(),
        phone: phone.trim(),
        email: email.trim(),
        location: location.trim(),
        website: normalizedWebsite,
        socialLinks,
        sharingPreferences: prefs,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <Avatar src={avatar} name={fullName || 'You'} size="xl" />
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="h-3.5 w-3.5" />
              {avatar ? 'Change photo' : 'Add photo'}
            </Button>
            {avatar && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setAvatar(undefined)}>
                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-[var(--muted-fg)]">
            Stored only on this device. Excluded from shared QR codes by default to keep scanning fast.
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
            placeholder="+1 555 019 2834"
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
            placeholder="Bengaluru, India"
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
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-sm font-medium text-[var(--fg)]">Social links</Label>
            <p className="text-xs text-[var(--muted-fg)]">
              Add, edit, reorder, or toggle visibility for each link in your shared QR code.
            </p>
          </div>
          {showSharingControls && (
            <ShareToggle
              checked={prefs.socialLinks}
              onChange={() => togglePref('socialLinks')}
              label="Share social links"
            />
          )}
        </div>
        <SocialLinksEditor
          value={socialLinks}
          onChange={setSocialLinks}
          showShareToggle={showSharingControls}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {secondaryAction}
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </Button>
      </div>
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
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] text-[var(--muted-fg)]">{checked ? 'Shared' : 'Private'}</span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} className="scale-75 origin-right" />
    </div>
  );
}
