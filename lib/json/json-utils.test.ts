import { describe, test, expect } from 'vitest';
import { formatJson } from './formatter';
import { minifyJson } from './minifier';

describe('JSON Formatter & Minifier Utilities', () => {
  const testInput = '{"c": 3, "a": 1, "b": {"y": 2, "x": 1}}';

  describe('formatJson', () => {
    test('formats valid JSON with 2-spaces indentation by default', () => {
      const result = formatJson(testInput);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toContain('  "c": 3');
      }
    });

    test('formats with 4-spaces indentation', () => {
      const result = formatJson(testInput, { indentation: 4 });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toContain('    "c": 3');
      }
    });

    test('formats with tab indentation', () => {
      const result = formatJson(testInput, { indentation: 'tab' });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toContain('\t"c": 3');
      }
    });

    test('sorts keys recursively when sortKeys is true', () => {
      const result = formatJson(testInput, { sortKeys: true });
      expect(result.ok).toBe(true);
      if (result.ok) {
        const lines = result.value.split('\n').map((l) => l.trim());
        // Verify 'a' comes before 'b' and 'c'
        const indexA = lines.findIndex((l) => l.startsWith('"a"'));
        const indexB = lines.findIndex((l) => l.startsWith('"b"'));
        const indexC = lines.findIndex((l) => l.startsWith('"c"'));
        expect(indexA).toBeLessThan(indexB);
        expect(indexB).toBeLessThan(indexC);

        // Verify nested keys are sorted too
        const indexX = lines.findIndex((l) => l.startsWith('"x"'));
        const indexY = lines.findIndex((l) => l.startsWith('"y"'));
        expect(indexX).toBeLessThan(indexY);
      }
    });

    test('returns error for invalid JSON input', () => {
      const result = formatJson('{invalid-json}');
      expect(result.ok).toBe(false);
    });
  });

  describe('minifyJson', () => {
    test('minifies valid JSON successfully and calculates savings', () => {
      const minifiedInput = '{\n  "a": 1,\n  "b": 2\n}';
      const result = minifyJson(minifiedInput);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.output).toBe('{"a":1,"b":2}');
        expect(result.beforeBytes).toBeGreaterThan(result.afterBytes);
        expect(result.savingsPercent).toBeGreaterThan(0);
      }
    });

    test('returns error for invalid JSON', () => {
      const result = minifyJson('{invalid-json}');
      expect(result.ok).toBe(false);
    });
  });
});
