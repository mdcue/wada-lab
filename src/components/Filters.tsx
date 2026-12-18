import { collectionNames, tierOrder, type FilterState } from '../lib/data';

const toggleNumber = (values: number[], value: number) =>
  values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
const toggleText = (values: string[], value: string) =>
  values.includes(value) ? values.filter((v) => v !== value) : [...values, value];

const tiers = [
  { value: 'AAA', label: 'AAA · 7:1+' },
  { value: 'AA', label: 'AA · 4.5:1+' },
  { value: 'large', label: 'Large · 3:1+' },
  { value: 'none', label: 'None · under 3' },
];

export default function Filters({
  filters,
  onChange,
  shown,
  total,
}: {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  shown: number;
  total: number;
}) {
  return (
    <aside className="filters" aria-label="Filters">
      <div className="filter-group">
        <h2>Colours</h2>
        <div className="chips">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              className={`chip${filters.counts.includes(n) ? ' is-on' : ''}`}
              aria-pressed={filters.counts.includes(n)}
              onClick={() => onChange({ ...filters, counts: toggleNumber(filters.counts, n) })}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h2>Tone</h2>
        <div className="chips">
          {['warm', 'cool', 'light', 'dark', 'vivid', 'muted'].map((t) => (
            <button
              key={t}
              type="button"
              className={`chip${filters.tones.includes(t) ? ' is-on' : ''}`}
              aria-pressed={filters.tones.includes(t)}
              onClick={() => onChange({ ...filters, tones: toggleText(filters.tones, t) })}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h2>Best-pair contrast</h2>
        <div className="chips">
          {tierOrder.map((t) => (
            <button
              key={t}
              type="button"
              className={`chip${filters.tiers.includes(t) ? ' is-on' : ''}`}
              aria-pressed={filters.tiers.includes(t)}
              onClick={() => onChange({ ...filters, tiers: toggleText(filters.tiers, t) })}
            >
              {tiers.find((x) => x.value === t)?.label}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h2>Collections</h2>
        <div className="chips">
          {collectionNames.map((name, index) => (
            <button
              key={name}
              type="button"
              className={`chip${filters.collections.includes(index) ? ' is-on' : ''}`}
              aria-pressed={filters.collections.includes(index)}
              onClick={() => onChange({ ...filters, collections: toggleNumber(filters.collections, index) })}
            >
              {name}
            </button>
          ))}
        </div>
        <p className="filter-note">Names describe the colours; they are not titles from the book.</p>
      </div>

      <div className="filter-group">
        <button
          type="button"
          className={`chip${filters.savedOnly ? ' is-on' : ''}`}
          aria-pressed={filters.savedOnly}
          onClick={() => onChange({ ...filters, savedOnly: !filters.savedOnly })}
        >
          Saved only
        </button>
      </div>

      {(filters.counts.length > 0 ||
        filters.tones.length > 0 ||
        filters.tiers.length > 0 ||
        filters.collections.length > 0 ||
        filters.query !== '' ||
        filters.savedOnly) && (
        <button
          type="button"
          className="clear-filters"
          onClick={() => onChange({
            counts: [],
            tones: [],
            tiers: [],
            collections: [],
            query: filters.query,
            savedOnly: false,
          })}
        >
          Clear filters
        </button>
      )}

      <p className="result-count" aria-live="polite">
        Showing {shown} of {total}
      </p>
    </aside>
  );
}
