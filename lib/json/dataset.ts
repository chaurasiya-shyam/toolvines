import { parseJsonInput } from '@/lib/json/parser';

export type DatasetIssue = {
  severity: 'error' | 'warning';
  message: string;
};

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

export function mergeDatasetObjects(inputs: string[]) {
  const merged = inputs
    .map((input) => parseDatasetJson(input))
    .filter((item) => item.ok)
    .map((item) => item.data)
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item));

  const output: Record<string, any> = {};

  merged.forEach((dataset) => {
    Object.entries(dataset).forEach(([key, val]) => {
      if (Array.isArray(val)) {
        if (!Array.isArray(output[key])) {
          output[key] = [];
        }
        output[key] = output[key].concat(val);
      } else if (val && typeof val === 'object') {
        output[key] = { ...(output[key] || {}), ...val };
      } else {
        output[key] = val;
      }
    });
  });

  return {
    ok: true as const,
    output: JSON.stringify(output, null, 2),
  };
}
