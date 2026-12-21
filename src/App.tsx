import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import Builder, { type BuilderSeed } from './components/Builder';
import ColourIndex from './components/ColourIndex';
import DetailDialog from './components/DetailDialog';
import Filters from './components/Filters';
import Grid from './components/Grid';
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
import { loadSaved, SAVED_KEY, saveSaved, type SavedItem } from './lib/saved';
import { parseSearch } from './lib/search';

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'combinations', label: 'Combinations' },
  { id: 'colours', label: 'Colours' },
  { id: 'saved', label: 'Saved & Export' },
  { id: 'custom', label: 'Custom Builder' },
];

const tabClass = (active: boolean) =>
  `px-gutter-sm sm:px-gutter-md py-gutter-xs rounded-full font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high'
  }`;

const actionClass =
  'inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded font-label text-label-lg border border-light-on-surface dark:border-dark-outline shadow-[2px_2px_0px_0px_#181C1E] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_#181C1E] active:translate-x-0 active:translate-y-0 active:shadow-none transition-transform duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary';

const searchKindNames: Record<string, string> = {
  plate: 'a plate number',
  hex: 'part of a hex value',
  name: 'part of a colour name',
  ignored: 'a search shorter than two characters',
};

function searchHint(query: string) {
  const { kind } = parseSearch(query);
  return `We read that as ${searchKindNames[kind]}. Try a plate number like #014, a hex value, or a colour name.`;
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
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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
    const hash = buildHash({ tab, plate: dialogId, mode, theme: chrome });
    const current = window.location.hash.replace(/^#/, '');
    if (current !== hash.replace(/^#/, '')) {
      const base = `${window.location.pathname}${window.location.search}`;
      history.replaceState(null, '', `${base}${hash}`);
    }
  }, [tab, dialogId, mode, chrome]);

  useEffect(() => {
    const handle = () => {
      const next = parseHash(window.location.hash);
      setTab(next.tab);
      setDialogId(next.plate);
      setMode(next.mode);
      if (next.theme) setChrome(next.theme);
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

  const clearAll = () => setFilters({ ...emptyFilters });

  const pills: Array<{ key: string; label: string; remove: () => void }> = [
    ...filters.counts.map((n) => ({
      key: `count:${n}`,
      label: `${n} colours`,
      remove: () => setFilters((f) => ({ ...f, counts: toggleIn(f.counts, n) })),
    })),
    ...filters.tones.map((tone) => ({
      key: `tone:${tone}`,
      label: tone,
      remove: () => setFilters((f) => ({ ...f, tones: toggleTone(f.tones, tone) })),
    })),
    ...filters.tiers.map((tier) => ({
      key: `tier:${tier}`,
      label: tierLabels[tier],
      remove: () => setFilters((f) => ({ ...f, tiers: toggleIn(f.tiers, tier) })),
    })),
    ...filters.collections.map((index) => ({
      key: `collection:${index}`,
      label: collectionNames[index],
      remove: () => setFilters((f) => ({ ...f, collections: toggleIn(f.collections, index) })),
    })),
    ...(filters.savedOnly
      ? [{ key: 'saved', label: 'Saved only', remove: () => setFilters((f) => ({ ...f, savedOnly: false })) }]
      : []),
    ...(filters.query.trim()
      ? [{ key: 'query', label: `Search: ${filters.query.trim()}`, remove: () => setFilters((f) => ({ ...f, query: '' })) }]
      : []),
  ];

  const showTab = (next: Tab) => {
    setTab(next);
    setDialogId(null);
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
    activateTab(next);
  };

  const openCombo = (id: number) => {
    setTab('combinations');
    setDialogId(id);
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

  const exportTokens = () => {
    if (dialogId === null) return;
    const key = `plate:${dialogId}`;
    setSaved((current) =>
      current.some((entry) => entry.kind === 'plate' && entry.id === dialogId)
        ? current
        : [...current, { kind: 'plate', id: dialogId }],
    );
    setSelectedSaved(key);
    setTab('saved');
    setDialogId(null);
  };

  const lockInBuilder = () => {
    const combo = selectedCombo;
    if (combo) {
      setBuilderSeed({
        title: `Plate #${String(combo.id).padStart(3, '0')} remix`,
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

  const toggleTheme = () => {
    switchTheme(chrome === 'paper' ? 'ink' : 'paper', (next) => {
      setChrome(next);
      setMode(next === 'ink' ? 'dark' : 'light');
    });
  };

  return (
    <div className="app wada-desk-bg min-h-screen">
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-[1440px] mx-auto px-gutter-md sm:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md lg:gap-gutter-lg flex-wrap">
            <div className="flex items-center gap-gutter-sm">
              <div className="flex items-center -space-x-1" aria-hidden="true">
                <span className="w-4 h-5 rounded-sm border border-light-on-surface dark:border-dark-on-surface bg-light-primary inline-block -rotate-6" />
                <span className="w-4 h-5 rounded-sm border border-light-on-surface dark:border-dark-on-surface bg-light-secondary-container inline-block rotate-3" />
                <span className="w-4 h-5 rounded-sm border border-light-on-surface dark:border-dark-on-surface bg-light-tertiary inline-block rotate-12" />
              </div>
              <div className="flex items-center gap-gutter-sm">
                <h1 className="wada-brand-title font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">wada Lab</h1>
                <span className="hidden sm:inline-block font-mono text-mono-sm px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant -rotate-1">1933 · 348 plates</span>
              </div>
            </div>

            <div role="tablist" aria-label="Primary views" className="inline-flex flex-wrap items-center p-gutter-xs rounded-lg sm:rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-gutter-xs">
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
                  onClick={() => showTab(item.id)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={tabClass(tab === item.id)}
                >
                  <span className="font-label text-label-lg">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm flex-wrap w-full xl:w-auto">
            <form
              role="search"
              onSubmit={(event) => event.preventDefault()}
              className="relative flex items-center w-full sm:w-64 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-light-primary/20 transition-colors duration-state-change ease-state-change"
            >
              <input
                type="search"
                aria-label="Search hex, plate number, or colour name"
                placeholder="Search hex, #014, or name..."
                title="1 to 3 digits find a plate; an all-digit hex needs 4 or more digits; otherwise we search colour names."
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

            <button
              type="button"
              onClick={() => { setBuilderSeed(null); setBuilderPick(null); showTab('custom'); }}
              className={`${actionClass} bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface`}
            >
              <Icon name="addCircle" size={18} />
              <span>Create palette</span>
            </button>

            <button
              type="button"
              onClick={surprise}
              className={`${actionClass} bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary`}
            >
              <Icon name="shuffle" size={18} />
              <span>Surprise me</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch between Paper and Ink theme"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-sm min-h-10 rounded font-label text-label-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface dark:hover:border-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
            >
              <Icon name="contrast" size={18} />
              <span className="font-label text-label-lg">{chrome === 'paper' ? 'Paper' : 'Ink'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] w-full mx-auto px-gutter-md sm:px-page-margin py-gutter-lg">
        <div id="panel-combinations" role="tabpanel" aria-labelledby="tab-combinations" hidden={tab !== 'combinations'}>
          <WheelStudio onShowCombos={showWheelCombos} onMakeCustom={makeCustom} builderPick={builderPick} activeQuery={filters.query} />
          <div className="grid grid-cols-1 lg:grid-cols-[272px_1fr] gap-gutter-lg items-start">
            <Filters filters={filters} onChange={setFilters} dead={dead} onClear={clearAll} />
            <section className="flex flex-col gap-gutter-md min-w-0" aria-label="Combinations">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <p
                    className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                    aria-live="polite"
                  >
                    Showing {filtered.length} of {combos.length} combinations
                  </p>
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
                />
              ) : (
                <div className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex" aria-hidden="true">
                    <Icon name="palette" size={40} />
                  </span>
                  <div>
                    <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      No Wada plates match all those filters
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                      Wada's 1933 book doesn't have every hue. {filters.query.trim() ? searchHint(filters.query) : 'Build your own custom palette, or clear the filters.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => { setBuilderSeed(null); setBuilderPick(null); showTab('custom'); }}
                      className="inline-flex items-center gap-gutter-xs min-h-10 px-gutter-md py-gutter-sm rounded bg-light-secondary-container text-light-on-secondary-container border border-light-on-surface shadow-[2px_2px_0px_0px_#181C1E] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0px_0px_#181C1E] active:translate-x-0 active:translate-y-0 active:shadow-none transition-transform duration-state-change ease-state-change font-label text-label-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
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

        <div id="panel-colours" role="tabpanel" aria-labelledby="tab-colours" hidden={tab !== 'colours'}>
          <ColourIndex selected={selectedColor} onChoose={chooseColor} />
        </div>
        <div id="panel-saved" role="tabpanel" aria-labelledby="tab-saved" hidden={tab !== 'saved'}>
          <SavedDesk items={saved} selectedKey={selectedSaved} onSelect={setSelectedSaved} onRemove={removeSaved} />
        </div>
        <div id="panel-custom" role="tabpanel" aria-labelledby="tab-custom" hidden={tab !== 'custom'}>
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
          onExport={exportTokens}
          onBuilderStub={lockInBuilder}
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
