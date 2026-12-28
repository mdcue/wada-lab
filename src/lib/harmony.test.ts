import { describe, expect, it } from 'vitest';
import {
  HARMONY_OFFSETS,
  applyHarmony,
  harmonyHues,
  hexToHsl,
  type BuilderSlot,
} from './harmony';

const slots = (n: number): BuilderSlot[] =>
  Array.from({ length: n }, (_, index) => ({
    hex: ['#d96629', '#0093a5', '#bb7125', '#f99d1b'][index],
    name: ['English Red', 'Cerulian Blue', 'Raw Sienna', 'Yellow Orange'][index],
    locked: false,
  }));

describe('harmony offsets', () => {
  it('uses the documented offsets for each mode', () => {
    expect(HARMONY_OFFSETS.complementary).toEqual([0, 180, 30, 210]);
    expect(HARMONY_OFFSETS.triadic).toEqual([0, 120, 240, 60]);
    expect(HARMONY_OFFSETS.analogous).toEqual([0, 30, 330, 60]);
    expect(harmonyHues('complementary', 10)).toEqual([10, 190, 40, 220]);
    expect(harmonyHues('triadic', 350)).toEqual([350, 110, 230, 50]);
  });

  it('leaves every slot alone in Free mix', () => {
    expect(applyHarmony(slots(4), 'free', 48, 188)).toEqual(slots(4));
  });

  it('leaves locked slots untouched and changes unlocked ones', () => {
    const base = slots(3).map((slot, index) => (index === 0 ? { ...slot, locked: true } : slot));
    const next = applyHarmony(base, 'triadic', 48, 188);
    expect(next[0]).toEqual(base[0]);
    expect(next[1].hex).not.toBe(base[1].hex);
    expect(next[2].hex).not.toBe(base[2].hex);
  });

  it('gives slot 2 the opposite lightness so the pair has contrast', () => {
    expect(hexToHsl(applyHarmony(slots(2), 'complementary', 48, 188)[1].hex)[2]).toBe(84);
    expect(hexToHsl(applyHarmony(slots(2), 'complementary', 60, 188)[1].hex)[2]).toBe(20);
  });

  it('names generated colours honestly', () => {
    for (const slot of applyHarmony(slots(4), 'analogous', 48, 188)) {
      expect(slot.name === 'Custom' || slot.name.startsWith('Near ')).toBe(true);
      expect(['English Red', 'Cerulian Blue', 'Raw Sienna', 'Yellow Orange']).not.toContain(slot.name);
    }
  });

  it('keeps a name the user typed when it recolours an unlocked slot', () => {
    const base = slots(2).map((slot, index) => (index === 0 ? { ...slot, name: 'My background', autoName: false } : slot));
    const next = applyHarmony(base, 'triadic', 48, 188);
    expect(next[0]).toMatchObject({ name: 'My background', autoName: false });
    expect(next[1].name).toBe('Custom');
    expect(next[1].autoName).toBeUndefined();
  });
});
