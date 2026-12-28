/** Helpers for programmatic motion (WAAPI) that stay tied to the CSS motion tokens in theme.css. */

/** A viewport rectangle measured just before an element starts growing from a card. */
export type MotionOrigin = { x: number; y: number; width: number; height: number };

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Touch devices and narrow screens skip layout animations and View Transition captures. */
export function prefersLightMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px), (hover: none), (pointer: coarse)').matches;
}

/** Read a time token (for example --motion-duration-panel) in milliseconds. */
export function motionDuration(token: string, fallback: number): number {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (!raw) return fallback;
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value)) return fallback;
  return raw.endsWith('s') && !raw.endsWith('ms') ? value * 1000 : value;
}

/** Read an easing token (for example --ease-out) as a WAAPI easing string. */
export function motionEasing(token: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || fallback;
}
