import { useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import {
  CalendarDays,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  ScanLine,
  Settings,
  User,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { OfflineBanner } from './OfflineBanner';
import { QuickQrModal } from '@/components/qr/QuickQrModal';
import { PingMeWordmark } from '@/components/common/Doodles';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Home, end: true },
  { to: '/connections', label: 'Connections', icon: Users },
  { to: '/scan', label: 'Scan', icon: ScanLine, prominent: true },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/profile', label: 'Profile', icon: User },
];

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] flex">
      {/* Desktop collapsible neo-brutalist sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col border-r-2 border-[var(--border)] bg-[var(--card)] sticky top-0 h-screen shrink-0 transition-all duration-200',
          collapsed ? 'w-[80px]' : 'w-64',
        )}
      >
        <div className="flex h-20 items-center justify-between px-4 border-b-2 border-[var(--border)]">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <img src="./favicon.svg" alt="PingMe" className="h-9 w-9 shrink-0 rounded-xl" />
            {!collapsed && (
              <div className="min-w-0">
                <PingMeWordmark size="sm" />
                <p className="text-[11px] font-medium text-[var(--muted-fg)] truncate -mt-0.5">
                  Meet &amp; remember
                </p>
              </div>
            )}
          </Link>
          {!collapsed && (
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-3">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          </div>
        )}

        <nav className="flex-1 p-3 space-y-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, prominent }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all border-2',
                  isActive
                    ? 'bg-[var(--accent)] text-[#171717] border-[var(--border)] shadow-[3px_3px_0px_var(--shadow-color)]'
                    : prominent
                      ? 'bg-[var(--lavender)] text-[#171717] border-[var(--border)] shadow-[2px_2px_0px_var(--shadow-color)] hover:translate-x-[-1px] hover:translate-y-[-1px]'
                      : 'border-transparent text-[var(--muted-fg)] hover:bg-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border)]/30',
                  collapsed && 'justify-center px-0',
                )
              }
              title={collapsed ? label : undefined}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t-2 border-[var(--border)] space-y-2">
          <Button
            variant="peach"
            className={cn('w-full', collapsed && 'px-0')}
            onClick={() => setQrOpen(true)}
            title="Show My QR"
          >
            <QrCode className="h-4 w-4 shrink-0" />
            {!collapsed && <span>My QR Code</span>}
          </Button>
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-2xl px-3.5 py-2 text-sm font-semibold border-2 transition-colors',
                isActive
                  ? 'bg-[var(--muted)] text-[var(--fg)] border-[var(--border)]'
                  : 'border-transparent text-[var(--muted-fg)] hover:bg-[var(--muted)] hover:text-[var(--fg)]',
                collapsed && 'justify-center px-0',
              )
            }
            title={collapsed ? 'Settings' : undefined}
          >
            <Settings className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>Settings</span>}
          </NavLink>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <OfflineBanner />

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>

      {/* Floating Neo-Brutalist Bottom Navigation Bar (Mobile) matching reference */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-3 sm:px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
        <nav
          className="pointer-events-auto mx-auto max-w-sm flex items-center justify-around rounded-full border-2 border-[var(--border)] bg-[var(--card)] px-2 py-1.5 shadow-[4px_4px_0px_var(--shadow-color)]"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, prominent }) =>
            prominent ? (
              <NavLink
                key={to}
                to={to}
                aria-label={label}
                className="relative -my-4 flex items-center justify-center"
              >
                {({ isActive }) => (
                  <div
                    className={cn(
                      'flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[var(--border)] shadow-[3px_3px_0px_var(--shadow-color)] transition-transform active:translate-y-0.5',
                      isActive
                        ? 'bg-[var(--accent)] text-[#171717]'
                        : 'bg-[var(--lavender)] text-[#171717]',
                    )}
                  >
                    <Icon className="h-6 w-6" strokeWidth={2.4} />
                  </div>
                )}
              </NavLink>
            ) : (
              <NavLink
                key={to}
                to={to}
                end={end}
                aria-label={label}
                className="flex items-center justify-center"
              >
                {({ isActive }) => (
                  <div
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-full border-2 transition-all',
                      isActive
                        ? 'bg-[var(--accent)] text-[#171717] border-[var(--border)]'
                        : 'border-transparent text-[var(--fg)] hover:bg-[var(--muted)]',
                    )}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2.2} />
                  </div>
                )}
              </NavLink>
            ),
          )}
        </nav>
      </div>

      {/* Quick QR Modal accessible from everywhere via sidebar or home */}
      <QuickQrModal open={qrOpen} onOpenChange={setQrOpen} />
    </div>
  );
}
