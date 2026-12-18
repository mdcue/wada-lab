import { describe, expect, it } from 'vitest';
import rawCombos from '../data/combos.json';
import rawColors from '../../data/raw/colors.json';
import type { Combo } from './color';
import { emptyFilters } from './data';
import { filterCombos, toggleTone } from './filter';

const combos = rawCombos as Combo[];
const ids = (items: Combo[]) => items.map((c) => c.id).sort((a, b) => a - b);

// Tone computation written straight from section 4.4, using colors.json values joined by name.
// It shares no code with filter.ts, so it can disagree with the function under test.
const colourByName = new Map(rawColors.map((c) => [c.name, c]));
const luminance = (hex: string) => {
  const h = hex.slice(1);
  const channels = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
};
const independentTones = (combo: Combo) => {
  const hsl = combo.colors.map((member) => {
    const hex = colourByName.get(member.name)!.hex;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i + 1, i + 3), 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    if (h < 0) h += 360;
    const l = (max + min) / 2;
    return { h, s: d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)) };
  });
  const x = hsl.reduce((sum, v) => sum + Math.cos((v.h * Math.PI) / 180) * v.s, 0);
  const y = hsl.reduce((sum, v) => sum + Math.sin((v.h * Math.PI) / 180) * v.s, 0);
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const avgLum = combo.colors.reduce((sum, c) => sum + luminance(colourByName.get(c.name)!.hex), 0) / combo.colors.length;
  const avgSat = hsl.reduce((sum, v) => sum + v.s, 0) / hsl.length;
  return {
    warm: !(Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9) && (hue < 90 || hue >= 330),
    light: avgLum >= 0.5,
    vivid: avgSat >= 0.5,
  };
};

describe('filterCombos', () => {
  it('returns all 348 combinations with no filters', () => {
    expect(filterCombos(combos, emptyFilters)).toHaveLength(348);
  });

  it('returns exactly the combinations that are both warm and light', () => {
    const result = filterCombos(combos, { ...emptyFilters, tones: ['warm', 'light'] });
    const expected = combos
      .filter((combo) => {
        const tone = independentTones(combo);
        return tone.warm && tone.light;
      })
      .map((combo) => combo.id)
      .sort((a, b) => a - b);
    expect(ids(result)).toEqual(expected);
    expect(result.length).toBeGreaterThan(0);
    expect(result.length).toBeLessThan(348);
  });

  it('swaps an opposite tone tag and clears the active one', () => {
    expect(toggleTone(['warm', 'light'], 'cool')).toEqual(['cool', 'light']);
    expect(toggleTone(['cool', 'light'], 'warm')).toEqual(['warm', 'light']);
    expect(toggleTone(['warm', 'light'], 'warm')).toEqual(['light']);
    expect(toggleTone([], 'vivid')).toEqual(['vivid']);
  });

  it('unions the chosen sizes', () => {
    const result = filterCombos(combos, { ...emptyFilters, counts: [2, 4] });
    expect(ids(result)).toEqual(combos.filter((c) => c.count === 2 || c.count === 4).map((c) => c.id).sort((a, b) => a - b));
    expect(result).toHaveLength(228);
  });

  it('unions the chosen contrast tiers', () => {
    const result = filterCombos(combos, { ...emptyFilters, tiers: ['AAA', 'AA'] });
    expect(ids(result)).toEqual(combos.filter((c) => c.tier === 'AAA' || c.tier === 'AA').map((c) => c.id).sort((a, b) => a - b));
    expect(result).toHaveLength(135);
  });

  it('keeps only combinations containing every chosen collection', () => {
    const result = filterCombos(combos, { ...emptyFilters, collections: [0, 3] });
    expect(ids(result)).toEqual(
      combos.filter((c) => c.collections.includes(0) && c.collections.includes(3)).map((c) => c.id).sort((a, b) => a - b),
    );
    expect(result.every((c) => c.collections.includes(0) && c.collections.includes(3))).toBe(true);
  });

  it('combines Saved only with the other filter groups', () => {
    const favourites = combos.filter((c) => c.count === 3).slice(0, 40).map((c) => c.id);
    const result = filterCombos(
      combos,
      { ...emptyFilters, counts: [3], tiers: ['AAA'], savedOnly: true },
      favourites,
    );
    expect(ids(result)).toEqual(
      combos
        .filter((c) => c.count === 3 && c.tier === 'AAA' && favourites.includes(c.id))
        .map((c) => c.id)
        .sort((a, b) => a - b),
    );
  });

  it('still applies search alongside the other filters', () => {
    const target = combos[13];
    const query = target.colors[0].hex.slice(1, 4);
    const result = filterCombos(combos, { ...emptyFilters, counts: [target.count], query });
    expect(ids(result)).toContain(target.id);
    expect(result.every((c) =>
      c.colors.some((colour) => colour.hex.slice(1).toLowerCase().includes(query)) || String(c.id).includes(query))).toBe(true);
  });
});
