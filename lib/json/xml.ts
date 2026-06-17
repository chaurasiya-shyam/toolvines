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

  try {
    const parse = (xml: string): any => {
      const result: Record<string, any> = {};
      const tagRegex = /<([^>\s/]+)([^>]*)>([\s\S]*?)<\/\1>/g;
      let match;
      let hasTags = false;

      while ((match = tagRegex.exec(xml)) !== null) {
        hasTags = true;
        const tagName = match[1];
        const innerContent = match[3].trim();
        const parsedValue = innerContent.startsWith('<') ? parse(innerContent) : innerContent;

        if (tagName in result) {
          if (Array.isArray(result[tagName])) {
            result[tagName].push(parsedValue);
          } else {
            result[tagName] = [result[tagName], parsedValue];
          }
        } else {
          result[tagName] = parsedValue;
        }
      }

      if (!hasTags) {
        return xml;
      }
      return result;
    };

    const parsed = parse(trimmed);
    if (typeof parsed === 'string') {
      throw new Error('Invalid XML structure.');
    }
    return {
      ok: true as const,
      output: JSON.stringify(parsed, null, 2),
    };
  } catch (err: any) {
    return {
      ok: false as const,
      error: err.message || 'Failed to parse XML.',
    };
  }
}

