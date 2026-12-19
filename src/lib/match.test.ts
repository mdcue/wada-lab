import { describe, expect, it } from 'vitest';
import { combosByColor, allColors } from './data';
import { closenessLabel, deltaE2000, findClosestInk } from './match';
import type { Lab } from './lab';

const references: Array<[Lab, Lab, number]> = [
  [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
  [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
  [[50, 2.8361, -74.02], [50, 0, -82.7485], 3.4412],
  [[50, 0, 0], [50, -1, 2], 2.3669],
  [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
  [[50, 2.5, 0], [73, 25, -18], 27.1492],
];

describe('CIEDE2000 matching', () => {
  it.each(references)('matches the reference pair %# within 0.0005', (a, b, expected) => {
    expect(Math.abs(deltaE2000(a, b) - expected)).toBeLessThan(0.0005);
  });

  it('gives a colour from the data distance zero and its own plates', () => {
    const ink = allColors.find((color) => color.name === 'Benzol Green');
    expect(ink).toBeDefined();
    const match = findClosestInk(ink!.hex, allColors);
    expect(match.color.name).toBe('Benzol Green');
    expect(match.distance).toBeLessThan(0.05);
    expect(combosByColor.get('Benzol Green')).toEqual(match.plates);
  });

  it('matches the five documented wheel picks', () => {
    const picks: Array<[string, string, number]> = [
      ['#2a9d8f', 'Benzol Green', 2.85],
      ['#f4a261', 'Golden Yellow', 2.23],
      ['#e63946', 'Eugenia Red | B', 5.22],
      ['#6f42c1', 'Blue Violet', 6.6],
      ['#0d6efd', 'Blue', 8.07],
    ];
    for (const [hex, name, distance] of picks) {
      const match = findClosestInk(hex, allColors);
      expect(match.color.name, hex).toBe(name);
      expect(Math.abs(match.distance - distance), hex).toBeLessThan(0.02);
    }
  });

  it('changes the honesty label exactly at 3, 6 and 10', () => {
    expect(closenessLabel(3)).toBe('Very close');
    expect(closenessLabel(3.01)).toBe('Close match');
    expect(closenessLabel(6)).toBe('Close match');
    expect(closenessLabel(6.01)).toBe('Nearest ink');
    expect(closenessLabel(10)).toBe('Nearest ink');
    expect(closenessLabel(10.01)).toBe('Nothing close in the book');
  });
});
