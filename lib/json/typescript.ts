import { parseJsonInput } from '@/lib/json/parser';

type TsOptions = {
  rootName?: string;
  useTypeAlias?: boolean;
  optionalFields?: boolean;
};

function capitalize(value: string) {
  if (!value) {
    return 'Root';
  }

  return value[0].toUpperCase() + value.slice(1).replace(/[^a-zA-Z0-9]/g, '');
}

function inferTsType(value: unknown, key: string, options: TsOptions): string {
  if (value === null) {
    return 'null';
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return 'unknown[]';
    }

    return `${inferTsType(value[0], key, options)}[]`;
  }

  if (typeof value === 'object') {
    return inlineObjectType(value as Record<string, unknown>, options);
  }

  if (typeof value === 'string') {
    return 'string';
  }

  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'number' : 'number';
  }

  if (typeof value === 'boolean') {
    return 'boolean';
  }

  return 'unknown';
}

function inlineObjectType(value: Record<string, unknown>, options: TsOptions): string {
  const rows = Object.entries(value).map(([key, child]) => {
    const optional = options.optionalFields ? '?' : '';
    return `  ${key}${optional}: ${inferTsType(child, key, options)};`;
  });

  return `\n{\n${rows.join('\n')}\n}`;
}

export function generateTypescriptTypes(input: string, options: TsOptions = {}) {
  const parsed = parseJsonInput(input);

  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  const rootName = capitalize(options.rootName ?? 'RootModel');
  const body = inferTsType(parsed.value, rootName, options);

  const output = options.useTypeAlias
    ? `export type ${rootName} = ${body.trimStart()};`
    : `export interface ${rootName} ${body}`;

  return {
    ok: true as const,
    output,
  };
}
