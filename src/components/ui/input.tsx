import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-11 w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] px-4 py-2 text-base sm:text-sm text-[var(--fg)] placeholder:text-[var(--muted-fg)] transition-shadow focus-visible:outline-none focus-visible:shadow-[3px_3px_0px_var(--shadow-color)] disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      'flex min-h-[88px] w-full rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] px-4 py-3 text-base sm:text-sm text-[var(--fg)] placeholder:text-[var(--muted-fg)] transition-shadow focus-visible:outline-none focus-visible:shadow-[3px_3px_0px_var(--shadow-color)] disabled:cursor-not-allowed disabled:opacity-50 resize-y',
      className,
    )}
    ref={ref}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn('text-xs font-semibold text-[var(--fg)] tracking-wide', className)}
    {...props}
  />
));
Label.displayName = 'Label';
