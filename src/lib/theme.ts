import { flushSync } from 'react-dom';
import type { Theme } from './hash';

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

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<unknown> };
};

/**
 * Switch theme as one soft crossfade of the whole page, instead of hundreds of elements each animating
 * their own colours (which is what made the old switch feel slow). Where the browser has no View
 * Transitions, or the person prefers reduced motion, it simply switches at once. Per-element transitions
 * are muted while it happens, so nothing lags behind or flashes.
 */
export function switchTheme(next: Theme, commit: (theme: Theme) => void): void {
  const root = document.documentElement;
  const doc = document as ViewTransitionDocument;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const apply = () => {
    applyTheme(next);
    flushSync(() => commit(next));
  };
  root.classList.add('theme-switching');
  const done = () => root.classList.remove('theme-switching');
  if (typeof doc.startViewTransition === 'function' && !reduced) {
    const transition = doc.startViewTransition(apply);
    void transition.finished.then(done, done);
  } else {
    apply();
    requestAnimationFrame(() => requestAnimationFrame(done));
  }
}
