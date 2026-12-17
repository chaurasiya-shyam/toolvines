import { validateAndParseYaml } from '@/lib/developer/dev-formatters';
import { parseJsonInput } from '@/lib/json/parser';

function toYaml(value: unknown, depth = 0): string {
  const indent = '  '.repeat(depth);

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return `${indent}[]`;
    }

    return value
      .map((item) => {
        if (item && typeof item === 'object') {
          return `${indent}-\n${toYaml(item, depth + 1)}`;
        }

        return `${indent}- ${formatScalar(item)}`;
      })
      .join('\n');
  }

  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, child]) => {
        if (child && typeof child === 'object') {
          return `${indent}${key}:\n${toYaml(child, depth + 1)}`;
        }

        return `${indent}${key}: ${formatScalar(child)}`;
      })
      .join('\n');
  }

  return `${indent}${formatScalar(value)}`;
}

function formatScalar(value: unknown) {
  if (typeof value === 'string') {
    if (/[\s#:[\]{}|>&!%@`]/.test(value)) {
      return JSON.stringify(value);
    }
    return value;
  }

  if (value === null) {
    return 'null';
  }

  return String(value);
}

export function jsonToYaml(input: string) {
  const parsed = parseJsonInput(input);
  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  return {
    ok: true as const,
    output: toYaml(parsed.value),
  };
}

export function yamlToJson(input: string) {
  const res = validateAndParseYaml(input);
  if (!res.valid) {
    return {
      ok: false as const,
      error: res.errors.map((e) => `Line ${e.line}: ${e.message}`).join(' | '),
    };
  }
  return {
    ok: true as const,
    output: res.jsonPreview,
  };
}
