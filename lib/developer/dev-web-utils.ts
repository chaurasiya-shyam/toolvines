export interface ContrastReport {
  valid: boolean;
  ratio: number;
  aaNormal: boolean;
  aaLarge: boolean;
  uiComponent: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
}

export function normalizeFullHex(input: string): string | null {
  const clean = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      '#' +
      clean
        .split('')
        .map((c) => c + c)
        .join('')
        .toLowerCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean.toLowerCase()}`;
  }
  return null;
}

export function hexToRgb(hex: string): [number, number, number] {
  const norm = normalizeFullHex(hex) ?? '#000000';
  return [
    parseInt(norm.slice(1, 3), 16),
    parseInt(norm.slice(3, 5), 16),
    parseInt(norm.slice(5, 7), 16),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r1 = 0,
    g1 = 0,
    b1 = 0;
  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }
  return rgbToHex((r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255);
}

export function hexToHsv(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (max !== min) {
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(v * 100)];
}

export function hexToCmyk(hex: string): [number, number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const k = 1 - Math.max(r, g, b);
  if (k >= 1) return [0, 0, 0, 100];
  return [
    Math.round(((1 - r - k) / (1 - k)) * 100),
    Math.round(((1 - g - k) / (1 - k)) * 100),
    Math.round(((1 - b - k) / (1 - k)) * 100),
    Math.round(k * 100),
  ];
}

export function hexToOklch(hex: string): [number, number, number] {
  const toLinear = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bVal = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.sqrt(a * a + bVal * bVal);
  let H = (Math.atan2(bVal, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return [
    Number((L * 100).toFixed(1)),
    Number(C.toFixed(3)),
    C < 0.0005 ? 0 : Math.round(H),
  ];
}

export function getColorHarmonies(hex: string): { label: string; colors: string[] }[] {
  const [h, s, l] = hexToHsl(hex);
  const base = normalizeFullHex(hex) ?? '#4f46e5';
  return [
    { label: 'Complementary', colors: [base, hslToHex(h + 180, s, l)] },
    { label: 'Analogous', colors: [hslToHex(h - 30, s, l), base, hslToHex(h + 30, s, l)] },
    { label: 'Triadic', colors: [base, hslToHex(h + 120, s, l), hslToHex(h + 240, s, l)] },
    { label: 'Split-Comp', colors: [base, hslToHex(h + 150, s, l), hslToHex(h + 210, s, l)] },
  ];
}

export function getTailwindShadeScale(hex: string): { step: number; hex: string }[] {
  const [h, s] = hexToHsl(hex);
  const stops: [number, number][] = [
    [50, 97],
    [100, 93],
    [200, 86],
    [300, 75],
    [400, 62],
    [500, 50],
    [600, 42],
    [700, 34],
    [800, 26],
    [900, 18],
    [950, 11],
  ];
  return stops.map(([step, l]) => ({ step, hex: hslToHex(h, Math.max(8, s), l) }));
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getContrastReport(fgInput: string, bgInput: string): ContrastReport {
  const fg = normalizeFullHex(fgInput);
  const bg = normalizeFullHex(bgInput);
  if (!fg || !bg) {
    return {
      valid: false,
      ratio: 0,
      aaNormal: false,
      aaLarge: false,
      uiComponent: false,
      aaaNormal: false,
      aaaLarge: false,
    };
  }
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const ratio = Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
  return {
    valid: true,
    ratio,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    uiComponent: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
    aaaLarge: ratio >= 4.5,
  };
}

export function suggestAccessibleForeground(
  fgInput: string,
  bgInput: string,
  targetRatio = 4.5
): string {
  const fg = normalizeFullHex(fgInput) ?? '#4f46e5';
  const bg = normalizeFullHex(bgInput) ?? '#ffffff';
  const bgLum = getRelativeLuminance(bg);
  const [h, s, startL] = hexToHsl(fg);
  const preferDarker = bgLum > 0.179;

  let best = fg;
  let bestDist = Infinity;
  for (let step = 0; step <= 100; step++) {
    const candidateL = preferDarker ? startL - step : startL + step;
    if (candidateL < 0 || candidateL > 100) continue;
    const candHex = hslToHex(h, s, candidateL);
    if (getContrastReport(candHex, bg).ratio >= targetRatio) {
      if (step < bestDist) {
        best = candHex;
        bestDist = step;
        break;
      }
    }
  }
  if (bestDist < Infinity) return best;

  // Fallback sweep full 0..100 toward black or white
  for (let l = preferDarker ? 45 : 55; l >= 0 && l <= 100; l += preferDarker ? -1 : 1) {
    const candHex = hslToHex(h, s, l);
    if (getContrastReport(candHex, bg).ratio >= targetRatio) return candHex;
  }
  return preferDarker ? '#000000' : '#ffffff';
}

// ─── HTML & XML Token-Preserving Formatters / Validators ────────────────────

const HTML_VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const RAW_TEXT_TAGS = ['pre', 'script', 'style', 'textarea'];

export function beautifyHtml(markup: string, indent = 2): string {
  const preserved: string[] = [];
  let masked = markup;

  for (const tag of RAW_TEXT_TAGS) {
    const re = new RegExp(`(<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>)`, 'gi');
    masked = masked.replace(re, (m) => {
      const idx = preserved.push(m) - 1;
      return `\u0000RAWBLOCK_${idx}\u0000`;
    });
  }

  const ind = ' '.repeat(Math.max(1, indent));
  const clean = masked.replace(/\s+/g, ' ').replace(/>\s+</g, '><');
  const tokens = clean
    .replace(/(<!--[\s\S]*?-->|<![A-Z][^>]*>|<\/?[^>]+>|\u0000RAWBLOCK_\d+\u0000)/g, '\n$1\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let pad = 0;
  let formatted = '';
  for (const token of tokens) {
    if (token.startsWith('</')) pad = Math.max(0, pad - 1);
    formatted += ind.repeat(pad) + token + '\n';
    if (
      token.startsWith('<') &&
      !token.startsWith('</') &&
      !token.startsWith('<!') &&
      !token.startsWith('<?') &&
      !token.endsWith('/>')
    ) {
      const tag = token.match(/^<([a-zA-Z0-9:-]+)/)?.[1]?.toLowerCase();
      if (tag && !HTML_VOID_ELEMENTS.has(tag)) pad++;
    }
  }

  return formatted
    .replace(/\u0000RAWBLOCK_(\d+)\u0000/g, (_, idx) => preserved[Number(idx)] ?? '')
    .trim();
}

export function minifyHtml(markup: string, preserveComments = false): string {
  const preserved: string[] = [];
  let masked = markup;

  for (const tag of RAW_TEXT_TAGS) {
    const re = new RegExp(`(<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>)`, 'gi');
    masked = masked.replace(re, (m) => {
      const idx = preserved.push(m) - 1;
      return `\u0000RAWBLOCK_${idx}\u0000`;
    });
  }

  if (!preserveComments) {
    masked = masked.replace(/<!--[\s\S]*?-->/g, '');
  }
  const compact = masked.replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
  return compact.replace(/\u0000RAWBLOCK_(\d+)\u0000/g, (_, idx) => preserved[Number(idx)] ?? '');
}

export function beautifyXml(markup: string, indent = 2): string {
  const cdataBlocks: string[] = [];
  const masked = markup.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, (m) => {
    const idx = cdataBlocks.push(m) - 1;
    return `\u0000CDATA_${idx}\u0000`;
  });

  const ind = ' '.repeat(Math.max(1, indent));
  const clean = masked.replace(/\s+/g, ' ').replace(/>\s+</g, '><');
  const tokens = clean
    .replace(/(<\?[^>]*\?>|<!--[\s\S]*?-->|<![A-Z][^>]*>|<\/?[^>]+>|\u0000CDATA_\d+\u0000)/g, '\n$1\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let pad = 0;
  let formatted = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const next = tokens[i + 1];
    const afterNext = tokens[i + 2];

    // Keep simple `<tag>text</tag>` inline when short and non-CDATA
    if (
      tok.startsWith('<') &&
      !tok.startsWith('</') &&
      !tok.startsWith('<?') &&
      !tok.startsWith('<!') &&
      !tok.endsWith('/>') &&
      next &&
      !next.startsWith('<') &&
      afterNext &&
      afterNext.startsWith('</')
    ) {
      formatted += ind.repeat(pad) + tok + next + afterNext + '\n';
      i += 2;
      continue;
    }

    if (tok.startsWith('</')) pad = Math.max(0, pad - 1);
    formatted += ind.repeat(pad) + tok + '\n';
    if (
      tok.startsWith('<') &&
      !tok.startsWith('</') &&
      !tok.startsWith('<?') &&
      !tok.startsWith('<!') &&
      !tok.endsWith('/>')
    ) {
      pad++;
    }
  }

  return formatted
    .replace(/\u0000CDATA_(\d+)\u0000/g, (_, idx) => cdataBlocks[Number(idx)] ?? '')
    .trim();
}

export function minifyXml(markup: string, preserveComments = false): string {
  const cdataBlocks: string[] = [];
  let masked = markup.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, (m) => {
    const idx = cdataBlocks.push(m) - 1;
    return `\u0000CDATA_${idx}\u0000`;
  });
  if (!preserveComments) {
    masked = masked.replace(/<!--[\s\S]*?-->/g, '');
  }
  const out = masked.replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
  return out.replace(/\u0000CDATA_(\d+)\u0000/g, (_, idx) => cdataBlocks[Number(idx)] ?? '');
}

export interface XmlValidationReport {
  valid: boolean;
  summary: string;
  detail: string;
  rootTag?: string;
  elementCount?: number;
}

export function validateXmlDoc(code: string): XmlValidationReport {
  if (!code.trim()) {
    return {
      valid: false,
      summary: 'XML Invalid: Empty input',
      detail: 'Provide an XML document starting with a root element.',
    };
  }
  if (typeof DOMParser === 'undefined') {
    return {
      valid: false,
      summary: 'DOMParser unavailable',
      detail: 'XML validation requires browser DOMParser.',
    };
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(code, 'application/xml');
  const err = doc.querySelector('parsererror');
  if (err) {
    const msg = (err.textContent || 'Malformed XML document.').trim();
    return {
      valid: false,
      summary: 'XML Syntax Error',
      detail: msg,
    };
  }
  const rootTag = doc.documentElement?.tagName;
  const elementCount = doc.getElementsByTagName('*').length;
  return {
    valid: true,
    summary: `Valid XML (${elementCount} element${elementCount === 1 ? '' : 's'}, root <${rootTag}>)`,
    detail: `Well-formed XML document with 0 syntax errors. Root element: <${rootTag}>, total elements: ${elementCount}.`,
    rootTag,
    elementCount,
  };
}

// ─── cURL / API Request Builder Helpers ─────────────────────────────────────

export function shellSingleQuote(str: string): string {
  return `'${str.replace(/'/g, "'\\''")}'`;
}

export interface QueryParamItem {
  key: string;
  value: string;
}

export function buildUrlWithQueryParams(rawUrl: string, params: QueryParamItem[]): string {
  const active = params.filter((p) => p.key.trim() !== '');
  if (!rawUrl.trim()) return '';
  if (active.length === 0) return rawUrl.trim();
  const sep = rawUrl.includes('?') ? '&' : '?';
  const qs = active
    .map((p) => `${encodeURIComponent(p.key.trim())}=${encodeURIComponent(p.value)}`)
    .join('&');
  return `${rawUrl.trim()}${sep}${qs}`;
}

export function buildCurlSnippet(opts: {
  method: string;
  url: string;
  params: QueryParamItem[];
  headers: { key: string; value: string }[];
  body: string;
  showBody: boolean;
  followRedirects?: boolean;
  includeResponseHeaders?: boolean;
  insecureTls?: boolean;
}): string {
  const finalUrl = buildUrlWithQueryParams(opts.url, opts.params) || 'https://api.example.com/data';
  const flags: string[] = [];
  if (opts.method !== 'GET') flags.push(`-X ${opts.method}`);
  if (opts.followRedirects) flags.push('-L');
  if (opts.includeResponseHeaders) flags.push('-i');
  if (opts.insecureTls) flags.push('-k');

  const lines: string[] = [`curl ${flags.join(' ')}${flags.length ? ' ' : ''}${shellSingleQuote(finalUrl)}`];
  for (const h of opts.headers) {
    if (h.key.trim()) {
      lines.push(`  -H ${shellSingleQuote(`${h.key.trim()}: ${h.value}`)}`);
    }
  }
  if (opts.showBody && opts.body.trim()) {
    lines.push(`  -d ${shellSingleQuote(opts.body.trim())}`);
  }
  return lines.join(' \\\n');
}

export function parseCurlSnippet(cmd: string): {
  method: string;
  url: string;
  headers: { key: string; value: string }[];
  body: string;
  followRedirects: boolean;
  includeResponseHeaders: boolean;
  insecureTls: boolean;
} {
  const flat = cmd.replace(/\\\r?\n/g, ' ').trim();
  let method = '';
  const methodMatch = flat.match(/(?:^|\s)(?:-X|--request)\s+['"]?([A-Z]+)['"]?/i);
  if (methodMatch) method = methodMatch[1].toUpperCase();

  const headers: { key: string; value: string }[] = [];
  const headerRe = /(?:-H|--header)\s+(?:'([^']*)'|"([^"]*)")/g;
  let hm: RegExpExecArray | null;
  while ((hm = headerRe.exec(flat)) !== null) {
    const raw = hm[1] ?? hm[2] ?? '';
    const idx = raw.indexOf(':');
    if (idx > 0) {
      headers.push({ key: raw.slice(0, idx).trim(), value: raw.slice(idx + 1).trim() });
    }
  }

  let body = '';
  const bodyMatch = flat.match(/(?:-d|--data|--data-raw|--data-binary)\s+(?:'([\s\S]*?)'|"([\s\S]*?)")/);
  if (bodyMatch) {
    body = bodyMatch[1] ?? bodyMatch[2] ?? '';
  }
  if (!method) {
    method = body ? 'POST' : 'GET';
  }

  const urlMatch = flat.match(/https?:\/\/[^\s'"]+/);
  return {
    method,
    url: urlMatch ? urlMatch[0] : '',
    headers: headers.length > 0 ? headers : [{ key: 'Content-Type', value: 'application/json' }],
    body,
    followRedirects: /\s-L(?:\s|$)/.test(flat),
    includeResponseHeaders: /\s-i(?:\s|$)/.test(flat),
    insecureTls: /\s-k(?:\s|$)/.test(flat),
  };
}

export function buildApiCodeSnippet(
  kind: 'fetch' | 'axios' | 'node' | 'python' | 'go',
  opts: {
    method: string;
    url: string;
    params: QueryParamItem[];
    headers: { key: string; value: string }[];
    body: string;
    showBody: boolean;
  }
): { code: string; bodyError?: string } {
  const finalUrl = buildUrlWithQueryParams(opts.url, opts.params) || 'https://api.example.com/data';
  const hdrsObj = opts.headers
    .filter((h) => h.key.trim())
    .reduce<Record<string, string>>((acc, h) => {
      acc[h.key.trim()] = h.value;
      return acc;
    }, {});

  let bodyError: string | undefined;
  let parsedBody: unknown = opts.body;
  if (opts.showBody && opts.body.trim()) {
    try {
      parsedBody = JSON.parse(opts.body);
    } catch (e) {
      bodyError = e instanceof Error ? `Invalid JSON body: ${e.message}` : 'Invalid JSON body';
    }
  }

  const hdrJson = JSON.stringify(hdrsObj, null, 2).replace(/\n/g, '\n  ');

  if (kind === 'fetch' || kind === 'node') {
    const bodyLine =
      opts.showBody && opts.body.trim()
        ? bodyError
          ? `,\n  body: ${JSON.stringify(opts.body)}`
          : `,\n  body: JSON.stringify(${JSON.stringify(parsedBody, null, 2).replace(/\n/g, '\n  ')})`
        : '';
    return {
      bodyError,
      code: `const res = await fetch(${JSON.stringify(finalUrl)}, {\n  method: ${JSON.stringify(opts.method)},\n  headers: ${hdrJson}${bodyLine}\n});\nconst data = await res.json();\nconsole.log(res.status, data);`,
    };
  }

  if (kind === 'axios') {
    const dataLine =
      opts.showBody && opts.body.trim()
        ? bodyError
          ? `,\n  data: ${JSON.stringify(opts.body)}`
          : `,\n  data: ${JSON.stringify(parsedBody, null, 2).replace(/\n/g, '\n  ')}`
        : '';
    return {
      bodyError,
      code: `const { data } = await axios({\n  method: ${JSON.stringify(opts.method.toLowerCase())},\n  url: ${JSON.stringify(finalUrl)},\n  headers: ${hdrJson}${dataLine}\n});\nconsole.log(data);`,
    };
  }

  if (kind === 'python') {
    const dataKwarg =
      opts.showBody && opts.body.trim()
        ? bodyError
          ? `,\n    data=${JSON.stringify(opts.body)}`
          : `,\n    json=${JSON.stringify(parsedBody, null, 4).replace(/\n/g, '\n    ')}`
        : '';
    return {
      bodyError,
      code: `import requests\n\nresp = requests.request(\n    ${JSON.stringify(opts.method)},\n    ${JSON.stringify(finalUrl)},\n    headers=${JSON.stringify(hdrsObj, null, 4).replace(/\n/g, '\n    ')}${dataKwarg}\n)\nprint(resp.status_code, resp.text)`,
    };
  }

  // Go net/http
  const headerLines = Object.entries(hdrsObj)
    .map(([k, v]) => `req.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`)
    .join('\n\t');
  const bodySetup =
    opts.showBody && opts.body.trim()
      ? `payload := strings.NewReader(${JSON.stringify(opts.body)})\n\treq, err := http.NewRequest(${JSON.stringify(opts.method)}, ${JSON.stringify(finalUrl)}, payload)`
      : `req, err := http.NewRequest(${JSON.stringify(opts.method)}, ${JSON.stringify(finalUrl)}, nil)`;

  return {
    bodyError,
    code: `package main\n\nimport (\n\t"fmt"\n\t"io"\n\t"net/http"${opts.showBody && opts.body.trim() ? '\n\t"strings"' : ''}\n)\n\nfunc main() {\n\t${bodySetup}\n\tif err != nil { panic(err) }\n\t${headerLines}\n\tresp, err := http.DefaultClient.Do(req)\n\tif err != nil { panic(err) }\n\tdefer resp.Body.Close()\n\tbody, _ := io.ReadAll(resp.Body)\n\tfmt.Println(resp.StatusCode, string(body))\n}`,
  };
}

// ─── HTTP Header Parser & Security Audit ────────────────────────────────────

export interface ParsedHttpHeaderRow {
  key: string;
  value: string;
  known: string;
  category: 'security' | 'caching' | 'auth' | 'cors' | 'pseudo' | 'general';
}

export interface HttpHeaderAuditResult {
  startLine?: string;
  headers: ParsedHttpHeaderRow[];
  findings: { level: 'pass' | 'warn'; text: string }[];
}

const KNOWN_HTTP_HEADERS: Record<string, { desc: string; category: ParsedHttpHeaderRow['category'] }> = {
  ':method': { desc: 'HTTP/2 request method pseudo-header', category: 'pseudo' },
  ':path': { desc: 'HTTP/2 request target URI pseudo-header', category: 'pseudo' },
  ':scheme': { desc: 'HTTP/2 URI scheme (https/http) pseudo-header', category: 'pseudo' },
  ':authority': { desc: 'HTTP/2 target authority (host:port) pseudo-header', category: 'pseudo' },
  ':status': { desc: 'HTTP/2 response status code pseudo-header', category: 'pseudo' },
  host: { desc: 'Domain name and port of the target server', category: 'general' },
  'user-agent': { desc: 'Client application / browser signature string', category: 'general' },
  accept: { desc: 'MIME media types the client expects', category: 'general' },
  'accept-encoding': { desc: 'Supported compression algorithms (gzip, br, zstd)', category: 'general' },
  authorization: { desc: 'Client authentication token or credentials', category: 'auth' },
  cookie: { desc: 'Cookies sent from client to server', category: 'auth' },
  'set-cookie': { desc: 'Cookie flags instructed by server to browser', category: 'auth' },
  'content-type': { desc: 'MIME type and charset of body payload', category: 'general' },
  'cache-control': { desc: 'Browser and CDN caching directives', category: 'caching' },
  etag: { desc: 'Conditional cache entity tag validator', category: 'caching' },
  'strict-transport-security': { desc: 'Enforces HTTPS-only connections (HSTS)', category: 'security' },
  'content-security-policy': { desc: 'Restricts allowed script/style/connect origins (XSS defense)', category: 'security' },
  'x-frame-options': { desc: 'Prevents clickjacking via iframe embedding restrictions', category: 'security' },
  'x-content-type-options': { desc: 'Disables MIME-type sniffing when set to nosniff', category: 'security' },
  'access-control-allow-origin': { desc: 'Allowed origins for cross-origin browser reads (CORS)', category: 'cors' },
  'access-control-allow-credentials': { desc: 'Allows cookies/auth headers in CORS requests', category: 'cors' },
  'x-forwarded-for': { desc: 'Originating client IP hops appended by proxies/CDNs', category: 'general' },
  'x-request-id': { desc: 'Distributed tracing correlation ID', category: 'general' },
};

export function parseHttpHeadersAndAudit(raw: string): HttpHeaderAuditResult {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  let startLine: string | undefined;
  const headers: ParsedHttpHeaderRow[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && (/^HTTP\/\d(?:\.\d)?\s+\d{3}/i.test(line) || /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\S+\s+HTTP\//i.test(line))) {
      startLine = line;
      continue;
    }
    const colonIdx = line.startsWith(':') ? line.indexOf(':', 1) : line.indexOf(':');
    if (colonIdx <= 0) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim();
    const meta = KNOWN_HTTP_HEADERS[key.toLowerCase()];
    headers.push({
      key,
      value,
      known: meta?.desc || '',
      category: meta?.category || 'general',
    });
  }

  const findings: { level: 'pass' | 'warn'; text: string }[] = [];
  const byKey = new Map<string, string[]>();
  for (const h of headers) {
    const k = h.key.toLowerCase();
    byKey.set(k, [...(byKey.get(k) || []), h.value]);
  }

  const isResponse =
    Boolean(startLine && /^HTTP\//i.test(startLine)) ||
    byKey.has(':status') ||
    byKey.has('set-cookie') ||
    byKey.has('strict-transport-security') ||
    byKey.has('content-security-policy');

  if (isResponse) {
    findings.push(
      byKey.has('strict-transport-security')
        ? { level: 'pass', text: 'HSTS header present' }
        : { level: 'warn', text: 'Missing Strict-Transport-Security (HSTS) header' }
    );
    findings.push(
      byKey.has('content-security-policy')
        ? { level: 'pass', text: 'Content-Security-Policy present' }
        : { level: 'warn', text: 'Missing Content-Security-Policy (CSP) header' }
    );
    const xcto = byKey.get('x-content-type-options')?.[0]?.toLowerCase();
    findings.push(
      xcto === 'nosniff'
        ? { level: 'pass', text: 'X-Content-Type-Options: nosniff enabled' }
        : { level: 'warn', text: 'Recommend X-Content-Type-Options: nosniff' }
    );
  }

  const acao = byKey.get('access-control-allow-origin')?.[0];
  const acac = byKey.get('access-control-allow-credentials')?.[0]?.toLowerCase();
  if (acao === '*' && acac === 'true') {
    findings.push({
      level: 'warn',
      text: 'CORS misconfiguration: Allow-Origin * combined with Allow-Credentials: true is rejected by browsers',
    });
  }

  for (const cookieVal of byKey.get('set-cookie') || []) {
    const low = cookieVal.toLowerCase();
    if (!low.includes('httponly') || !low.includes('secure')) {
      findings.push({
        level: 'warn',
        text: `Set-Cookie missing security flags (HttpOnly / Secure): ${cookieVal.split(';')[0]}`,
      });
    } else {
      findings.push({
        level: 'pass',
        text: `Set-Cookie uses HttpOnly & Secure: ${cookieVal.split(';')[0]}`,
      });
    }
  }

  return { startLine, headers, findings };
}

// ─── Structured User-Agent Parser ───────────────────────────────────────────

export interface UserAgentInfo {
  os: string;
  browser: string;
  engine: string;
  deviceType: string;
  architecture: string;
  isBot: boolean;
  raw: string;
}

export function parseUserAgentStructured(ua: string): UserAgentInfo {
  const u = ua.toLowerCase();
  let os = 'Unknown OS';
  let browser = 'Unknown Client';
  let engine = 'Unknown';
  let deviceType = 'Desktop';
  let isBot = false;

  if (/googlebot|bingbot|gptbot|claudebot|duckduckbot|yandexbot|baiduspider|slurp|ahrefsbot|semrushbot/i.test(ua)) {
    isBot = true;
    deviceType = 'Bot / Crawler';
    engine = 'Automated';
    const bm = ua.match(/(Googlebot|Bingbot|GPTBot|ClaudeBot|DuckDuckBot|AhrefsBot|SemrushBot)(?:\/([\d.]+))?/i);
    browser = bm ? `${bm[1]}${bm[2] ? ` ${bm[2]}` : ''}` : 'Web Crawler';
  } else if (/curl\/|postmanruntime|insomnia|python-requests|go-http-client|axios|undici/i.test(ua)) {
    isBot = true;
    deviceType = 'API / CLI Client';
    engine = 'CLI / HTTP';
    const cm = ua.match(/(curl|PostmanRuntime|Insomnia|python-requests|Go-http-client|axios|undici)\/?([\d.]+)?/i);
    browser = cm ? `${cm[1]}${cm[2] ? ` ${cm[2]}` : ''}` : 'HTTP Client';
  }

  if (u.includes('windows nt')) {
    const m = ua.match(/Windows NT ([\d.]+)/i);
    const ver: Record<string, string> = { '10.0': '10 / 11', '6.3': '8.1', '6.2': '8', '6.1': '7' };
    os = `Windows ${ver[m?.[1] || ''] || m?.[1] || ''}`.trim();
  } else if (u.includes('iphone')) {
    const m = ua.match(/CPU iPhone OS ([\d_]+)/i);
    os = `iOS ${m ? m[1].replace(/_/g, '.') : ''}`.trim();
    if (!isBot) deviceType = 'Mobile (iPhone)';
  } else if (u.includes('ipad')) {
    const m = ua.match(/CPU OS ([\d_]+)/i);
    os = `iPadOS ${m ? m[1].replace(/_/g, '.') : ''}`.trim();
    if (!isBot) deviceType = 'Tablet (iPad)';
  } else if (u.includes('android')) {
    const m = ua.match(/Android ([\d.]+)/i);
    os = `Android ${m ? m[1] : ''}`.trim();
    if (!isBot) deviceType = u.includes('mobile') ? 'Mobile' : 'Tablet';
  } else if (u.includes('mac os x') || u.includes('macintosh')) {
    const m = ua.match(/Mac OS X ([\d_]+)/i);
    os = `macOS ${m ? m[1].replace(/_/g, '.') : ''}`.trim();
  } else if (u.includes('cros')) {
    os = 'ChromeOS';
  } else if (u.includes('linux')) {
    os = 'Linux';
  }

  if (!isBot) {
    if (u.includes('edg/') || u.includes('edga/') || u.includes('edge/')) {
      const m = ua.match(/Edg(?:e|A)?\/?([\d.]+)/i);
      browser = `Edge ${m?.[1] || ''}`.trim();
      engine = 'Blink';
    } else if (u.includes('opr/') || u.includes('opera')) {
      const m = ua.match(/(?:OPR|Opera)\/([\d.]+)/i);
      browser = `Opera ${m?.[1] || ''}`.trim();
      engine = 'Blink';
    } else if (u.includes('vivaldi/')) {
      const m = ua.match(/Vivaldi\/([\d.]+)/i);
      browser = `Vivaldi ${m?.[1] || ''}`.trim();
      engine = 'Blink';
    } else if (u.includes('brave')) {
      const m = ua.match(/Brave\/([\d.]+)/i);
      browser = `Brave ${m?.[1] || ''}`.trim();
      engine = 'Blink';
    } else if (u.includes('samsungbrowser')) {
      const m = ua.match(/SamsungBrowser\/([\d.]+)/i);
      browser = `Samsung Browser ${m?.[1] || ''}`.trim();
      engine = 'Blink';
    } else if (u.includes('firefox/')) {
      const m = ua.match(/Firefox\/([\d.]+)/i);
      browser = `Firefox ${m?.[1] || ''}`.trim();
      engine = 'Gecko';
    } else if (u.includes('chrome/') && !u.includes('chromium')) {
      const m = ua.match(/Chrome\/([\d.]+)/i);
      browser = `Chrome ${m?.[1] || ''}`.trim();
      engine = 'Blink';
    } else if (u.includes('chromium/')) {
      const m = ua.match(/Chromium\/([\d.]+)/i);
      browser = `Chromium ${m?.[1] || ''}`.trim();
      engine = 'Blink';
    } else if ((u.includes('safari/') || u.includes('iphone') || u.includes('ipad')) && !u.includes('chrome')) {
      const m = ua.match(/Version\/([\d.]+)/i);
      browser = `Safari ${m?.[1] || ''}`.trim();
      engine = 'WebKit';
    }
  }

  const architecture =
    u.includes('x64') || u.includes('x86_64') || u.includes('win64') || u.includes('wow64') || u.includes('aarch64') || u.includes('arm64')
      ? '64-bit'
      : u.includes('x86') || u.includes('i686')
        ? '32-bit'
        : 'Unknown';

  if (!isBot && u.includes('mobile') && deviceType === 'Desktop') {
    deviceType = 'Mobile';
  }

  return { os, browser, engine, deviceType, architecture, isBot, raw: ua };
}
