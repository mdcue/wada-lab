import { describe, expect, it } from 'vitest';
import {
  assignRoles,
  contrast,
  formatRatio,
  hexToRgb,
  luminance,
  ratioText,
  rgbToHex,
  tier,
  toneTags,
  type WadaColor, normaliseHex } from './color';

const color = (name: string, hex: string): WadaColor => ({
  name,
  hex,
  rgb: hexToRgb(hex),
  cmyk: [0, 0, 0, 0],
  lab: [0, 0, 0],
  swatch: 0,
});

describe('hex conversion', () => {
  it('round-trips hex and rgb', () => {
    expect(hexToRgb('#f9c1ce')).toEqual([249, 193, 206]);
    expect(rgbToHex([249, 193, 206])).toBe('#f9c1ce');
  });
});

describe('ratioText', () => {
  it('truncates rather than rounds to one decimal', () => {
    expect(ratioText(4.49)).toBe('4.4');
    expect(ratioText(2.23)).toBe('2.2');
    expect(ratioText(7)).toBe('7.0');
  });
});

describe('formatRatio', () => {
  it('uses the shared floored one-decimal format with the ratio suffix', () => {
    expect(formatRatio(5.998)).toBe('5.9:1');
    expect(formatRatio(4.49)).toBe('4.4:1');
    expect(formatRatio(21)).toBe('21.0:1');
  });

  it('never overstates a ratio or its pass level at a threshold', () => {
    expect(formatRatio(7 - 0.001)).toBe('6.9:1');
    expect(tier(7 - 0.001)).toBe('AA');
    expect(formatRatio(4.5 - 0.001)).toBe('4.4:1');
    expect(tier(4.5 - 0.001)).toBe('large');
    expect(formatRatio(3 - 0.001)).toBe('2.9:1');
    expect(tier(3 - 0.001)).toBe('none');
  });
});

describe('contrast', () => {
  it('is 21:1 for black on white', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });

  it('passes AA at about 4.54:1 for #767676 on white', () => {
    expect(contrast('#767676', '#FFFFFF')).toBeCloseTo(4.54, 1);
    expect(tier(contrast('#767676', '#FFFFFF'))).toBe('AA');
  });

  it('fails AA at about 4.48:1 for #777777 on white', () => {
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1);
    expect(tier(contrast('#777777', '#FFFFFF'))).toBe('large');
  });

  it('is symmetric', () => {
    expect(contrast('#123456', '#abcdef')).toBeCloseTo(contrast('#abcdef', '#123456'), 10);
  });

  it('ranks tiers at the 3, 4.5 and 7 boundaries', () => {
    expect(tier(2.99)).toBe('none');
    expect(tier(3)).toBe('large');
    expect(tier(4.5)).toBe('AA');
    expect(tier(7)).toBe('AAA');
  });
});

describe('luminance', () => {
  it('is 1 for white and 0 for black', () => {
    expect(luminance('#FFFFFF')).toBeCloseTo(1, 5);
    expect(luminance('#000000')).toBeCloseTo(0, 5);
  });
});

describe('role assignment', () => {
  const three = [color('light', '#ffffff'), color('mid', '#808080'), color('dark', '#000000')];

  it('uses the lightest as background and darkest as text in light mode', () => {
    const roles = assignRoles(three, 'light');
    expect(roles.background.name).toBe('light');
    expect(roles.text.name).toBe('dark');
    expect(roles.surface.name).toBe('mid');
  });

  it('swaps background and text in dark mode', () => {
    const roles = assignRoles(three, 'dark');
    expect(roles.background.name).toBe('dark');
    expect(roles.text.name).toBe('light');
    expect(roles.surface.name).toBe('mid');
  });

  it('reuses the other role when a two-colour set has no spare colour', () => {
    const roles = assignRoles([color('light', '#ffffff'), color('dark', '#000000')], 'light');
    expect(roles.surface.hex).toBe(roles.background.hex);
    expect(roles.accent.hex).toBe(roles.text.hex);
  });
});

describe('derived tone tags', () => {
  it('labels warm sets warm and cool sets cool', () => {
    expect(toneTags([color('red', '#ff0000'), color('orange', '#ff8800')]).warm).toBe(true);
    expect(toneTags([color('blue', '#0000ff'), color('green', '#008800')]).warm).toBe(false);
  });

  it('labels light sets light and dark sets dark', () => {
    expect(toneTags([color('white', '#ffffff'), color('cream', '#f0f0f0')]).light).toBe(true);
    expect(toneTags([color('black', '#000000'), color('ink', '#111111')]).light).toBe(false);
  });

  it('labels saturated sets vivid and grey sets muted', () => {
    expect(toneTags([color('red', '#ff0000'), color('blue', '#0000ff')]).vivid).toBe(true);
    expect(toneTags([color('grey', '#808080'), color('grey2', '#909090')]).vivid).toBe(false);
  });
});

describe('normaliseHex', () => {
  it('accepts six and three digit codes with or without the hash, in any case', () => {
    expect(normaliseHex('#0093A5')).toBe('#0093a5');
    expect(normaliseHex('0093a5')).toBe('#0093a5');
    expect(normaliseHex(' #abc ')).toBe('#aabbcc');
    expect(normaliseHex('FFF')).toBe('#ffffff');
  });

  it('rejects anything that is not a colour', () => {
    for (const text of ['', '#', '#12', '#1234', '#12345', '#1234567', '#gggggg', 'red', '#12 456', '<script>']) {
      expect(normaliseHex(text)).toBeNull();
    }
  });
});
