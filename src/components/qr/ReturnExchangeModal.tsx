import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, UserPlus } from 'lucide-react';
import { useProfile, useSettings } from '@/hooks/useAppData';
import { saveProfile } from '@/db/profileService';
import { markOnboardingCompleted } from '@/db/settingsService';
import { encodeProfileForSharing } from '@/services/qrCodec';
import { ProfileForm, type ProfileFormValues } from '@/components/common/ProfileForm';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { QrCodeCard } from './QrCodeCard';
import { useToast } from '@/components/ui/toast';

interface ReturnExchangeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipientName: string;
}

export function ReturnExchangeModal({
  open,
  onOpenChange,
  recipientName,
}: ReturnExchangeModalProps) {
  const { profile, loading } = useProfile();
  const { settings } = useSettings();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);

  const shareData = useMemo(() => {
    if (!profile) return null;
    return encodeProfileForSharing(profile, { baseUrl: settings.publicBaseUrl });
  }, [profile, settings.publicBaseUrl]);

  const handleCreateProfile = async (values: ProfileFormValues) => {
    await saveProfile(values);
    await markOnboardingCompleted();
    setEditing(false);
    toast({
      title: 'Your machaa! profile is ready!',
      description: `Show this QR code to ${recipientName}.`,
      variant: 'success',
    });
  };

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setTimeout(() => setEditing(false), 150);
    }
  };

  const needsProfile = !loading && (!profile || editing);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={needsProfile ? 'sm:max-w-lg' : 'sm:max-w-sm'}>
        <DialogHeader>
          <DialogTitle>
            {needsProfile ? 'Create your profile first' : 'Show this QR code'}
          </DialogTitle>
          <DialogDescription>
            {needsProfile
              ? `Set up your machaa! profile once so you can share it with ${recipientName} and everyone you meet next.`
              : `Ask ${recipientName} to scan this with machaa! to save your profile right away.`}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-10 text-center text-sm font-semibold text-[var(--muted-fg)]">
            Loading your profile...
          </div>
        ) : profile && shareData && !editing ? (
          <div className="space-y-4">
            <QrCodeCard
              url={shareData.url}
              size={shareData.size}
              title={profile.fullName}
              subtitle={[profile.designation, profile.organisation].filter(Boolean).join(' · ')}
              qrSize={230}
              showActions={false}
            />
            <div className="flex items-center justify-between border-t-2 border-[var(--border)]/15 pt-3">
              <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit profile
              </Button>
              <Button variant="ghost" size="sm" asChild onClick={() => onOpenChange(false)}>
                <Link to="/profile">Open my profile</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-semibold">
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>Saved locally on your phone — no account or password needed.</span>
            </div>
            <ProfileForm
              initialValues={
                profile
                  ? {
                      fullName: profile.fullName,
                      avatar: profile.avatar,
                      avatarUrl: profile.avatarUrl ?? '',
                      embedMiniAvatarInQr: Boolean(profile.embedMiniAvatarInQr),
                      qrAvatarThumbnail: profile.qrAvatarThumbnail,
                      bio: profile.bio ?? '',
                      designation: profile.designation ?? '',
                      organisation: profile.organisation ?? '',
                      phone: profile.phone ?? '',
                      email: profile.email ?? '',
                      location: profile.location ?? '',
                      website: profile.website ?? '',
                      socialLinks: profile.socialLinks,
                      sharingPreferences: profile.sharingPreferences,
                    }
                  : undefined
              }
              submitLabel="Save & Show My QR"
              showSharingControls={false}
              onSubmit={handleCreateProfile}
              secondaryAction={
                profile ? (
                  <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                ) : undefined
              }
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
