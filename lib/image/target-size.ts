/**
 * Finds the highest setting (quality or scale, in whole percent) whose output fits the size limit.
 * File size grows with the setting, so halving the range needs about 7 encodes instead of up to 46.
 */
export async function fitToSize<T>(
  encode: (percent: number) => Promise<T>,
  sizeOf: (result: T) => number,
  targetBytes: number,
  { min = 5, max = 95 }: { min?: number; max?: number } = {},
): Promise<{ result: T; percent: number; found: boolean }> {
  const top = await encode(max);
  if (sizeOf(top) <= targetBytes || max <= min) {
    return { result: top, percent: max, found: sizeOf(top) <= targetBytes };
  }

  const bottom = await encode(min);
  if (sizeOf(bottom) > targetBytes) return { result: bottom, percent: min, found: false };

  let best = { result: bottom, percent: min, found: true };
  let low = min + 1;
  let high = max - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const trial = await encode(middle);
    if (sizeOf(trial) <= targetBytes) {
      best = { result: trial, percent: middle, found: true };
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return best;
}
