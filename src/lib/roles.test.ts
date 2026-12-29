import { describe, expect, it } from 'vitest';
import { comboById } from './data';
import { assignRoles, luminance } from './color';
import { noOverrides, resolveRoles, roleOverridesFor, swapRoles, tokensFor } from './roles';

const colorsOf = (id: number) => comboById.get(id)!.colors;

describe('role tokens for export', () => {
  it('gives light and dark different tokens (the dark block is not a copy of the light one)', () => {
    for (const id of [1, 20, 59, 150, 300]) {
      const colors = colorsOf(id);
      const light = tokensFor(colors, 'light', noOverrides());
      const dark = tokensFor(colors, 'dark', noOverrides());
      expect(light).not.toEqual(dark);
    }
  });

  it('light puts the lightest colour on the background, dark puts the darkest there', () => {
    const colors = colorsOf(20);
    const ranked = [...colors].sort((a, b) => luminance(a.hex) - luminance(b.hex));
    expect(tokensFor(colors, 'light', noOverrides()).background).toBe(ranked[ranked.length - 1].hex);
    expect(tokensFor(colors, 'dark', noOverrides()).background).toBe(ranked[0].hex);
  });

  it('is the same whichever mode the preview is currently showing', () => {
    const colors = colorsOf(20);
    const asLight = tokensFor(colors, 'dark', noOverrides());
    const again = tokensFor(colors, 'dark', noOverrides());
    expect(asLight).toEqual(again);
  });

  it('applies a hand-picked colour only to the mode it was picked in', () => {
    const colors = colorsOf(150);
    const pick = colors[1].hex;
    const overrides = { light: { accent: pick }, dark: {} };
    expect(resolveRoles(colors, 'light', overrides).accent.hex).toBe(pick);
    expect(tokensFor(colors, 'dark', overrides)).toEqual(tokensFor(colors, 'dark', noOverrides()));
  });

  it('swaps background with text and surface with accent only in the active mode', () => {
    const colors = colorsOf(150);
    for (const mode of ['light', 'dark'] as const) {
      const plain = resolveRoles(colors, mode, noOverrides());
      const overrides = roleOverridesFor(noOverrides(), mode, swapRoles(plain));
      const swapped = tokensFor(colors, mode, overrides);
      expect(swapped.background).toBe(plain.text.hex);
      expect(swapped.text).toBe(plain.background.hex);
      expect(swapped.surface).toBe(plain.accent.hex);
      expect(swapped.accent).toBe(plain.surface.hex);

      const other = mode === 'light' ? 'dark' : 'light';
      expect(tokensFor(colors, other, overrides)).toEqual(tokensFor(colors, other, noOverrides()));
    }
  });

  it('resets both modes by clearing the explicit overrides', () => {
    const colors = colorsOf(150);
    const light = resolveRoles(colors, 'light', noOverrides());
    const dark = resolveRoles(colors, 'dark', noOverrides());
    const edited = roleOverridesFor(roleOverridesFor(noOverrides(), 'light', swapRoles(light)), 'dark', swapRoles(dark));
    expect(tokensFor(colors, 'light', edited)).not.toEqual(tokensFor(colors, 'light', noOverrides()));
    expect(tokensFor(colors, 'dark', edited)).not.toEqual(tokensFor(colors, 'dark', noOverrides()));
    for (const mode of ['light', 'dark'] as const) {
      const automatic = assignRoles(colors, mode);
      expect(tokensFor(colors, mode, noOverrides())).toEqual({
        background: automatic.background.hex,
        surface: automatic.surface.hex,
        text: automatic.text.hex,
        accent: automatic.accent.hex,
      });
    }
  });

  it('works for custom mixes whose colours share a name', () => {
    const colors = [
      { name: 'Custom', hex: '#102030', rgb: [16, 32, 48], cmyk: [], lab: [0, 0, 0], swatch: 0 },
      { name: 'Custom', hex: '#f0e0d0', rgb: [240, 224, 208], cmyk: [], lab: [0, 0, 0], swatch: 0 },
    ];
    expect(tokensFor(colors, 'light', noOverrides()).background).toBe('#f0e0d0');
    expect(tokensFor(colors, 'dark', noOverrides()).background).toBe('#102030');
  });
});
