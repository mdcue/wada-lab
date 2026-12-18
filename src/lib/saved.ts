export type SavedColor = { name: string; hex: string };
export type SavedItem =
  | { kind: 'plate'; id: number }
  | { kind: 'custom'; id: string; title: string; colors: SavedColor[] };

export const SAVED_KEY = 'wada-lab:v1:saved';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const validColor = (value: unknown): value is SavedColor =>
  isObject(value) &&
  typeof value.name === 'string' && value.name.length > 0 && value.name.length <= 40 &&
  typeof value.hex === 'string' && /^#[0-9a-f]{6}$/.test(value.hex);

function validItem(value: unknown): value is SavedItem {
  if (!isObject(value)) return false;
  if (value.kind === 'plate') {
    return typeof value.id === 'number' && Number.isInteger(value.id) && value.id >= 1 && value.id <= 348;
  }
  if (value.kind === 'custom') {
    return typeof value.id === 'string' && /^c-[a-z0-9]{6,12}$/.test(value.id) &&
      typeof value.title === 'string' && value.title.length <= 60 &&
      Array.isArray(value.colors) && value.colors.length >= 2 && value.colors.length <= 4 &&
      value.colors.every(validColor);
  }
  return false;
}

/** Corrupt or hostile payloads are dropped item by item; this never throws. */
export function loadSaved(raw: string | null): SavedItem[] {
  try {
    const data: unknown = JSON.parse(raw ?? '');
    if (!isObject(data) || data.version !== 1 || !Array.isArray(data.items)) return [];
    return data.items.filter(validItem).slice(0, 200) as SavedItem[];
  } catch {
    return [];
  }
}

export function saveSaved(items: SavedItem[]): string {
  return JSON.stringify({ version: 1, items });
}
