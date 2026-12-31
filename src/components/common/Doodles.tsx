import { cn } from '@/lib/utils';

/**
 * Playful hand-drawn sparkle burst (three short radiating lines)
 */
export function SparkleBurst({
  className,
  color = 'currentColor',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 32"
      fill="none"
      className={cn('h-6 w-6 shrink-0 pointer-events-none', className)}
      aria-hidden="true"
    >
      <path d="M8 25L4 9" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M18 23L20 5" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M26 26L33 17" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Hand-drawn lime highlight dash pair used near headings & event banners
 */
export function LimeStrokes({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 42 32"
      fill="none"
      className={cn('h-6 w-8 shrink-0 pointer-events-none', className)}
      aria-hidden="true"
    >
      <path d="M7 22L17 9" stroke="#D4FA38" strokeWidth="6" strokeLinecap="round" />
      <path d="M23 26L35 12" stroke="#D4FA38" strokeWidth="6" strokeLinecap="round" />
      <path d="M7 22L17 9" stroke="#171717" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
      <path d="M23 26L35 12" stroke="#171717" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

/**
 * Hand-drawn curly arrow pointing down-left toward an illustration or QR
 */
export function CurlyArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 68 58"
      fill="none"
      className={cn('h-12 w-14 shrink-0 pointer-events-none', className)}
      aria-hidden="true"
    >
      <path
        d="M52 6C58 18 45 28 36 22C29 17 35 6 44 12C53 18 45 40 12 48"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 40L10 49L23 53"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Wavy lime underline squiggle beneath the PingMe wordmark
 */
export function WavySquiggle({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 18"
      fill="none"
      className={cn('w-36 h-4 pointer-events-none', className)}
      aria-hidden="true"
    >
      <path
        d="M4 11C20 4 36 15 54 9C72 3 88 15 106 9C124 3 142 14 176 7"
        stroke="#D4FA38"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Chunky tilted machaa! logo wordmark (lowercase, bold, playful)
 */
export function MachaaWordmark({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass =
    size === 'lg'
      ? 'text-5xl'
      : size === 'sm'
        ? 'text-xl'
        : 'text-3xl';

  return (
    <div className={cn('relative inline-flex flex-col items-center select-none', className)}>
      <span
        className={cn(
          'font-display font-bold tracking-tight leading-none -rotate-2 inline-block text-[var(--fg)] lowercase',
          sizeClass,
        )}
      >
        machaa<span className="text-[#65a30d] dark:text-[#D4FA38]">!</span>
      </span>
      {size === 'lg' && (
        <>
          <SparkleBurst
            color="#D4FA38"
            className="absolute -right-8 -top-4 h-7 w-7 rotate-12"
          />
          <SparkleBurst
            color="#171717"
            className="absolute -right-8 -top-4 h-7 w-7 rotate-12 opacity-20"
          />
          <WavySquiggle className="mt-0.5 w-36" />
        </>
      )}
    </div>
  );
}

export const PingMeWordmark = MachaaWordmark;

/**
 * Cute hanging conference badge lanyard doodle peeking out over Event banners
 */
export function BadgeLanyardDoodle({ label = 'EVENT' }: { label?: string }) {
  const shortLabel = label.split(/\s+/).slice(0, 2).join(' ').slice(0, 12);
  return (
    <div className="relative flex flex-col items-center select-none pointer-events-none">
      <svg viewBox="0 0 110 38" className="h-9 w-28 -mb-3" fill="none" aria-hidden="true">
        <path
          d="M48 34C62 12 96 4 106 16C112 24 88 28 60 36"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="47" y="27" width="12" height="10" rx="3" fill="#FFFCF6" stroke="#171717" strokeWidth="2.5" />
      </svg>
      <div className="rotate-[-6deg] rounded-xl border-2 border-[#171717] bg-[#FFFCF6] px-3 py-1.5 text-center shadow-[2.5px_2.5px_0px_#171717]">
        <p className="font-display text-[10px] font-bold uppercase tracking-wide leading-tight text-[#171717]">
          {shortLabel}
        </p>
      </div>
    </div>
  );
}

/**
 * Hero illustration showing two friends meeting and sharing a QR profile.
 * Uses mix-blend-multiply in light mode to blend seamlessly onto the warm cream background.
 */
export function MeetIllustration({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'w-full max-w-[300px] overflow-hidden rounded-3xl dark:bg-[#FAF6ED] dark:p-2 dark:border-2 dark:border-[var(--border)]',
        className,
      )}
    >
      <img
        src="./hero-illustration.png"
        alt="Two friends meeting and sharing a QR code profile"
        className="w-full h-auto object-contain mix-blend-multiply select-none pointer-events-none"
        draggable={false}
      />
    </div>
  );
}
