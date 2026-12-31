import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl text-sm font-semibold border-2 border-[var(--border)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--accent)] text-[#171717] shadow-[3px_3px_0px_var(--shadow-color)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_var(--shadow-color)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_var(--shadow-color)]',
        primary:
          'bg-[var(--fg)] text-[var(--bg)] shadow-[3px_3px_0px_var(--shadow-color)] hover:opacity-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_var(--shadow-color)]',
        lavender:
          'bg-[var(--lavender)] text-[#171717] shadow-[3px_3px_0px_var(--shadow-color)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_var(--shadow-color)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_var(--shadow-color)]',
        peach:
          'bg-[var(--peach)] text-[#171717] shadow-[3px_3px_0px_var(--shadow-color)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_var(--shadow-color)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_var(--shadow-color)]',
        secondary:
          'bg-[var(--card)] text-[var(--fg)] shadow-[3px_3px_0px_var(--shadow-color)] hover:bg-[var(--muted)] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_var(--shadow-color)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_var(--shadow-color)]',
        outline:
          'bg-[var(--card)] text-[var(--fg)] shadow-[2px_2px_0px_var(--shadow-color)] hover:bg-[var(--muted)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_var(--shadow-color)]',
        ghost:
          'border-transparent bg-transparent text-[var(--fg)] shadow-none hover:bg-[var(--muted)] hover:border-[var(--border)]/30',
        destructive:
          'bg-[var(--destructive)] text-[#171717] shadow-[3px_3px_0px_var(--shadow-color)] hover:brightness-95 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_var(--shadow-color)]',
      },
      size: {
        default: 'h-11 px-4 py-2',
        sm: 'h-9 rounded-xl px-3 text-xs',
        lg: 'h-12.5 rounded-full px-5 sm:px-6 text-base font-bold font-display tracking-wide',
        icon: 'h-11 w-11 rounded-full',
        'icon-sm': 'h-9 w-9 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        type={asChild ? undefined : type}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
