import {
  PROOF_AA_RATIO,
  PROOF_SCENES,
  proofInksLine,
  proofResultMessage,
  type ProofResult,
  type ProofScene,
  type ProofTextMode,
  type ProofZoneId,
} from '../../lib/proof';
import { Hint } from '../Hint';

export type PaletteInk = { name: string; hex: string };

export const segmentClass = (active: boolean) =>
  `min-h-10 px-gutter-sm py-gutter-xs rounded font-label text-label-sm border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
  }`;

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

export function ProofSlip({
  scene,
  result,
  textMode,
  onTextModeChange,
  announce = true,
  className = '',
}: {
  scene: ProofScene;
  result: ProofResult;
  textMode?: ProofTextMode;
  onTextModeChange?: (mode: ProofTextMode) => void;
  announce?: boolean;
  className?: string;
}) {
  const showChoice =
    onTextModeChange !== undefined && result.zones.some((zone) => zone.paletteRatio < PROOF_AA_RATIO);
  const resultText = (
    <>
      <span className="sr-only">{PROOF_SCENES[scene].name} scene. </span>
      {proofResultMessage(result)}
    </>
  );

  return (
    <div
      className={`flex min-w-0 flex-col gap-gutter-xs rounded-sm border border-light-outline bg-light-surface-container-lowest p-gutter-sm shadow-[3px_3px_0px_0px_#EDE7DD] dark:border-dark-outline dark:bg-dark-surface-container-low dark:shadow-[3px_3px_0px_0px_#1C2022] ${className}`}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-gutter-md gap-y-gutter-xs">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-gutter-sm gap-y-0.5">
          <h4 className="shrink-0 font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface">
            Proof slip
          </h4>
          <p className="min-w-0 font-mono text-mono-sm text-light-on-surface-variant [overflow-wrap:anywhere] dark:text-dark-on-surface-variant">
            {proofInksLine(result)}
          </p>
        </div>
        {showChoice && textMode !== undefined && onTextModeChange && (
          <div className="flex flex-wrap items-center gap-x-gutter-sm gap-y-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Text colour
            </span>
            <div role="group" aria-label="Text colour" className="flex flex-wrap gap-gutter-xs">
              <button
                type="button"
                aria-pressed={textMode === 'readable'}
                className={segmentClass(textMode === 'readable')}
                onClick={() => onTextModeChange('readable')}
              >
                Readable
              </button>
              <button
                type="button"
                aria-pressed={textMode === 'palette'}
                className={segmentClass(textMode === 'palette')}
                onClick={() => onTextModeChange('palette')}
              >
                Palette only
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="border-t border-dashed border-light-outline-variant dark:border-dark-outline-variant" />
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-gutter-xs gap-y-0.5">
        <div className="flex shrink-0 items-baseline gap-gutter-xs">
          <h5 className="font-title text-label-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
            In this scene
          </h5>
          <Hint
            text="Every visible text area in this scene is checked for AA contrast at 4.5:1. When a palette colour is too faint, studio black #000000 or studio white #FFFFFF is used for text. They are studio inks, not Wada colours."
            label="About the proof result"
          />
        </div>
        {announce ? (
          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="min-w-0 flex-1 basis-[24rem] font-body text-body-sm text-light-on-surface [overflow-wrap:anywhere] dark:text-dark-on-surface"
          >
            {resultText}
          </p>
        ) : (
          <p className="min-w-0 flex-1 basis-[24rem] font-body text-body-sm text-light-on-surface [overflow-wrap:anywhere] dark:text-dark-on-surface">
            {resultText}
          </p>
        )}
      </div>
    </div>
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
