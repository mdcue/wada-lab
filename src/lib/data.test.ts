import { describe, expect, it } from 'vitest';
import combos from '../data/combos.json';
import colors from '../../data/raw/colors.json';
import { contrast, formatRatio, tier } from './color';

const HEX = /^#[0-9a-f]{6}$/i;

describe('built combination data', () => {
  it('has exactly 348 combinations and 159 uniquely named colours', () => {
    expect(combos).toHaveLength(348);
    expect(colors).toHaveLength(159);
    expect(new Set(colors.map((c) => c.name)).size).toBe(159);
  });

  it('gives every combination 2 to 4 colours with valid hex values', () => {
    for (const combo of combos) {
      expect(combo.colors.length).toBeGreaterThanOrEqual(2);
      expect(combo.colors.length).toBeLessThanOrEqual(4);
      for (const color of combo.colors) expect(color.hex).toMatch(HEX);
    }
  });

  it('takes every colour value from colors.json', () => {
    const byName = new Map(colors.map((c) => [c.name, c]));
    for (const combo of combos) {
      for (const member of combo.colors) {
        const source = byName.get(member.name);
        expect(source, `unknown colour ${member.name}`).toBeDefined();
        expect(member.hex).toBe(source!.hex);
        expect(member.rgb).toEqual(source!.rgb);
      }
    }
  });

  it('stores the unrounded best contrast so cards and the matrix show the same ratio and tier', () => {
    for (const combo of combos) {
      const ratios = combo.colors.flatMap((a, i) =>
        combo.colors.slice(i + 1).map((b) => contrast(a.hex, b.hex)),
      );
      const best = Math.max(...ratios);
      expect(combo.bestContrast, `palette #${combo.id}`).toBeCloseTo(best, 10);
      expect(combo.tier, `palette #${combo.id}`).toBe(tier(best));
    }
    const palette2 = combos.find((combo) => combo.id === 2)!;
    const matrixRatio = contrast(palette2.colors[0].hex, palette2.colors[1].hex);
    expect(formatRatio(palette2.bestContrast)).toBe('5.9:1');
    expect(formatRatio(palette2.bestContrast)).toBe(formatRatio(matrixRatio));
  });

  it('agrees with the reverse index in colors.json', () => {
    for (const color of colors) {
      const fromCombos = combos
        .filter((combo) => combo.colors.some((member) => member.name === color.name))
        .map((combo) => combo.id)
        .sort((a, b) => a - b);
      const fromColors = [...color.combinations].sort((a, b) => a - b);
      expect(fromCombos, color.name).toEqual(fromColors);
    }
  });
});
