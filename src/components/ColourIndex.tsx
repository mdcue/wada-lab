import { useState } from 'react';
import { collectionNames, colorsByCollection, combosByColor } from '../lib/data';

export default function ColourIndex({ onOpen }: { onOpen: (id: number) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const selectedCombos = selected ? (combosByColor.get(selected) ?? []) : [];

  return (
    <div className="colour-index">
      <div className="section-head">
        <h2>Colours index</h2>
        <p>All 159 colours, grouped by the six swatch collections in the source data. Choose one to see where it appears.</p>
      </div>
      {collectionNames.map((name, index) => (
        <section key={name} className="collection">
          <h3>{name}</h3>
          <div className="colour-chips">
            {(colorsByCollection.get(index) ?? []).map((color) => (
              <button
                key={color.name}
                type="button"
                className={`colour-chip${selected === color.name ? ' is-selected' : ''}`}
                onClick={() => setSelected(color.name)}
                aria-pressed={selected === color.name}
              >
                <span className="colour-chip-swatch" style={{ backgroundColor: color.hex }} aria-hidden="true" />
                <span className="colour-chip-name">{color.name}</span>
                <code>{color.hex}</code>
              </button>
            ))}
          </div>
        </section>
      ))}
      {selected && (
        <section className="colour-combos">
          <h3>{selected} · {selectedCombos.length} combinations</h3>
          <div className="combo-links">
            {selectedCombos.map((combo) => (
              <button key={combo.id} type="button" className="combo-link" onClick={() => onOpen(combo.id)}>
                <span className="swatches" aria-hidden="true">
                  {combo.colors.map((color) => <span key={color.name} style={{ backgroundColor: color.hex }} />)}
                </span>
                #{String(combo.id).padStart(3, '0')}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
