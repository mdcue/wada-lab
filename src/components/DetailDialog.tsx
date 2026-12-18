import { useEffect, useRef } from 'react';
import { ratioText, type Combo, type Mode } from '../lib/color';
import { Icon } from './Icon';
import PaletteStudio from './PaletteStudio';

const tierLabel = (value: string) => (value === 'large' ? 'Large' : value === 'none' ? 'None' : value);

const actionClass =
  'inline-flex items-center justify-center gap-gutter-xs min-h-10 px-gutter-sm py-gutter-xs rounded font-label text-label-sm border border-light-on-surface dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary';

export default function DetailDialog({
  combo,
  mode,
  onModeChange,
  onClose,
  isSaved,
  onToggleSave,
  onShare,
  onExport,
  onBuilderStub,
}: {
  combo: Combo;
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  onClose: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
  onShare: () => void;
  onExport: () => void;
  onBuilderStub: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (!node.open) node.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
      // Do not call close() here: its native close event would fire onClose,
      // and StrictMode's cleanup would immediately undo a fresh mount.
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close();
      }}
      aria-labelledby="studio-title"
      className="w-[min(1100px,calc(100vw-2rem))] max-h-[90vh] overflow-y-auto rounded-md border-2 border-light-on-surface dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg text-light-on-surface dark:text-dark-on-surface shadow-[6px_6px_0px_0px_#181C1E]"
    >
      <div className="sticky top-0 z-10 -mt-gutter-lg -mx-gutter-lg mb-gutter-lg px-gutter-lg py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <h2 className="font-headline text-headline-md">Plate #{String(combo.id).padStart(3, '0')}</h2>
          <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant">
            {tierLabel(combo.tier)} · {ratioText(combo.bestContrast)}:1
          </span>
        </div>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label="Close plate"
          className="inline-flex items-center justify-center min-h-10 w-10 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          <Icon name="close" size={20} />
        </button>
      </div>

      <PaletteStudio
        combo={combo}
        colors={combo.colors}
        title={`Plate #${String(combo.id).padStart(3, '0')}`}
        subtitle="Values come from colors.json. Roles, previews and exports follow the swaps you make."
        mode={mode}
        onModeChange={onModeChange}
        showBands
        showVision
        actions={
          <>
            <button type="button" className={actionClass} aria-pressed={isSaved} onClick={onToggleSave}>
              <Icon name={isSaved ? 'bookmarkFill' : 'bookmarkAdd'} size={18} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button type="button" className={actionClass} onClick={onShare}>Copy share link</button>
            <button type="button" className={actionClass} onClick={onExport}>Export tokens</button>
            <button type="button" className={actionClass} onClick={onBuilderStub}>Lock &amp; tweak in Builder</button>
          </>
        }
      />
    </dialog>
  );
}
