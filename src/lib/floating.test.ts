import { describe, expect, it } from 'vitest';
import { centred, clampPosition, EDGE, isOutside } from './floating';

describe('floating dialog placement', () => {
  it('centres a box in the viewport', () => {
    expect(centred(1000, 600, 1440, 900)).toEqual({ left: 220, top: 150 });
  });

  it('keeps a box that is nearly as large as the viewport on screen', () => {
    const { left, top } = centred(1430, 890, 1440, 900);
    expect(left).toBeGreaterThanOrEqual(EDGE);
    expect(top).toBeGreaterThanOrEqual(EDGE);
  });

  it('never lets a drag push the box off any edge', () => {
    expect(clampPosition(-500, -500, 400, 300, 1440, 900)).toEqual({ left: EDGE, top: EDGE });
    expect(clampPosition(5000, 5000, 400, 300, 1440, 900)).toEqual({ left: 1440 - 400 - EDGE, top: 900 - 300 - EDGE });
  });

  it('copes with a box larger than the viewport', () => {
    expect(clampPosition(100, 100, 2000, 2000, 800, 600)).toEqual({ left: EDGE, top: EDGE });
  });

  it('tells a backdrop click from a click on the box or its resize corner', () => {
    const rect = { left: 100, right: 500, top: 50, bottom: 350 };
    expect(isOutside(rect, 10, 10)).toBe(true);
    expect(isOutside(rect, 300, 200)).toBe(false);
    expect(isOutside(rect, 499, 349)).toBe(false);
    expect(isOutside(rect, 501, 200)).toBe(true);
  });
});
