import { describe, it, expect } from 'vitest';
import {
  detectEpochUnit,
  epochToMs,
  formatDateInZone,
  getCalendarBreakdown,
  getMonthDaysInYear,
  wrapCircadianShift,
  zonedWallClockToDate,
} from '@/lib/utilities/utility-helpers';

describe('utility-helpers pure time, timezone and calendar logic', () => {
  it('wraps circadian timezone shift cleanly across the International Date Line', () => {
    expect(wrapCircadianShift(19)).toBe(-5);
    expect(wrapCircadianShift(-19)).toBe(5);
    expect(wrapCircadianShift(5.5)).toBe(5.5);
    expect(wrapCircadianShift(12)).toBe(12);
    expect(wrapCircadianShift(-12)).toBe(12);
  });

  it('converts wall-clock timestamps in explicit IANA zones accurately', () => {
    // UTC 12:00 vs Asia/Kolkata (+05:30 -> UTC 06:30)
    const utcDate = zonedWallClockToDate('2026-06-15T12:00', 'UTC');
    const istDate = zonedWallClockToDate('2026-06-15T12:00', 'Asia/Kolkata');
    expect(utcDate).not.toBeNull();
    expect(istDate).not.toBeNull();
    const diffHours = (utcDate!.getTime() - istDate!.getTime()) / 3600000;
    expect(diffHours).toBeCloseTo(5.5, 2);
  });

  it('calculates calendar breakdown and workdays vs weekend days', () => {
    const start = new Date(2026, 0, 1); // Jan 1, 2026 (Thu)
    const end = new Date(2026, 0, 7); // Jan 7, 2026 (Wed) -> 7 inclusive days: 5 weekdays + 2 weekend
    const bd = getCalendarBreakdown(start, end);
    expect(bd.years).toBe(0);
    expect(bd.months).toBe(0);
    expect(bd.days).toBe(6);
    expect(bd.workdays).toBe(5);
    expect(bd.weekendDays).toBe(2);
  });

  it('detects seconds, milliseconds, microseconds, and nanoseconds cleanly', () => {
    expect(detectEpochUnit('1718578549')).toBe('seconds');
    expect(detectEpochUnit('1718578549000')).toBe('milliseconds');
    expect(detectEpochUnit('1718578549000000')).toBe('microseconds');
    expect(detectEpochUnit('1718578549000000000')).toBe('nanoseconds');
    expect(epochToMs(1718578549000000000, 'nanoseconds')).toBe(1718578549000);
  });

  it('formats dates cleanly when tz is local without throwing RangeError', () => {
    const sample = new Date('2026-06-15T12:00:00Z');
    const localIso = formatDateInZone(sample, 'local', 'iso');
    const localReadable = formatDateInZone(sample, 'local', 'readable');
    expect(localIso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    expect(localReadable.length).toBeGreaterThan(10);
  });

  it('returns accurate 366-day and 365-day monthly day counts', () => {
    const leap = getMonthDaysInYear(true);
    expect(leap.reduce((s, m) => s + m.days, 0)).toBe(366);
    expect(leap[1].days).toBe(29);
    expect(leap[3].days).toBe(30); // April

    const normal = getMonthDaysInYear(false);
    expect(normal.reduce((s, m) => s + m.days, 0)).toBe(365);
  });
});
