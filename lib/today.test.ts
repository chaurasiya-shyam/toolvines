import { expect, test } from 'vitest';
import { dayString } from './today';

test('uses the local day, not the UTC day', () => {
  expect(dayString(new Date(2026, 11, 30, 0, 5))).toBe('2026-12-30');
  expect(dayString(new Date(2027, 0, 1, 23, 59))).toBe('2027-01-01');
});
