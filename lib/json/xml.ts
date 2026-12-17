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
    output: `<?xml version="1.0" encoding="UTF-8"?>\n${toXml(parsed.value, root)}`,
  };
}

function domElementToJs(el: Element): unknown {
  const childElements = Array.from(el.children);
  const attrs = el.attributes;
  const obj: Record<string, unknown> = {};

  if (attrs && attrs.length > 0) {
    const attrObj: Record<string, string> = {};
    for (let i = 0; i < attrs.length; i++) {
      attrObj[attrs[i].name] = attrs[i].value;
    }
    obj['@attributes'] = attrObj;
  }

  if (childElements.length === 0) {
    const textVal = (el.textContent ?? '').trim();
    if (attrs && attrs.length > 0) {
      if (textVal) obj['#text'] = textVal;
      return obj;
    }
    return textVal;
  }

  for (const child of childElements) {
    const name = child.tagName;
    const val = domElementToJs(child);
    if (Object.prototype.hasOwnProperty.call(obj, name)) {
      if (Array.isArray(obj[name])) {
        (obj[name] as unknown[]).push(val);
      } else {
        obj[name] = [obj[name], val];
      }
    } else {
      obj[name] = val;
    }
  }

  return obj;
}

export function xmlToJson(input: string) {
  const trimmed = input.trim();
  if (!trimmed.startsWith('<')) {
    return {
      ok: false as const,
      error: 'Invalid XML input.',
    };
  }

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'application/xml');
    const parserError = doc.querySelector('parsererror');
    if (parserError) {
      return {
        ok: false as const,
        error: parserError.textContent?.trim() || 'Invalid XML structure.',
      };
    }
    const rootEl = doc.documentElement;
    if (!rootEl) {
      return { ok: false as const, error: 'Missing XML root element.' };
    }
    return {
      ok: true as const,
      output: JSON.stringify({ [rootEl.tagName]: domElementToJs(rootEl) }, null, 2),
    };
  }

  try {
    const stripped = trimmed.replace(/^<\?xml[\s\S]*?\?>\s*/i, '').replace(/<!--[\s\S]*?-->/g, '');
    const parse = (xml: string): unknown => {
      const result: Record<string, unknown> = {};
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
            (result[tagName] as unknown[]).push(parsedValue);
          } else {
            result[tagName] = [result[tagName], parsedValue];
          }
        } else {
          result[tagName] = parsedValue;
        }
      }

      if (!hasTags) return xml;
      return result;
    };

    const parsed = parse(stripped);
    if (typeof parsed === 'string') {
      throw new Error('Invalid XML structure.');
    }
    return {
      ok: true as const,
      output: JSON.stringify(parsed, null, 2),
    };
  } catch (err: unknown) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : 'Failed to parse XML.',
    };
  }
}
