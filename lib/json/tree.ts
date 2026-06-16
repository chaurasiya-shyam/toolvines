import { parseJsonInput } from '@/lib/json/parser';

export type JsonTreeNode = {
  path: string;
  label: string;
  nodeType: 'object' | 'array' | 'value';
  valueType: string;
  valuePreview?: string;
  children?: JsonTreeNode[];
};

function createNode(path: string, label: string, value: unknown): JsonTreeNode {
  if (Array.isArray(value)) {
    return {
      path,
      label,
      nodeType: 'array',
      valueType: 'array',
      valuePreview: `Array(${value.length})`,
      children: value.map((item, index) => createNode(`${path}[${index}]`, String(index), item)),
    };
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    return {
      path,
      label,
      nodeType: 'object',
      valueType: 'object',
      valuePreview: `Object(${entries.length})`,
      children: entries.map(([key, child]) => createNode(path ? `${path}.${key}` : key, key, child)),
    };
  }

  return {
    path,
    label,
    nodeType: 'value',
    valueType: value === null ? 'null' : typeof value,
    valuePreview: typeof value === 'string' ? value : JSON.stringify(value),
  };
}

export function buildJsonTree(input: string) {
  const parsed = parseJsonInput(input);

  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
      tree: null,
    };
  }

  return {
    ok: true as const,
    tree: createNode('$', '$', parsed.value),
  };
}
