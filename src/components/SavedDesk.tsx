import { useMemo, useState } from 'react';
import { contrast, formatRatio, tier, type Mode } from '../lib/color';
import { comboById } from '../lib/data';
import type { SavedItem } from '../lib/saved';
import { asWadaColors, type PaletteSection } from './PaletteStudio';
import { Icon } from './Icon';
import { tierLabel } from './tier';
import PaletteStudio from './PaletteStudio';
import { Hint } from './Hint';

type Filter = 'all' | 'plate' | 'custom';

export const savedKey = (item: SavedItem) => (item.kind === 'plate' ? `plate:${item.id}` : item.id);

const segmentClass = (active: boolean) =>
  `min-h-10 px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
    active
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
  }`;

export default function SavedDesk({
  items,
  selectedKey,
  onSelect,
  onRemove,
}: {
  items: SavedItem[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
  onRemove: (key: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [mode, setMode] = useState<Mode>('light');
  const [section, setSection] = useState<PaletteSection>('colours');

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((item) => item.kind === filter)),
    [filter, items],
  );
  const plateCount = items.filter((item) => item.kind === 'plate').length;
  const customCount = items.length - plateCount;
  const selected = items.find((item) => savedKey(item) === selectedKey) ?? visible[0];

  const detail = useMemo(() => {
    if (!selected) return null;
    const combo = selected.kind === 'plate' ? comboById.get(selected.id) : undefined;
    const colors = asWadaColors(combo?.colors ?? (selected.kind === 'custom' ? selected.colors : []));
    const ratios = colors.flatMap((a, index) => colors.slice(index + 1).map((b) => contrast(a.hex, b.hex)));
    const best = ratios.length ? Math.max(...ratios) : 0;
    return {
      title: combo ? `Palette #${String(combo.id).padStart(3, '0')}` : (selected.kind === 'custom' ? selected.title : 'Saved palette'),
      subtitle: combo ? `${combo.colors.map((color) => color.name).join(' · ')} · ${colors.length} colours` : `${colors.length} colours`,
      kind: selected.kind === 'plate' ? '1933 palette' : 'Custom mix',
      rating: tier(best),
      ratio: best,
      colors,
    };
  }, [selected]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Saved &amp; Export desk
            </h2>
            <Hint text="Keep your favourite palettes and custom mixes here. Select one to review its roles, previews and export code." label="About Saved & Export" />
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
            Saved palettes and custom mixes, with export tokens below.
          </p>
        </div>
        <div role="group" aria-label="Filter saved palettes" className="flex flex-wrap gap-gutter-xs">
          <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')} className={segmentClass(filter === 'all')}>All ({items.length})</button>
          <button type="button" aria-pressed={filter === 'plate'} onClick={() => setFilter('plate')} className={segmentClass(filter === 'plate')}>1933 palettes ({plateCount})</button>
          <button type="button" aria-pressed={filter === 'custom'} onClick={() => setFilter('custom')} className={segmentClass(filter === 'custom')}>Custom mixes ({customCount})</button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
          <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Nothing saved yet</p>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
            Save a palette from the Combinations tab and it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] gap-gutter-lg items-start">
          <ul className="flex flex-col gap-gutter-sm" aria-label="Saved palettes">
            {visible.map((item) => {
              const key = savedKey(item);
              const combo = item.kind === 'plate' ? comboById.get(item.id) : undefined;
              const colors = combo?.colors ?? (item.kind === 'custom' ? item.colors : []);
              const title = combo ? `Palette #${String(combo.id).padStart(3, '0')}` : (item.kind === 'custom' ? item.title : 'Saved palette');
              return (
                <li key={key}>
                  <div className={`flex flex-wrap items-center gap-gutter-sm rounded border p-gutter-sm ${selected && savedKey(selected) === key ? 'border-2 border-light-on-surface dark:border-dark-outline bg-light-surface-container-low dark:bg-dark-surface-container' : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low'}`}>
                    <button
                      type="button"
                      aria-pressed={selected ? savedKey(selected) === key : false}
                      onClick={() => onSelect(key)}
                      className="flex flex-1 items-center gap-gutter-sm text-left min-h-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
                    >
                      <span className="flex h-10 min-w-16 rounded-sm overflow-hidden border border-light-outline dark:border-dark-outline" aria-hidden="true">
                        {colors.map((color, index) => <span key={index} className="flex-1" style={{ backgroundColor: color.hex }} />)}
                      </span>
                      <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">{title}</span>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{item.kind === 'plate' ? '1933 palette' : 'Custom mix'}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${title}`}
                      onClick={() => onRemove(key)}
                      className="inline-flex items-center justify-center min-h-10 min-w-10 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
                    >
                      <Icon name="close" size={18} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {detail && selected && (
            <aside className="lg:sticky lg:top-24 rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-2 border-light-on-surface dark:border-dark-outline p-gutter-lg shadow-[3px_3px_0px_0px_#181C1E]">
              <div className="flex flex-wrap items-center gap-gutter-sm mb-gutter-sm">
                <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant">{detail.kind}</span>
                <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant">{tierLabel(detail.rating)}</span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{formatRatio(detail.ratio)}</span>
              </div>
              <PaletteStudio
                colors={detail.colors}
                title={detail.title}
                subtitle={detail.subtitle}
                mode={mode}
                onModeChange={setMode}
                section={section}
                onSectionChange={setSection}
                actions={
                  <button type="button" onClick={() => onRemove(savedKey(selected))} className="inline-flex items-center gap-gutter-xs min-h-10 px-gutter-sm rounded font-label text-label-sm border border-light-on-surface dark:border-dark-outline hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary">
                    <Icon name="close" size={18} />
                    <span>Remove</span>
                  </button>
                }
              />
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
