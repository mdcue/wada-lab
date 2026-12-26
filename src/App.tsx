import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import Builder, { type BuilderSeed } from './components/Builder';
import ColourIndex from './components/ColourIndex';
import DetailDialog from './components/DetailDialog';
import Filters from './components/Filters';
import Grid from './components/Grid';
import { Hint } from './components/Hint';
import { Icon } from './components/Icon';
import SavedDesk, { savedKey } from './components/SavedDesk';
import WheelStudio from './components/WheelStudio';
import type { Mode } from './lib/color';
import { applyTheme, readTheme, switchTheme, writeTheme } from './lib/theme';
import {
  collectionNames,
  combos,
  comboById,
  emptyFilters,
  tierLabels,
  tierOrder,
  toneLabels,
  type FilterState,
} from './lib/data';
import { MAX_CUSTOM } from './lib/builder';
import { filterCombos, toggleIn, toggleTone } from './lib/filter';
import { buildHash, parseHash, type Tab, type Theme } from './lib/hash';
import { motionDuration, motionEasing, prefersReducedMotion, type MotionOrigin } from './lib/motion';
import { loadSaved, SAVED_KEY, saveSaved, type SavedItem } from './lib/saved';
import { parseSearch } from './lib/search';

const LANDING_KEY = 'wada-lab:v1:landing-seen';

function landingSeen() {
  try {
    return localStorage.getItem(LANDING_KEY) === '1';
  } catch {
    return false;
  }
}

function markLandingSeen() {
  try {
    localStorage.setItem(LANDING_KEY, '1');
  } catch {
    // Storage can be blocked; the landing still closes for this session.
  }
}

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'combinations', label: 'Combinations' },
  { id: 'colours', label: 'Colours' },
  { id: 'saved', label: 'Saved & Export' },
  { id: 'custom', label: 'Custom Builder' },
];

const tabHints: Record<Tab, string> = {
  combinations: "Browse all 348 palettes from Wada's 1933 book. Use the wheel and filters to narrow them down, then open any palette to try its colours.",
  colours: 'Browse all 159 Sanzo Wada inks by collection. Pick one to filter the palettes that use it.',
  saved: 'Keep your favourite palettes and custom mixes here. Select one to review its roles, previews and export code.',
  custom: "Mix your own palette from Wada's inks or the wheel. Slot 1 is the background and slot 2 is the text.",
};

const tabClass = (active: boolean) =>
  `relative z-10 shrink-0 whitespace-nowrap px-gutter-sm sm:px-gutter-md py-gutter-xs rounded-full font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'text-light-on-primary dark:text-dark-on-primary'
      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high'
  }`;

const actionClass =
  'inline-flex items-center justify-center gap-gutter-sm whitespace-nowrap px-gutter-md max-sm:px-gutter-xs py-gutter-sm rounded font-label text-label-lg border border-light-on-surface dark:border-dark-outline shadow-[2px_2px_0px_0px_#181C1E] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_#181C1E] active:translate-x-0 active:translate-y-0 active:shadow-none transition duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary';

const badgeClass =
  'inline-flex items-center whitespace-nowrap font-mono text-mono-sm px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant';

const searchKindNames: Record<string, string> = {
  plate: 'a palette number',
  hex: 'part of a hex value',
  name: 'part of a colour name',
  ignored: 'a search shorter than two characters',
};

function searchHint(query: string) {
  const { kind } = parseSearch(query);
  return `Read as ${searchKindNames[kind]}. Try #014, a hex value, or a colour name.`;
}

function Placeholder({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-sm">
      <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">{title}</h2>
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{text}</p>
    </div>
  );
}

export default function App() {
  const initial = parseHash(window.location.hash);
  const [landing, setLanding] = useState(() => !window.location.hash.replace(/^#/, '').trim() && !landingSeen());
  const [startExpanded, setStartExpanded] = useState(false);
  const [tab, setTab] = useState<Tab>(initial.tab);
  const [dialogId, setDialogId] = useState<number | null>(initial.plate);
  const [chrome, setChrome] = useState<Theme>(() => initial.theme ?? readTheme());
  // The Light and Dark preview inside a plate follows the app theme unless the link says otherwise.
  const [mode, setMode] = useState<Mode>(() =>
    /[#&]mode=/.test(window.location.hash) ? initial.mode : chrome === 'ink' ? 'dark' : 'light',
  );
  const [filters, setFilters] = useState<FilterState>(emptyFilters);
  const [saved, setSaved] = useState<SavedItem[]>(() => {
    try {
      return loadSaved(localStorage.getItem(SAVED_KEY));
    } catch {
      return [];
    }
  });
  const [selectedSaved, setSelectedSaved] = useState<string | null>(null);
  const [builderSeed, setBuilderSeed] = useState<BuilderSeed | null>(null);
  const [builderPick, setBuilderPick] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [settleKey, setSettleKey] = useState(0);
  const [dialogOpenSeq, setDialogOpenSeq] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabPillRef = useRef<HTMLSpanElement>(null);
  const activeTab = useRef<Tab>(tab);
  const pillReady = useRef(false);
  const pillFrame = useRef<number | null>(null);
  const previousTab = useRef<Tab | null>(null);
  const tabMotion = useRef<'animate' | 'snap'>('animate');
  const panelAnimation = useRef<Animation | null>(null);
  const dialogOrigin = useRef<MotionOrigin | null>(null);
  const themeTarget = useRef<Theme>(chrome);
  activeTab.current = tab;

  const positionPill = useCallback((animate: boolean) => {
    const list = tabListRef.current;
    const pill = tabPillRef.current;
    const index = tabs.findIndex((item) => item.id === activeTab.current);
    const button = tabRefs.current[index];
    if (!list || !pill || !button) return;
    const place = () => {
      pill.style.width = `${button.offsetWidth}px`;
      pill.style.height = `${button.offsetHeight}px`;
      pill.style.transform = `translate3d(${button.offsetLeft}px, ${button.offsetTop}px, 0)`;
    };
    if (animate && pillReady.current) {
      pill.dataset.ready = 'true';
      place();
      return;
    }
    pill.dataset.ready = 'false';
    pillReady.current = false;
    if (pillFrame.current !== null) cancelAnimationFrame(pillFrame.current);
    place();
    // Flush the new position while transitions are off, otherwise re-enabling them next frame
    // transitions from the old position and the keyboard path still glides.
    void pill.offsetWidth;
    pillFrame.current = requestAnimationFrame(() => {
      pillFrame.current = null;
      if (!tabPillRef.current) return;
      tabPillRef.current.dataset.ready = 'true';
      pillReady.current = true;
    });
  }, []);

  useLayoutEffect(() => {
    const motion = tabMotion.current;
    tabMotion.current = 'animate';
    positionPill(previousTab.current !== null && motion === 'animate');
    const previous = previousTab.current;
    previousTab.current = tab;
    if (previous === null || previous === tab) return;

    const running = panelAnimation.current;
    panelAnimation.current = null;
    running?.cancel();
    if (motion === 'snap' || prefersReducedMotion()) return;

    const panel = document.getElementById(`panel-${tab}`);
    if (!panel) return;
    const fromIndex = tabs.findIndex((item) => item.id === previous);
    const toIndex = tabs.findIndex((item) => item.id === tab);
    let direction = toIndex >= fromIndex ? 1 : -1;
    if (fromIndex === tabs.length - 1 && toIndex === 0) direction = 1;
    if (fromIndex === 0 && toIndex === tabs.length - 1) direction = -1;
    const animation = panel.animate(
      [
        { opacity: 0, transform: `translate3d(${direction * 6}px, 0, 0)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ],
      {
        duration: motionDuration('--motion-duration-panel', 260),
        easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
        fill: 'none',
      },
    );
    panelAnimation.current = animation;
    const clear = () => {
      if (panelAnimation.current === animation) panelAnimation.current = null;
    };
    animation.addEventListener('finish', clear);
    animation.addEventListener('cancel', clear);
  }, [tab, positionPill]);

  useEffect(() => {
    const reposition = () => positionPill(false);
    window.addEventListener('resize', reposition);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(reposition);
    if (tabListRef.current) observer?.observe(tabListRef.current);
    tabRefs.current.forEach((node) => {
      if (node) observer?.observe(node);
    });
    void document.fonts.ready.then(reposition);
    return () => {
      window.removeEventListener('resize', reposition);
      observer?.disconnect();
      if (pillFrame.current !== null) {
        cancelAnimationFrame(pillFrame.current);
        pillFrame.current = null;
      }
      const running = panelAnimation.current;
      panelAnimation.current = null;
      running?.cancel();
    };
  }, [positionPill]);

  const favourites = useMemo(
    () => saved.flatMap((item) => (item.kind === 'plate' ? [item.id] : [])),
    [saved],
  );

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, saveSaved(saved));
    } catch {
      // Storage can be blocked; saved items still work for this session.
    }
  }, [saved]);

  useEffect(() => {
    applyTheme(chrome);
    writeTheme(chrome);
  }, [chrome]);

  useEffect(() => {
    if (landing) return;
    const hash = buildHash({ tab, plate: dialogId, mode, theme: chrome });
    const current = window.location.hash.replace(/^#/, '');
    if (current !== hash.replace(/^#/, '')) {
      const base = `${window.location.pathname}${window.location.search}`;
      history.replaceState(null, '', `${base}${hash}`);
    }
  }, [tab, dialogId, mode, chrome, landing]);

  useEffect(() => {
    const handle = () => {
      const next = parseHash(window.location.hash);
      setLanding(false);
      setTab(next.tab);
      setDialogId(next.plate);
      setMode(next.mode);
      if (next.theme) {
        themeTarget.current = next.theme;
        setChrome(next.theme);
      }
    };
    window.addEventListener('hashchange', handle);
    return () => window.removeEventListener('hashchange', handle);
  }, []);

  useEffect(() => {
    if (!linkCopied) return;
    const timer = window.setTimeout(() => setLinkCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [linkCopied]);

  const filtered = useMemo(() => filterCombos(combos, filters, favourites), [filters, favourites]);

  // A chip is dimmed when turning it on would leave nothing to show; active chips stay usable.
  const dead = useMemo(() => {
    const result = new Set<string>();
    const candidates: Array<[string, FilterState, boolean]> = [
      ...[2, 3, 4].map((n): [string, FilterState, boolean] => [
        `count:${n}`, { ...filters, counts: toggleIn(filters.counts, n) }, filters.counts.includes(n),
      ]),
      ...Object.keys(toneLabels).map((tone): [string, FilterState, boolean] => [
        `tone:${tone}`, { ...filters, tones: toggleTone(filters.tones, tone) }, filters.tones.includes(tone),
      ]),
      ...tierOrder.map((tier): [string, FilterState, boolean] => [
        `tier:${tier}`, { ...filters, tiers: toggleIn(filters.tiers, tier) }, filters.tiers.includes(tier),
      ]),
      ...collectionNames.map((_, index): [string, FilterState, boolean] => [
        `collection:${index}`, { ...filters, collections: toggleIn(filters.collections, index) }, filters.collections.includes(index),
      ]),
      ['saved', { ...filters, savedOnly: !filters.savedOnly }, filters.savedOnly],
    ];
    for (const [key, next, active] of candidates) {
      if (!active && filterCombos(combos, next, favourites).length === 0) result.add(key);
    }
    return result;
  }, [filters, favourites]);

  const bumpSettle = () => setSettleKey((key) => key + 1);
  const changeFilters = (next: FilterState) => {
    setFilters(next);
    bumpSettle();
  };
  const clearAll = () => {
    setFilters({ ...emptyFilters });
    bumpSettle();
  };
  const removeFilter = (update: (current: FilterState) => FilterState, settle = true) => {
    setFilters(update);
    if (settle) bumpSettle();
  };

  const pills: Array<{ key: string; label: string; remove: () => void }> = [
    ...filters.counts.map((n) => ({
      key: `count:${n}`,
      label: `${n} colours`,
      remove: () => removeFilter((f) => ({ ...f, counts: toggleIn(f.counts, n) })),
    })),
    ...filters.tones.map((tone) => ({
      key: `tone:${tone}`,
      label: tone,
      remove: () => removeFilter((f) => ({ ...f, tones: toggleTone(f.tones, tone) })),
    })),
    ...filters.tiers.map((tier) => ({
      key: `tier:${tier}`,
      label: tierLabels[tier],
      remove: () => removeFilter((f) => ({ ...f, tiers: toggleIn(f.tiers, tier) })),
    })),
    ...filters.collections.map((index) => ({
      key: `collection:${index}`,
      label: collectionNames[index],
      remove: () => removeFilter((f) => ({ ...f, collections: toggleIn(f.collections, index) })),
    })),
    ...(filters.savedOnly
      ? [{ key: 'saved', label: 'Saved only', remove: () => removeFilter((f) => ({ ...f, savedOnly: false })) }]
      : []),
    ...(filters.query.trim()
      ? [{ key: 'query', label: `Search: ${filters.query.trim()}`, remove: () => removeFilter((f) => ({ ...f, query: '' }), false) }]
      : []),
  ];

  const showTab = (next: Tab) => {
    setStartExpanded(false);
    setTab(next);
    setDialogId(null);
  };

  const openLanding = () => {
    setLanding(true);
    setDialogId(null);
  };

  const choosePath = (path: 'browse' | 'match' | 'custom') => {
    markLandingSeen();
    setLanding(false);
    if (path === 'custom') {
      setBuilderSeed(null);
      setBuilderPick(null);
      showTab('custom');
      return;
    }
    setFilters({ ...emptyFilters });
    showTab('combinations');
    setStartExpanded(path === 'match');
  };

  const activateTab = (index: number) => {
    showTab(tabs[index].id);
    tabRefs.current[index]?.focus();
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const targets: Record<string, number> = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabMotion.current = 'snap';
    activateTab(next);
  };

  const openCombo = (id: number, origin?: MotionOrigin | null) => {
    setTab('combinations');
    setDialogId(id);
    dialogOrigin.current = origin ?? null;
    setDialogOpenSeq((sequence) => sequence + 1);
  };

  const surprise = () => {
    const pool = filtered.length ? filtered : combos;
    openCombo(pool[Math.floor(Math.random() * pool.length)].id);
  };

  const share = async () => {
    if (dialogId === null) return;
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}${buildHash({ tab: 'combinations', plate: dialogId, mode, theme: chrome })}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
    } catch {
      setLinkCopied(false);
    }
  };

  const toggleFavourite = () => {
    if (dialogId === null) return;
    const item: SavedItem = { kind: 'plate', id: dialogId };
    setSaved((current) =>
      current.some((entry) => entry.kind === 'plate' && entry.id === dialogId)
        ? current.filter((entry) => !(entry.kind === 'plate' && entry.id === dialogId))
        : [...current, item],
    );
  };

  const lockInBuilder = () => {
    const combo = selectedCombo;
    if (combo) {
      setBuilderSeed({
        title: `Palette #${String(combo.id).padStart(3, '0')} remix`,
        slots: combo.colors.slice(0, 4).map((color, index) => ({
          hex: color.hex,
          name: color.name,
          locked: index === 0,
        })),
        nonce: Date.now(),
      });
      setBuilderPick(null);
    }
    setDialogId(null);
    setTab('custom');
  };

  const showWheelCombos = (hex: string) => {
    if (hex !== filters.query) bumpSettle();
    setFilters((current) => ({ ...current, query: hex }));
    setTab('combinations');
    setDialogId(null);
  };

  const makeCustom = (hex: string) => {
    setBuilderSeed(null);
    setBuilderPick(hex);
    setTab('custom');
    setDialogId(null);
  };

  const saveCustom = (item: SavedItem) => {
    setSaved((current) => {
      const customs = current.filter((savedItem) => savedItem.kind === 'custom');
      const kept = customs.length >= MAX_CUSTOM ? current.filter((savedItem) => savedItem.kind !== 'custom' || savedItem !== customs[0]) : current;
      return [...kept, item];
    });
    setSelectedSaved(savedKey(item));
    setBuilderPick(null);
    setBuilderSeed(null);
    setTab('saved');
  };

  const chooseColor = (name: string) => {
    setSelectedColor(name);
    setFilters({ ...emptyFilters, query: name });
    setTab('combinations');
    setDialogId(null);
  };

  const removeSaved = (key: string) => {
    setSaved((current) => current.filter((item) => savedKey(item) !== key));
    setSelectedSaved(null);
  };

  const selectedCombo = dialogId !== null ? comboById.get(dialogId) : undefined;

  const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const next = themeTarget.current === 'paper' ? 'ink' : 'paper';
    themeTarget.current = next;
    switchTheme(
      next,
      (applied) => {
        themeTarget.current = applied;
        setChrome(applied);
        setMode(applied === 'ink' ? 'dark' : 'light');
      },
      { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    );
  };

  const themeButton = (
    <button
      type="button"
      onClick={(event) => toggleTheme(event)}
      aria-label="Switch between Paper and Ink theme"
      className="inline-flex items-center justify-center gap-gutter-xs whitespace-nowrap px-gutter-sm max-sm:px-gutter-xs py-gutter-sm min-h-10 rounded font-label text-label-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface dark:hover:border-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
    >
      <Icon name="contrast" size={18} className="max-sm:hidden" />
      <span className="font-label text-label-lg">{chrome === 'paper' ? 'Paper' : 'Ink'}</span>
    </button>
  );

  return (
    <div className="app wada-desk-bg min-h-screen">
      <header className="sticky top-0 z-30 max-sm:contents bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-gutter-md sm:px-page-margin py-gutter-md max-sm:contents flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md lg:gap-gutter-lg max-sm:contents flex-wrap">
            <div className="flex items-center gap-gutter-sm flex-wrap max-sm:bg-light-surface-container-lowest dark:max-sm:bg-dark-surface-container-low max-sm:px-gutter-md max-sm:pt-gutter-md max-sm:pb-gutter-sm">
              <h1 className="wada-brand-title font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
                <button
                  type="button"
                  onClick={openLanding}
                  aria-label="Back to the welcome page"
                  className="inline-flex items-center gap-gutter-sm rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
                >
                  <span className="flex items-center -space-x-[4px]" aria-hidden="true">
                    <span className="w-[16px] h-[20px] rounded-sm border border-light-on-surface dark:border-dark-on-surface bg-light-primary inline-block -rotate-6" />
                    <span className="w-[16px] h-[20px] rounded-sm border border-light-on-surface dark:border-dark-on-surface bg-light-secondary-container inline-block rotate-3" />
                    <span className="w-[16px] h-[20px] rounded-sm border border-light-on-surface dark:border-dark-on-surface bg-light-tertiary inline-block rotate-12" />
                  </span>
                  <span>wada Lab</span>
                </button>
              </h1>
              <div className="flex items-center gap-gutter-xs">
                {!landing && <span className={badgeClass}>1933 · 348 palettes</span>}
                <a href="https://github.com/mdcue" target="_blank" rel="noopener noreferrer" className={`${badgeClass} underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary`}>by mdcue</a>
              </div>
            </div>

            {!landing && (
            <div ref={tabListRef} role="tablist" aria-label="Primary views" className="relative inline-flex flex-wrap items-center p-gutter-xs rounded-lg sm:rounded-full max-sm:sticky max-sm:top-0 max-sm:z-30 max-sm:flex max-sm:w-full max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:rounded-none max-sm:border-x-0 max-sm:border-t-0 max-sm:px-gutter-md max-sm:py-gutter-sm max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs">
              <span ref={tabPillRef} aria-hidden="true" className="wada-tab-pill" data-ready="false" />
              {tabs.map((item, index) => (
                <button
                  key={item.id}
                  ref={(node) => { tabRefs.current[index] = node; }}
                  type="button"
                  role="tab"
                  id={`tab-${item.id}`}
                  aria-selected={tab === item.id}
                  aria-controls={`panel-${item.id}`}
                  tabIndex={tab === item.id ? 0 : -1}
                  onClick={(event) => {
                    tabMotion.current = event.detail === 0 ? 'snap' : 'animate';
                    showTab(item.id);
                  }}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={tabClass(tab === item.id)}
                >
                  <span className="font-label text-label-lg">{item.label}</span>
                </button>
              ))}
            </div>
            )}
          </div>

          <div className="flex items-center gap-gutter-sm flex-wrap w-full xl:w-auto max-sm:bg-light-surface-container-lowest dark:max-sm:bg-dark-surface-container-low max-sm:px-gutter-md max-sm:pb-gutter-md max-sm:pt-gutter-sm max-sm:border-b max-sm:border-light-outline-variant dark:max-sm:border-dark-outline-variant">
            {!landing && (
            <form
              role="search"
              onSubmit={(event) => event.preventDefault()}
              className="relative flex items-center w-full sm:w-64 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-light-primary/20 transition-colors duration-state-change ease-state-change"
            >
              <input
                type="search"
                aria-label="Search hex, palette number, or colour name"
                placeholder="Search hex, #014, or name..."
                title="1 to 3 digits find a palette; an all-digit hex needs 4 or more digits; anything else is read as a colour name."
                value={filters.query}
                onChange={(event) => {
                  setTab('combinations');
                  setFilters({ ...filters, query: event.target.value });
                  setDialogId(null);
                }}
                className="w-full bg-transparent border-0 pl-gutter-md pr-10 py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-0"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-gutter-sm inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
              >
                <Icon name="search" size={20} />
              </button>
            </form>
            )}

            {!landing && (
            <button
              type="button"
              onClick={() => { setBuilderSeed(null); setBuilderPick(null); showTab('custom'); }}
              className={`${actionClass} bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface`}
            >
              <Icon name="addCircle" size={18} className="max-sm:hidden" />
              <span>Create palette</span>
            </button>
            )}

            {!landing && (
            <button
              type="button"
              onClick={surprise}
              className={`${actionClass} bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary`}
            >
              <Icon name="shuffle" size={18} className="max-sm:hidden" />
              <span>Surprise me</span>
            </button>
            )}

            {themeButton}
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] w-full mx-auto px-gutter-md sm:px-page-margin py-gutter-lg">
        {landing && (
          <section className="flex flex-col gap-gutter-lg" aria-label="Welcome">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Welcome to Wada Lab</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              Wada's 1933 book holds 348 palettes and 159 inks. Pick a path to start, or open a shared link anytime.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => choosePath('browse')}
                className={`${actionClass} bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface`}
              >
                Browse palettes
              </button>
              <button
                type="button"
                onClick={() => choosePath('match')}
                className={`${actionClass} bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface`}
              >
                Match a colour
              </button>
              <button
                type="button"
                onClick={() => choosePath('custom')}
                className={`${actionClass} bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface`}
              >
                Make my own
              </button>
            </div>
            <ol className="flex flex-wrap gap-gutter-md font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <li className="max-w-3xl">1. Choose a path: browse the book, match a colour, or make your own mix.</li>
              <li className="max-w-3xl">2. Narrow the view with filters and the wheel.</li>
              <li className="max-w-3xl">3. Open a palette to see its colours, roles and contrast.</li>
            </ol>
          </section>
        )}
        <div id="panel-combinations" role="tabpanel" aria-labelledby="tab-combinations" hidden={landing || tab !== 'combinations'}>
          <WheelStudio onShowCombos={showWheelCombos} onMakeCustom={makeCustom} builderPick={builderPick} activeQuery={filters.query} initiallyExpanded={startExpanded} />
          <div className="grid grid-cols-1 lg:grid-cols-[272px_1fr] gap-gutter-lg items-start">
            <Filters filters={filters} onChange={changeFilters} dead={dead} onClear={clearAll} />
            <section className="flex flex-col gap-gutter-md min-w-0" aria-label="Combinations">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <p
                      className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                      aria-live="polite"
                    >
                      Showing {filtered.length} of {combos.length} palettes
                    </p>
                    <Hint text={tabHints.combinations} label="About Combinations" />
                  </div>
                  {pills.length > 0 && (
                    <div className="flex flex-wrap items-center gap-gutter-xs" aria-label="Active filters">
                      {pills.map((pill) => (
                        <span
                          key={pill.key}
                          className="inline-flex items-center gap-gutter-xs pl-gutter-sm pr-gutter-xs py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                        >
                          {pill.label}
                          <button
                            type="button"
                            aria-label={`Remove ${pill.label}`}
                            className="inline-flex items-center justify-center w-5 h-5 rounded-full hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
                            onClick={pill.remove}
                          >
                            <Icon name="close" size={14} />
                          </button>
                        </span>
                      ))}
                      <button
                        type="button"
                        onClick={clearAll}
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
                      >
                        Clear all
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {filtered.length > 0 ? (
                <Grid
                  items={filtered}
                  selectedId={dialogId}
                  favourites={favourites}
                  onOpen={openCombo}
                  settleKey={settleKey}
                />
              ) : (
                <div className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex" aria-hidden="true">
                    <Icon name="palette" size={40} />
                  </span>
                  <div>
                    <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      No Wada palettes match all those filters
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                      Wada's 1933 book doesn't have every hue. {filters.query.trim() ? searchHint(filters.query) : 'Create a custom palette, or clear the filters.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => { setBuilderSeed(null); setBuilderPick(null); showTab('custom'); }}
                      className="inline-flex items-center gap-gutter-xs min-h-10 px-gutter-md py-gutter-sm rounded bg-light-secondary-container text-light-on-secondary-container border border-light-on-surface shadow-[2px_2px_0px_0px_#181C1E] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_#181C1E] active:translate-x-0 active:translate-y-0 active:shadow-none transition duration-state-change ease-state-change font-label text-label-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      <Icon name="autoAwesome" size={18} />
                      <span>Create custom palette</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearAll}
                      className="min-h-10 px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      Clear all filters
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        <div id="panel-colours" role="tabpanel" aria-labelledby="tab-colours" hidden={landing || tab !== 'colours'}>
          <ColourIndex selected={selectedColor} onChoose={chooseColor} />
        </div>
        <div id="panel-saved" role="tabpanel" aria-labelledby="tab-saved" hidden={landing || tab !== 'saved'}>
          <SavedDesk items={saved} selectedKey={selectedSaved} onSelect={setSelectedSaved} onRemove={removeSaved} />
        </div>
        <div id="panel-custom" role="tabpanel" aria-labelledby="tab-custom" hidden={landing || tab !== 'custom'}>
          <Builder
            seed={builderSeed}
            pick={builderPick}
            savedCount={saved.filter((item) => item.kind === 'custom').length}
            onSave={saveCustom}
            onOpenSaved={() => setTab('saved')}
          />
        </div>
      </main>

      {selectedCombo && (
        <DetailDialog
          combo={selectedCombo}
          mode={mode}
          onModeChange={setMode}
          onClose={() => setDialogId(null)}
          isSaved={favourites.includes(selectedCombo.id)}
          onToggleSave={toggleFavourite}
          onShare={() => void share()}
          onBuilderStub={lockInBuilder}
          origin={dialogOrigin.current}
          openSeq={dialogOpenSeq}
          onOpenPlate={openCombo}
        />
      )}

      <footer className="mt-gutter-xl flex flex-wrap justify-between gap-gutter-md px-gutter-md sm:px-page-margin py-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <p className="max-w-3xl">
          Data from <em>A Dictionary of Color Combinations</em> by Sanzo Wada. Screen colours are approximations of
          printed ink. Collection names describe the colours; they are not titles from the book.
        </p>
        <p aria-live="polite">{linkCopied ? 'Link copied' : ''}</p>
      </footer>
    </div>
  );
}
