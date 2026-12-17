import { parseJsonInput } from '@/lib/json/parser';

export type DatasetIssue = {
  severity: 'error' | 'warning';
  message: string;
};

export type MergeStrategy = 'deep' | 'shallow' | 'concat' | 'replace';

export function parseDatasetJson(input: string) {
  const parsed = parseJsonInput(input);
  if (!parsed.ok) {
    return {
      ok: false as const,
      issues: [{ severity: 'error' as const, message: parsed.error }],
      data: null,
    };
  }

  return {
    ok: true as const,
    issues: [] as DatasetIssue[],
    data: parsed.value,
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function deepMergePair(
  base: Record<string, unknown>,
  incoming: Record<string, unknown>,
  strategy: MergeStrategy
): Record<string, unknown> {
  if (strategy === 'replace') {
    return { ...incoming };
  }
  if (strategy === 'shallow') {
    return { ...base, ...incoming };
  }

  const out: Record<string, unknown> = { ...base };
  for (const [key, val] of Object.entries(incoming)) {
    const existing = out[key];
    if (Array.isArray(val)) {
      if (Array.isArray(existing)) {
        out[key] = strategy === 'concat' || strategy === 'deep' ? existing.concat(val) : val;
      } else {
        out[key] = [...val];
      }
    } else if (isPlainObject(val) && isPlainObject(existing)) {
      out[key] =
        strategy === 'deep'
          ? deepMergePair(existing, val, strategy)
          : { ...existing, ...val };
    } else {
      out[key] = val;
    }
  }
  return out;
}

export function mergeDatasetObjects(
  inputs: string[],
  strategy: MergeStrategy = 'deep'
) {
  const parsedList = inputs.map((input) => parseDatasetJson(input)).filter((item) => item.ok);
  const validValues = parsedList.map((item) => item.data);

  if (validValues.length === 0) {
    return {
      ok: false as const,
      error: 'Provide at least one valid JSON object or array to merge.',
      output: '',
    };
  }

  if (validValues.every((v) => Array.isArray(v))) {
    const flat = (validValues as unknown[][]).flat();
    return {
      ok: true as const,
      output: JSON.stringify(flat, null, 2),
    };
  }

  const objects = validValues.filter(isPlainObject);
  let output: Record<string, unknown> = {};
  for (const obj of objects) {
    output = deepMergePair(output, obj, strategy);
  }

  return {
    ok: true as const,
    output: JSON.stringify(output, null, 2),
  };
}
