import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { collectionNames, tierOrder, toneLabels, type FilterState } from '../lib/data';
import { toggleIn, toggleTone } from '../lib/filter';
import { motionDuration, motionEasing, prefersLightMotion, prefersReducedMotion } from '../lib/motion';
import { Hint } from './Hint';
import { Icon } from './Icon';
import { tierLabel } from './tier';

const chipClass = (active: boolean, dead: boolean) =>
  `px-gutter-sm py-gutter-xs min-h-10 rounded-full font-label text-label-lg border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-on-surface dark:hover:border-dark-outline'
  }${dead ? ' opacity-40 cursor-not-allowed' : ''}`;

function Chip({
  active,
  dead,
  label,
  onClick,
}: {
  active: boolean;
  dead: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={chipClass(active, dead)}
      aria-pressed={active}
      disabled={dead}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-gutter-sm">
      <div className="flex items-center gap-gutter-xs">
        <h2 className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {title}
        </h2>
        {hint && <Hint text={hint} label={`About ${title}`} />}
      </div>
      <div className="flex flex-wrap gap-gutter-xs">{children}</div>
    </section>
  );
}

export default function Filters({
  filters,
  onChange,
  dead,
  onClear,
}: {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  dead: Set<string>;
  onClear: () => void;
}) {
  const disabled = (key: string, active: boolean) => !active && dead.has(key);
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const pendingHeight = useRef<number | null>(null);
  const moreAnimation = useRef<Animation | null>(null);
  const moreActive = filters.tones.length > 0 || filters.collections.length > 0 || filters.savedOnly;
  const showMore = more || moreActive;

  const toggleMore = () => {
    const node = moreRef.current;
    const animate = node && !prefersReducedMotion();
    pendingHeight.current = animate ? (prefersLightMotion() ? 0 : node.getBoundingClientRect().height) : null;
    setMore(!showMore);
  };

  useLayoutEffect(() => {
    const from = pendingHeight.current;
    pendingHeight.current = null;
    const node = moreRef.current;
    if (from === null || !node) return;
    const previous = moreAnimation.current;
    moreAnimation.current = null;
    previous?.cancel();
    node.style.height = '';
    node.style.overflow = '';
    if (prefersReducedMotion()) return;
    if (prefersLightMotion()) {
      if (!showMore) return;
      const animation = node.animate(
        [
          { opacity: 0, transform: 'translate3d(0, -6px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        ],
        {
          duration: motionDuration('--motion-duration-panel', 260),
          easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
          fill: 'none',
        },
      );
      moreAnimation.current = animation;
      const done = () => {
        if (moreAnimation.current === animation) moreAnimation.current = null;
      };
      animation.addEventListener('finish', done);
      animation.addEventListener('cancel', done);
      return;
    }
    const target = node.getBoundingClientRect().height;
    node.style.overflow = 'hidden';
    const animation = node.animate(
      [{ height: `${from}px`, opacity: showMore ? 0 : 1 }, { height: `${target}px`, opacity: showMore ? 1 : 0 }],
      {
        duration: motionDuration('--motion-duration-panel', 260),
        easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
        fill: 'none',
      },
    );
    moreAnimation.current = animation;
    const done = () => {
      if (moreAnimation.current === animation) {
        moreAnimation.current = null;
        node.style.overflow = '';
      }
    };
    animation.addEventListener('finish', done);
    animation.addEventListener('cancel', done);
  }, [showMore]);

  useEffect(() => () => { moreAnimation.current?.cancel(); }, []);

  return (
    <aside
      aria-label="Filters"
      className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-lg lg:sticky lg:top-40"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <h1 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Filters</h1>
          <Hint text="Narrow the palette list by colour count, contrast, tone, collection or saved status. Chips that would leave no palettes are dimmed." label="About filters" />
        </div>
        <button
          type="button"
          onClick={() => { setMore(false); onClear(); }}
          className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          Clear all
        </button>
      </div>

      <Group title="Colours in palette">
        {[2, 3, 4].map((n) => {
          const active = filters.counts.includes(n);
          return (
            <Chip
              key={n}
              active={active}
              dead={disabled(`count:${n}`, active)}
              label={`${n} colours`}
              onClick={() => onChange({ ...filters, counts: toggleIn(filters.counts, n) })}
            />
          );
        })}
      </Group>

      <Group title="Best-pair contrast" hint="WCAG contrast tiers for the best pair in a palette. Great for text (AAA) is 7:1 or more, Good for text (AA) is 4.5 to 7, Large text only is 3 to 4.5, and Not for text is under 3.">
        {tierOrder.map((tier) => {
          const active = filters.tiers.includes(tier);
          return (
            <Chip
              key={tier}
              active={active}
              dead={disabled(`tier:${tier}`, active)}
              label={tierLabel(tier)}
              onClick={() => onChange({ ...filters, tiers: toggleIn(filters.tiers, tier) })}
            />
          );
        })}
      </Group>

      <button
        type="button"
        aria-expanded={showMore}
        aria-controls="more-filters"
        onClick={toggleMore}
        className="min-h-10 w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full font-label text-label-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-on-surface hover:text-light-on-surface dark:hover:border-dark-outline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
      >
        <Icon name={showMore ? 'expandLess' : 'expandMore'} size={18} />
        <span>More filters</span>
      </button>

      <div id="more-filters" ref={moreRef} className="flex flex-col gap-gutter-lg">
      {showMore && (
        <>
      <Group title="Tone">
        {Object.keys(toneLabels).map((tone) => {
          const active = filters.tones.includes(tone);
          return (
            <Chip
              key={tone}
              active={active}
              dead={disabled(`tone:${tone}`, active)}
              label={toneLabels[tone].replace(/^./, (letter) => letter.toUpperCase())}
              onClick={() => onChange({ ...filters, tones: toggleTone(filters.tones, tone) })}
            />
          );
        })}
      </Group>

      <Group title="Collections">
        {collectionNames.map((name, index) => {
          const active = filters.collections.includes(index);
          return (
            <Chip
              key={name}
              active={active}
              dead={disabled(`collection:${index}`, active)}
              label={name}
              onClick={() => onChange({ ...filters, collections: toggleIn(filters.collections, index) })}
            />
          );
        })}
      </Group>

      <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
        <button
          type="button"
          aria-pressed={filters.savedOnly}
          disabled={disabled('saved', filters.savedOnly)}
          onClick={() => onChange({ ...filters, savedOnly: !filters.savedOnly })}
          className={`w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-10 rounded-full font-label text-label-lg border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
            filters.savedOnly
              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
              : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface'
          }${disabled('saved', filters.savedOnly) ? ' opacity-40 cursor-not-allowed' : ''}`}
        >
          <Icon name="bookmark" size={18} />
          <span>Saved only</span>
        </button>
      </div>
        </>
      )}
      </div>
      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Collection names describe the colours; they are not titles from the book.
      </p>
    </aside>
  );
}
