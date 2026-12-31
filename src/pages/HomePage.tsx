import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Pencil,
  Plus,
  ScanLine,
  Settings,
  Share,
  Users,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useActiveEvent, useConnections, useEvents, useProfile, useSettings } from '@/hooks/useAppData';
import { createConnection } from '@/db/connectionService';
import { encodeProfileForSharing } from '@/services/qrCodec';
import { extractGitHubAvatarUrl } from '@/lib/socialPlatforms';
import { copyToClipboard } from '@/lib/utils';
import { Avatar } from '@/components/common/Avatar';
import { ContactForm, type ContactFormValues } from '@/components/common/ContactForm';
import { QuickQrModal } from '@/components/qr/QuickQrModal';
import { LimeStrokes } from '@/components/common/Doodles';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

function shortDisplayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] || '';
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export function HomePage() {
  const { profile } = useProfile();
  const { connections } = useConnections();
  const { events } = useEvents();
  const { settings } = useSettings();
  const activeEvent = useActiveEvent();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [addOpen, setAddOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const shareData = useMemo(() => {
    if (!profile) return null;
    return encodeProfileForSharing(profile, { baseUrl: settings.publicBaseUrl });
  }, [profile, settings.publicBaseUrl]);

  const recentConnections = useMemo(() => connections.slice(0, 6), [connections]);
  const firstName = profile?.fullName?.trim().split(/\s+/)[0] || 'there';

  const handleShare = async () => {
    if (!shareData) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile?.fullName ?? 'My'} Machaa Profile`,
          text: 'Connect with me on machaa!',
          url: shareData.url,
        });
        return;
      } catch {
        // cancelled or unavailable
      }
    }
    const ok = await copyToClipboard(shareData.url);
    if (ok) {
      toast({
        title: 'Profile link copied!',
        description: 'Ready to paste and share.',
        variant: 'success',
      });
    }
  };

  const handleQuickAdd = async (values: ContactFormValues) => {
    const created = await createConnection(values);
    setAddOpen(false);
    toast({
      title: 'Ini marakkanda!',
      description: `${created.fullName} added to your connections.`,
      variant: 'success',
    });
    navigate(`/connections/${created.id}`);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Playful top greeting matching reference */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {profile?.fullName ? `Hey, ${firstName}!` : 'Hey, Machaa!'}
          </h1>
          <span className="text-2xl sm:text-3xl" role="img" aria-label="wave">
            👋
          </span>
        </div>
        <Button
          variant="outline"
          size="icon"
          asChild
          aria-label="Settings"
          className="md:hidden"
        >
          <Link to="/settings">
            <Settings className="h-5 w-5" />
          </Link>
        </Button>
      </div>

      {/* Slightly tilted lavender profile hero card */}
      <div className="relative rounded-3xl border-2 border-[var(--border)] bg-[var(--lavender)] p-4 sm:p-5 text-[#171717] shadow-[4px_4px_0px_var(--shadow-color)] sm:shadow-[5px_5px_0px_var(--shadow-color)] -rotate-[0.9deg] hover:rotate-0 transition-transform duration-200">
        <Link
          to="/profile"
          aria-label="Edit profile"
          className="absolute right-3 top-3 sm:right-3.5 sm:top-3.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#171717] bg-[#FFFCF6] text-[#171717] shadow-[2px_2px_0px_#171717] hover:bg-[#D4FA38] transition-colors"
        >
          <Pencil className="h-4 w-4" />
        </Link>

        <div className="flex items-center gap-3.5 sm:gap-4 pr-11">
          <Avatar
            src={profile?.avatar || profile?.avatarUrl || extractGitHubAvatarUrl(profile?.socialLinks)}
            name={profile?.fullName || 'You'}
            size="lg"
            className="sm:h-22 sm:w-22 sm:text-2xl border-[#171717] shadow-[2px_2px_0px_#171717]"
          />
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight truncate">
              {profile?.fullName || 'Set up your profile'}
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#171717]/80 mt-0.5 line-clamp-2">
              {[profile?.designation, profile?.organisation, profile?.location]
                .filter(Boolean)
                .join(' · ') || 'Tap the pencil to add your role & links'}
            </p>
          </div>
        </div>
      </div>

      {/* QR Code + Share / Scan Buttons row (fluid for 320px–430px phones) */}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(112px,148px)] sm:grid-cols-[1fr_172px] items-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={() => setQrOpen(true)}
          className="group relative flex aspect-square w-full max-w-[210px] mx-auto items-center justify-center rounded-3xl border-2 border-[var(--border)] bg-[#FFFCF6] p-3 sm:p-4 shadow-[4px_4px_0px_var(--shadow-color)] cursor-pointer transition-transform hover:translate-x-[-1px] hover:translate-y-[-1px]"
          aria-label="Open full-screen QR code"
        >
          {/* Chunky lime corner brackets */}
          <span className="pointer-events-none absolute left-2 top-2 h-5 w-5 sm:h-6 sm:w-6 rounded-tl-xl border-l-[4px] border-t-[4px] sm:border-l-[5px] sm:border-t-[5px] border-[#D4FA38]" />
          <span className="pointer-events-none absolute right-2 top-2 h-5 w-5 sm:h-6 sm:w-6 rounded-tr-xl border-r-[4px] border-t-[4px] sm:border-r-[5px] sm:border-t-[5px] border-[#D4FA38]" />
          <span className="pointer-events-none absolute bottom-2 left-2 h-5 w-5 sm:h-6 sm:w-6 rounded-bl-xl border-b-[4px] border-l-[4px] sm:border-b-[5px] sm:border-l-[5px] border-[#D4FA38]" />
          <span className="pointer-events-none absolute bottom-2 right-2 h-5 w-5 sm:h-6 sm:w-6 rounded-br-xl border-b-[4px] border-r-[4px] sm:border-b-[5px] sm:border-r-[5px] border-[#D4FA38]" />

          {shareData && shareData.size.level !== 'too_large' ? (
            <QRCodeSVG
              value={shareData.url}
              size={160}
              level="L"
              bgColor="#FFFCF6"
              fgColor="#171717"
              style={{ width: '100%', height: 'auto', maxWidth: 160 }}
            />
          ) : (
            <div className="flex items-center justify-center text-[11px] font-semibold text-center text-[#171717] px-2">
              {profile ? 'QR too dense — edit profile' : 'Create profile first'}
            </div>
          )}
        </button>

        <div className="flex flex-col gap-2.5 sm:gap-3 w-full">
          <Button
            size="lg"
            className="w-full h-12 sm:h-13 justify-center px-3 text-sm sm:text-base"
            onClick={handleShare}
            disabled={!shareData}
          >
            <Share className="h-4 w-4 shrink-0" strokeWidth={2.4} />
            Share
          </Button>
          <Button
            variant="secondary"
            size="lg"
            className="w-full h-12 sm:h-13 justify-center px-3 text-sm sm:text-base"
            asChild
          >
            <Link to="/scan">
              <ScanLine className="h-4 w-4 shrink-0" strokeWidth={2.4} />
              Scan
            </Link>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full h-9 justify-center text-[11px] sm:text-xs px-2"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            Add contact
          </Button>
        </div>
      </div>

      {/* Stat Cards Row: Lavender Connections + Lime Events */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Link
          to="/connections"
          className="group flex items-center gap-2.5 sm:gap-3 rounded-3xl border-2 border-[var(--border)] bg-[var(--lavender)] px-3 py-3.5 sm:px-4 sm:py-4 text-[#171717] shadow-[4px_4px_0px_var(--shadow-color)] neo-press"
        >
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-[#171717] bg-[#FFFCF6]">
            <Users className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-2xl sm:text-3xl font-bold leading-none">
              {padTwo(connections.length)}
            </p>
            <p className="text-[11px] sm:text-xs font-semibold mt-0.5 truncate">Connections</p>
          </div>
        </Link>

        <Link
          to="/events"
          className="group flex items-center gap-2.5 sm:gap-3 rounded-3xl border-2 border-[var(--border)] bg-[var(--accent)] px-3 py-3.5 sm:px-4 sm:py-4 text-[#171717] shadow-[4px_4px_0px_var(--shadow-color)] neo-press"
        >
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-[#171717] bg-[#FFFCF6]">
            <CalendarDays className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-2xl sm:text-3xl font-bold leading-none">
              {padTwo(events.length)}
            </p>
            <p className="text-[11px] sm:text-xs font-semibold mt-0.5 truncate">Events</p>
          </div>
        </Link>
      </div>

      {/* Active Event pill card when set */}
      {activeEvent && (
        <Link
          to="/events"
          className="flex items-center justify-between gap-3 rounded-3xl border-2 border-[var(--border)] bg-[var(--peach)] px-5 py-3.5 text-[#171717] shadow-[4px_4px_0px_var(--shadow-color)] neo-press"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Badge variant="default" className="text-[10px] py-0 bg-[#FFFCF6]">
                Active event
              </Badge>
              <span className="text-xs font-semibold opacity-75">Auto-tagging new saves</span>
            </div>
            <p className="font-display text-lg font-bold truncate mt-1">{activeEvent.name}</p>
          </div>
          <LimeStrokes className="h-6 w-7 shrink-0" />
        </Link>
      )}

      {/* Recent Connections avatar strip matching reference */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight">Recent Connections</h2>
          <Link
            to="/connections"
            className="inline-flex items-center gap-1 text-xs font-bold hover:underline underline-offset-4"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentConnections.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-[var(--border)] bg-[var(--card)] px-5 py-6 text-center space-y-2">
            <p className="font-display text-base font-bold">Machaanmaar evide?</p>
            <p className="text-xs text-[var(--muted-fg)]">
              Scan someone’s QR code or add a contact to start your circle.
            </p>
            <Button size="sm" onClick={() => setAddOpen(true)} className="mt-1">
              <Plus className="h-3.5 w-3.5" />
              Puthiya machaa?
            </Button>
          </div>
        ) : (
          <div className="-mx-4 px-4 flex gap-3.5 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory no-scrollbar">
            {recentConnections.map((person) => (
              <Link
                key={person.id}
                to={`/connections/${person.id}`}
                className="flex flex-col items-center gap-1.5 shrink-0 w-[68px] snap-start group"
              >
                <div className="transition-transform group-hover:-translate-y-1">
                  <Avatar
                    src={person.avatar}
                    name={person.fullName}
                    size="lg"
                    className="shadow-[2px_2px_0px_var(--shadow-color)]"
                  />
                </div>
                <span className="text-xs font-semibold truncate w-full text-center">
                  {shortDisplayName(person.fullName)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <QuickQrModal open={qrOpen} onOpenChange={setQrOpen} />

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Puthiya machaa?</DialogTitle>
            <DialogDescription>
              {activeEvent
                ? `Will automatically link to ${activeEvent.name}.`
                : 'Add a new connection directly to your local directory.'}
            </DialogDescription>
          </DialogHeader>
          <ContactForm
            events={events}
            defaultEventId={activeEvent?.id ?? null}
            onSubmit={handleQuickAdd}
            onCancel={() => setAddOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
