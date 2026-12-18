import { describe, expect, it } from 'vitest';
import { buildHash, parseHash } from './hash';

describe('URL hash whitelist (§4.12)', () => {
  it('reads an allowed tab', () => {
    expect(parseHash('#tab=saved')).toEqual({ tab: 'saved', plate: null, mode: 'light' });
  });

  it('reads a plate and mode', () => {
    expect(parseHash('#tab=combinations&plate=14&mode=dark')).toEqual({ tab: 'combinations', plate: 14, mode: 'dark' });
  });

  it('ignores unknown tabs, plates, modes and free text', () => {
    const base = { tab: 'combinations' as const, plate: null, mode: 'light' as const };
    for (const hash of [
      '#tab=evil', '#plate=999', '#plate=0', '#plate=2.5', '#plate=abc', '#mode=sepia',
      '#hello', '#tab=evil&title=<script>',
    ]) {
      expect(parseHash(hash)).toEqual(base);
    }
    expect(parseHash('#tab=saved&title=<script>')).toEqual({ ...base, tab: 'saved' });
    expect(parseHash('#plate=14&custom=%7B%7D')).toEqual({ ...base, plate: 14 });
  });

  it('is independent of parameter order and ignores duplicates after the first', () => {
    expect(parseHash('#mode=dark&plate=14&tab=colours')).toEqual({ tab: 'colours', plate: 14, mode: 'dark' });
  });

  it('builds only whitelisted values', () => {
    expect(buildHash({ tab: 'saved', plate: null, mode: 'dark' })).toBe('#tab=saved');
    expect(buildHash({ tab: 'combinations', plate: 14, mode: 'dark' })).toBe('#tab=combinations&plate=14&mode=dark');
  });
});
