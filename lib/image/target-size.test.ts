import { describe, expect, it, vi } from 'vitest';
import { fitToSize } from './target-size';

const run = async (target: number, range?: { min: number; max: number }) => {
  const encode = vi.fn(async (q: number) => q * 10);
  const out = await fitToSize(encode, (n) => n, target, range);
  return { ...out, calls: encode.mock.calls.length };
};

describe('fitToSize', () => {
  it('finds the highest setting under the limit for every limit', async () => {
    for (let target = 50; target < 950; target += 7) {
      const out = await run(target);
      expect(out.percent).toBe(Math.floor(target / 10));
      expect(out.found).toBe(true);
      expect(out.calls).toBeLessThanOrEqual(9);
    }
  });

  it('stops after one encode when the best setting already fits', async () => {
    expect(await run(5000)).toMatchObject({ percent: 95, found: true, calls: 1 });
  });

  it('returns the smallest result when nothing fits', async () => {
    expect(await run(10)).toMatchObject({ percent: 5, result: 50, found: false, calls: 2 });
  });

  it('respects a custom range', async () => {
    expect(await run(400, { min: 10, max: 80 })).toMatchObject({ percent: 40, found: true });
  });
});
