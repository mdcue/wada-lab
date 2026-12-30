import { useId, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import type { Roles } from '../../lib/color';
import { motionDuration, motionEasing, prefersReducedMotion } from '../../lib/motion';
import { PROOF_SCENES, type ProofResult, type ProofScene } from '../../lib/proof';
import { Icon } from '../Icon';
import PosterScene from './PosterScene';
import { ProofSlip, type PaletteInk } from './ProofParts';
import WebsiteScene from './WebsiteScene';

export default function ProofRoomDialog({
  scene,
  roles,
  colors,
  headline,
  result,
  onClose,
}: {
  scene: ProofScene;
  roles: Roles;
  colors: readonly PaletteInk[];
  headline: string;
  result: ProofResult;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const openAnimation = useRef<Animation | null>(null);
  const closeAnimation = useRef<Animation | null>(null);
  const closing = useRef(false);
  const titleId = useId();

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (!node.open) node.showModal();
    closeButton.current?.focus({ preventScroll: true });
    const reduced = prefersReducedMotion();
    const animation = node.animate(
      reduced
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ opacity: 0, transform: 'scale(0.97)' }, { opacity: 1, transform: 'scale(1)' }],
      {
        duration: motionDuration(
          reduced ? '--motion-duration-proof-dialog-close' : '--motion-duration-proof-dialog-open',
          reduced ? 150 : 220,
        ),
        easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
        fill: 'none',
      },
    );
    openAnimation.current = animation;
    const clear = () => {
      if (openAnimation.current === animation) openAnimation.current = null;
    };
    animation.addEventListener('finish', clear);
    animation.addEventListener('cancel', clear);
    return () => {
      openAnimation.current?.cancel();
      openAnimation.current = null;
      closeAnimation.current?.cancel();
      closeAnimation.current = null;
      if (node.open) node.close();
    };
  }, []);

  const requestClose = () => {
    const node = dialog.current;
    if (!node || !node.open || closing.current) return;
    const currentOpacity = Number.parseFloat(getComputedStyle(node).opacity);
    openAnimation.current?.cancel();
    openAnimation.current = null;
    closing.current = true;
    node.classList.add('wada-dialog-closing');
    const animation = node.animate(
      [{ opacity: Number.isFinite(currentOpacity) ? currentOpacity : 1 }, { opacity: 0 }],
      {
        duration: motionDuration('--motion-duration-proof-dialog-close', 150),
        easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
        fill: 'forwards',
      },
    );
    closeAnimation.current = animation;
    animation.addEventListener('finish', () => {
      if (closeAnimation.current !== animation) return;
      closeAnimation.current = null;
      closing.current = false;
      node.classList.remove('wada-dialog-closing');
      onClose();
    });
  };

  // The enlarged view only has Close to focus, but keep Tab contained if that ever changes.
  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const node = event.currentTarget;
    const focusable = [
      ...node.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ),
    ];
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || !node.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !node.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        requestClose();
      }}
      onKeyDown={onKeyDown}
      aria-labelledby={titleId}
      data-proof-dialog=""
      className="fixed inset-0 m-auto h-fit max-h-[calc(100dvh-0.5rem)] w-[min(1100px,calc(100vw-0.5rem))] max-w-[calc(100vw-0.5rem)] overflow-auto rounded-md border-2 border-light-on-surface bg-light-surface-container-lowest p-0 text-light-on-surface shadow-[6px_6px_0px_0px_#181C1E] backdrop:bg-black/55 dark:border-dark-outline dark:bg-dark-surface-container-low dark:text-dark-on-surface"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
        <h2
          id={titleId}
          className="min-w-0 font-headline text-headline-md font-bold text-light-on-surface [overflow-wrap:anywhere] dark:text-dark-on-surface"
        >
          {PROOF_SCENES[scene].title}
        </h2>
        <button
          ref={closeButton}
          type="button"
          onClick={requestClose}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-gutter-xs rounded border border-light-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface hover:bg-light-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:border-dark-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high dark:focus-visible:outline-dark-primary"
        >
          <Icon name="close" size={18} />
          <span>Close</span>
        </button>
      </div>

      <div className="wada-desk-bg max-h-[78dvh] min-w-0 overflow-auto border-b border-light-outline-variant [&>[data-proof=website]]:rounded-none [&>[data-proof=website]]:border-0 [&>[data-proof=website]]:shadow-none dark:border-dark-outline-variant">
        {scene === 'poster' ? (
          <div className="flex w-full min-w-0 justify-center p-3 sm:p-gutter-md">
            <div className="w-full min-w-0 max-w-[24rem]">
              <PosterScene result={result} roles={roles} headline={headline} colors={colors} />
            </div>
          </div>
        ) : (
          <WebsiteScene result={result} roles={roles} headline={headline} colors={colors} />
        )}
      </div>

      <div className="p-gutter-sm sm:p-gutter-md">
        <ProofSlip scene={scene} result={result} announce={false} />
      </div>
    </dialog>
  );
}
