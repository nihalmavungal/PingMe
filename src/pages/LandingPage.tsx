import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  HardDrive,
  QrCode,
  Repeat2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useProfile, useSettings } from '@/hooks/useAppData';
import { MachaaWordmark, MeetIllustration } from '@/components/common/Doodles';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const FEATURES = [
  {
    icon: QrCode,
    title: 'QR Profile Sharing',
    description: 'Share only the fields you choose via a compact, offline-friendly QR link.',
    color: 'bg-[var(--lavender)]',
  },
  {
    icon: Repeat2,
    title: 'Two-Way Exchange',
    description: 'Others can save your .vcf contact or send their profile back with no sign-up.',
    color: 'bg-[var(--accent)]',
  },
  {
    icon: Users,
    title: 'Connections & Notes',
    description: 'Keep private "How we met" notes, tags, and favourites stored on your device.',
    color: 'bg-[var(--peach)]',
  },
  {
    icon: CalendarDays,
    title: 'Event Grouping',
    description: 'Organize everyone you meet by conference, hackathon, or meetup.',
    color: 'bg-[var(--soft-blue)]',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Set up your profile',
    description: 'Add your name, links, and pick exactly what you want to share.',
    bg: 'bg-[var(--lavender)]',
  },
  {
    number: '02',
    title: 'Show or scan a QR',
    description: 'Swap details both ways — or let them save your contact with no sign-up.',
    bg: 'bg-[var(--accent)]',
  },
  {
    number: '03',
    title: 'Ini marakkanda!',
    description: 'Tag the event and jot a quick private note so you always remember.',
    bg: 'bg-[var(--peach)]',
  },
];

export function LandingPage() {
  const { profile } = useProfile();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const hasProfile = Boolean(profile || settings.onboardingCompleted);

  const handleOpenApp = () => {
    navigate(hasProfile ? '/dashboard' : '/onboarding');
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg)] text-[var(--fg)] flex flex-col">
      {/* Minimal Header */}
      <header className="border-b-2 border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img src="./favicon.svg" alt="machaa! logo" className="h-8 w-8 rounded-xl" />
            <MachaaWordmark size="sm" />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/privacy"
              className="hidden sm:inline text-sm font-semibold hover:underline underline-offset-4"
            >
              Privacy
            </Link>
            <Button size="sm" onClick={handleOpenApp}>
              {hasProfile ? 'Dashboard' : 'Get Started'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Clean Minimal Hero */}
        <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
          <div className="flex flex-col items-center text-center gap-5">
            <div className="space-y-1.5">
              <p className="font-display text-sm font-bold tracking-wide text-[var(--muted-fg)]">
                Ini marakkanda! · ഇനി മറക്കണ്ട!
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.08] tracking-tight">
                Meet people.
                <br />
                Remember
                <br />
                <span className="relative inline-block">
                  <span className="relative z-10 px-1">connections.</span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-1 h-3.5 rounded-full bg-[var(--accent)] -rotate-1"
                  />
                </span>
              </h1>
            </div>

            <MeetIllustration className="max-w-[240px] sm:max-w-[290px]" />

            <p className="mx-auto max-w-md text-base text-[var(--muted-fg)] leading-relaxed">
              A free, privacy-first networking app. Share your digital identity via QR code and
              keep everyone you meet stored locally on your device.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto pt-1">
              <Button size="lg" onClick={handleOpenApp} className="justify-center">
                {hasProfile ? 'Go to Dashboard' : 'Get Started'}
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button size="lg" variant="outline" asChild className="justify-center">
                <Link to="/privacy">Privacy Policy</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Minimal 4-Feature Grid */}
        <section className="border-t-2 border-[var(--border)] bg-[var(--card)]/50">
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-14">
            <div className="grid gap-4 sm:grid-cols-2">
              {FEATURES.map(({ icon: Icon, title, description, color }) => (
                <Card key={title}>
                  <CardContent className="p-5 flex items-start gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-[#171717] text-[#171717] shadow-[2px_2px_0px_#171717] ${color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h2 className="font-display text-lg font-bold leading-snug">{title}</h2>
                      <p className="text-sm text-[var(--muted-fg)] leading-relaxed">{description}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Minimal 3-Step How It Works */}
        <section className="border-t-2 border-[var(--border)]">
          <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-14 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-center sm:text-left">
              How it works
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {STEPS.map(({ number, title, description, bg }) => (
                <div
                  key={number}
                  className="rounded-3xl border-2 border-[var(--border)] bg-[var(--card)] p-5 shadow-[3px_3px_0px_var(--shadow-color)] space-y-2.5"
                >
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#171717] font-display text-xs font-bold text-[#171717] ${bg}`}
                  >
                    {number}
                  </span>
                  <h3 className="font-display text-lg font-bold leading-snug">{title}</h3>
                  <p className="text-sm text-[var(--muted-fg)] leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Concise Google Drive Transparency Note */}
        <section className="border-t-2 border-[var(--border)]">
          <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
            <div className="rounded-3xl border-2 border-[var(--border)] bg-[var(--lavender)] p-5 sm:p-6 text-[#171717] shadow-[4px_4px_0px_var(--shadow-color)] flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#171717] bg-[#D4FA38]">
                <HardDrive className="h-5 w-5" />
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <h2 className="font-display text-lg font-bold">Optional Google Drive access</h2>
                <p className="text-sm leading-relaxed text-[#171717]/85">
                  Machaa has no backend server. Google sign-in is only requested inside your profile
                  if you choose to upload or pick a photo in your own Drive (minimal{' '}
                  <code className="font-mono text-xs">drive.file</code> scope, tokens stay in memory
                  only).
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="shrink-0 bg-[#FFFCF6] text-[#171717]"
              >
                <Link to="/privacy">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Privacy
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t-2 border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-4xl flex-col sm:flex-row items-center justify-between gap-3 px-4 py-5 sm:px-6 text-xs font-medium text-[var(--muted-fg)]">
          <div className="flex items-center gap-2">
            <MachaaWordmark size="sm" />
            <span>— Ini marakkanda!</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-[var(--fg)] hover:underline underline-offset-4">
              Privacy Policy
            </Link>
            <a
              href="https://github.com/nihalmavungal/PingMe"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[var(--fg)] hover:underline underline-offset-4"
            >
              GitHub <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
