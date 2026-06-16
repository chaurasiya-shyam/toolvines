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

  const output = merged.reduce<Record<string, unknown>>((acc, dataset) => ({ ...acc, ...dataset }), {});

  return {
    ok: true as const,
    output: JSON.stringify(output, null, 2),
  };
}
