import type { Combo } from '../lib/color';

const badgeLabel = (tier: string) =>
  tier === 'AAA' ? 'AAA' : tier === 'AA' ? 'AA' : tier === 'large' ? 'Large' : 'None';

export default function Grid({
  items,
  selectedId,
  favourites,
  onOpen,
}: {
  items: Combo[];
  selectedId: number | null;
  favourites: number[];
  onOpen: (id: number) => void;
}) {
  return (
    <div className="grid" role="list" aria-label="Colour combinations">
      {items.map((combo) => (
        <button
          key={combo.id}
          type="button"
          role="listitem"
          className={`card${selectedId === combo.id ? ' is-selected' : ''}`}
          onClick={() => onOpen(combo.id)}
          aria-label={`Combination ${combo.id}, ${combo.count} colours, best-pair contrast ${badgeLabel(combo.tier)}`}
        >
          <span className="swatches" aria-hidden="true">
            {combo.colors.map((color) => (
              <span key={color.name} style={{ backgroundColor: color.hex }} />
            ))}
          </span>
          <span className="card-meta">
            <span className="plate">#{String(combo.id).padStart(3, '0')}</span>
            <span className={`badge tier-${combo.tier}`}>{badgeLabel(combo.tier)}</span>
          </span>
          <span className="card-names">{combo.colors.map((color) => color.name).join(' · ')}</span>
          {favourites.includes(combo.id) && <span className="saved-mark">Saved</span>}
        </button>
      ))}
    </div>
  );
}
