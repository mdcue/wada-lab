import { useState } from 'react';
import type { Combo } from '../lib/color';
import { Icon } from './Icon';

const tierLabel = (tier: string) => (tier === 'large' ? 'Large' : tier === 'none' ? 'None' : tier);

// Tier is decided on the unrounded ratio; display is truncated, never rounded (section 4.2).
const ratioText = (ratio: number) => (Math.floor(ratio * 10) / 10).toFixed(1);

const tierClass = (tier: string) =>
  tier === 'AAA' || tier === 'AA'
    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
    : tier === 'large'
      ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-on-surface dark:border-dark-outline'
      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-dashed border-light-outline dark:border-dark-outline-variant';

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
  const [copied, setCopied] = useState('');

  const copy = async (hex: string, name: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(`Copied ${hex} · ${name}`);
    } catch {
      setCopied('');
    }
  };

  return (
    <>
      <p role="status" aria-live="polite" className="sr-only">{copied}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch" role="list" aria-label="Colour combinations">
        {items.map((combo) => (
        <article
          key={combo.id}
          role="listitem"
          onClick={() => onOpen(combo.id)}
          className={`group wada-card-flair flex flex-col justify-between rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md hover:border-light-on-surface dark:hover:border-dark-on-surface hover:-translate-y-1 odd:hover:-rotate-1 even:hover:rotate-1 hover:shadow-[4px_4px_0px_0px_#181C1E] dark:hover:shadow-[4px_4px_0px_0px_#0B0F10] cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-light-primary dark:focus-within:outline-dark-primary${
            selectedId === combo.id ? ' border-light-on-surface dark:border-dark-on-surface' : ''
          }`}
        >
          <div>
            <div className="h-24 w-full rounded-sm overflow-hidden flex border border-light-outline-variant dark:border-dark-outline-variant mb-gutter-md">
              {combo.colors.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  className="wada-swatch-tile flex-1 h-full cursor-copy focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-on-surface dark:focus-visible:outline-dark-on-surface"
                  style={{ backgroundColor: color.hex }}
                  title={`Copy ${color.name} (${color.hex})`}
                  aria-label={`Copy ${color.name} ${color.hex}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    void copy(color.hex, color.name);
                  }}
                />
              ))}
            </div>
            <header className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
              <div className="flex items-center gap-gutter-xs min-w-0">
                <span className="font-mono text-mono-md px-1.5 py-0.5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface tabular-nums truncate">
                  #{String(combo.id).padStart(3, '0')}
                </span>
                {favourites.includes(combo.id) && (
                  <span aria-label="Saved" title="Saved" className="text-light-secondary dark:text-dark-secondary inline-flex">
                    <Icon name="bookmarkFill" size={16} />
                  </span>
                )}
              </div>
              <span className={`font-label text-label-sm px-gutter-sm py-0.5 rounded-full border shrink-0 ${tierClass(combo.tier)}`}>
                {tierLabel(combo.tier)} · {ratioText(combo.bestContrast)}:1
              </span>
            </header>
          </div>
          <div className="flex items-end justify-between gap-gutter-sm">
            <p className="font-body text-body-sm text-balance text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {combo.colors.map((color) => color.name).join(' · ')}
            </p>
            <button
              type="button"
              className="inline-flex items-center gap-gutter-xs min-h-10 shrink-0 px-gutter-sm py-gutter-xs rounded font-label text-label-sm bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
              onClick={(event) => {
                event.stopPropagation();
                onOpen(combo.id);
              }}
            >
              <span>Open plate</span>
              <Icon name="arrowForward" size={16} />
            </button>
          </div>
        </article>
        ))}
      </div>
    </>
  );
}
