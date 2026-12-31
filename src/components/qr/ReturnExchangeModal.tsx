import { useMemo, useState } from 'react';
import { ArrowLeft, QrCode, UserCheck } from 'lucide-react';
import { useProfile, useSettings } from '@/hooks/useAppData';
import { buildCompactPayload, encodeProfilePayload, buildPublicProfileUrl, evaluateQrSize } from '@/services/qrCodec';
import { DEFAULT_SHARING_PREFERENCES, type Profile, type SocialLink } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { SocialLinksEditor } from '@/components/common/SocialLinksEditor';
import { QrCodeCard } from './QrCodeCard';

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
  const { profile } = useProfile();
  const { settings } = useSettings();

  const [step, setStep] = useState<'form' | 'qr'>('form');
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [usingLocalProfile, setUsingLocalProfile] = useState(false);

  const generated = useMemo(() => {
    if (step !== 'qr') return null;
    const source: Pick<
      Profile,
      'fullName' | 'bio' | 'designation' | 'organisation' | 'phone' | 'email' | 'location' | 'website' | 'socialLinks'
    > =
      usingLocalProfile && profile
        ? profile
        : {
            fullName: fullName.trim(),
            designation: designation.trim() || undefined,
            organisation: organisation.trim() || undefined,
            phone: phone.trim() || undefined,
            email: email.trim() || undefined,
            website: website.trim() || undefined,
            socialLinks,
          };

    if (!source.fullName) return null;
    const prefs = usingLocalProfile && profile ? profile.sharingPreferences : DEFAULT_SHARING_PREFERENCES;
    const payload = buildCompactPayload(source, prefs);
    const encoded = encodeProfilePayload(payload);
    const url = buildPublicProfileUrl(encoded, settings.publicBaseUrl);
    const size = evaluateQrSize(url, encoded);
    return { source, url, size };
  }, [step, usingLocalProfile, profile, fullName, designation, organisation, phone, email, website, socialLinks, settings.publicBaseUrl]);

  const handleUseMyProfile = () => {
    if (!profile) return;
    setUsingLocalProfile(true);
    setStep('qr');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setUsingLocalProfile(false);
    setStep('qr');
  };

  const handleClose = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setTimeout(() => {
        setStep('form');
        setError(null);
      }, 150);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {step === 'form' ? 'Share your details back' : 'Show this QR code'}
          </DialogTitle>
          <DialogDescription>
            {step === 'form'
              ? `Generate a return QR code so ${recipientName} can scan and save your contact — no account needed.`
              : `Ask ${recipientName} to scan this with PingMe to add you to their connections.`}
          </DialogDescription>
        </DialogHeader>

        {step === 'form' ? (
          <div className="space-y-4">
            {profile && (
              <div className="rounded-2xl border-2 border-[var(--border)] bg-[var(--accent-soft)] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">Reuse your PingMe profile</p>
                  <p className="text-xs text-[var(--muted-fg)] truncate">{profile.fullName}</p>
                </div>
                <Button size="sm" onClick={handleUseMyProfile}>
                  <UserCheck className="h-3.5 w-3.5" />
                  Use mine
                </Button>
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-3">
              <div>
                <Label htmlFor="rx-name">Full name *</Label>
                <Input
                  id="rx-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1"
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="rx-role">Role / title</Label>
                  <Input
                    id="rx-role"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Designer"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="rx-org">Organisation</Label>
                  <Input
                    id="rx-org"
                    value={organisation}
                    onChange={(e) => setOrganisation(e.target.value)}
                    placeholder="Company or college"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="rx-phone">Phone</Label>
                  <Input
                    id="rx-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 0100"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="rx-email">Email</Label>
                  <Input
                    id="rx-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="rx-web">Website</Label>
                <Input
                  id="rx-web"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://yoursite.com"
                  className="mt-1"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Social link (optional)</Label>
                <SocialLinksEditor value={socialLinks} onChange={setSocialLinks} />
              </div>

              {error && <p className="text-xs text-red-500">{error}</p>}

              <Button type="submit" className="w-full">
                <QrCode className="h-4 w-4" />
                Generate return QR
              </Button>
            </form>
          </div>
        ) : (
          generated && (
            <div className="space-y-4">
              <QrCodeCard
                url={generated.url}
                size={generated.size}
                title={generated.source.fullName}
                subtitle={[generated.source.designation, generated.source.organisation]
                  .filter(Boolean)
                  .join(' · ')}
                qrSize={230}
                showActions={false}
              />
              <Button variant="outline" className="w-full" onClick={() => setStep('form')}>
                <ArrowLeft className="h-4 w-4" />
                Edit details
              </Button>
            </div>
          )
        )}
      </DialogContent>
    </Dialog>
  );
}
