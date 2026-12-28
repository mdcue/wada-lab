import { flushSync } from 'react-dom';
import type { Theme } from './hash';
import { motionDuration, motionEasing, prefersLightMotion } from './motion';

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

type ViewTransitionLike = {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition: () => void;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void | Promise<void>) => ViewTransitionLike;
};

let generation = 0;
let activeTransition: ViewTransitionLike | null = null;
let activeFade: Animation | null = null;

/**
 * Switch theme with a circular View Transition reveal from the button that asked for it. The
 * transition briefly captures clicks, so a toggle skips any running one first. Where the person
 * prefers reduced motion or View Transitions are missing, it simply switches at once.
 */
export function switchTheme(
  next: Theme,
  commit: (theme: Theme) => void,
  origin?: { x: number; y: number } | null,
): void {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mine = ++generation;
  const previous = activeTransition;
  activeTransition = null;
  activeFade?.cancel();
  activeFade = null;
  try {
    previous?.skipTransition();
  } catch {
    // The previous transition already finished or was skipped.
  }

  const muteTransitions = () =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (mine === generation) root.classList.remove('theme-switching');
      }),
    );

  const viewDocument = document as ViewTransitionDocument;
  const light = prefersLightMotion();
  if (reduced || typeof viewDocument.startViewTransition !== 'function' || light) {
    root.classList.add('theme-switching');
    applyTheme(next);
    flushSync(() => commit(next));
    muteTransitions();
    if (!reduced && light) {
      const fade = root.animate(
        [{ opacity: 0.65 }, { opacity: 1 }],
        {
          duration: motionDuration('--motion-duration-touch-wash', 180),
          easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
          fill: 'none',
        },
      );
      activeFade = fade;
      const done = () => {
        if (activeFade === fade) activeFade = null;
      };
      fade.addEventListener('finish', done);
      fade.addEventListener('cancel', done);
    }
    return;
  }

  const x = Math.max(0, Math.min(window.innerWidth, origin?.x ?? window.innerWidth / 2));
  const y = Math.max(0, Math.min(window.innerHeight, origin?.y ?? window.innerHeight / 2));
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  root.classList.add('theme-switching');
  const transition = viewDocument.startViewTransition(() => {
    if (mine !== generation) return;
    applyTheme(next);
    flushSync(() => commit(next));
    muteTransitions();
  });
  activeTransition = transition;

  Promise.resolve(transition.ready)
    .then(() => {
      if (mine !== generation) return;
      const options: KeyframeAnimationOptions & { pseudoElement: string } = {
        duration: motionDuration('--motion-duration-wash', 480),
        easing: motionEasing('--ease-out', 'cubic-bezier(0.23, 1, 0.32, 1)'),
        fill: 'none',
        pseudoElement: '::view-transition-new(root)',
      };
      document.documentElement.animate(
        [
          { clipPath: `circle(0px at ${x}px ${y}px)` },
          { clipPath: `circle(${radius}px at ${x}px ${y}px)` },
        ],
        options,
      );
    })
    .catch(() => {
      // A skipped transition rejects ready; nothing left to animate.
    });
  Promise.resolve(transition.finished)
    .catch(() => {
      // Skipped or interrupted transitions reject finished; cleanup below still runs.
    })
    .then(() => {
      if (activeTransition === transition) activeTransition = null;
    });
}
