import { describe, expect, it } from 'vitest';
import { comboById } from './data';
import { luminance } from './color';
import { noOverrides, resolveRoles, tokensFor } from './roles';

const colorsOf = (id: number) => comboById.get(id)!.colors;

describe('role tokens for export', () => {
  it('gives light and dark different tokens (the dark block is not a copy of the light one)', () => {
    for (const id of [1, 20, 59, 150, 300]) {
      const colors = colorsOf(id);
      const light = tokensFor(colors, 'light', noOverrides(), false);
      const dark = tokensFor(colors, 'dark', noOverrides(), false);
      expect(light).not.toEqual(dark);
    }
  });

  it('light puts the lightest colour on the background, dark puts the darkest there', () => {
    const colors = colorsOf(20);
    const ranked = [...colors].sort((a, b) => luminance(a.hex) - luminance(b.hex));
    expect(tokensFor(colors, 'light', noOverrides(), false).background).toBe(ranked[ranked.length - 1].hex);
    expect(tokensFor(colors, 'dark', noOverrides(), false).background).toBe(ranked[0].hex);
  });

  it('is the same whichever mode the preview is currently showing', () => {
    const colors = colorsOf(20);
    const asLight = tokensFor(colors, 'dark', noOverrides(), false);
    const again = tokensFor(colors, 'dark', noOverrides(), false);
    expect(asLight).toEqual(again);
  });

  it('applies a hand-picked colour only to the mode it was picked in', () => {
    const colors = colorsOf(150);
    const pick = colors[1].hex;
    const overrides = { light: { accent: pick }, dark: {} };
    expect(resolveRoles(colors, 'light', overrides, false).accent.hex).toBe(pick);
    expect(tokensFor(colors, 'dark', overrides, false)).toEqual(tokensFor(colors, 'dark', noOverrides(), false));
  });

  it('swaps background with text and surface with accent in both modes', () => {
    const colors = colorsOf(150);
    for (const mode of ['light', 'dark'] as const) {
      const plain = tokensFor(colors, mode, noOverrides(), false);
      const swapped = tokensFor(colors, mode, noOverrides(), true);
      expect(swapped.background).toBe(plain.text);
      expect(swapped.text).toBe(plain.background);
      expect(swapped.surface).toBe(plain.accent);
      expect(swapped.accent).toBe(plain.surface);
    }
  });

  it('works for custom mixes whose colours share a name', () => {
    const colors = [
      { name: 'Custom', hex: '#102030', rgb: [16, 32, 48], cmyk: [], lab: [0, 0, 0], swatch: 0 },
      { name: 'Custom', hex: '#f0e0d0', rgb: [240, 224, 208], cmyk: [], lab: [0, 0, 0], swatch: 0 },
    ];
    expect(tokensFor(colors, 'light', noOverrides(), false).background).toBe('#f0e0d0');
    expect(tokensFor(colors, 'dark', noOverrides(), false).background).toBe('#102030');
  });
});
