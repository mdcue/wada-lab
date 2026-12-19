import { describe, expect, it } from 'vitest';
import { hexToLab, labToHex, labToRgb, type Lab } from './lab';
import { deltaE2000 } from './match';
import { allColors } from './data';

const OUT_OF_GAMUT = new Set([
  'Pale Lemon Yellow',
  'Yellow',
  'Benzol Green',
  'Sea Green',
  'Light Porcelain Green',
  'Dull Viridian Green',
  'Cerulian Blue',
  'Peacock Blue',
  'Blue',
  'Antwarp Blue',
  'Helvetia Blue',
  'Dusky Green',
]);

const near = (a: number, b: number, tolerance: number) => Math.abs(a - b) <= tolerance;
const labOf = (values: number[]): Lab => [values[0], values[1], values[2]];

describe('Lab colour space (D50, Bradford adapted)', () => {
  it('maps white and black to the ends of L*', () => {
    const white = hexToLab('#ffffff');
    const black = hexToLab('#000000');
    expect(near(white[0], 100, 0.1)).toBe(true);
    expect(near(white[1], 0, 0.1)).toBe(true);
    expect(near(white[2], 0, 0.1)).toBe(true);
    expect(near(black[0], 0, 0.1)).toBe(true);
  });

  it('converts every stored lab back to its stored rgb within 1 per channel', () => {
    for (const color of allColors) {
      const rgb = labToRgb(labOf(color.lab));
      color.rgb.forEach((channel, index) => {
        expect(near(rgb[index], channel, 1), `${color.name} channel ${index}`).toBe(true);
      });
    }
  });

  it('keeps displayable colours within 2 delta E of their stored lab', () => {
    let checked = 0;
    for (const color of allColors) {
      if (OUT_OF_GAMUT.has(color.name)) continue;
      const distance = deltaE2000(hexToLab(labToHex(labOf(color.lab))), labOf(color.lab));
      expect(distance, `${color.name} ${distance}`).toBeLessThanOrEqual(2);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(140);
  });
});
