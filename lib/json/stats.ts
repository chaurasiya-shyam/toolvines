import { parseJsonInput } from '@/lib/json/parser';

export type JsonStats = {
  characters: number;
  lines: number;
  fileSizeBytes: number;
  keyCount: number;
  objectCount: number;
  arrayCount: number;
  nestingDepth: number;
};

function scan(value: unknown, depth: number): Omit<JsonStats, 'characters' | 'lines' | 'fileSizeBytes'> {
  if (Array.isArray(value)) {
    return value.reduce(
      (acc, item) => {
        const nested = scan(item, depth + 1);
        return {
          keyCount: acc.keyCount + nested.keyCount,
          objectCount: acc.objectCount + nested.objectCount,
          arrayCount: acc.arrayCount + nested.arrayCount,
          nestingDepth: Math.max(acc.nestingDepth, nested.nestingDepth),
        };
      },
      {
        keyCount: 0,
        objectCount: 0,
        arrayCount: 1,
        nestingDepth: depth,
      },
    );
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);

    return entries.reduce(
      (acc, [, item]) => {
        const nested = scan(item, depth + 1);
        return {
          keyCount: acc.keyCount + 1 + nested.keyCount,
          objectCount: acc.objectCount + nested.objectCount,
          arrayCount: acc.arrayCount + nested.arrayCount,
          nestingDepth: Math.max(acc.nestingDepth, nested.nestingDepth),
        };
      },
      {
        keyCount: 0,
        objectCount: 1,
        arrayCount: 0,
        nestingDepth: depth,
      },
    );
  }

  return {
    keyCount: 0,
    objectCount: 0,
    arrayCount: 0,
    nestingDepth: depth,
  };
}

export function getJsonStats(input: string): JsonStats {
  const base: JsonStats = {
    characters: input.length,
    lines: input ? input.split('\n').length : 0,
    fileSizeBytes: new Blob([input]).size,
    keyCount: 0,
    objectCount: 0,
    arrayCount: 0,
    nestingDepth: 0,
  };

  const parsed = parseJsonInput(input);
  if (!parsed.ok) {
    return base;
  }

  const scanned = scan(parsed.value, 1);
  return {
    ...base,
    ...scanned,
  };
}
