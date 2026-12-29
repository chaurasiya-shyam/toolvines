import { describe, expect, it } from 'vitest';
import { bestLayout, layoutsFor, placeCells, stitch } from './collage-layouts';
import { cropFor, dragFraming, zoomFraming } from './frame';

describe('collage layouts', () => {
  it('gives every photo a place and leaves no holes, for 1 to 30 photos', () => {
    for (let count = 1; count <= 30; count++) {
      const layouts = layoutsFor(count);
      expect(layouts.length).toBeGreaterThan(count === 1 ? 0 : 1);
      expect(new Set(layouts.map((l) => l.id)).size).toBe(layouts.length);
      for (const { cells } of layouts) {
        expect(cells).toHaveLength(count);
        expect(cells.reduce((sum, c) => sum + c.w * c.h, 0)).toBeCloseTo(1, 6);
        for (const c of cells) {
          expect(c.x).toBeGreaterThanOrEqual(-1e-9);
          expect(c.y).toBeGreaterThanOrEqual(-1e-9);
          expect(c.x + c.w).toBeLessThanOrEqual(1 + 1e-9);
          expect(c.y + c.h).toBeLessThanOrEqual(1 + 1e-9);
        }
      }
    }
  });
  it('puts two tall photos side by side and two wide photos one above the other', () => {
    expect(bestLayout([0.6, 0.6], 1)!.cells[0]).toMatchObject({ w: 0.5, h: 1 });
    expect(bestLayout([1.7, 1.7], 1)!.cells[0]).toMatchObject({ w: 1, h: 0.5 });
  });
  it('keeps the same gap between photos and at the edge', () => {
    const [a, b] = placeCells(layoutsFor(2).find((l) => l.id === 'columns-1' || l.cells[0].h === 1)!.cells, 1000, 1000, 20);
    expect(a.x).toBe(20);
    expect(b.x - (a.x + a.w)).toBeCloseTo(20);
    expect(1000 - (b.x + b.w)).toBeCloseTo(20);
  });
  it('joins photos without cutting them', () => {
    const strip = stitch([2, 0.5], 'down', 1000, 10);
    expect(strip.width).toBe(1000);
    strip.cells.forEach((cell, i) => expect(cell.w / cell.h).toBeCloseTo([2, 0.5][i], 5));
    expect(stitch(Array(30).fill(0.4), 'down', 2000, 0).height).toBeLessThanOrEqual(12000);
  });
});

describe('framing', () => {
  it('always covers the frame', () => {
    for (const zoom of [0.2, 1, 3]) {
      const c = cropFor(1600, 1200, 500, 900, { zoom, x: 2, y: -1 });
      expect(c.sx + c.sw).toBeLessThanOrEqual(1600.0001);
      expect(c.sy).toBeGreaterThanOrEqual(0);
      expect(c.sw / c.sh).toBeCloseTo(500 / 900, 5);
    }
  });
  it('follows the finger and stops at the edge', () => {
    const start = { zoom: 1, x: 0.5, y: 0.5 };
    const moved = dragFraming(2000, 1000, 100, 100, start, 10, 0);
    const before = cropFor(2000, 1000, 100, 100, start);
    expect(before.sx - cropFor(2000, 1000, 100, 100, moved).sx).toBeCloseTo(100);
    expect(dragFraming(2000, 1000, 100, 100, start, 9999, 0).x).toBe(0);
  });
  it('zooms around the middle', () => {
    const before = cropFor(2000, 1000, 100, 100, { zoom: 2, x: 0.3, y: 0.6 });
    const after = cropFor(2000, 1000, 100, 100, zoomFraming(2000, 1000, 100, 100, { zoom: 2, x: 0.3, y: 0.6 }, 3));
    expect(after.sx + after.sw / 2).toBeCloseTo(before.sx + before.sw / 2);
    expect(after.sy + after.sh / 2).toBeCloseTo(before.sy + before.sh / 2);
  });
});
