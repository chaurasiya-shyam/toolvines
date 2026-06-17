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
  try {
    const lines = input.split(/\r?\n/);
    const result: any = {};
    let currentKey: string | null = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim() || line.trim().startsWith('#')) continue;

      const trimmed = line.trim();

      if (trimmed.startsWith('-')) {
        const val = trimmed.slice(1).trim().replace(/^['"]|['"]$/g, '');
        if (val.includes(':') && !val.startsWith('"') && !val.startsWith("'")) {
          throw new Error('Invalid YAML list syntax.');
        }
        if (currentKey) {
          if (!Array.isArray(result[currentKey])) {
            result[currentKey] = [];
          }
          result[currentKey].push(Number.isNaN(Number(val)) || val === '' ? val : Number(val));
        }
        continue;
      }

      const colonIndex = trimmed.indexOf(':');
      if (colonIndex !== -1) {
        const key = trimmed.slice(0, colonIndex).trim().replace(/^['"]|['"]$/g, '');
        let val = trimmed.slice(colonIndex + 1).trim();

        if (val.startsWith('"') && val.endsWith('"')) {
          val = val.slice(1, -1);
        } else if (val.startsWith("'") && val.endsWith("'")) {
          val = val.slice(1, -1);
        }

        if (val.includes(':') && !val.startsWith('"') && !val.startsWith("'")) {
          throw new Error('Invalid YAML syntax.');
        }

        if (val === '') {
          currentKey = key;
        } else {
          let parsedVal: any = val;
          if (val === 'true') parsedVal = true;
          else if (val === 'false') parsedVal = false;
          else if (val === 'null') parsedVal = null;
          else if (!Number.isNaN(Number(val))) parsedVal = Number(val);
          
          result[key] = parsedVal;
          currentKey = null;
        }
      }
    }

    return {
      ok: true as const,
      output: JSON.stringify(result, null, 2),
    };
  } catch (err: any) {
    return {
      ok: false as const,
      error: err.message || 'Failed to parse YAML.',
    };
  }
}
