import { Merge, UserPlus } from 'lucide-react';
import type { DuplicateMatch } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar } from './Avatar';

interface DuplicateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  matches: DuplicateMatch[];
  incomingName: string;
  onMerge: (existingId: string) => void | Promise<void>;
  onKeepBoth: () => void | Promise<void>;
}

const REASON_LABELS: Record<string, string> = {
  phone: 'Same phone',
  email: 'Same email',
  social: 'Matching link',
};

export function DuplicateDialog({
  open,
  onOpenChange,
  matches,
  incomingName,
  onMerge,
  onKeepBoth,
}: DuplicateDialogProps) {
  const primary = matches[0];
  if (!primary) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Possible duplicate detected</DialogTitle>
          <DialogDescription>
            <strong>{incomingName}</strong> matches an existing connection in your directory. Would
            you like to merge their details or keep both?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5">
          {matches.slice(0, 3).map((match) => (
            <div
              key={match.existing.id}
              className="flex items-center gap-3 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg)] p-3"
            >
              <Avatar src={match.existing.avatar} name={match.existing.fullName} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{match.existing.fullName}</p>
                <p className="truncate text-xs text-[var(--muted-fg)]">
                  {[match.existing.designation, match.existing.organisation].filter(Boolean).join(' · ') ||
                    match.existing.email ||
                    match.existing.phone ||
                    'Saved connection'}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {match.reasons.map((reason) => (
                    <Badge key={reason} variant="warning">
                      {REASON_LABELS[reason] ?? reason}
                    </Badge>
                  ))}
                </div>
              </div>
              {matches.length > 1 && (
                <Button size="sm" variant="secondary" onClick={() => onMerge(match.existing.id)}>
                  Merge
                </Button>
              )}
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onKeepBoth}>
            <UserPlus className="h-4 w-4" />
            Keep both
          </Button>
          <Button onClick={() => onMerge(primary.existing.id)}>
            <Merge className="h-4 w-4" />
            Merge with {primary.existing.fullName.split(' ')[0]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
