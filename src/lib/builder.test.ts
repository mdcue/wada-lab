import { describe, expect, it } from 'vitest';
import { allColors } from './data';
import {
  MAX_CUSTOM,
  MAX_SLOTS,
  MAX_TITLE,
  MIN_SLOTS,
  addSlot,
  removeSlot,
  swapUnlocked,
  toSavedCustom,
  type BuilderSlot,
} from './builder';
import { loadSaved, saveSaved } from './saved';

const slots = (n: number): BuilderSlot[] =>
  Array.from({ length: n }, (_, index) => ({
    hex: ['#d96629', '#0093a5', '#bb7125', '#f99d1b'][index],
    name: ['English Red', 'Cerulian Blue', 'Raw Sienna', 'Yellow Orange'][index],
    locked: index === 0,
  }));

describe('builder slot rules', () => {
  it('keeps the slot count between 2 and 4', () => {
    expect(MIN_SLOTS).toBe(2);
    expect(MAX_SLOTS).toBe(4);
    expect(addSlot(slots(2))).toHaveLength(3);
    expect(addSlot(slots(4))).toHaveLength(4);
    expect(removeSlot(slots(4))).toHaveLength(3);
    expect(removeSlot(slots(2))).toHaveLength(2);
    expect(addSlot(slots(4))).toEqual(slots(4));
    expect(removeSlot(slots(2))).toEqual(slots(2));
  });

  it('swaps unlocked slots with real Wada colours only', () => {
    const base = slots(4);
    const result = swapUnlocked(base);
    expect(result.allLocked).toBe(false);
    expect(result.slots[0]).toEqual(base[0]);
    const real = new Set(allColors.map((color) => `${color.name}|${color.hex}`));
    for (const slot of result.slots.slice(1)) {
      expect(real.has(`${slot.name}|${slot.hex}`)).toBe(true);
    }
  });

  it('reports when every slot is locked', () => {
    const base = slots(2).map((slot) => ({ ...slot, locked: true }));
    const result = swapUnlocked(base);
    expect(result.allLocked).toBe(true);
    expect(result.slots).toEqual(base);
  });

  it('stores a custom plate that passes the saved-data validation', () => {
    expect(MAX_TITLE).toBe(60);
    expect(MAX_CUSTOM).toBe(50);
    const item = toSavedCustom('My mix', slots(2));
    expect(item.kind).toBe('custom');
    expect(item.id).toMatch(/^c-[a-z0-9]{6,12}$/);
    expect(loadSaved(saveSaved([item]))).toEqual([item]);
  });

  it('limits the title and colour names', () => {
    const item = toSavedCustom('x'.repeat(80), slots(2).map((slot, index) => ({ ...slot, name: 'y'.repeat(50 + index) })));
    expect(item.title).toHaveLength(60);
    expect(item.colors.every((color) => color.name.length <= 40)).toBe(true);
    expect(loadSaved(saveSaved([item]))).toEqual([item]);
  });
});
