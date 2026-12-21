import type { Mode } from './color';

export type Tab = 'combinations' | 'colours' | 'saved' | 'custom';
export type Theme = 'paper' | 'ink';
export type Location = { tab: Tab; plate: number | null; mode: Mode; theme: Theme | null };

const tabs: Tab[] = ['combinations', 'colours', 'saved', 'custom'];

/**
 * Reads a share link. `mode` is the Light or Dark preview inside the plate; `theme` is the whole app
 * (Paper or Ink). A link that only says `mode=dark` opens everything dark, because that is what people expect.
 * Anything outside the whitelist is ignored.
 */
export function parseHash(raw: string): Location {
  const params = new URLSearchParams(raw.replace(/^#/, ''));
  const requested = params.get('tab');
  const tab = tabs.find((value) => value === requested) ?? 'combinations';
  const plate = Number(params.get('plate'));
  const legacy = Number(params.get('combo'));
  const candidate = params.has('plate') ? plate : params.has('combo') ? legacy : NaN;
  const mode: Mode = params.get('mode') === 'dark' ? 'dark' : 'light';
  const asked = params.get('theme');
  const theme: Theme | null = asked === 'ink' || asked === 'paper' ? asked : mode === 'dark' ? 'ink' : null;
  return {
    tab,
    plate: Number.isInteger(candidate) && candidate >= 1 && candidate <= 348 ? candidate : null,
    mode,
    theme,
  };
}

export function buildHash(location: Omit<Location, 'theme'> & { theme?: Theme | null }): string {
  if (location.plate !== null) {
    const theme = location.theme ? `&theme=${location.theme}` : '';
    return `#tab=${location.tab}&plate=${location.plate}&mode=${location.mode}${theme}`;
  }
  return `#tab=${location.tab}`;
}
