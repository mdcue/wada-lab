import { useEffect, useMemo, useState } from 'react';
import ColourIndex from './components/ColourIndex';
import Detail from './components/Detail';
import Filters from './components/Filters';
import Grid from './components/Grid';
import type { Mode } from './lib/color';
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
import { filterCombos, toggleIn, toggleTone } from './lib/filter';

type View = 'grid' | 'detail' | 'colours';
type Chrome = 'paper' | 'ink';

function readLocation(): { view: View; id: number | null; mode: Mode } {
  const hash = window.location.hash.replace(/^#/, '');
  const params = new URLSearchParams(hash);
  const id = Number(params.get('combo'));
  if (Number.isInteger(id) && id >= 1 && id <= 348) {
    return { view: 'detail', id, mode: params.get('mode') === 'dark' ? 'dark' : 'light' };
  }
  if (hash === 'colours') return { view: 'colours', id: null, mode: 'light' };
  return { view: 'grid', id: null, mode: 'light' };
}

export default function App() {
  const initial = readLocation();
  const [view, setView] = useState<View>(initial.view);
  const [selectedId, setSelectedId] = useState<number | null>(initial.id);
  const [mode, setMode] = useState<Mode>(initial.mode);
  const [chrome, setChrome] = useState<Chrome>('paper');
  const [filters, setFilters] = useState<FilterState>(emptyFilters);
  const [favourites, setFavourites] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('wada-lab:favourites') ?? '[]');
    } catch {
      return [];
    }
  });
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    localStorage.setItem('wada-lab:favourites', JSON.stringify(favourites));
  }, [favourites]);

  useEffect(() => {
    const hash = view === 'detail' && selectedId
      ? `#combo=${selectedId}&mode=${mode}`
      : view === 'colours'
        ? '#colours'
        : '';
    const current = window.location.hash.replace(/^#/, '');
    if (current !== hash.replace(/^#/, '')) {
      const base = `${window.location.pathname}${window.location.search}`;
      history.replaceState(null, '', hash ? `${base}${hash}` : base);
    }
  }, [view, selectedId, mode]);

  useEffect(() => {
    const handle = () => {
      const next = readLocation();
      setView(next.view);
      setSelectedId(next.id);
      setMode(next.mode);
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

  const openCombo = (id: number) => {
    setSelectedId(id);
    setView('detail');
  };

  const backToGrid = () => {
    setView('grid');
    setSelectedId(null);
  };

  const surprise = () => {
    const pool = filtered.length ? filtered : combos;
    openCombo(pool[Math.floor(Math.random() * pool.length)].id);
  };

  const share = async () => {
    if (!selectedId) return;
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}#combo=${selectedId}&mode=${mode}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
    } catch {
      setLinkCopied(false);
    }
  };

  const toggleFavourite = () => {
    if (selectedId === null) return;
    setFavourites((current) =>
      current.includes(selectedId) ? current.filter((id) => id !== selectedId) : [...current, selectedId],
    );
  };

  const selectedCombo = selectedId !== null ? comboById.get(selectedId) : undefined;

  return (
    <div className="app" data-chrome={chrome}>
      <header className="topbar">
        <button type="button" className="brand" onClick={backToGrid}>Wada Lab</button>
        <nav className="view-nav" aria-label="Views">
          <button type="button" aria-pressed={view === 'grid'} onClick={backToGrid}>Combinations</button>
          <button type="button" aria-pressed={view === 'colours'} onClick={() => setView('colours')}>Colours</button>
        </nav>
        <div className="search-wrap">
          <label className="sr-only" htmlFor="search">Search by hex value or combination number</label>
          <input
            id="search"
            type="search"
            placeholder="Search hex or number"
            value={filters.query}
            onChange={(e) => {
              setFilters({ ...filters, query: e.target.value });
              if (view !== 'grid') backToGrid();
            }}
          />
        </div>
        <button
          type="button"
          className="copy"
          onClick={() => setChrome(chrome === 'paper' ? 'ink' : 'paper')}
          aria-label={`Switch to ${chrome === 'paper' ? 'ink' : 'paper'} theme`}
        >
          {chrome === 'paper' ? 'Ink' : 'Paper'}
        </button>
      </header>

      <main className="main">
        {view === 'detail' && selectedCombo ? (
          <Detail
            combo={selectedCombo}
            mode={mode}
            onModeChange={setMode}
            onBack={backToGrid}
            isSaved={selectedId !== null && favourites.includes(selectedId)}
            onToggleSave={toggleFavourite}
            onShare={share}
            onSurprise={surprise}
          />
        ) : view === 'colours' ? (
          <ColourIndex onOpen={openCombo} />
        ) : (
          <div className="grid-layout">
            <Filters filters={filters} onChange={setFilters} dead={dead} />
            <section className="grid-area" aria-label="Combinations">
              <div className="active-filters">
                <p className="result-count" aria-live="polite">
                  Showing {filtered.length} of {combos.length}
                </p>
                {pills.length > 0 && (
                  <div className="pills" aria-label="Active filters">
                    {pills.map((pill) => (
                      <button
                        key={pill.key}
                        type="button"
                        className="pill"
                        onClick={pill.remove}
                        aria-label={`Remove filter ${pill.label}`}
                      >
                        {pill.label} <span aria-hidden="true">×</span>
                      </button>
                    ))}
                    <button type="button" className="clear-all" onClick={clearAll}>Clear all</button>
                  </div>
                )}
              </div>
              {filtered.length > 0 ? (
                <Grid
                  items={filtered}
                  selectedId={selectedId}
                  favourites={favourites}
                  onOpen={openCombo}
                />
              ) : (
                <div className="empty">
                  <p>No combinations match these filters. Try removing one, or start fresh.</p>
                  <button type="button" onClick={clearAll}>Clear filters</button>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>
          Data from <em>A Dictionary of Color Combinations</em> by Sanzo Wada. Screen colours are approximations of
          printed ink. Collection names describe the colours; they are not titles from the book.
        </p>
        <p aria-live="polite">{linkCopied ? 'Link copied' : ''}</p>
      </footer>
    </div>
  );
}
