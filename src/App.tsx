import { useEffect, useMemo, useState } from 'react';
import ColourIndex from './components/ColourIndex';
import Detail from './components/Detail';
import Filters from './components/Filters';
import Grid from './components/Grid';
import type { Mode } from './lib/color';
import { combos, comboById, comboTags, emptyFilters, type FilterState } from './lib/data';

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

  const filtered = useMemo(() => combos.filter((combo) => {
    const tags = comboTags.get(combo.id)!;
    const matchesTone = (tone: string) =>
      tone === 'warm' ? tags.warm
        : tone === 'cool' ? !tags.warm
          : tone === 'light' ? tags.light
            : tone === 'dark' ? !tags.light
              : tone === 'vivid' ? tags.vivid
                : !tags.vivid;

    if (filters.counts.length && !filters.counts.includes(combo.count)) return false;
    if (filters.tones.length && !filters.tones.some(matchesTone)) return false;
    if (filters.tiers.length && !filters.tiers.includes(combo.tier)) return false;
    if (filters.collections.length && !combo.collections.some((c) => filters.collections.includes(c))) return false;
    if (filters.savedOnly && !favourites.includes(combo.id)) return false;
    if (filters.query.trim()) {
      const q = filters.query.trim().replace(/^#/, '').toLowerCase();
      if (!combo.colors.some((c) => c.hex.slice(1).toLowerCase().includes(q)) && !String(combo.id).includes(q)) {
        return false;
      }
    }
    return true;
  }), [filters, favourites]);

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
            <Filters
              filters={filters}
              onChange={setFilters}
              shown={filtered.length}
              total={combos.length}
            />
            <section className="grid-area" aria-label="Combinations">
              {filtered.length > 0 ? (
                <Grid
                  items={filtered}
                  selectedId={selectedId}
                  favourites={favourites}
                  onOpen={openCombo}
                />
              ) : (
                <p className="empty">No combinations match. Clear a filter to see them all.</p>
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
