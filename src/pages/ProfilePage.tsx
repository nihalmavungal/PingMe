import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Shield } from 'lucide-react';
import { SparkleBurst } from '@/components/common/Doodles';
import { useProfile, useSettings } from '@/hooks/useAppData';
import { saveProfile } from '@/db/profileService';
import { encodeProfileForSharing } from '@/services/qrCodec';
import { ProfileForm, type ProfileFormValues } from '@/components/common/ProfileForm';
import { QrCodeCard } from '@/components/qr/QrCodeCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

export function ProfilePage() {
  const { profile, loading } = useProfile();
  const { settings } = useSettings();
  const { toast } = useToast();

  const shareData = useMemo(() => {
    if (!profile) return null;
    return encodeProfileForSharing(profile, { baseUrl: settings.publicBaseUrl });
  }, [profile, settings.publicBaseUrl]);

  const handleSave = async (values: ProfileFormValues) => {
    await saveProfile(values);
    toast({
      title: 'Profile updated',
      description: 'Your QR code snapshot has been regenerated with the latest fields.',
      variant: 'success',
    });
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-[var(--muted-fg)]">Loading profile...</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-1">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Profile</h1>
          <SparkleBurst color="#D4FA38" className="-mt-1 h-6 w-6" />
        </div>
        {shareData && (
          <Button variant="outline" size="sm" asChild>
            <Link to={`/p/${shareData.encoded}`}>
              <ExternalLink className="h-4 w-4" />
              Preview public profile
            </Link>
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>Profile details & sharing controls</CardTitle>
            <CardDescription>
              Toggle which fields appear in your shared QR code. Private fields remain strictly on this device.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm
              key={profile?.updatedAt ?? 'new'}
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
              submitLabel="Save changes"
              showSharingControls
              onSubmit={handleSave}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="lg:sticky lg:top-8">
            <CardHeader>
              <CardTitle className="text-sm">Live QR snapshot</CardTitle>
              <CardDescription className="text-xs">
                Reflects your saved sharing preferences.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {profile && shareData ? (
                <QrCodeCard
                  url={shareData.url}
                  size={shareData.size}
                  qrSize={196}
                  showActions
                  showSnapshotNote
                />
              ) : (
                <p className="text-sm text-[var(--muted-fg)] text-center py-6">
                  Save your profile to generate a QR code.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-start gap-3">
              <Shield className="h-4 w-4 shrink-0 text-lime-500 mt-0.5" />
              <p className="text-xs text-[var(--muted-fg)] leading-relaxed">
                PingMe compresses your shared fields into the URL fragment (`#`). It is encoding, not
                encryption — anyone possessing your QR code can read the fields you chose to share.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
