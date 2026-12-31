import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PingMeWordmark } from '@/components/common/Doodles';

export function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] px-4 py-8 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to PingMe
            </Link>
          </Button>
          <PingMeWordmark size="sm" />
        </div>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border)] bg-[var(--accent)] px-3 py-1 text-xs font-bold text-[#171717]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Privacy-first &amp; zero backend
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight pt-2">
            Privacy Policy
          </h1>
          <p className="text-xs text-[var(--muted-fg)]">Last updated: December 31, 2026</p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-5 text-sm leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="font-display text-lg font-bold">1. No Central Server or Tracking</h2>
              <p className="text-[var(--muted-fg)]">
                PingMe operates completely inside your web browser. We do not operate a backend
                database, do not require accounts, do not run analytics or ads, and do not transmit
                your profile, contacts, events, or notes to PingMe servers.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-lg font-bold">2. Local Device Storage</h2>
              <p className="text-[var(--muted-fg)]">
                All data you create in PingMe is stored locally on your device using IndexedDB. You
                can export backups or permanently delete all local data at any time from Settings.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-lg font-bold">3. QR Code Sharing</h2>
              <p className="text-[var(--muted-fg)]">
                When you share your PingMe QR code, only the fields you toggle as shareable are
                compressed using <code>lz-string</code> and embedded inside the URL fragment
                (<code>#</code>). Compression is not encryption: anyone who possesses your QR code
                or link can read the fields you chose to share.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-lg font-bold">
                4. Optional Google Drive Photo Storage
              </h2>
              <p className="text-[var(--muted-fg)]">
                PingMe optionally allows you to upload or select your own profile picture using your
                own Google Drive account via Google OAuth (<code>drive.file</code> scope):
              </p>
              <ul className="list-disc pl-5 space-y-1 text-[var(--muted-fg)]">
                <li>Google sign-in is completely optional and only triggered when you tap a Drive button.</li>
                <li>
                  PingMe only requests the minimal <code>drive.file</code> permission — it can only
                  access files created or opened through PingMe, never the rest of your Drive.
                </li>
                <li>
                  OAuth access tokens are kept only in memory for the current session and are never
                  stored in IndexedDB or sent to any third party.
                </li>
                <li>
                  Uploaded profile photos are placed inside a <code>PingMe</code> folder in your own
                  Google Drive and marked viewable by link so people scanning your QR code can see
                  your avatar without signing in.
                </li>
                <li>
                  PingMe&apos;s use of information received from Google APIs adheres to the Google API
                  Services User Data Policy, including the Limited Use requirements.
                </li>
              </ul>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-lg font-bold">5. Open Source</h2>
              <p className="text-[var(--muted-fg)]">
                PingMe is open-source software licensed under AGPL-3.0. You can inspect the full
                source code on{' '}
                <a
                  href="https://github.com/nihalmavungal/PingMe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--fg)] underline underline-offset-4"
                >
                  GitHub
                </a>
                .
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
