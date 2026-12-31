import { useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { combos } from '../lib/data';
import { formatRatio } from '../lib/color';
import { COPY_FAILED_MESSAGE } from '../lib/copy';
import { motionDuration, motionEasing, prefersReducedMotion } from '../lib/motion';
import { Icon } from './Icon';
import { tierClass, tierLabel } from './tier';

// Coprime with 348, so "Pull another" visits every real Wada palette before repeating.
const PULL_STEP = 37;
// #313: vivid red, yellow and green against black, 15.9:1 best-pair contrast.
const FIRST = 312;

const paths = [
  {
    id: 'browse',
    label: 'Browse palettes',
    description: '348 book palettes, with filters and the colour wheel.',
    combo: combos[249],
  },
  {
    id: 'match',
    label: 'Match a colour',
    description: 'Find the closest Wada ink from the wheel or a hex.',
    combo: combos[50],
  },
  {
    id: 'custom',
    label: 'Make my own',
    description: 'Mix four inks, check contrast and save your mix.',
    combo: combos[299],
  },
] as const;

const actionClass =
  'inline-flex items-center justify-center gap-gutter-sm whitespace-nowrap px-gutter-md max-sm:px-gutter-xs py-gutter-sm rounded font-label text-label-lg border border-light-on-surface dark:border-dark-outline shadow-[2px_2px_0px_0px_#181C1E] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_#181C1E] active:translate-x-0 active:translate-y-0 active:shadow-none transition duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary';

const cardClass =
  'wada-card-flair rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md cursor-pointer';

const featuredCardClass = `${cardClass} hover:outline hover:outline-2 hover:outline-offset-2 hover:outline-light-primary dark:hover:outline-dark-primary has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-light-primary dark:has-[:focus-visible]:outline-dark-primary`;

const pathCardClass = `${cardClass} focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-light-primary dark:focus-within:outline-dark-primary`;

export default function Landing({
  onChoosePath,
  onOpenPalette,
}: {
  onChoosePath: (path: 'browse' | 'match' | 'custom') => void;
  onOpenPalette: (id: number) => void;
}) {
  const [index, setIndex] = useState(FIRST);
  const [copied, setCopied] = useState('');
  const bandsRef = useRef<HTMLDivElement>(null);
  const animateNext = useRef(false);
  const shownIndex = useRef(FIRST);
  const featured = combos[index];

  useLayoutEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    if (!animateNext.current) return;
    animateNext.current = false;
    const bands = bandsRef.current;
    if (!bands || prefersReducedMotion()) return;
    const animation = bands.animate(
      [
        { clipPath: 'inset(0 100% 0 0)', opacity: 0.35 },
        { clipPath: 'inset(0 0 0 0)', opacity: 1 },
      ],
      {
        duration: motionDuration('--motion-duration-band', 200),
        easing: motionEasing('--ease-drawer', 'cubic-bezier(0.32, 0.72, 0, 1)'),
        fill: 'none',
      },
    );
    return () => animation.cancel();
  }, [index]);

  const pullAnother = (event: MouseEvent<HTMLButtonElement>) => {
    // Keyboard activation snaps: no motion on a repeated keyboard action.
    animateNext.current = event.detail !== 0 && !prefersReducedMotion();
    setIndex((current) => (current + PULL_STEP) % combos.length);
  };

  const copy = async (hex: string, name: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(`Copied ${hex} · ${name}`);
    } catch {
      setCopied(COPY_FAILED_MESSAGE);
    }
  };

  return (
    <section className="flex flex-col gap-gutter-md sm:gap-gutter-lg" aria-label="Welcome">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-gutter-md sm:gap-gutter-lg items-start lg:items-center">
        <div className="flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface">Welcome to Wada Lab</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
            Wada's 1933 book holds 348 palettes and 159 inks. Pick a path to start, or open a shared link anytime.
          </p>
        </div>

        <article
          className={`${featuredCardClass} flex flex-col`}
          aria-label={`Featured palette #${String(featured.id).padStart(3, '0')}`}
        >
          <div
            ref={bandsRef}
            className="h-20 sm:h-40 w-full rounded-sm overflow-hidden flex border border-light-outline-variant dark:border-dark-outline-variant mb-gutter-md"
          >
            {featured.colors.map((color) => (
              <button
                key={color.name}
                type="button"
                className="wada-swatch-tile flex-1 h-full cursor-copy focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-on-surface dark:focus-visible:outline-dark-on-surface"
                style={{ backgroundColor: color.hex }}
                title={`Copy ${color.name} (${color.hex})`}
                aria-label={`Copy ${color.name} ${color.hex}`}
                onClick={() => void copy(color.hex, color.name)}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
            <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              #{String(featured.id).padStart(3, '0')}
            </span>
            <span className={`font-label text-label-sm px-gutter-sm py-0.5 rounded-full border shrink-0 ${tierClass(featured.tier)}`}>
              {tierLabel(featured.tier)} · {formatRatio(featured.bestContrast)}
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
            {featured.colors.map((color) => color.name).join(' · ')}
          </p>
          <div className="flex flex-wrap items-center gap-gutter-sm mt-gutter-sm sm:mt-gutter-md">
            <button
              type="button"
              onClick={pullAnother}
              className={`${actionClass} bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface`}
            >
              <Icon name="shuffle" size={18} className="max-sm:hidden" />
              <span>Pull another</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPalette(featured.id)}
              className={`${actionClass} bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary`}
            >
              <span>Open palette</span>
              <Icon name="arrowForward" size={18} className="max-sm:hidden" />
            </button>
          </div>
          <p
            role="status"
            aria-live="polite"
            className={
              copied === COPY_FAILED_MESSAGE
                ? 'font-body text-body-sm text-light-error dark:text-dark-error'
                : 'sr-only'
            }
          >
            {copied}
          </p>
        </article>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm sm:gap-gutter-md" data-landing-paths>
        {paths.map((path) => (
          <article
            key={path.id}
            onClick={() => onChoosePath(path.id)}
            className={`${pathCardClass} flex gap-gutter-sm sm:flex-col sm:gap-0`}
          >
            <div className="w-16 shrink-0 sm:w-full">
              <div className="h-14 sm:h-8 w-full rounded-sm overflow-hidden flex border border-light-outline-variant dark:border-dark-outline-variant sm:mb-gutter-md">
                {path.combo.colors.map((color) => (
                  <span
                    key={color.name}
                    className="wada-swatch-tile flex-1 h-full"
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
              </div>
            </div>
            <div className="min-w-0">
              <button
                type="button"
                onClick={(event) => { event.stopPropagation(); onChoosePath(path.id); }}
                className="inline-flex items-center gap-gutter-xs min-h-10 rounded font-title text-title-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
              >
                <span>{path.label}</span>
                <Icon name="arrowForward" size={16} />
              </button>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {path.description}
              </p>
            </div>
          </article>
        ))}
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <li className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">1</span>
          <div className="h-10 flex items-center gap-gutter-xs" aria-hidden="true">
            {combos[249].colors.map((color, i) => (
              <span
                key={color.name}
                className={`wada-swatch-tile w-6 rounded-sm border border-light-on-surface dark:border-dark-on-surface ${i % 2 ? 'h-8' : 'h-10'}`}
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Pick</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Start with a palette, an ink or your own mix.
          </p>
        </li>
        <li className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">2</span>
          <div className="h-10 w-24 rounded-sm overflow-hidden flex flex-col border border-light-outline-variant dark:border-dark-outline-variant" aria-hidden="true">
            <div className="flex-1 flex bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
              {combos[50].colors.map((color) => (
                <span key={color.name} className="flex-1" style={{ backgroundColor: color.hex }} />
              ))}
            </div>
            <div className="flex-1 flex bg-light-surface-container-high dark:bg-dark-surface-container-high">
              {combos[200].colors.map((color) => (
                <span key={color.name} className="flex-1" style={{ backgroundColor: color.hex }} />
              ))}
            </div>
          </div>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Preview</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Try colour roles, light and dark, and contrast.
          </p>
        </li>
        <li className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">3</span>
          <div className="h-10 w-24 rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xs flex flex-col justify-center gap-gutter-xs" aria-hidden="true">
            <span className="h-1 w-4/5 rounded-full bg-light-primary dark:bg-dark-primary" />
            <span className="h-1 w-3/5 rounded-full bg-light-on-surface-variant dark:bg-dark-on-surface-variant" />
            <span className="h-1 w-2/5 rounded-full bg-light-secondary-container" />
          </div>
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Copy or save</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Copy a hex or export code; save palettes and mixes.
          </p>
        </li>
      </ol>
    </section>
  );
}
