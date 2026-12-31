import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useProfile, useSettings } from '@/hooks/useAppData';
import { useThemeEffect } from '@/hooks/useTheme';
import { ToastProvider } from '@/components/ui/toast';
import { AppShell } from '@/components/layout/AppShell';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { HomePage } from '@/pages/HomePage';
import { ProfilePage } from '@/pages/ProfilePage';
import { PublicProfilePage } from '@/pages/PublicProfilePage';
import { ScanPage } from '@/pages/ScanPage';
import { ConnectionsPage } from '@/pages/ConnectionsPage';
import { ContactDetailPage } from '@/pages/ContactDetailPage';
import { EventsPage } from '@/pages/EventsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { PrivacyPage } from '@/pages/PrivacyPage';

function AppRoutes() {
  const { settings, loading: settingsLoading } = useSettings();
  const { profile, loading: profileLoading } = useProfile();

  useThemeEffect(settings.theme);

  const loading = settingsLoading || profileLoading;
  const needsOnboarding = !loading && !settings.onboardingCompleted && !profile;

  return (
    <Routes>
      {/* Standalone public digital profile & privacy policy pages */}
      <Route path="/p/:payload" element={<PublicProfilePage />} />
      <Route path="/privacy" element={<PrivacyPage />} />

      {/* Onboarding */}
      <Route
        path="/onboarding"
        element={needsOnboarding ? <OnboardingPage /> : <Navigate to="/" replace />}
      />

      {/* Main app routes */}
      <Route
        element={
          loading ? (
            <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <img src="./favicon.svg" alt="PingMe" className="h-10 w-10 rounded-xl animate-pulse" />
                <p className="text-xs text-[var(--muted-fg)]">Loading PingMe...</p>
              </div>
            </div>
          ) : needsOnboarding ? (
            <Navigate to="/onboarding" replace />
          ) : (
            <AppShell />
          )
        }
      >
        <Route path="/" element={<HomePage />} />
        <Route path="/connections" element={<ConnectionsPage />} />
        <Route path="/connections/:id" element={<ContactDetailPage />} />
        <Route path="/scan" element={<ScanPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </ToastProvider>
  );
}
