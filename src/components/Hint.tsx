import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { EDGE } from '../lib/floating';

const OPEN_DELAY = 150;
const LEAVE_GRACE = 120;
const GAP = 8;
const MAX_WIDTH = 280;
const OPEN_EVENT = 'wada-hint-open';

type Side = 'right' | 'left' | 'below' | 'above';

/** A small "?" trigger with a pointer-bridge tooltip. Keep it beside, never inside, another control. */
export function Hint({ text, label = 'Explanation' }: { text: string; label?: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const [side, setSide] = useState<Side>('below');
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const touchAt = useRef(0);

  const clearTimers = () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  };

  const hide = () => {
    clearTimers();
    setOpen(false);
  };

  const show = (immediate: boolean) => {
    clearTimers();
    setInstant(immediate);
    setPos(null);
    setOpen(true);
    document.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
  };

  const scheduleClose = (delay = LEAVE_GRACE) => {
    clearTimers();
    closeTimer.current = window.setTimeout(() => setOpen(false), delay);
  };

  useEffect(() => {
    const onOther = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) hide();
    };
    document.addEventListener(OPEN_EVENT, onOther);
    return () => document.removeEventListener(OPEN_EVENT, onOther);
  }, [id]);

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        hide();
      }
    };
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !tip.current?.contains(target)) hide();
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = trigger.current;
      const box = tip.current;
      if (!anchor || !box) return;
      const tr = anchor.getBoundingClientRect();
      const dialog = anchor.closest('dialog');
      const bounds = dialog
        ? dialog.getBoundingClientRect()
        : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
      box.style.width = `${Math.max(140, Math.min(MAX_WIDTH, bounds.right - bounds.left - EDGE * 2))}px`;
      const width = box.offsetWidth;
      const height = box.offsetHeight;
      const clamp = (left: number, top: number) => ({
        left: Math.round(Math.min(Math.max(bounds.left + EDGE, left), Math.max(bounds.left + EDGE, bounds.right - width - EDGE))),
        top: Math.round(Math.min(Math.max(bounds.top + EDGE, top), Math.max(bounds.top + EDGE, bounds.bottom - height - EDGE))),
      });
      let chosen: Side;
      let left: number;
      let top: number;
      if (tr.right + GAP + width <= bounds.right - EDGE) {
        chosen = 'right';
        ({ left, top } = clamp(tr.right + GAP, tr.top));
      } else if (tr.left - GAP - width >= bounds.left + EDGE) {
        chosen = 'left';
        ({ left, top } = clamp(tr.left - GAP - width, tr.top));
      } else if (tr.bottom + GAP + height <= bounds.bottom - EDGE) {
        chosen = 'below';
        ({ left, top } = clamp(tr.left, tr.bottom + GAP));
      } else {
        chosen = 'above';
        ({ left, top } = clamp(tr.left, tr.top - GAP - height));
      }
      setSide(chosen);
      setPos({ left, top });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  const onPointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch') return;
    clearTimers();
    openTimer.current = window.setTimeout(() => show(false), OPEN_DELAY);
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch') {
      touchAt.current = Date.now();
      event.preventDefault();
      if (open) hide();
      else show(true);
    }
  };

  const container = trigger.current?.closest('dialog') ?? document.body;

  return (
    <span className="inline-flex shrink-0 items-center align-middle">
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onPointerEnter={onPointerEnter}
        onPointerLeave={(event) => { if (event.pointerType !== 'touch') scheduleClose(); }}
        onPointerDown={onPointerDown}
        onFocus={() => { if (Date.now() - touchAt.current > 300) show(true); }}
        onBlur={hide}
        className="inline-flex size-5 items-center justify-center rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest font-label text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary dark:hover:border-dark-primary dark:hover:text-dark-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
      >
        ?
      </button>
      {open && createPortal(
        <div
          ref={tip}
          id={id}
          role="tooltip"
          data-side={side}
          data-instant={instant ? 'true' : undefined}
          onPointerEnter={clearTimers}
          onPointerLeave={() => scheduleClose(LEAVE_GRACE)}
          style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: -9999 }}
          className="wada-hint-tip fixed z-[100] rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-sm py-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface shadow-lg"
        >
          {text}
        </div>,
        container,
      )}
    </span>
  );
}
