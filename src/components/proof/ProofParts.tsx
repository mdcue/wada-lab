import type { ProofResult, ProofZoneId } from '../../lib/proof';

export type PaletteInk = { name: string; hex: string };

export function zoneOf(result: ProofResult, id: ProofZoneId) {
  return result.zones.find((zone) => zone.id === id)!;
}

export function sameHex(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

export function RegistrationMark({ className, ink }: { className: string; ink: string }) {
  return (
    <svg
      data-registration-mark=""
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 28 28"
      className={`pointer-events-none absolute h-5 w-5 ${className}`}
      style={{ color: ink }}
    >
      <g stroke="currentColor" strokeWidth="1.5" fill="none">
        <circle cx="14" cy="14" r="7" />
        <path d="M14 2V26M2 14H26" />
      </g>
      <circle cx="14" cy="14" r="1.8" fill="currentColor" />
    </svg>
  );
}

export function InkStrip({
  fill,
  ink,
  colors,
  compact = false,
}: {
  fill: string;
  ink: string;
  colors: readonly PaletteInk[];
  compact?: boolean;
}) {
  return (
    <div
      data-ink-strip=""
      className={`flex min-w-0 flex-wrap items-center gap-x-gutter-xs gap-y-1 border-t-2 ${
        compact ? 'px-3 py-1 lg:px-5 lg:py-1.5' : 'px-gutter-sm py-1 sm:px-gutter-md'
      }`}
      style={{ backgroundColor: fill, color: ink, borderColor: ink }}
    >
      <ul
        className={
          compact
            ? 'grid w-full min-w-0 grid-cols-2 gap-x-1.5 gap-y-0.5 lg:gap-x-2.5 lg:gap-y-1'
            : 'flex min-w-0 flex-wrap items-center gap-x-gutter-xs gap-y-1'
        }
      >
        {colors.map((color) => (
          <li key={`${color.name}-${color.hex}`} className="flex min-w-0 items-center gap-1">
            <span
              aria-hidden="true"
              className={`inline-block shrink-0 rounded-[2px] border ${compact ? 'h-2 w-2 lg:h-2.5 lg:w-2.5' : 'h-2.5 w-2.5'}`}
              style={{ backgroundColor: color.hex, borderColor: ink }}
            />
            <span
              className={`min-w-0 font-label [overflow-wrap:anywhere] ${
                compact ? 'text-[0.5625rem] leading-[1.15] lg:text-[0.68rem]' : 'text-label-sm leading-4'
              }`}
            >
              {color.name}
            </span>
            <span
              className={`whitespace-nowrap font-mono ${
                compact ? 'text-[0.5625rem] leading-[1.15] lg:text-[0.68rem]' : 'text-mono-sm leading-4'
              }`}
            >
              {color.hex}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
