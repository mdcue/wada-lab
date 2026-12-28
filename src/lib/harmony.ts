export type BuilderSlot = { hex: string; name: string; locked: boolean; autoName?: boolean };
export type HarmonyMode = 'free' | 'complementary' | 'triadic' | 'analogous';

export const HARMONY_OFFSETS: Record<Exclude<HarmonyMode, 'free'>, [number, number, number, number]> = {
  complementary: [0, 180, 30, 210],
  triadic: [0, 120, 240, 60],
  analogous: [0, 30, 330, 60],
};

export function harmonyHues(mode: HarmonyMode, baseHue: number): number[] {
  if (mode === 'free') return [baseHue, baseHue, baseHue, baseHue];
  return HARMONY_OFFSETS[mode].map((offset) => (baseHue + offset) % 360);
}

export function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = light - c / 2;
  const parts =
    hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] :
    hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + parts.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}

/** The visible gradient painted on a tone slider's track: the hue at its darkest, mid and lightest stops. Shared by WheelStudio and the Custom Builder, in both themes. */
export function toneSliderGradient(hue: number, sat: number): string {
  return `linear-gradient(to right, hsl(${hue} ${sat}% 18%), hsl(${hue} ${sat}% 50%), hsl(${hue} ${sat}% 85%))`;
}

export function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const hue = d === 0 ? 0 : max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  const light = (max + min) / 2;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * light - 1));
  return [Math.round((hue + 360) % 360), Math.round(sat * 100), Math.round(light * 100)];
}

/** Applies harmony to unlocked slots only; slot 2 takes the opposite lightness to the base tone. */
export function applyHarmony(slots: BuilderSlot[], mode: HarmonyMode, tone: number, baseHue: number): BuilderSlot[] {
  if (mode === 'free') return slots;
  const hues = harmonyHues(mode, baseHue);
  return slots.map((slot, index) => {
    if (slot.locked) return slot;
    const lightness = index === 1 ? (tone < 50 ? 84 : 20) : tone;
    const saturation = index === 1 ? 72 : hexToHsl(slot.hex)[1] || 70;
    const hex = hslToHex(hues[index], saturation, lightness);
    // A generated colour is the user's own, never one of Wada's inks. Keep a typed name.
    return {
      hex,
      name: slot.autoName === false ? slot.name : 'Custom',
      locked: false,
      autoName: slot.autoName,
    };
  });
}
