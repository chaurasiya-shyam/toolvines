import { parseJsonInput } from '@/lib/json/parser';

function inferZod(value: unknown): string {
  if (value === null) {
    return 'z.null()';
  }

  if (Array.isArray(value)) {
    const child = value.length > 0 ? inferZod(value[0]) : 'z.unknown()';
    return `z.array(${child})`;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).map(([key, child]) => `  ${key}: ${inferZod(child)},`);
    return `z.object({\n${entries.join('\n')}\n})`;
  }

  if (typeof value === 'string') {
    return 'z.string()';
  }

  if (typeof value === 'number') {
    return 'z.number()';
  }

  if (typeof value === 'boolean') {
    return 'z.boolean()';
  }

  return 'z.unknown()';
}

export function generateZodSchema(input: string, rootName = 'RootSchema') {
  const parsed = parseJsonInput(input);

  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  return {
    ok: true as const,
    output: `import { z } from 'zod';\n\nexport const ${rootName} = ${inferZod(parsed.value)};`,
  };
}
