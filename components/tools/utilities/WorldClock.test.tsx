import { describe, expect, test } from 'vitest';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import WorldClock, { gapText, offsetMinutes } from './WorldClock';

defineToolTests({
  Component: WorldClock,
  toolId: 'world-clock',
});

describe('time differences', () => {
  test('follow summer time', () => {
    expect(offsetMinutes('Asia/Kolkata', new Date('2026-01-10T00:00:00Z'))).toBe(330);
    expect(offsetMinutes('Europe/London', new Date('2026-01-10T12:00:00Z'))).toBe(0);
    expect(offsetMinutes('Europe/London', new Date('2026-07-10T12:00:00Z'))).toBe(60);
    expect(offsetMinutes('America/New_York', new Date('2026-01-10T02:00:00Z'))).toBe(-300);
  });
  test('read naturally', () => {
    expect(gapText(0)).toBe('Same time as you');
    expect(gapText(-330)).toBe('5 h 30 min behind');
    expect(gapText(45)).toBe('45 min ahead');
  });
});
