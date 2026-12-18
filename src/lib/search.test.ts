import { describe, expect, it } from 'vitest';
import rawCombos from '../data/combos.json';
import type { Combo } from './color';
import { emptyFilters } from './data';
import { filterCombos } from './filter';
import { parseSearch, searchCombos } from './search';

const combos = rawCombos as Combo[];
const ids = (items: Combo[]) => items.map((c) => c.id).sort((a, b) => a - b);

// Expected plates are computed straight from the JSON, sharing no code with search.ts.
const benzolHex = combos.flatMap((c) => c.colors).find((colour) => colour.name === 'Benzol Green')!.hex;
const benzolPlates = ids(combos.filter((c) => c.colors.some((colour) => colour.name === 'Benzol Green')));

describe('search rules (section 4.10)', () => {
  it('reads 14, 014 and #014 as the plate number and returns only that plate', () => {
    expect(ids(searchCombos(combos, '14'))).toEqual([14]);
    expect(ids(searchCombos(combos, '014'))).toEqual([14]);
    expect(ids(searchCombos(combos, '#014'))).toEqual([14]);
  });

  it('returns plates whose hex contains the query when it looks like hex', () => {
    expect(benzolPlates.length).toBeGreaterThan(0);
    expect(ids(searchCombos(combos, benzolHex.toLowerCase()))).toEqual(benzolPlates);
    expect(ids(searchCombos(combos, benzolHex.slice(1, 5).toLowerCase()))).toEqual(benzolPlates);
  });

  it('returns the same plates for a colour name query', () => {
    expect(ids(searchCombos(combos, 'benzol'))).toEqual(benzolPlates);
  });

  it('ignores case and surrounding spaces', () => {
    expect(ids(searchCombos(combos, '  BENZOL  '))).toEqual(benzolPlates);
  });

  it('ignores a one-letter query and returns every plate', () => {
    expect(searchCombos(combos, 'a')).toHaveLength(348);
    expect(searchCombos(combos, '')).toHaveLength(348);
  });

  it('reports the query kind so an empty result can suggest the other kinds', () => {
    expect(parseSearch('#014')).toEqual({ kind: 'plate', value: '014' });
    expect(parseSearch('#009b8a')).toEqual({ kind: 'hex', value: '009b8a' });
    expect(parseSearch('pale lem')).toEqual({ kind: 'name', value: 'pale lem' });
    expect(parseSearch('a')).toEqual({ kind: 'ignored', value: 'a' });
  });

  it('needs four or more digits before treating an all-digit query as hex', () => {
    expect(parseSearch('123').kind).toBe('plate');
    expect(parseSearch('1234').kind).toBe('hex');
  });

  it('returns no plate when a plate number is outside the book', () => {
    expect(searchCombos(combos, '999')).toHaveLength(0);
  });

  it('combines a search with the other filters by AND', () => {
    const filtered = filterCombos(combos, { ...emptyFilters, counts: [3] });
    const expected = ids(filtered.filter((c) => benzolPlates.includes(c.id)));
    const result = filterCombos(combos, { ...emptyFilters, counts: [3], query: 'benzol' });
    expect(ids(result)).toEqual(expected);
    expect(result.length).toBeLessThan(filtered.length);
  });
});
