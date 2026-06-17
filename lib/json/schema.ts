import { parseJsonInput } from '@/lib/json/parser';

type JsonSchema = {
  [key: string]: unknown;
};

function inferType(value: unknown): string {
  if (Array.isArray(value)) {
    return 'array';
  }

  if (value === null) {
    return 'null';
  }

  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'number';
  }

  return typeof value;
}

function buildSchema(value: unknown): JsonSchema {
  const type = inferType(value);

  if (type === 'array') {
    const arr = value as unknown[];
    return {
      type: 'array',
      items: arr.length > 0 ? buildSchema(arr[0]) : {},
    };
  }

  if (type === 'object') {
    const record = value as Record<string, unknown>;
    const properties = Object.entries(record).reduce<Record<string, unknown>>((acc, [key, child]) => {
      acc[key] = buildSchema(child);
      return acc;
    }, {});

    return {
      type: 'object',
      properties,
      required: Object.keys(record),
      additionalProperties: false,
    };
  }

  return {
    type,
  };
}

export function generateJsonSchema(input: string) {
  const parsed = parseJsonInput(input);

  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  return {
    ok: true as const,
    schema: {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      ...buildSchema(parsed.value),
    },
  };
}
