import type { Mode } from './color';

export type Tab = 'combinations' | 'colours' | 'saved' | 'custom';
export type Location = { tab: Tab; plate: number | null; mode: Mode };

const tabs: Tab[] = ['combinations', 'colours', 'saved', 'custom'];

export function parseHash(raw: string): Location {
  const params = new URLSearchParams(raw.replace(/^#/, ''));
  const requested = params.get('tab');
  const tab = tabs.find((value) => value === requested) ?? 'combinations';
  const plate = Number(params.get('plate'));
  const legacy = Number(params.get('combo'));
  const candidate = params.has('plate') ? plate : params.has('combo') ? legacy : NaN;
  return {
    tab,
    plate: Number.isInteger(candidate) && candidate >= 1 && candidate <= 348 ? candidate : null,
    mode: params.get('mode') === 'dark' ? 'dark' : 'light',
  };
}

export function buildHash(location: Location): string {
  if (location.plate !== null) {
    return `#tab=${location.tab}&plate=${location.plate}&mode=${location.mode}`;
  }
  return `#tab=${location.tab}`;
}
