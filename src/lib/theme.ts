import { flushSync } from 'react-dom';
import type { Theme } from './hash';
import { motionDuration, motionEasing } from './motion';

export const THEME_KEY = 'wada-lab:v1:theme';

export function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'ink' ? 'ink' : 'paper';
  } catch {
    return 'paper';
  }
}

export function writeTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked; the choice still applies for this visit.
  }
}

/** The whole app themes from one class on <html>, so the page background and the dialog backdrop follow too. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'ink');
  root.dataset.theme = theme;
}

let generation = 0;
let activeWash: { animation: Animation; overlay: HTMLElement } | null = null;

function removeActiveWash() {
  const current = activeWash;
  activeWash = null;
  if (!current) return;
  current.animation.cancel();
  current.overlay.remove();
}

/**
 * Switch theme with one ink wash revealed from the button that asked for it. The theme applies at
 * once and the wash is a pointer-events-none layer, so controls stay clickable while it runs.
 * Where the person prefers reduced motion or WAAPI is missing, it simply switches at once. A
 * running wash is cancelled first, so pressing the button twice quickly never leaves two behind.
 */
export function switchTheme(
  next: Theme,
  commit: (theme: Theme) => void,
  origin?: { x: number; y: number } | null,
): void {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mine = ++generation;
  removeActiveWash();

  root.classList.add('theme-switching');
  applyTheme(next);
  flushSync(() => commit(next));
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (mine === generation) root.classList.remove('theme-switching');
    }),
  );
  if (reduced || typeof document.body?.animate !== 'function') return;

  const overlay = document.createElement('div');
  overlay.className = 'wada-theme-wash';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.appendChild(overlay);

  const x = Math.max(0, Math.min(window.innerWidth, origin?.x ?? window.innerWidth / 2));
  const y = Math.max(0, Math.min(window.innerHeight, origin?.y ?? window.innerHeight / 2));
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const animation = overlay.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0.28 },
      { clipPath: `circle(${radius}px at ${x}px ${y}px)`, opacity: 0 },
    ],
    {
      duration: motionDuration('--motion-duration-wash', 480),
      easing: motionEasing('--ease-drawer', 'cubic-bezier(0.32, 0.72, 0, 1)'),
      fill: 'none',
    },
  );
  activeWash = { animation, overlay };
  const finish = () => {
    if (activeWash?.animation !== animation) return;
    activeWash = null;
    animation.cancel();
    overlay.remove();
  };
  animation.addEventListener('finish', finish);
  animation.addEventListener('cancel', finish);
}
