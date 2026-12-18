import raw from '../data/combos.json';
import { toneTags, type Combo, type WadaColor } from './color';

export const combos: Combo[] = raw;

export const comboById = new Map(combos.map((combo) => [combo.id, combo]));

export const comboTags = new Map(combos.map((combo) => [combo.id, toneTags(combo.colors)]));

export const combosByColor = new Map<string, Combo[]>();
for (const combo of combos) {
  for (const member of combo.colors) {
    const list = combosByColor.get(member.name) ?? [];
    list.push(combo);
    combosByColor.set(member.name, list);
  }
}

export const allColors: WadaColor[] = [...new Map(combos.flatMap((c) => c.colors).map((c) => [c.name, c])).values()];
export const colorsByCollection = new Map<number, WadaColor[]>();
for (const color of allColors) {
  const list = colorsByCollection.get(color.swatch) ?? [];
  list.push(color);
  colorsByCollection.set(color.swatch, list);
}

// Descriptions of the six source swatch collections, derived from the colour values, not book titles.
export const collectionNames = [
  'Reds & pinks',
  'Yellows & browns',
  'Greens',
  'Blues',
  'Violets & purples',
  'Neutrals',
];

export type FilterState = {
  counts: number[];
  tones: string[];
  tiers: string[];
  collections: number[];
  query: string;
  savedOnly: boolean;
};

export const emptyFilters: FilterState = {
  counts: [],
  tones: [],
  tiers: [],
  collections: [],
  query: '',
  savedOnly: false,
};

export const tierOrder = ['AAA', 'AA', 'large', 'none'];
export const tierLabels: Record<string, string> = {
  AAA: 'AAA (7 : 1 or more)',
  AA: 'AA (4.5 to 7)',
  large: 'Large (3 to 4.5)',
  none: 'None (under 3)',
};
export const toneLabels: Record<string, string> = {
  warm: 'warm',
  cool: 'cool',
  light: 'light',
  dark: 'dark',
  vivid: 'vivid',
  muted: 'muted',
};
