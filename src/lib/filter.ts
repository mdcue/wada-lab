import { toneTags, type Combo } from './color';
import type { FilterState } from './data';

type Tone = { warm: boolean; light: boolean; vivid: boolean };

// Each pair is exclusive; different pairs combine with AND (section 4.9).
const tonePairs: Array<[keyof Tone, string]> = [
  ['warm', 'cool'],
  ['light', 'dark'],
  ['vivid', 'muted'],
];

export function toggleIn<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

export function toggleTone(tones: string[], tone: string): string[] {
  const pair = tonePairs.find((p) => p.includes(tone as keyof Tone));
  if (!pair) return toggleIn(tones, tone);
  if (tones.includes(tone)) return tones.filter((t) => t !== tone);
  const active = pair.find((t) => tones.includes(t));
  if (active) return tones.map((t) => (t === active ? tone : t));
  return [...tones, tone];
}

export function filterCombos(combos: Combo[], filters: FilterState, favourites: number[] = []): Combo[] {
  const requirements = tonePairs
    .map((pair) => ({ pair, active: pair.filter((tone) => filters.tones.includes(tone)) }))
    .filter((r) => r.active.length > 0);
  if (requirements.some((r) => r.active.length > 1)) return [];

  const saved = new Set(favourites);
  const query = filters.query.trim().replace(/^#/, '').toLowerCase();
  const tags = new Map(combos.map((combo) => [combo.id, toneTags(combo.colors)]));

  return combos.filter((combo) => {
    if (filters.counts.length && !filters.counts.includes(combo.count)) return false;
    const tag = tags.get(combo.id)!;
    for (const { pair, active } of requirements) {
      if (tag[pair[0]] !== (active[0] === pair[0])) return false;
    }
    if (filters.tiers.length && !filters.tiers.includes(combo.tier)) return false;
    if (filters.collections.length && !filters.collections.every((c) => combo.collections.includes(c))) return false;
    if (filters.savedOnly && !saved.has(combo.id)) return false;
    if (query && !combo.colors.some((c) => c.hex.slice(1).toLowerCase().includes(query)) && !String(combo.id).includes(query)) {
      return false;
    }
    return true;
  });
}
