import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useSettings } from '@/hooks/useAppData';
import { useThemeEffect } from '@/hooks/useTheme';
import { ToastProvider } from '@/components/ui/toast';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/pages/LandingPage';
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
  const { settings } = useSettings();
  useThemeEffect(settings.theme);

  return (
    <Routes>
      {/* Publicly accessible landing page, privacy policy, and shared digital cards */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/p/:payload" element={<PublicProfilePage />} />

      {/* Local card onboarding */}
      <Route path="/onboarding" element={<OnboardingPage />} />

      {/* Application dashboard & workspace */}
      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<HomePage />} />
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
