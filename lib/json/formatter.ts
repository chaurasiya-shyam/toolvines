import { parseJsonInput, stringifyJson } from '@/lib/json/parser';

export type JsonIndentation = 2 | 4 | 'tab';

export type JsonFormatOptions = {
  indentation?: JsonIndentation;
  sortKeys?: boolean;
};

function sortRecursively(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortRecursively);
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sortedKeys = Object.keys(record).sort((a, b) => a.localeCompare(b));

    return sortedKeys.reduce<Record<string, unknown>>((acc, key) => {
      acc[key] = sortRecursively(record[key]);
      return acc;
    }, {});
  }

  return value;
}

export function formatJson(input: string, options: JsonFormatOptions = {}) {
  const parsed = parseJsonInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const indentation = options.indentation === 'tab' ? '\t' : options.indentation ?? 2;
  const value = options.sortKeys ? sortRecursively(parsed.value) : parsed.value;

  return {
    ok: true as const,
    value: stringifyJson(value, indentation),
  };
}
