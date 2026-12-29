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
          return isEmpty(item) ? `${indent}- ${toYaml(item)}` : `${indent}-\n${toYaml(item, depth + 1)}`;
        }

        return `${indent}- ${formatScalar(item)}`;
      })
      .join('\n');
  }

  if (value && typeof value === 'object') {
    if (Object.keys(value).length === 0) {
      return `${indent}{}`;
    }

    return Object.entries(value as Record<string, unknown>)
      .map(([key, child]) => {
        if (child && typeof child === 'object') {
          return isEmpty(child)
            ? `${indent}${formatKey(key)}: ${toYaml(child)}`
            : `${indent}${formatKey(key)}:\n${toYaml(child, depth + 1)}`;
        }

        return `${indent}${formatKey(key)}: ${formatScalar(child)}`;
      })
      .join('\n');
  }

  return `${indent}${formatScalar(value)}`;
}

function isEmpty(value: object) {
  return Object.keys(value).length === 0;
}

function formatKey(key: string) {
  return /^[A-Za-z_][\w-]*$/.test(key) ? key : JSON.stringify(key);
}

function formatScalar(value: unknown) {
  if (typeof value === 'string') {
    // Quote anything YAML would read as a number, date, boolean, null or syntax.
    const looksTyped = /^(?:[-+]?[.\d]|0x|(?:true|false|yes|no|on|off|null|y|n)$)/i.test(value);
    if (value === '' || looksTyped || /[\s#:[\]{}|>&*!%@`"',\\]|^[-?=~<]/.test(value)) {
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
