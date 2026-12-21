import { describe, expect, it } from 'vitest';
import { buildHash, parseHash } from './hash';

const base = { tab: 'combinations' as const, plate: null, mode: 'light' as const, theme: null };

describe('URL hash whitelist (§4.12)', () => {
  it('reads an allowed tab', () => {
    expect(parseHash('#tab=saved')).toEqual({ ...base, tab: 'saved' });
  });

  it('reads a plate, a preview mode and the app theme', () => {
    expect(parseHash('#tab=combinations&plate=14&mode=light&theme=ink')).toEqual({ ...base, plate: 14, theme: 'ink' });
    expect(parseHash('#plate=14&mode=dark&theme=paper')).toEqual({ ...base, plate: 14, mode: 'dark', theme: 'paper' });
  });

  it('opens everything dark when a link only says mode=dark', () => {
    expect(parseHash('#tab=combinations&plate=14&mode=dark')).toEqual({ ...base, plate: 14, mode: 'dark', theme: 'ink' });
  });

  it('leaves the visitor\'s own theme alone when a link says nothing about it', () => {
    expect(parseHash('#plate=14').theme).toBeNull();
    expect(parseHash('#plate=14&mode=light').theme).toBeNull();
  });

  it('ignores unknown tabs, plates, modes, themes and free text', () => {
    for (const hash of [
      '#tab=evil', '#plate=999', '#plate=0', '#plate=2.5', '#plate=abc', '#mode=sepia', '#theme=neon',
      '#hello', '#tab=evil&title=<script>',
    ]) {
      expect(parseHash(hash)).toEqual(base);
    }
    expect(parseHash('#tab=saved&title=<script>')).toEqual({ ...base, tab: 'saved' });
    expect(parseHash('#plate=14&custom=%7B%7D')).toEqual({ ...base, plate: 14 });
  });

  it('is independent of parameter order and ignores duplicates after the first', () => {
    expect(parseHash('#mode=dark&plate=14&tab=colours')).toEqual({ tab: 'colours', plate: 14, mode: 'dark', theme: 'ink' });
  });

  it('builds only whitelisted values, and round-trips', () => {
    expect(buildHash({ tab: 'saved', plate: null, mode: 'dark', theme: 'ink' })).toBe('#tab=saved');
    expect(buildHash({ tab: 'combinations', plate: 14, mode: 'dark' })).toBe('#tab=combinations&plate=14&mode=dark');
    const link = buildHash({ tab: 'combinations', plate: 14, mode: 'light', theme: 'ink' });
    expect(link).toBe('#tab=combinations&plate=14&mode=light&theme=ink');
    expect(parseHash(link)).toEqual({ tab: 'combinations', plate: 14, mode: 'light', theme: 'ink' });
  });
});
