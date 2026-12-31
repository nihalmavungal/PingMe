import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Settings2, ExternalLink } from 'lucide-react';
import { useProfile, useSettings } from '@/hooks/useAppData';
import { encodeProfileForSharing } from '@/services/qrCodec';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { QrCodeCard } from './QrCodeCard';

interface QuickQrModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuickQrModal({ open, onOpenChange }: QuickQrModalProps) {
  const { profile } = useProfile();
  const { settings } = useSettings();

  const encoded = useMemo(() => {
    if (!profile) return null;
    return encodeProfileForSharing(profile, { baseUrl: settings.publicBaseUrl });
  }, [profile, settings.publicBaseUrl]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Your machaa! QR</DialogTitle>
          <DialogDescription>
            Have someone scan this with their camera to open your profile and exchange details.
          </DialogDescription>
        </DialogHeader>

        {!profile || !encoded ? (
          <div className="space-y-4 py-4 text-center">
            <p className="text-sm text-[var(--muted-fg)]">
              Create your profile first to generate a personal QR code.
            </p>
            <Button asChild onClick={() => onOpenChange(false)}>
              <Link to="/profile">Create profile</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <QrCodeCard
              url={encoded.url}
              size={encoded.size}
              title={profile.fullName}
              subtitle={[profile.designation, profile.organisation].filter(Boolean).join(' · ')}
              qrSize={220}
            />
            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
              <Button variant="ghost" size="sm" asChild onClick={() => onOpenChange(false)}>
                <Link to="/profile">
                  <Settings2 className="h-3.5 w-3.5" />
                  Edit shared fields
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild onClick={() => onOpenChange(false)}>
                <Link to={`/p/${encoded.encoded}`}>
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview profile
                </Link>
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
