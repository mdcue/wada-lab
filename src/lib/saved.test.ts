import { describe, expect, it } from 'vitest';
import { loadSaved, saveSaved, type SavedItem } from './saved';

const valid: SavedItem[] = [
  { kind: 'plate', id: 14 },
  { kind: 'custom', id: 'c-k3j9x2a', title: 'My mix', colors: [{ name: 'Custom', hex: '#00978d' }, { name: 'Paper', hex: '#ffffff' }] },
];

describe('saved palette storage (§4.12)', () => {
  it('loads valid plates and custom mixes', () => {
    expect(loadSaved(JSON.stringify({ version: 1, items: valid }))).toEqual(valid);
  });

  it('returns an empty list for missing, malformed or hostile data without throwing', () => {
    for (const raw of [null, '', '{', '[]', 'null', '42', '{"version":2,"items":[]}', '{"items":{}}', '{"items":[null]}']) {
      expect(loadSaved(raw)).toEqual([]);
    }
  });

  it('drops invalid items and keeps the valid ones', () => {
    const raw = JSON.stringify({
      version: 1,
      items: [
        { kind: 'plate', id: 0 },
        { kind: 'plate', id: 349 },
        { kind: 'plate', id: 14.5 },
        { kind: 'plate', id: '14' },
        { kind: 'custom', id: 'evil', title: 'x', colors: [] },
        { kind: 'custom', id: 'c-k3j9x2a', title: 'x'.repeat(61), colors: [{ name: 'a', hex: '#00978d' }] },
        { kind: 'custom', id: 'c-k3j9x2a', title: 'x', colors: [{ name: 'a'.repeat(41), hex: '#00978d' }] },
        { kind: 'custom', id: 'c-k3j9x2a', title: 'x', colors: [{ name: 'a', hex: 'red' }] },
        valid[0],
        valid[1],
      ],
    });
    expect(loadSaved(raw)).toEqual(valid);
  });

  it('accepts two to four custom colours and no more than 200 items', () => {
    const item: SavedItem = {
      kind: 'custom', id: 'c-abcdef12', title: 'Mix', colors: [
        { name: 'A', hex: '#00978d' }, { name: 'B', hex: '#ffffff' },
      ],
    };
    const raw = JSON.stringify({ version: 1, items: [{ kind: 'custom', id: item.id, title: 'x'.repeat(60), colors: item.colors }] });
    expect(loadSaved(raw)).toHaveLength(1);
    const many = JSON.stringify({ version: 1, items: Array.from({ length: 300 }, () => valid[0]) });
    expect(loadSaved(many)).toHaveLength(200);
  });

  it('round-trips through saveSaved', () => {
    expect(loadSaved(saveSaved(valid))).toEqual(valid);
  });

  it('never lets hostile names escape a string when serialised', () => {
    const hostile: SavedItem = {
      kind: 'custom', id: 'c-abcdef12', title: '*/ body{display:none} /*',
      colors: [{ name: '"}; alert(1); //', hex: '#00978d' }, { name: 'Paper', hex: '#ffffff' }],
    };
    const parsed = loadSaved(saveSaved([hostile]));
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toEqual(hostile);
    expect(JSON.parse(saveSaved([hostile])).items[0].title).toBe(hostile.title);
  });
});
