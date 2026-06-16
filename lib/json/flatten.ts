import { parseJsonInput } from '@/lib/json/parser';

type FlatRecord = Record<string, unknown>;

function flattenNode(value: unknown, prefix: string, out: FlatRecord) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => flattenNode(item, `${prefix}${prefix ? '.' : ''}${index}`, out));
    return;
  }

  if (value && typeof value === 'object') {
    Object.entries(value as Record<string, unknown>).forEach(([key, child]) => {
      flattenNode(child, `${prefix}${prefix ? '.' : ''}${key}`, out);
    });
    return;
  }

  out[prefix] = value;
}

export function flattenJson(input: string) {
  const parsed = parseJsonInput(input);
  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  const output: FlatRecord = {};
  flattenNode(parsed.value, '', output);

  return {
    ok: true as const,
    output: JSON.stringify(output, null, 2),
  };
}

export function unflattenJson(input: string) {
  const parsed = parseJsonInput(input);
  if (!parsed.ok || typeof parsed.value !== 'object' || Array.isArray(parsed.value) || !parsed.value) {
    return {
      ok: false as const,
      error: 'Unflatten requires a flat object map.',
    };
  }

  const source = parsed.value as Record<string, unknown>;
  const target: Record<string, unknown> = {};

  Object.entries(source).forEach(([path, value]) => {
    const keys = path.split('.').filter(Boolean);
    let cursor: Record<string, unknown> = target;

    keys.forEach((key, index) => {
      const isLeaf = index === keys.length - 1;
      if (isLeaf) {
        cursor[key] = value;
      } else {
        if (!cursor[key] || typeof cursor[key] !== 'object') {
          cursor[key] = {};
        }

        cursor = cursor[key] as Record<string, unknown>;
      }
    });
  });

  return {
    ok: true as const,
    output: JSON.stringify(target, null, 2),
  };
}
