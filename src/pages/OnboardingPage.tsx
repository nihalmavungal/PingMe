import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { saveProfile } from '@/db/profileService';
import { markOnboardingCompleted } from '@/db/settingsService';
import { ProfileForm, type ProfileFormValues } from '@/components/common/ProfileForm';
import { MeetIllustration, MachaaWordmark } from '@/components/common/Doodles';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

export function OnboardingPage() {
  const [step, setStep] = useState<'welcome' | 'create'>('welcome');
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSave = async (values: ProfileFormValues) => {
    await saveProfile(values);
    await markOnboardingCompleted();
    toast({
      title: 'Hey, Machaa!',
      description: 'Your Machaa profile is saved on this device.',
      variant: 'success',
    });
    navigate('/dashboard', { replace: true });
  };

  if (step === 'welcome') {
    return (
      <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] flex items-center justify-center px-5 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="w-full max-w-sm flex flex-col items-center text-center gap-4 sm:gap-6">
          {/* Playful wordmark */}
          <div className="pt-1">
            <MachaaWordmark size="lg" />
          </div>

          {/* Hand-drawn meeting illustration */}
          <MeetIllustration className="max-w-[240px] sm:max-w-[290px]" />

          {/* Expressive headline with official tagline */}
          <div className="space-y-2 sm:space-y-2.5">
            <p className="font-display text-sm font-bold text-[var(--muted-fg)]">
              Ini marakkanda! · ഇനി മറക്കണ്ട!
            </p>
            <h1 className="font-display text-[32px] sm:text-4xl font-bold leading-[1.12] tracking-tight">
              Meet people.
              <br />
              Remember
              <br />
              <span className="relative inline-block">
                <span className="relative z-10 px-1.5">connections.</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0.5 h-3.5 rounded-full bg-[var(--accent)] -rotate-1"
                />
              </span>
            </h1>

            <p className="text-sm text-[var(--muted-fg)] leading-relaxed max-w-[290px] mx-auto">
              Good conversations deserve lasting connections. Share your profile offline &amp; keep
              track of everyone you meet.
            </p>
          </div>

          {/* Cute 3-dot progress indicator */}
          <div className="flex items-center gap-2 pt-1" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--border)] bg-[var(--accent)]" />
            <span className="h-2 w-2 rounded-full bg-[var(--fg)]/20" />
            <span className="h-2 w-2 rounded-full bg-[var(--fg)]/20" />
          </div>

          {/* Chunky pill CTA */}
          <div className="w-full pt-1">
            <Button size="lg" className="w-full" onClick={() => setStep('create')}>
              Get Started
              <ArrowRight className="h-5 w-5" />
            </Button>
          </div>

          <p className="text-[11px] font-medium text-[var(--muted-fg)]">
            No account · No cloud · Open source (AGPL-3.0)
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] py-6 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-col items-center sm:items-start gap-2 text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <img src="./favicon.svg" alt="machaa!" className="h-8 w-8 rounded-xl" />
            <MachaaWordmark size="sm" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight pt-1">
            Make your profile!
          </h1>
          <p className="text-sm text-[var(--muted-fg)] max-w-md">
            Only your name is needed to start. Everything else is optional and stays private on your
            device until you share it.
          </p>
        </div>

        <Card>
          <CardContent className="p-6">
            <ProfileForm
              submitLabel="Finish Setup →"
              showSharingControls
              onSubmit={handleSave}
              secondaryAction={
                <Button type="button" variant="outline" onClick={() => navigate('/')}>
                  Back
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
