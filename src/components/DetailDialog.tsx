import { useEffect, useLayoutEffect, useRef } from 'react';
import { ratioText, type Combo, type Mode } from '../lib/color';
import { motionDuration, motionEasing, prefersReducedMotion, type MotionOrigin } from '../lib/motion';
import { Icon } from './Icon';
import PaletteStudio from './PaletteStudio';
import { useFloatingDialog } from './useFloatingDialog';

const tierLabel = (value: string) => (value === 'large' ? 'Large' : value === 'none' ? 'None' : value);

const actionClass =
  'inline-flex items-center justify-center gap-gutter-xs min-h-10 px-gutter-sm py-gutter-xs rounded font-label text-label-sm border border-light-on-surface dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary';

const clearInline = (node: HTMLDialogElement) => {
  node.style.transform = '';
  node.style.clipPath = '';
};

const cardRectFor = (id: number): DOMRect | null => {
  const card = document.querySelector<HTMLElement>(`article[data-combo-id="${id}"]`);
  return card ? card.getBoundingClientRect() : null;
};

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
  origin,
  openSeq,
  onOpenPlate,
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
  origin?: MotionOrigin | null;
  openSeq: number;
  onOpenPlate: (id: number, origin: MotionOrigin) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const openAnimation = useRef<Animation | null>(null);
  const closeAnimation = useRef<Animation | null>(null);
  const closing = useRef(false);
  const originRef = useRef(origin);
  const onOpenPlateRef = useRef(onOpenPlate);
  originRef.current = origin;
  onOpenPlateRef.current = onOpenPlate;

  const requestClose = () => {
    const node = dialog.current;
    if (!node || !node.open || closing.current) return;
    const computed = getComputedStyle(node);
    const fromOpacity = computed.opacity;
    const fromTransform =
      computed.transform === 'none' ? 'translate(0px, 0px) scale(1)' : computed.transform;

    const runningOpen = openAnimation.current;
    openAnimation.current = null;
    runningOpen?.cancel();
    clearInline(node);

    const base = node.getBoundingClientRect();
    const reduced = prefersReducedMotion();
    const duration = motionDuration(
      reduced ? '--motion-duration-reduced-fade' : '--motion-duration-dialog-close',
      reduced ? 180 : 250,
    );
    const easing = reduced
      ? motionEasing('--ease-hover', 'ease')
      : motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)');

    let keyframes: Keyframe[];
    if (reduced) {
      keyframes = [{ opacity: fromOpacity }, { opacity: 0 }];
    } else {
      // Only fly back to a card when this plate was opened from the grid. A deep link has no
      // visible card behind it, so it closes from the centre instead of flying off-screen.
      const origin = originRef.current;
      const card = origin ? (cardRectFor(combo.id) ?? origin) : null;
      let target = 'translate(0px, 0px) scale(0.96)';
      if (card && base.width > 0 && base.height > 0) {
        const scale = Math.max(0.35, Math.min(1, Math.min(card.width / base.width, card.height / base.height)));
        const dx = card.x + card.width / 2 - (base.left + base.width / 2);
        const dy = card.y + card.height / 2 - (base.top + base.height / 2);
        target = `translate(${dx}px, ${dy}px) scale(${scale})`;
      }
      keyframes = [
        { opacity: fromOpacity, transform: fromTransform },
        { opacity: 0, transform: target },
      ];
    }

    closing.current = true;
    node.classList.add('wada-dialog-closing');
    const animation = node.animate(keyframes, { duration, easing, fill: 'none' });
    closeAnimation.current = animation;
    animation.addEventListener('finish', () => {
      if (closeAnimation.current !== animation) return;
      closeAnimation.current = null;
      closing.current = false;
      node.classList.remove('wada-dialog-closing');
      clearInline(node);
      if (node.open) node.close();
      // If another plate replaced this one mid-close, native close restores focus to the first
      // opener instead. Put focus on the card for the plate that actually just closed.
      if (originRef.current) {
        const article = document.querySelector<HTMLElement>(`article[data-combo-id="${combo.id}"]`);
        const opener = article
          ? [...article.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
              button.textContent?.includes('Open plate'),
            )
          : null;
        opener?.focus({ preventScroll: true });
      }
    });
  };

  const {
    onHandlePointerDown,
    onHandlePointerMove,
    onHandlePointerUp,
    onDialogPointerDown,
    onDialogClick,
    centerDialog,
  } = useFloatingDialog(dialog, requestClose);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
      // Do not call close() here: its native close event would fire onClose,
      // and StrictMode's cleanup would immediately undo a fresh mount.
    };
  }, []);

  // A modal dialog makes the page behind it inert. While the plate animates closed, a click on a
  // visible card (with the dialog letting pointer events pass) opens that plate instead.
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!closing.current) return;
      const target = event.target as Element | null;
      if (target?.closest?.('dialog')) return;
      const cards = document.querySelectorAll<HTMLElement>('article[data-combo-id]');
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom
        ) {
          const id = Number(card.dataset.comboId);
          if (Number.isFinite(id)) {
            event.preventDefault();
            event.stopPropagation();
            onOpenPlateRef.current(id, { x: rect.left, y: rect.top, width: rect.width, height: rect.height });
          }
          break;
        }
      }
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  useEffect(
    () => () => {
      const runningOpen = openAnimation.current;
      openAnimation.current = null;
      runningOpen?.cancel();
      const runningClose = closeAnimation.current;
      closeAnimation.current = null;
      runningClose?.cancel();
      closing.current = false;
      const node = dialog.current;
      if (node) {
        node.classList.remove('wada-dialog-closing');
        clearInline(node);
      }
    },
    [],
  );

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const runningClose = closeAnimation.current;
    closeAnimation.current = null;
    runningClose?.cancel();
    closing.current = false;
    node.classList.remove('wada-dialog-closing');
    const runningOpen = openAnimation.current;
    openAnimation.current = null;
    runningOpen?.cancel();
    clearInline(node);
    centerDialog();
    // When another plate replaces a closing one the dialog is already open, so showModal does not
    // move focus into it. Focus the close button explicitly on every new plate.
    node.querySelector<HTMLButtonElement>('button[aria-label="Close plate"]')?.focus({ preventScroll: true });

    const reduced = prefersReducedMotion();
    const duration = motionDuration(
      reduced ? '--motion-duration-reduced-fade' : '--motion-duration-dialog-open',
      reduced ? 180 : 340,
    );
    const easing = motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)');
    let keyframes: Keyframe[];
    if (reduced) {
      keyframes = [{ opacity: 0 }, { opacity: 1 }];
    } else {
      const card = originRef.current;
      const base = node.getBoundingClientRect();
      if (card && base.width > 0 && base.height > 0) {
        const scale = Math.max(0.35, Math.min(1, Math.min(card.width / base.width, card.height / base.height)));
        const dx = card.x + card.width / 2 - (base.left + base.width / 2);
        const dy = card.y + card.height / 2 - (base.top + base.height / 2);
        keyframes = [
          { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
          { opacity: 1, transform: 'translate(0px, 0px) scale(1)' },
        ];
      } else {
        keyframes = [
          { opacity: 0, transform: 'translate(0px, 0px) scale(0.96)' },
          { opacity: 1, transform: 'translate(0px, 0px) scale(1)' },
        ];
      }
    }

    const animation = node.animate(keyframes, { duration, easing, fill: 'none' });
    openAnimation.current = animation;
    const clear = () => {
      if (openAnimation.current === animation) openAnimation.current = null;
    };
    animation.addEventListener('finish', clear);
    animation.addEventListener('cancel', clear);
    return () => {
      if (openAnimation.current === animation) {
        openAnimation.current = null;
        animation.cancel();
      }
    };
  }, [combo.id, openSeq, centerDialog]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onPointerDown={onDialogPointerDown}
      onClick={onDialogClick}
      aria-labelledby="plate-dialog-title"
      className="fixed w-[min(1100px,calc(100vw-1rem))] min-w-[min(380px,calc(100vw-1rem))] h-[min(86vh,820px)] min-h-60 max-w-[calc(100vw-0.5rem)] max-h-[calc(100vh-0.5rem)] overflow-auto resize backdrop:bg-black/45 rounded-md border-2 border-light-on-surface dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-0 text-light-on-surface dark:text-dark-on-surface shadow-[6px_6px_0px_0px_#181C1E]"
    >
      <div
        data-plate-handle
        onPointerDown={onHandlePointerDown}
        onPointerMove={onHandlePointerMove}
        onPointerUp={onHandlePointerUp}
        onPointerCancel={onHandlePointerUp}
        title="Drag this bar to move the plate. Drag the bottom-right corner to resize it."
        className="sticky top-0 z-10 px-gutter-lg py-gutter-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm cursor-grab active:cursor-grabbing touch-none select-none"
      >
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <h2 id="plate-dialog-title" className="font-headline text-headline-md">Plate #{String(combo.id).padStart(3, '0')}</h2>
          <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant">
            {tierLabel(combo.tier)} · {ratioText(combo.bestContrast)}:1
          </span>
        </div>
        <button
          type="button"
          onClick={requestClose}
          aria-label="Close plate"
          className="inline-flex items-center justify-center min-h-10 w-10 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          <Icon name="close" size={20} />
        </button>
      </div>

      <div className="p-gutter-lg">
      <PaletteStudio
        combo={combo}
        colors={combo.colors}
        title={`Plate #${String(combo.id).padStart(3, '0')}`}
        subtitle="Values come from colors.json. Roles, previews and exports follow the swaps you make."
        mode={mode}
        onModeChange={onModeChange}
        showTitle={false}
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
      </div>
    </dialog>
  );
}
