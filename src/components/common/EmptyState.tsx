import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[var(--border)] bg-[var(--card)] px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[var(--border)] bg-[var(--lavender)] text-[#171717] shadow-[3px_3px_0px_var(--shadow-color)] -rotate-3">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-bold tracking-tight">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[var(--muted-fg)]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
