import { describe, expect, it } from 'vitest';
import { simulateHex, visionMatrices, type VisionMode } from './vision';

const modes: VisionMode[] = ['normal', 'protan', 'deutan', 'mono'];

describe('colour vision simulation (§4.13)', () => {
  it('leaves colours unchanged in Normal mode', () => {
    expect(simulateHex('#00978d', 'normal')).toBe('#00978d');
  });

  it.each(modes)('keeps white and greys neutral in %s mode', (mode) => {
    expect(simulateHex('#ffffff', mode)).toBe('#ffffff');
    for (const grey of ['#000000', '#404040', '#808080', '#c0c0c0']) {
      const [r, g, b] = simulateHex(grey, mode).slice(1).match(/../g)!.map((v) => parseInt(v, 16));
      expect(Math.max(Math.abs(r - g), Math.abs(g - b))).toBeLessThanOrEqual(1);
    }
  });

  it('makes every channel equal in Mono mode', () => {
    const out = simulateHex('#d96629', 'mono');
    const [r, g, b] = out.slice(1).match(/../g)!.map((v) => parseInt(v, 16));
    expect(r).toBe(g);
    expect(g).toBe(b);
  });

  it('uses Machado matrices whose rows each sum to one', () => {
    for (const matrix of Object.values(visionMatrices)) {
      for (const row of matrix) {
        expect(row.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 4);
      }
    }
  });

  it('accepts upper case input and always returns lower case hex', () => {
    expect(simulateHex('#00978D', 'normal')).toBe('#00978d');
  });
});
