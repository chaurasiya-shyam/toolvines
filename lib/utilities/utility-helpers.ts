// Shared pure utilities for ToolVines standalone utility tools

export function getTimezoneOffsetHours(tz: string, date: Date): number {
  if (tz === 'local') {
    return -date.getTimezoneOffset() / 60;
  }
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const getVal = (type: string) =>
      parseInt(parts.find((p) => p.type === type)?.value || '0', 10);

    const year = getVal('year');
    const month = getVal('month');
    const day = getVal('day');
    let hour = getVal('hour');
    const minute = getVal('minute');
    const second = getVal('second');
    if (hour === 24) hour = 0;

    const localUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    const actualUtc = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds()
    );
    return (localUtc - actualUtc) / 3600000;
  } catch {
    return 0;
  }
}

/** Convert a wall-clock YYYY-MM-DDTHH:mm string in a specific IANA timezone to the exact UTC Date */
export function zonedWallClockToDate(dtStr: string, timezone: string): Date | null {
  if (!dtStr) return null;
  if (timezone === 'local') {
    const d = new Date(dtStr);
    return Number.isFinite(d.getTime()) ? d : null;
  }
  const m = dtStr.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) {
    const d = new Date(dtStr);
    return Number.isFinite(d.getTime()) ? d : null;
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6] || '0');

  const guessUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const offset1 = getTimezoneOffsetHours(timezone, new Date(guessUtcMs));
  const refined1 = guessUtcMs - offset1 * 3600000;
  const offset2 = getTimezoneOffsetHours(timezone, new Date(refined1));
  const finalMs = guessUtcMs - offset2 * 3600000;
  const out = new Date(finalMs);
  return Number.isFinite(out.getTime()) ? out : null;
}

/** Shortest circadian shift in hours wrapped to [-12, +12] */
export function wrapCircadianShift(rawHoursDiff: number): number {
  let diff = rawHoursDiff;
  while (diff > 12) diff -= 24;
  while (diff <= -12) diff += 24;
  return Number(diff.toFixed(2));
}

export function getCalendarBreakdown(
  startDate: Date,
  endDate: Date
): { years: number; months: number; days: number; workdays: number; weekendDays: number } {
  const [a, b] =
    startDate.getTime() <= endDate.getTime() ? [startDate, endDate] : [endDate, startDate];

  let years = b.getFullYear() - a.getFullYear();
  let months = b.getMonth() - a.getMonth();
  let days = b.getDate() - a.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(b.getFullYear(), b.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  // Count weekday vs weekend dates (bounded cleanly at 40k days ~ 109 years to prevent hangs)
  const daySpan = Math.floor((b.getTime() - a.getTime()) / 86400000);
  let workdays = 0;
  let weekendDays = 0;
  if (daySpan <= 40000) {
    const cursor = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    const endDay = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    while (cursor <= endDay) {
      const dow = cursor.getDay();
      if (dow === 0 || dow === 6) weekendDays++;
      else workdays++;
      cursor.setDate(cursor.getDate() + 1);
    }
  } else {
    const totalDaysApprox = daySpan + 1;
    weekendDays = Math.round((totalDaysApprox * 2) / 7);
    workdays = totalDaysApprox - weekendDays;
  }

  return { years, months, days, workdays, weekendDays };
}

export type EpochUnit = 'seconds' | 'milliseconds' | 'microseconds' | 'nanoseconds';

export function detectEpochUnit(numStr: string): EpochUnit {
  const digits = numStr.trim().replace(/^[+-]/, '').split('.')[0];
  const len = digits.length;
  if (len >= 18) return 'nanoseconds';
  if (len >= 15) return 'microseconds';
  if (len >= 12) return 'milliseconds';
  return 'seconds';
}

export function epochToMs(rawNum: number, unit: EpochUnit): number {
  switch (unit) {
    case 'nanoseconds':
      return rawNum / 1e6;
    case 'microseconds':
      return rawNum / 1e3;
    case 'milliseconds':
      return rawNum;
    case 'seconds':
    default:
      return rawNum * 1000;
  }
}

export function formatDateInZone(
  date: Date,
  tz: string,
  format: 'iso' | 'readable' | 'utc'
): string {
  if (!Number.isFinite(date.getTime())) return 'Invalid Date';
  if (format === 'utc') return date.toUTCString();
  if (format === 'iso') {
    if (tz === 'UTC') return date.toISOString();
    try {
      const targetTz = tz === 'local' ? undefined : tz;
      const parts = new Intl.DateTimeFormat('sv-SE', {
        ...(targetTz ? { timeZone: targetTz } : {}),
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(date);
      return parts.replace(' ', 'T');
    } catch {
      return date.toISOString();
    }
  }
  const targetTz = tz === 'local' ? undefined : tz;
  return date.toLocaleString('en-US', {
    ...(targetTz ? { timeZone: targetTz } : {}),
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });
}

export function getMonthDaysInYear(isLeap: boolean): { short: string; days: number }[] {
  return [
    { short: 'Jan', days: 31 },
    { short: 'Feb', days: isLeap ? 29 : 28 },
    { short: 'Mar', days: 31 },
    { short: 'Apr', days: 30 },
    { short: 'May', days: 31 },
    { short: 'Jun', days: 30 },
    { short: 'Jul', days: 31 },
    { short: 'Aug', days: 31 },
    { short: 'Sep', days: 30 },
    { short: 'Oct', days: 31 },
    { short: 'Nov', days: 30 },
    { short: 'Dec', days: 31 },
  ];
}
