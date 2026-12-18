import { collectionNames, tierLabels, tierOrder, toneLabels, type FilterState } from '../lib/data';
import { toggleIn, toggleTone } from '../lib/filter';

function Chip({
  active,
  disabled,
  label,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`chip${active ? ' is-on' : ''}${disabled ? ' is-dead' : ''}`}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export default function Filters({
  filters,
  onChange,
  dead,
}: {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  dead: Set<string>;
}) {
  const disabled = (key: string, active: boolean) => !active && dead.has(key);

  return (
    <aside className="filters" aria-label="Filters">
      <div className="filter-group">
        <h2>Colours</h2>
        <div className="chips">
          {[2, 3, 4].map((n) => {
            const active = filters.counts.includes(n);
            return (
              <Chip
                key={n}
                active={active}
                disabled={disabled(`count:${n}`, active)}
                label={String(n)}
                onClick={() => onChange({ ...filters, counts: toggleIn(filters.counts, n) })}
              />
            );
          })}
        </div>
      </div>

      <div className="filter-group">
        <h2>Tone</h2>
        <div className="chips">
          {Object.keys(toneLabels).map((tone) => {
            const active = filters.tones.includes(tone);
            return (
              <Chip
                key={tone}
                active={active}
                disabled={disabled(`tone:${tone}`, active)}
                label={tone}
                onClick={() => onChange({ ...filters, tones: toggleTone(filters.tones, tone) })}
              />
            );
          })}
        </div>
      </div>

      <div className="filter-group">
        <h2>Best-pair contrast</h2>
        <div className="chips">
          {tierOrder.map((tier) => {
            const active = filters.tiers.includes(tier);
            return (
              <Chip
                key={tier}
                active={active}
                disabled={disabled(`tier:${tier}`, active)}
                label={tierLabels[tier]}
                onClick={() => onChange({ ...filters, tiers: toggleIn(filters.tiers, tier) })}
              />
            );
          })}
        </div>
      </div>

      <div className="filter-group">
        <h2>Collections</h2>
        <div className="chips">
          {collectionNames.map((name, index) => {
            const active = filters.collections.includes(index);
            return (
              <Chip
                key={name}
                active={active}
                disabled={disabled(`collection:${index}`, active)}
                label={name}
                onClick={() => onChange({ ...filters, collections: toggleIn(filters.collections, index) })}
              />
            );
          })}
        </div>
        <p className="filter-note">Names describe the colours; they are not titles from the book.</p>
      </div>

      <div className="filter-group">
        <Chip
          active={filters.savedOnly}
          disabled={disabled('saved', filters.savedOnly)}
          label="Saved only"
          onClick={() => onChange({ ...filters, savedOnly: !filters.savedOnly })}
        />
      </div>
    </aside>
  );
}
