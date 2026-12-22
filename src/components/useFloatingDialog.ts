import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, MouseEvent as ReactMouseEvent, RefObject } from 'react';
import { centred, clampPosition, isOutside } from '../lib/floating';

type Drag = { id: number; left: number; top: number; lastX: number; lastY: number };

/**
 * Centres a native <dialog> when it opens, lets people drag it by a handle, and keeps it on screen.
 * Resizing is plain CSS (`resize: both`). Moving is a pointer-only extra: the dialog stays fully usable without it.
 */
export function useFloatingDialog(ref: RefObject<HTMLDialogElement | null>, onRequestClose: () => void) {
  const drag = useRef<Drag | null>(null);
  const backdropPress = useRef(false);

  const place = useCallback(
    (left: number, top: number) => {
      const node = ref.current;
      if (!node) return;
      node.style.inset = 'auto';
      node.style.margin = '0';
      node.style.left = `${left}px`;
      node.style.top = `${top}px`;
    },
    [ref],
  );

  const centerDialog = useCallback(() => {
    const node = ref.current;
    if (!node) return;
    const spot = centred(node.offsetWidth, node.offsetHeight, window.innerWidth, window.innerHeight);
    place(spot.left, spot.top);
  }, [ref, place]);

  // Tailwind's reset removes the browser's automatic centring, so place the dialog ourselves before it paints.
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!node.open) node.showModal();
    centerDialog();
  }, [ref, centerDialog]);

  // Keep it on screen when the window changes size or the user stretches it from the corner.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const keepOnScreen = () => {
      // Measure the layout box, not the visual rect: the open/close animation scales and
      // translates the dialog with a transform, and getBoundingClientRect would include it.
      const rect = node.getBoundingClientRect();
      const styleLeft = Number.parseFloat(node.style.left);
      const styleTop = Number.parseFloat(node.style.top);
      const left = Number.isFinite(styleLeft) ? styleLeft : rect.left;
      const top = Number.isFinite(styleTop) ? styleTop : rect.top;
      const width = node.offsetWidth;
      const height = node.offsetHeight;
      const spot = clampPosition(left, top, width, height, window.innerWidth, window.innerHeight);
      if (spot.left !== Math.round(left) || spot.top !== Math.round(top)) place(spot.left, spot.top);
    };
    window.addEventListener('resize', keepOnScreen);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(keepOnScreen);
    observer?.observe(node);
    return () => {
      window.removeEventListener('resize', keepOnScreen);
      observer?.disconnect();
    };
  }, [ref, place]);

  const onHandlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button, a, input, select, textarea')) return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const left = Number.parseFloat(node.style.left);
    const top = Number.parseFloat(node.style.top);
    // Track the pointer by its movement from the base position. That keeps dragging exact even
    // while the open animation's transform is still running.
    drag.current = {
      id: event.pointerId,
      left: Number.isFinite(left) ? left : rect.left,
      top: Number.isFinite(top) ? top : rect.top,
      lastX: event.clientX,
      lastY: event.clientY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onHandlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const state = drag.current;
    const node = ref.current;
    if (!state || state.id !== event.pointerId || !node) return;
    const nextLeft = state.left + (event.clientX - state.lastX);
    const nextTop = state.top + (event.clientY - state.lastY);
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    const spot = clampPosition(
      nextLeft,
      nextTop,
      node.offsetWidth,
      node.offsetHeight,
      window.innerWidth,
      window.innerHeight,
    );
    state.left = spot.left;
    state.top = spot.top;
    place(spot.left, spot.top);
  };

  const onHandlePointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };

  /** Remember whether the press started on the dimmed backdrop, not on the resize corner. */
  const onDialogPointerDown = (event: ReactPointerEvent<HTMLDialogElement>) => {
    const node = ref.current;
    backdropPress.current = Boolean(
      node &&
        event.target === node &&
        isOutside(node.getBoundingClientRect(), event.clientX, event.clientY),
    );
  };

  /** Close on a click on the dimmed backdrop, but not on padding or at the end of a resize drag. */
  const onDialogClick = (event: ReactMouseEvent<HTMLDialogElement>) => {
    const node = ref.current;
    const fromBackdrop = backdropPress.current;
    backdropPress.current = false;
    if (!node || !fromBackdrop || event.target !== node) return;
    if (isOutside(node.getBoundingClientRect(), event.clientX, event.clientY)) onRequestClose();
  };

  return {
    onHandlePointerDown,
    onHandlePointerMove,
    onHandlePointerUp,
    onDialogPointerDown,
    onDialogClick,
    centerDialog,
  };
}
