import { describe, expect, it } from 'vitest';
import { stackPages } from '@/lib/image/fit-pixels';
import { placeOnPage } from './page-layout';

describe('picture on a page', () => {
  it('keeps the old behaviour for "same as picture"', () => {
    expect(placeOnPage({ width: 800, height: 600 }, { paper: 'fit', orientation: 'portrait', margin: 'large' })).toEqual({ page: [800, 600], x: 0, y: 0, width: 800, height: 600 });
  });

  it('centres the picture on A4, turns wide pictures and never stretches', () => {
    const wide = placeOnPage({ width: 4000, height: 2000 }, { paper: 'a4', orientation: 'auto', margin: 'small' });
    expect(wide.page).toEqual([841.89, 595.28]);
    expect(wide.width / wide.height).toBeCloseTo(2, 6);
    expect(wide.x).toBeCloseTo(20, 6);
    expect(wide.y * 2 + wide.height).toBeCloseTo(595.28, 6);
    const forced = placeOnPage({ width: 4000, height: 2000 }, { paper: 'a4', orientation: 'portrait', margin: 'none' });
    expect(forced.page).toEqual([595.28, 841.89]);
    expect(forced.width).toBeCloseTo(595.28, 6);
  });

  it('joins pages without gaps and stays inside the browser limit', () => {
    const small = stackPages([{ width: 100, height: 200 }, { width: 50, height: 50 }]);
    expect(small).toEqual({ width: 100, height: 300, slots: [{ y: 0, height: 200 }, { y: 200, height: 100 }], reduced: false });
    const big = stackPages(Array.from({ length: 40 }, () => ({ width: 2480, height: 3508 })));
    expect(big.reduced).toBe(true);
    expect(big.height).toBeLessThanOrEqual(16_000);
    expect(big.width * big.height).toBeLessThanOrEqual(16_000_000);
  });
});
