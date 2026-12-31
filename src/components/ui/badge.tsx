import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border-[1.5px] border-[var(--border)] transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[var(--card)] text-[var(--fg)]',
        accent: 'bg-[var(--accent)] text-[#171717]',
        lavender: 'bg-[var(--lavender)] text-[#171717]',
        peach: 'bg-[var(--peach)] text-[#171717]',
        blue: 'bg-[var(--soft-blue)] text-[#171717]',
        outline: 'bg-[var(--bg)] text-[var(--fg)]',
        warning: 'bg-[var(--peach)] text-[#171717]',
        destructive: 'bg-[var(--destructive)] text-[#171717]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
