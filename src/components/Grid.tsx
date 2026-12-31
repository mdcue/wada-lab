import { tierClass, tierLabel } from './tier';
import { useLayoutEffect, useRef, useState } from 'react';
import { formatRatio, type Combo } from '../lib/color';
import { COPY_FAILED_MESSAGE } from '../lib/copy';
import { motionDuration, motionEasing, prefersReducedMotion, type MotionOrigin } from '../lib/motion';
import { Icon } from './Icon';

const originOf = (node: Element | null): MotionOrigin | undefined => {
  if (!node) return undefined;
  const rect = node.getBoundingClientRect();
  return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
};

const staggerDelays = [0, 30, 55, 85, 110, 125];

export default function Grid({
  items,
  selectedId,
  favourites,
  onOpen,
  settleKey,
}: {
  items: Combo[];
  selectedId: number | null;
  favourites: number[];
  onOpen: (id: number, origin?: MotionOrigin | null) => void;
  settleKey: number;
}) {
  const [copied, setCopied] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);
  const settling = useRef<Set<Animation>>(new Set());

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (settleKey === 0 || !grid) return;
    settling.current.forEach((animation) => animation.cancel());
    settling.current.clear();

    const reduced = prefersReducedMotion();
    const duration = motionDuration(
      reduced ? '--motion-duration-reduced-fade' : '--motion-duration-settle',
      reduced ? 180 : 220,
    );
    const easing = motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)');
    const width = window.innerWidth;
    const height = window.innerHeight;
    const nearby = [...grid.querySelectorAll<HTMLElement>('article[data-combo-id]')].filter((node) => {
      const rect = node.getBoundingClientRect();
      return rect.bottom >= -80 && rect.top <= height + 80 && rect.right >= -80 && rect.left <= width + 80;
    });

    nearby.forEach((node, index) => {
      const animation = node.animate(
        reduced
          ? [{ opacity: 0 }, { opacity: 1 }]
          : [
              { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0)' },
            ],
        {
          duration,
          delay: reduced ? 0 : staggerDelays[Math.min(index, staggerDelays.length - 1)],
          easing,
          fill: 'none',
        },
      );
      settling.current.add(animation);
      const done = () => settling.current.delete(animation);
      animation.addEventListener('finish', done);
      animation.addEventListener('cancel', done);
    });

    return () => {
      settling.current.forEach((animation) => animation.cancel());
      settling.current.clear();
    };
  }, [settleKey]);

  const copy = async (hex: string, name: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(`Copied ${hex} · ${name}`);
    } catch {
      setCopied(COPY_FAILED_MESSAGE);
    }
  };

  return (
    <>
      <p
        role="status"
        aria-live="polite"
        className={
          copied === COPY_FAILED_MESSAGE
            ? 'mb-gutter-sm font-body text-body-sm text-light-error dark:text-dark-error'
            : 'sr-only'
        }
      >
        {copied}
      </p>
      <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch" role="list" aria-label="Colour palettes">
        {items.map((combo) => (
        <article
          key={combo.id}
          role="listitem"
          data-combo-id={combo.id}
          onClick={(event) => onOpen(combo.id, originOf(event.currentTarget))}
          className={`group wada-card-flair wada-palette-card flex flex-col justify-between rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-light-primary dark:focus-within:outline-dark-primary ${
            selectedId === combo.id ? ' border-light-on-surface dark:border-dark-on-surface' : ''
          }`}
        >
          <div>
            <div className="h-24 w-full rounded-sm overflow-hidden flex border border-light-outline-variant dark:border-dark-outline-variant mb-gutter-md">
              {combo.colors.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  className="wada-swatch-tile flex-1 h-full cursor-copy focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-on-surface dark:focus-visible:outline-dark-on-surface"
                  style={{ backgroundColor: color.hex }}
                  title={`Copy ${color.name} (${color.hex})`}
                  aria-label={`Copy ${color.name} ${color.hex}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    void copy(color.hex, color.name);
                  }}
                />
              ))}
            </div>
            <header className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
              <div className="flex items-center gap-gutter-xs min-w-0">
                <span className="font-mono text-mono-md px-1.5 py-0.5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface tabular-nums truncate">
                  #{String(combo.id).padStart(3, '0')}
                </span>
                {favourites.includes(combo.id) && (
                  <span aria-label="Saved" title="Saved" className="text-light-secondary dark:text-dark-secondary inline-flex">
                    <Icon name="bookmarkFill" size={16} />
                  </span>
                )}
              </div>
              <span className={`font-label text-label-sm px-gutter-sm py-0.5 rounded-full border shrink-0 ${tierClass(combo.tier)}`}>
                {tierLabel(combo.tier)} · {formatRatio(combo.bestContrast)}
              </span>
            </header>
          </div>
          <div className="flex items-end justify-between gap-gutter-sm">
            <p className="font-body text-body-sm text-balance text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {combo.colors.map((color) => color.name).join(' · ')}
            </p>
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs min-h-10 shrink-0 px-gutter-sm py-gutter-xs rounded font-label text-label-sm bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
              onClick={(event) => {
                event.stopPropagation();
                onOpen(combo.id, originOf(event.currentTarget.closest('article')));
              }}
            >
              <span>Open palette</span>
              <Icon name="arrowForward" size={16} />
            </button>
          </div>
        </article>
        ))}
      </div>
    </>
  );
}
