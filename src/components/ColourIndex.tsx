import { collectionNames, colorsByCollection, combosByColor } from '../lib/data';
import { Hint } from './Hint';

export default function ColourIndex({
  selected,
  onChoose,
}: {
  selected: string | null;
  onChoose: (name: string) => void;
}) {
  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <div className="flex items-center gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">All 159 Sanzo Wada colours</h2>
          <Hint text="Browse all 159 Sanzo Wada inks by collection. Pick one to filter the palettes that use it." label="About Colours" />
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
          Grouped by swatch collection. Click any colour to see its palettes in the Combinations tab.
        </p>
      </div>
      {collectionNames.map((name, index) => (
        <section key={name} aria-label={name} className="flex flex-col gap-gutter-sm">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            {name} <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">({(colorsByCollection.get(index) ?? []).length})</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-gutter-sm">
            {(colorsByCollection.get(index) ?? []).map((color) => {
              const plates = combosByColor.get(color.name)?.length ?? 0;
              const active = selected === color.name;
              return (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => onChoose(color.name)}
                  aria-pressed={active}
                  className={`flex flex-col gap-gutter-xs min-h-10 rounded border p-gutter-sm text-left transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary ${
                    active
                      ? 'border-2 border-light-on-surface dark:border-dark-outline bg-light-secondary-container text-light-on-secondary-container shadow-[2px_2px_0px_0px_#181C1E]'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-on-surface dark:hover:border-dark-outline'
                  }`}
                >
                  <span className="w-full h-10 rounded-sm border border-light-outline dark:border-dark-outline" style={{ backgroundColor: color.hex }} aria-hidden="true" />
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface leading-tight">{color.name}</span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {color.hex} · {plates} {plates === 1 ? 'palette' : 'palettes'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
