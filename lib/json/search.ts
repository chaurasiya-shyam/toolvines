import { parseJsonInput } from '@/lib/json/parser';

export type JsonSearchHit = {
  path: string;
  key?: string;
  valuePreview: string;
};

export type JsonSearchMode = 'key' | 'value' | 'regex';

function toPreview(value: unknown) {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean' || value === null) {
    return String(value);
  }

  return JSON.stringify(value);
}

function walk(node: unknown, path: string, hits: JsonSearchHit[], query: string, mode: JsonSearchMode, regex?: RegExp) {
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      walk(item, `${path}[${index}]`, hits, query, mode, regex);
    });
    return;
  }

  if (node && typeof node === 'object') {
    Object.entries(node as Record<string, unknown>).forEach(([key, value]) => {
      const nextPath = path ? `${path}.${key}` : key;
      const preview = toPreview(value);
      const isPrimitive = typeof value !== 'object' || value === null;

      if (mode === 'key' && key.toLowerCase().includes(query.toLowerCase())) {
        hits.push({ path: nextPath, key, valuePreview: isPrimitive ? preview : '[Object]' });
      }

      if (mode === 'value' && isPrimitive && preview.toLowerCase().includes(query.toLowerCase())) {
        hits.push({ path: nextPath, key, valuePreview: preview });
      }

      if (mode === 'regex' && regex) {
        if (regex.test(key)) {
          hits.push({ path: nextPath, key, valuePreview: isPrimitive ? preview : '[Object]' });
        } else if (isPrimitive && regex.test(preview)) {
          hits.push({ path: nextPath, key, valuePreview: preview });
        }
      }

      walk(value, nextPath, hits, query, mode, regex);
    });
  }
}

export function searchJson(input: string, query: string, mode: JsonSearchMode = 'value') {
  const parsed = parseJsonInput(input);

  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
      hits: [] as JsonSearchHit[],
    };
  }

  const hits: JsonSearchHit[] = [];
  const regex = mode === 'regex' ? new RegExp(query, 'i') : undefined;

  walk(parsed.value, '', hits, query, mode, regex);

  return {
    ok: true as const,
    hits,
  };
}
