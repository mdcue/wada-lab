export type WadaColor = {
  name: string;
  hex: string;
  rgb: number[];
  cmyk: number[];
  lab: number[];
  swatch: number;
};

export type Combo = {
  id: number;
  count: number;
  bestContrast: number;
  tier: string;
  collections: number[];
  colors: WadaColor[];
};

export type Mode = 'light' | 'dark';
export type RoleName = 'background' | 'surface' | 'text' | 'accent';
export type Roles = Record<RoleName, WadaColor>;
export type Tier = 'AAA' | 'AA' | 'large' | 'none';

/** Accepts #rrggbb, rrggbb, #rgb or rgb (any case) and returns lowercase #rrggbb, or null if it is not a colour. */
export function normaliseHex(text: string): string | null {
  const raw = text.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(raw)) return '#' + raw.split('').map((digit) => digit + digit).join('').toLowerCase();
  if (/^[0-9a-f]{6}$/i.test(raw)) return '#' + raw.toLowerCase();
  return null;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

export function rgbToHex(rgb: number[]): string {
  return '#' + rgb.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

const linearise = (v: number): number => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * linearise(r) + 0.7152 * linearise(g) + 0.0722 * linearise(b);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function tier(ratio: number): Tier {
  return ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'large' : 'none';
}

/** Display only: truncate, never round, so 4.49 reads 4.4 (section 4.2). */
export function ratioText(ratio: number): string {
  return (Math.floor(ratio * 10) / 10).toFixed(1);
}

/** The only display format for a contrast ratio across the app. */
export function formatRatio(ratio: number): string {
  return `${ratioText(ratio)}:1`;
}

export function assignRoles(colors: WadaColor[], mode: Mode): Roles {
  const sorted = [...colors].sort((a, b) => luminance(a.hex) - luminance(b.hex));
  const light = mode === 'light';
  // sorted runs darkest to lightest.
  const background = light ? sorted[sorted.length - 1] : sorted[0];
  const text = light ? sorted[0] : sorted[sorted.length - 1];
  const spare = sorted.slice(1, -1);
  return {
    background,
    surface: (light ? spare[0] : spare[spare.length - 1]) ?? background,
    text,
    accent: (light ? spare[1] : spare[0]) ?? text,
  };
}

function hsl(hex: string): { h: number; s: number } {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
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
}

export function toneTags(colors: WadaColor[]): { warm: boolean; light: boolean; vivid: boolean } {
  const values = colors.map((c) => hsl(c.hex));
  const x = values.reduce((sum, v) => sum + Math.cos((v.h * Math.PI) / 180) * v.s, 0);
  const y = values.reduce((sum, v) => sum + Math.sin((v.h * Math.PI) / 180) * v.s, 0);
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const avgLum = colors.reduce((sum, c) => sum + luminance(c.hex), 0) / colors.length;
  const avgSat = values.reduce((sum, v) => sum + v.s, 0) / values.length;
  const achromatic = Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9;
  return {
    warm: !achromatic && (hue < 90 || hue >= 330),
    light: avgLum >= 0.5,
    vivid: avgSat >= 0.5,
  };
}
