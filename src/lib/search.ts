import type { Combo } from './color';

export type SearchKind = 'plate' | 'hex' | 'name' | 'ignored';

// The shape of the trimmed query decides what it means (section 4.10).
export function parseSearch(raw: string): { kind: SearchKind; value: string } {
  const value = raw.trim().toLowerCase();
  if (!value) return { kind: 'ignored', value: '' };

  const bare = value.startsWith('#') ? value.slice(1) : value;
  if (!bare) return { kind: 'ignored', value };

  // 1-3 digits mean a plate; an all-digit hex needs at least four characters.
  if (/^\d{1,3}$/.test(bare)) return { kind: 'plate', value: bare };
  if (/^[0-9a-f]{2,6}$/.test(bare)) return { kind: 'hex', value: bare };
  if (value.length >= 2) return { kind: 'name', value };
  return { kind: 'ignored', value };
}

export function searchCombos(combos: Combo[], raw: string): Combo[] {
  const { kind, value } = parseSearch(raw);
  if (kind === 'ignored') return combos;
  if (kind === 'plate') return combos.filter((combo) => combo.id === Number(value));
  if (kind === 'hex') {
    return combos.filter((combo) => combo.colors.some((color) => color.hex.slice(1).toLowerCase().includes(value)));
  }
  return combos.filter((combo) => combo.colors.some((color) => color.name.toLowerCase().includes(value)));
}
