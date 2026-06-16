import { parseJsonInput } from '@/lib/json/parser';

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function toXml(node: unknown, nodeName: string): string {
  if (Array.isArray(node)) {
    return node.map((item) => toXml(item, nodeName)).join('');
  }

  if (node && typeof node === 'object') {
    const children = Object.entries(node as Record<string, unknown>)
      .map(([key, value]) => toXml(value, key))
      .join('');

    return `<${nodeName}>${children}</${nodeName}>`;
  }

  return `<${nodeName}>${escapeXml(String(node ?? ''))}</${nodeName}>`;
}

export function jsonToXml(input: string, root = 'root') {
  const parsed = parseJsonInput(input);
  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  return {
    ok: true as const,
    output: `<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n${toXml(parsed.value, root)}`,
  };
}

export function xmlToJson(input: string) {
  const trimmed = input.trim();
  if (!trimmed.startsWith('<')) {
    return {
      ok: false as const,
      error: 'Invalid XML input.',
    };
  }

  // Safe minimal fallback for the current architecture.
  return {
    ok: true as const,
    output: JSON.stringify({ xml: trimmed }, null, 2),
  };
}
