import { describe, expect, it } from 'vitest';
import { blurBlock, boundsOf, clampRect, commit, emptyHistory, markAt, moveMark, putMark, redo, undo, type Mark } from './markup';
import { fitPixels } from '@/lib/image/fit-pixels';

const picture = { w: 1600, h: 900 };
const measure = (text: string) => text.length * 20;
const mark = (over: Partial<Mark>): Mark => ({ id: 'a', kind: 'box', color: '#dc2626', size: 1, points: [{ x: 100, y: 100 }, { x: 300, y: 200 }], ...over });

describe('annotate image markup', () => {
  it('undoes, redoes and drops the redo branch after a new change', () => {
    const one = commit(emptyHistory(), { marks: [mark({})], crop: null });
    const two = commit(one, { marks: [mark({}), mark({ id: 'b' })], crop: null });
    expect(undo(two).doc.marks).toHaveLength(1);
    expect(redo(undo(two)).doc.marks).toHaveLength(2);
    expect(commit(undo(two), { marks: [], crop: null }).future).toHaveLength(0);
    expect(undo(emptyHistory()).doc.marks).toHaveLength(0);
  });

  it('replaces a mark in place so its order does not change', () => {
    const marks = putMark([mark({}), mark({ id: 'b' })], mark({ color: '#111827' }));
    expect(marks.map((m) => [m.id, m.color])).toEqual([['a', '#111827'], ['b', '#dc2626']]);
  });

  it('picks the mark on top and ignores empty space beside an arrow', () => {
    const arrow = mark({ id: 'arrow', kind: 'arrow', points: [{ x: 0, y: 0 }, { x: 400, y: 400 }] });
    const marks = [mark({}), arrow];
    expect(markAt(marks, { x: 150, y: 150 }, picture, 5, measure)?.id).toBe('arrow');
    expect(markAt(marks, { x: 280, y: 120 }, picture, 5, measure)?.id).toBe('a');
    expect(markAt([arrow], { x: 350, y: 50 }, picture, 5, measure)).toBeUndefined();
  });

  it('moves every point and measures text by its longest line', () => {
    expect(moveMark(mark({}), 10, -5).points).toEqual([{ x: 110, y: 95 }, { x: 310, y: 195 }]);
    const text = boundsOf(mark({ kind: 'text', text: 'hi\nlonger', points: [{ x: 5, y: 6 }] }), picture, measure);
    expect(text).toMatchObject({ x: 5, y: 6, w: 120 });
  });

  it('blurs one line of text down to about three rows of blocks', () => {
    expect(30 / blurBlock({ x: 0, y: 0, w: 400, h: 30 }, picture)).toBeLessThan(3);
    expect(300 / blurBlock({ x: 0, y: 0, w: 400, h: 300 }, picture)).toBeLessThanOrEqual(3);
  });

  it('keeps a crop inside the picture and large pictures inside the phone limit', () => {
    expect(clampRect({ x: -20, y: 10, w: 5000, h: 50 }, { x: 0, y: 0, ...picture })).toEqual({ x: 0, y: 10, w: 1600, h: 50 });
    const size = fitPixels(8000, 6000);
    expect(size.width * size.height).toBeLessThanOrEqual(16_000_000);
    expect(size.width / size.height).toBeCloseTo(4 / 3, 2);
    expect(fitPixels(1600, 900)).toEqual({ width: 1600, height: 900 });
  });
});
