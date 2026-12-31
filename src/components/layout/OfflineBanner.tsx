import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="flex items-center justify-center gap-2 border-b-2 border-[var(--border)] bg-[var(--peach)] px-4 py-1.5 text-xs font-semibold text-[#171717]">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline mode — everything on your device still works!</span>
    </div>
  );
}
