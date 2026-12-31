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
 * Hand-drawn lime highlight dash pair used near headings & event cards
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
 * Chunky tilted PingMe logo wordmark matching the reference aesthetic
 */
export function PingMeWordmark({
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
          'font-display font-bold tracking-tight leading-none -rotate-2 inline-block text-[var(--fg)]',
          sizeClass,
        )}
      >
        PingMe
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

/**
 * Cute hanging conference badge lanyard doodle peeking out over Event cards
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
 * Hand-drawn indie illustration for the Onboarding welcome screen:
 * Two friendly makers exchanging digital cards with a phone & sparkles.
 */
export function MeetIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 210"
      fill="none"
      className={cn('w-full max-w-[300px] h-auto', className)}
      role="img"
      aria-label="Two friendly people meeting and exchanging contact details"
    >
      {/* Left sparkle */}
      <path d="M40 76L24 64" stroke="#D4FA38" strokeWidth="6" strokeLinecap="round" />
      <path d="M40 76L24 64" stroke="#171717" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <path d="M48 64L42 46" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 90L18 92" stroke="#171717" strokeWidth="3" strokeLinecap="round" />

      {/* Right sparkle */}
      <path d="M266 80L274 62" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
      <path d="M278 90L296 82" stroke="#D4FA38" strokeWidth="6" strokeLinecap="round" />
      <path d="M278 90L296 82" stroke="#171717" strokeWidth="2" strokeLinecap="round" opacity="0.6" />

      {/* Curly arrow overhead */}
      <path
        d="M238 14C250 32 232 48 220 38C210 30 220 14 232 24C244 34 226 60 186 68"
        stroke="#171717"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M196 58L183 68L198 73"
        stroke="#171717"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Soft cream/lavender ground doodle */}
      <ellipse cx="160" cy="196" rx="118" ry="8" fill="#DFC5F5" opacity="0.45" />

      {/* Left character (Lime hoodie) */}
      <g>
        {/* Hoodie body */}
        <path
          d="M36 196C38 156 58 134 94 134C128 134 148 156 154 196H36Z"
          fill="#D4FA38"
          stroke="#171717"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Backpack strap */}
        <path
          d="M52 146C42 152 38 172 42 194"
          stroke="#171717"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Hood collar */}
        <path
          d="M72 134C78 148 110 148 116 134"
          fill="#FFFCF6"
          stroke="#171717"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Head */}
        <circle cx="96" cy="96" r="28" fill="#FFFCF6" stroke="#171717" strokeWidth="4" />
        {/* Hair tuft */}
        <path
          d="M68 92C64 68 82 54 102 58C118 61 130 74 126 92C116 78 96 76 80 86C76 89 72 91 68 92Z"
          fill="#171717"
        />
        <circle cx="76" cy="64" r="7" fill="#171717" />
        {/* Eyes & smile */}
        <circle cx="92" cy="98" r="2.8" fill="#171717" />
        <circle cx="108" cy="96" r="2.8" fill="#171717" />
        <path d="M96 108C100 114 108 114 112 108" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
        {/* Rosy cheek */}
        <ellipse cx="86" cy="108" rx="4.5" ry="2.5" fill="#FFD8BA" />
        {/* Arm holding phone */}
        <path
          d="M126 168L150 144"
          stroke="#171717"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M126 168L150 144"
          stroke="#D4FA38"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Hand + Phone */}
        <rect
          x="146"
          y="112"
          width="28"
          height="46"
          rx="6"
          transform="rotate(-12 146 112)"
          fill="#171717"
          stroke="#171717"
          strokeWidth="3"
        />
        <rect
          x="151"
          y="117"
          width="18"
          height="32"
          rx="3"
          transform="rotate(-12 151 117)"
          fill="#D4FA38"
        />
        {/* Mini QR dots on phone */}
        <rect x="155" y="122" width="5" height="5" rx="1" transform="rotate(-12 155 122)" fill="#171717" />
        <rect x="163" y="120" width="5" height="5" rx="1" transform="rotate(-12 163 120)" fill="#171717" />
        <rect x="157" y="131" width="5" height="5" rx="1" transform="rotate(-12 157 131)" fill="#171717" />
        {/* Tiny lime heart/spark near phone */}
        <circle cx="170" cy="96" r="4" fill="#D4FA38" stroke="#171717" strokeWidth="2" />
      </g>

      {/* Right character (Lavender scarf / friendly smile) */}
      <g>
        {/* Shoulders / sweater */}
        <path
          d="M182 196C186 158 206 142 234 142C264 142 284 160 288 196H182Z"
          fill="#DFC5F5"
          stroke="#171717"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Soft head wrap / scarf */}
        <path
          d="M202 114C200 84 218 68 238 68C258 68 274 86 272 116C271 136 276 152 252 160C234 166 206 158 196 146C198 134 202 126 202 114Z"
          fill="#FFFCF6"
          stroke="#171717"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Inner face */}
        <circle cx="236" cy="112" r="22" fill="#FFFCF6" stroke="#171717" strokeWidth="3.5" />
        {/* Scarf fold shadow */}
        <path
          d="M214 148C228 156 248 156 264 148"
          stroke="#171717"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Friendly eyes & smile */}
        <circle cx="228" cy="112" r="2.6" fill="#171717" />
        <circle cx="244" cy="112" r="2.6" fill="#171717" />
        <path d="M229 122C233 127 240 127 244 122" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
        {/* Rosy cheeks */}
        <ellipse cx="222" cy="119" rx="3.8" ry="2.2" fill="#FFD8BA" />
        <ellipse cx="250" cy="119" rx="3.8" ry="2.2" fill="#FFD8BA" />
        {/* Friendly wave hand */}
        <circle cx="192" cy="166" r="10" fill="#FFFCF6" stroke="#171717" strokeWidth="3.5" />
      </g>
    </svg>
  );
}
