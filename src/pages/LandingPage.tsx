import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  HardDrive,
  Loader2,
  Lock,
  QrCode,
  Repeat2,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { useProfile, useSettings } from '@/hooks/useAppData';
import { requestDriveAccessToken, resolveGoogleClientId } from '@/services/googleDrive';
import { markOnboardingCompleted } from '@/db/settingsService';
import { LimeStrokes, MeetIllustration, PingMeWordmark, SparkleBurst } from '@/components/common/Doodles';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

const FEATURES = [
  {
    icon: QrCode,
    title: 'Digital Business Card & QR',
    description:
      'Build a personal card with your bio, role, contact info, and social links. Toggle exactly which fields are shared in your compact lz-string URL-fragment QR code.',
    color: 'bg-[var(--lavender)]',
  },
  {
    icon: Repeat2,
    title: 'Two-Way Contact Exchange',
    description:
      'Anyone scanning your QR opens a standalone public card with one-tap .vcf download, link copy, and Share Details to show a return QR — no account required.',
    color: 'bg-[var(--accent)]',
  },
  {
    icon: ScanLine,
    title: 'Safe In-App QR Scanner',
    description:
      'Scan with your rear camera, upload a QR image, or paste a link manually. Validated read-only previews and duplicate detection prevent accidental overwrites.',
    color: 'bg-[var(--soft-blue)]',
  },
  {
    icon: Users,
    title: 'Connections & Private Notes',
    description:
      'Search, filter by event, tag, or favourites, import/export .vcf files, and record private "How we met" remarks stored only on your device.',
    color: 'bg-[var(--peach)]',
  },
  {
    icon: CalendarDays,
    title: 'Event-Based Networking',
    description:
      'Create events for conferences, hackathons, or meetups and set one active to automatically tag new connections — or create events inline while saving.',
    color: 'bg-[var(--lavender)]',
  },
  {
    icon: Smartphone,
    title: 'Offline PWA & Local Backups',
    description:
      'Installable on Android, iOS, and desktop. All data lives locally in IndexedDB with full JSON backup/restore (merge or replace), CSV, and vCard export.',
    color: 'bg-[var(--accent)]',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Create your digital card',
    description: 'Add your name and any optional contact details or social links. Toggle which fields stay private or appear in your shared QR.',
    bg: 'bg-[var(--lavender)]',
  },
  {
    number: '02',
    title: 'Show your QR code',
    description: 'Open your card from the dashboard or one-tap QR modal whenever you meet someone at an event or meetup.',
    bg: 'bg-[var(--accent)]',
  },
  {
    number: '03',
    title: 'Exchange two ways',
    description: 'They save your .vcf contact card and tap Share Details to show their own return QR code for you to scan back.',
    bg: 'bg-[var(--soft-blue)]',
  },
  {
    number: '04',
    title: 'Remember how you met',
    description: 'Assign the event, add tags, and write private remarks so every conversation stays easy to recall later.',
    bg: 'bg-[var(--peach)]',
  },
];

/**
 * Crisp inline Google "G" mark for the Sign in with Google button.
 */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function LandingPage() {
  const { profile } = useProfile();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const googleClientId = resolveGoogleClientId(settings.googleClientId);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    if (!googleClientId) {
      setAuthError(
        'Google OAuth Client ID is not configured on this deployment. You can still use PingMe directly without signing in.',
      );
      return;
    }

    setSigningIn(true);
    try {
      await requestDriveAccessToken(googleClientId);
      await markOnboardingCompleted();
      toast({
        title: 'Connected with Google!',
        description: 'Redirecting to your PingMe dashboard.',
        variant: 'success',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleOpenApp = () => {
    if (profile || settings.onboardingCompleted) {
      navigate('/dashboard');
    } else {
      navigate('/onboarding');
    }
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg)] text-[var(--fg)]">
      {/* Public Top Navigation */}
      <header className="sticky top-0 z-30 border-b-2 border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img src="./favicon.svg" alt="PingMe logo" className="h-9 w-9 rounded-xl" />
            <PingMeWordmark size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-sm font-semibold">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:underline underline-offset-4 cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:underline underline-offset-4 cursor-pointer"
            >
              How to use
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('google-drive')}
              className="hover:underline underline-offset-4 cursor-pointer"
            >
              Google Drive
            </button>
            <Link to="/privacy" className="hover:underline underline-offset-4">
              Privacy Policy
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild className="md:hidden">
              <Link to="/privacy">Privacy</Link>
            </Button>
            <Button size="sm" onClick={handleOpenApp}>
              {profile || settings.onboardingCompleted ? 'Dashboard' : 'Open App'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-6 text-center lg:text-left">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <Badge variant="lavender">Open source · AGPL-3.0</Badge>
                <Badge variant="accent">No backend server</Badge>
                <Badge variant="default">Works offline</Badge>
              </div>

              <div className="space-y-3">
                <div className="inline-flex items-start gap-1">
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.08] tracking-tight">
                    Meet people.
                    <br />
                    Remember{' '}
                    <span className="relative inline-block">
                      <span className="relative z-10 px-1">connections.</span>
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-1 h-4 rounded-full bg-[var(--accent)] -rotate-1"
                      />
                    </span>
                  </h1>
                  <SparkleBurst color="#D4FA38" className="hidden sm:block h-7 w-7 -mt-2" />
                </div>

                <p className="mx-auto lg:mx-0 max-w-xl text-base sm:text-lg text-[var(--muted-fg)] leading-relaxed">
                  <strong>PingMe</strong> is a free, privacy-first digital business card and
                  personal networking web app. Share your digital identity via QR code, exchange
                  contact details two ways, and keep private notes about everyone you meet — all
                  stored locally on your device.
                </p>
              </div>

              {/* Primary CTAs including clearly visible Sign in with Google button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <Button
                  size="lg"
                  variant="secondary"
                  className="bg-[#FFFCF6] text-[#171717] justify-center"
                  disabled={signingIn}
                  onClick={handleGoogleSignIn}
                >
                  {signingIn ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    <GoogleMark />
                  )}
                  <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
                </Button>

                <Button size="lg" onClick={handleOpenApp} className="justify-center">
                  {profile || settings.onboardingCompleted ? 'Go to Dashboard' : 'Get Started Free'}
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </div>

              {authError && (
                <div className="mx-auto lg:mx-0 max-w-md flex items-start gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--peach)] px-3.5 py-2.5 text-left text-xs font-semibold text-[#171717]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <p className="text-xs font-medium text-[var(--muted-fg)]">
                Google sign-in is optional — only used if you want to upload or pick a profile photo
                in your own Google Drive. Read our{' '}
                <Link
                  to="/privacy"
                  className="font-bold text-[var(--fg)] underline underline-offset-4"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>

            {/* Playful Hero Illustration Card */}
            <div className="flex justify-center">
              <div className="relative rounded-3xl border-2 border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 shadow-[6px_6px_0px_var(--shadow-color)] rotate-[1deg]">
                <LimeStrokes className="absolute -right-3 -top-4 h-7 w-9" />
                <MeetIllustration className="max-w-[280px] sm:max-w-[320px]" />
                <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--lavender)] px-4 py-2 text-xs font-bold text-[#171717]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>100% client-side · Zero tracking</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Key Features */}
        <section id="features" className="border-t-2 border-[var(--border)] bg-[var(--card)]/50">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16 space-y-8">
            <div className="space-y-2 text-center sm:text-left">
              <Badge variant="accent">Features</Badge>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                Everything you need to network smarter
              </h2>
              <p className="text-sm sm:text-base text-[var(--muted-fg)] max-w-2xl">
                Built for students, makers, developers, and communities — with no mandatory account
                creation, no central database, and no paid APIs.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, description, color }) => (
                <Card key={title} className="h-full">
                  <CardContent className="p-5 space-y-3">
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#171717] text-[#171717] shadow-[2.5px_2.5px_0px_#171717] ${color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-xl font-bold tracking-tight">{title}</h3>
                    <p className="text-sm text-[var(--muted-fg)] leading-relaxed">{description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How to Use PingMe */}
        <section id="how-it-works" className="border-t-2 border-[var(--border)]">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16 space-y-8">
            <div className="space-y-2 text-center sm:text-left">
              <Badge variant="lavender">How to use</Badge>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                How PingMe works
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ number, title, description, bg }) => (
                <div
                  key={number}
                  className="rounded-3xl border-2 border-[var(--border)] bg-[var(--card)] p-5 shadow-[4px_4px_0px_var(--shadow-color)] space-y-3"
                >
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#171717] font-display text-sm font-bold text-[#171717] ${bg}`}
                  >
                    {number}
                  </span>
                  <h3 className="font-display text-lg font-bold leading-snug">{title}</h3>
                  <p className="text-xs sm:text-sm text-[var(--muted-fg)] leading-relaxed">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Google Drive Access Is Required */}
        <section id="google-drive" className="border-t-2 border-[var(--border)] bg-[var(--card)]/50">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16 space-y-6">
            <div className="rounded-3xl border-2 border-[var(--border)] bg-[var(--lavender)] p-6 sm:p-8 text-[#171717] shadow-[5px_5px_0px_var(--shadow-color)] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#171717] bg-[#FFFCF6] px-3 py-1 text-xs font-bold">
                    <HardDrive className="h-3.5 w-3.5" />
                    Google Drive permission transparency
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    Why Google Drive access is required
                  </h2>
                </div>
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#171717] bg-[#D4FA38] shadow-[3px_3px_0px_#171717]">
                  <CloudUpload className="h-7 w-7" />
                </div>
              </div>

              <p className="text-sm sm:text-base leading-relaxed max-w-3xl">
                Because PingMe has <strong>no backend server or cloud database</strong>, full-size
                profile photos cannot fit inside a QR code. Signing in with Google allows you to
                optionally store your profile picture directly in <strong>your own Google Drive</strong>{' '}
                so people scanning your QR code can see your photo without PingMe hosting it.
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border-2 border-[#171717] bg-[#FFFCF6] p-4 space-y-1.5">
                  <p className="flex items-center gap-2 font-display text-base font-bold">
                    <Lock className="h-4 w-4 shrink-0" />
                    Minimal scope: drive.file
                  </p>
                  <p className="text-xs sm:text-sm text-[#66635F] leading-relaxed">
                    PingMe only requests the non-sensitive{' '}
                    <code className="font-mono text-xs text-[#171717]">
                      auth/drive.file
                    </code>{' '}
                    scope. It can only create and access images uploaded through PingMe inside a{' '}
                    <strong>PingMe</strong> folder — never the rest of your Drive.
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-[#171717] bg-[#FFFCF6] p-4 space-y-1.5">
                  <p className="flex items-center gap-2 font-display text-base font-bold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    What happens to your photo &amp; token
                  </p>
                  <p className="text-xs sm:text-sm text-[#66635F] leading-relaxed">
                    Your uploaded photo is marked viewable by link (that single file only) and its
                    direct URL is placed in your QR code. OAuth tokens live only in browser memory
                    and are never stored in IndexedDB or sent to any third party.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  variant="secondary"
                  className="bg-[#FFFCF6] text-[#171717]"
                  disabled={signingIn}
                  onClick={handleGoogleSignIn}
                >
                  {signingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
                  <span>Sign in with Google</span>
                </Button>
                <Button variant="outline" asChild className="bg-[#FFFCF6] text-[#171717]">
                  <Link to="/privacy">
                    <ShieldCheck className="h-4 w-4" />
                    Read Privacy Policy
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t-2 border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-6 sm:px-6 text-xs font-medium text-[var(--muted-fg)]">
          <div className="flex items-center gap-2.5">
            <img src="./favicon.svg" alt="PingMe" className="h-7 w-7 rounded-lg" />
            <span className="font-display text-sm font-bold text-[var(--fg)]">PingMe</span>
            <span>· Meet people. Remember connections.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/privacy" className="font-semibold text-[var(--fg)] hover:underline underline-offset-4">
              Privacy Policy
            </Link>
            <button
              type="button"
              onClick={handleOpenApp}
              className="font-semibold text-[var(--fg)] hover:underline underline-offset-4 cursor-pointer"
            >
              Open Dashboard
            </button>
            <a
              href="https://github.com/nihalmavungal/PingMe"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[var(--fg)] hover:underline underline-offset-4"
            >
              GitHub <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
