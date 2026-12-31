import { useEffect, useState } from 'react';
import { cn, getInitials } from '@/lib/utils';

interface AvatarProps {
  src?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-8 w-8 text-[11px]',
  sm: 'h-10 w-10 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-22 w-22 text-2xl',
};

const PASTEL_FALLBACKS = [
  'bg-[#FFD8BA]',
  'bg-[#C9DFFF]',
  'bg-[#DFC5F5]',
  'bg-[#D4FA38]',
];

function pickColor(name?: string): string {
  if (!name) return PASTEL_FALLBACKS[0];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return PASTEL_FALLBACKS[sum % PASTEL_FALLBACKS.length];
}

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const validSrc =
    !failed &&
    src &&
    (src.startsWith('data:image/') || src.startsWith('https://') || src.startsWith('http://'));

  if (validSrc) {
    return (
      <img
        src={src}
        alt={name || 'Profile picture'}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn(
          'shrink-0 rounded-full object-cover border-2 border-[var(--border)] bg-[var(--card)]',
          SIZE_CLASSES[size],
          className,
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        'shrink-0 rounded-full flex items-center justify-center font-display font-bold border-2 border-[var(--border)] text-[#171717] select-none',
        pickColor(name),
        SIZE_CLASSES[size],
        className,
      )}
      aria-label={name || 'Avatar'}
    >
      {getInitials(name)}
    </div>
  );
}
