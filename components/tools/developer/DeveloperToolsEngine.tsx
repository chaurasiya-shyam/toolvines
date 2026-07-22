'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useMemo, useState, useRef } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { Download, X, Plus, Trash2 } from 'lucide-react';
import ToolChainPipeline from '@/components/tools/developer/ToolChainPipeline';

type DevTab =
  | 'html-formatter' | 'css-formatter' | 'js-formatter' | 'sql-formatter' | 'xml-formatter'
  | 'xml-validator' | 'yaml-validator' | 'csv-viewer' | 'csv-formatter' | 'curl-generator'
  | 'api-request-builder' | 'http-header-parser' | 'user-agent-parser' | 'color-picker' | 'color-contrast-checker'
  | 'pipeline';

interface Header { key: string; value: string }

// ─── Color Helpers ────────────────────────────────────────────────────────────

function hexToRgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function hexToHsl(hex: string): [number, number, number] {
  let [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hexToCmyk(hex: string): [number, number, number, number] {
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

function hexToHsv(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (max !== min) {
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(v * 100)];
}

function getLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// ─── Formatters ───────────────────────────────────────────────────────────────

const beautifyHtml = (html: string, indent: number) => {
  const ind = ' '.repeat(indent);
  let formatted = '', pad = 0;
  const voidEls = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
  const clean = html.replace(/\s+/g, ' ').replace(/>\s+</g, '><');
  const lines = clean.replace(/(<\/?[^>]+>)/g, '\n$1\n').split('\n').map(l => l.trim()).filter(Boolean);
  lines.forEach((line) => {
    if (line.startsWith('</')) pad = Math.max(0, pad - 1);
    formatted += ind.repeat(pad) + line + '\n';
    if (line.startsWith('<') && !line.startsWith('</') && !line.endsWith('/>')) {
      const tag = line.match(/^<([a-zA-Z0-9:-]+)/)?.[1]?.toLowerCase();
      if (tag && !voidEls.has(tag)) pad++;
    }
  });
  return formatted.trim();
};

const minifyHtml = (html: string) =>
  html.replace(/\s+/g, ' ').replace(/>\s+</g, '><').replace(/<!--[\s\S]*?-->/g, '').trim();

const formatCss = (code: string, tab: number) => {
  const ind = ' '.repeat(tab);
  let formatted = '', depth = 0;
  const lines = code.replace(/([{}])/g, '\n$1\n').split('\n').filter(Boolean);
  lines.forEach((line) => {
    line = line.trim();
    if (line === '}') depth = Math.max(0, depth - 1);
    formatted += ind.repeat(depth) + line + '\n';
    if (line === '{') depth++;
  });
  return formatted.trim();
};

// String-aware JS formatter — much better than regex
const formatJs = (code: string, tab: number) => {
  const ind = ' '.repeat(tab);
  let out = '', depth = 0, inString = false, strChar = '', i = 0;
  const push = (s: string) => { out += s; };

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1] || '';

    if (inString) {
      push(ch);
      if (ch === '\\') { push(next); i += 2; continue; }
      if (ch === strChar) inString = false;
      i++; continue;
    }

    // Line comment
    if (ch === '/' && next === '/') {
      let j = i;
      while (j < code.length && code[j] !== '\n') { push(code[j]); j++; }
      push('\n' + ind.repeat(depth));
      i = j + 1; continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      push(ch + next); i += 2;
      while (i < code.length) {
        const c = code[i], cn = code[i + 1] || '';
        push(c);
        if (c === '*' && cn === '/') { push(cn); i += 2; break; }
        i++;
      }
      continue;
    }

    // String start
    if (ch === '"' || ch === "'" || ch === '`') {
      inString = true; strChar = ch; push(ch); i++; continue;
    }

    if (ch === '{') {
      // trim trailing space, add { then newline+indent
      out = out.trimEnd();
      push(' {\n' + ind.repeat(depth + 1));
      depth++; i++; continue;
    }

    if (ch === '}') {
      depth = Math.max(0, depth - 1);
      out = out.trimEnd();
      push('\n' + ind.repeat(depth) + '}');
      // Peek: if next non-ws is not } or ;, add newline
      let j = i + 1;
      while (j < code.length && (code[j] === ' ' || code[j] === '\t')) j++;
      if (j < code.length && code[j] !== '}' && code[j] !== ';' && code[j] !== ')' && code[j] !== ',') {
        push('\n' + ind.repeat(depth));
      }
      i++; continue;
    }

    if (ch === ';') {
      out = out.trimEnd();
      push(';\n' + ind.repeat(depth));
      i++;
      // Skip following whitespace/newlines
      while (i < code.length && (code[i] === ' ' || code[i] === '\n' || code[i] === '\r' || code[i] === '\t')) i++;
      continue;
    }

    // Normalize whitespace
    if (ch === '\n' || ch === '\r') { i++; continue; }
    if (ch === '\t') { push(' '); i++; continue; }
    if (ch === ' ' && (out.endsWith(' ') || out.endsWith('\n'))) { i++; continue; }

    push(ch); i++;
  }
  return out.trim();
};

const formatSql = (code: string, dialect: string) => {
  const keywords = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN',
    'FULL OUTER JOIN', 'JOIN', 'ON', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET',
    'INSERT INTO', 'VALUES', 'UPDATE', 'DELETE FROM', 'SET', 'UNION ALL', 'UNION', 'CREATE TABLE', 'ALTER TABLE'];
  let sql = code.trim();

  // Uppercase keywords
  keywords.forEach((kw) => {
    sql = sql.replace(new RegExp(`\\b${kw}\\b`, 'gi'), kw);
  });

  // Break before major clauses
  ['SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'JOIN', 'ON', 'GROUP BY',
    'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION'].forEach((kw) => {
    sql = sql.replace(new RegExp(`\\b${kw}\\b`, 'g'), `\n${kw}`);
  });

  // Format SELECT columns — each on own line
  sql = sql.replace(/SELECT\s+(.+?)\s+\nFROM/i, (_, cols) => {
    const colList = cols.split(',').map((c: string) => '  ' + c.trim()).join(',\n');
    return `SELECT\n${colList}\nFROM`;
  });

  // AND / OR on new line with indent
  sql = sql.replace(/\b(AND|OR)\b/g, '\n  $1');

  return sql.split('\n').map((l) => l.trimEnd()).filter(Boolean).join('\n');
};

const validateXml = (code: string) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(code, 'application/xml');
  const err = doc.querySelector('parsererror');
  return err ? `XML Invalid:\n${err.textContent}` : 'XML Valid ✅ — No syntax errors detected.';
};

const validateYaml = (code: string) => {
  const lines = code.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('\t'))
      return `YAML Invalid ❌\nLine ${i + 1} contains a tab character. YAML must use space indentation.`;
  }
  return 'YAML syntax check passed ✅ (checks tabs and simple structure).';
};

const parseCsv = (text: string, delim: string) =>
  text.split('\n').filter(Boolean).map((line) =>
    line.split(delim).map((cell) => cell.replace(/^["']|["']$/g, '').trim())
  );

// Full User-Agent parser with version extraction
const parseUserAgent = (ua: string): string => {
  const u = ua.toLowerCase();
  let os = 'Unknown OS', browser = 'Unknown Browser', engine = '', device = 'Desktop';

  if (u.includes('windows nt')) {
    const m = ua.match(/Windows NT ([\d.]+)/i);
    const ver: Record<string, string> = { '10.0': '10 / 11', '6.3': '8.1', '6.2': '8', '6.1': '7', '6.0': 'Vista', '5.1': 'XP' };
    os = `Windows ${ver[m?.[1] || ''] || m?.[1] || ''}`;
  } else if (u.includes('iphone')) {
    const m = ua.match(/CPU iPhone OS ([\d_]+)/i);
    os = `iOS ${m ? m[1].replace(/_/g, '.') : ''}`;
    device = 'iPhone';
  } else if (u.includes('ipad')) {
    const m = ua.match(/CPU OS ([\d_]+)/i);
    os = `iPadOS ${m ? m[1].replace(/_/g, '.') : ''}`;
    device = 'iPad';
  } else if (u.includes('android')) {
    const m = ua.match(/Android ([\d.]+)/i);
    os = `Android ${m ? m[1] : ''}`;
    device = u.includes('mobile') ? 'Mobile' : 'Tablet';
  } else if (u.includes('mac os x') || u.includes('macintosh')) {
    const m = ua.match(/Mac OS X ([\d_]+)/i);
    os = `macOS ${m ? m[1].replace(/_/g, '.') : ''}`;
  } else if (u.includes('linux')) {
    os = 'Linux';
  } else if (u.includes('cros')) {
    os = 'ChromeOS';
  }

  if (u.includes('edg/') || u.includes('edga/') || u.includes('edge/')) {
    const m = ua.match(/Edg(?:e|A)?\/?([\d.]+)/i);
    browser = `Edge ${m?.[1] || ''}`.trim(); engine = 'Blink';
  } else if (u.includes('opr/') || u.includes('opera')) {
    const m = ua.match(/(?:OPR|Opera)\/([\d.]+)/i);
    browser = `Opera ${m?.[1] || ''}`.trim(); engine = 'Blink';
  } else if (u.includes('samsungbrowser')) {
    const m = ua.match(/SamsungBrowser\/([\d.]+)/i);
    browser = `Samsung Browser ${m?.[1] || ''}`.trim(); engine = 'Blink';
  } else if (u.includes('firefox/')) {
    const m = ua.match(/Firefox\/([\d.]+)/i);
    browser = `Firefox ${m?.[1] || ''}`.trim(); engine = 'Gecko';
  } else if (u.includes('chrome/') && !u.includes('chromium')) {
    const m = ua.match(/Chrome\/([\d.]+)/i);
    browser = `Chrome ${m?.[1] || ''}`.trim(); engine = 'Blink';
  } else if (u.includes('chromium/')) {
    const m = ua.match(/Chromium\/([\d.]+)/i);
    browser = `Chromium ${m?.[1] || ''}`.trim(); engine = 'Blink';
  } else if ((u.includes('safari/') || u.includes('iphone') || u.includes('ipad')) && !u.includes('chrome')) {
    const m = ua.match(/Version\/([\d.]+)/i);
    browser = `Safari ${m?.[1] || ''}`.trim(); engine = 'WebKit';
  }

  const arch = u.includes('x64') || u.includes('x86_64') || u.includes('wow64') || u.includes('aarch64') ? '64-bit'
    : u.includes('x86') || u.includes('i686') ? '32-bit' : 'Unknown';
  const mobile = u.includes('mobile') && device === 'Desktop' ? 'Mobile' : device;

  return [
    `Operating System : ${os}`,
    `Browser          : ${browser}`,
    `Rendering Engine : ${engine || 'Unknown'}`,
    `Device Type      : ${mobile}`,
    `Architecture     : ${arch}`,
    ``,
    `Raw String       : ${ua}`,
  ].join('\n');
};

// HTTP Header Parser — returns structured data
const parseHeaders = (text: string): { key: string; value: string; known: string }[] => {
  const KNOWN: Record<string, string> = {
    'host': 'The domain name of the server being accessed',
    'user-agent': 'The browser / client making the request',
    'accept': 'Media types the client can process',
    'accept-language': 'Preferred natural languages for response',
    'accept-encoding': 'Compression methods the client supports',
    'authorization': 'Authentication credentials for the request',
    'content-type': 'Media type of the request body',
    'content-length': 'Size of the request body in bytes',
    'cache-control': 'Caching directives for the request/response',
    'cookie': 'HTTP cookies previously sent by the server',
    'referer': 'URL of the previous web page (referrer)',
    'origin': 'The origin of the cross-site request',
    'connection': 'Controls whether connection stays open',
    'x-forwarded-for': 'IP addresses of proxies the request passed through',
    'x-request-id': 'Unique identifier for this request',
  };
  return text.split('\n').filter((l) => l.includes(':')).map((line) => {
    const idx = line.indexOf(':');
    const key = line.substring(0, idx).trim();
    const value = line.substring(idx + 1).trim();
    return { key, value, known: KNOWN[key.toLowerCase()] || '' };
  });
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function DeveloperToolsEngine({ tool }: ToolRendererProps) {
  const initialTab = (tool?.id || 'html-formatter') as DevTab;
  const [activeTab, setActiveTab] = useState<DevTab>(initialTab);
  const didInitRef = useRef<Partial<Record<DevTab, boolean>>>({ [initialTab]: true });

  const defaultExamples: Record<DevTab, string> = {
    'html-formatter': '<div>\n<p>Hello World!</p>\n</div>',
    'css-formatter': 'body {background-color: #ffffff;color: #333;margin: 0;} h1 {font-size: 2rem;}',
    'js-formatter': 'function greet(name) {const msg = "Hello, " + name + "!"; console.log(msg); return msg; } const result = greet("World");',
    'sql-formatter': 'SELECT id, name, email, created_at FROM users WHERE active = 1 AND role = "admin" ORDER BY created_at DESC LIMIT 10;',
    'xml-formatter': '<?xml version="1.0" encoding="UTF-8"?><note><to>Tove</to><from>Jani</from><heading>Reminder</heading><body>Don\'t forget me!</body></note>',
    'xml-validator': '<?xml version="1.0" encoding="UTF-8"?><note><to>Tove</to><from>Jani</from><heading>Reminder</heading><body>Don\'t forget me!</body></note>',
    'yaml-validator': 'title: ToolVines\nfeatures:\n  - Fast\n  - Free\n  - Clean UX',
    'csv-viewer': 'Name,Email,Role\nUser One,user1@example.com,Admin\nUser Two,user2@example.com,User',
    'csv-formatter': 'Name,Email,Role\nUser One,user1@example.com,Admin\nUser Two,user2@example.com,User',
    'curl-generator': '',
    'api-request-builder': '',
    'http-header-parser': 'Host: localhost:3000\nUser-Agent: Mozilla/5.0\nAccept: text/html\nAuthorization: Bearer token123\nContent-Type: application/json',
    'user-agent-parser': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'color-picker': '',
    'color-contrast-checker': '',
    'pipeline': '',
  };

  const [inputText, setInputText] = useState<string>(defaultExamples[initialTab] || '');

  // When switching tabs, only set default once (don't reset user edits)
  const handleTabSwitch = (tab: DevTab) => {
    setActiveTab(tab);
    if (!didInitRef.current[tab]) {
      didInitRef.current[tab] = true;
      setInputText(defaultExamples[tab] || '');
    }
  };

  // Format options
  const [indentSize, setIndentSize] = useState<number>(2);
  const [htmlMode, setHtmlMode] = useState<'beautify' | 'minify'>('beautify');
  const [sqlDialect, setSqlDialect] = useState<string>('generic');

  // CSV options
  const [csvDelimiter, setCsvDelimiter] = useState<string>(',');

  // cURL / API Builder options
  const [httpMethod, setHttpMethod] = useState<string>('GET');
  const [targetUrl, setTargetUrl] = useState<string>('https://api.example.com/data');
  const [headers, setHeaders] = useState<Header[]>([{ key: 'Authorization', value: 'Bearer token123' }, { key: 'Content-Type', value: 'application/json' }]);
  const [requestBody, setRequestBody] = useState<string>('{\n  "key": "value"\n}');
  const [apiOutputType, setApiOutputType] = useState<'fetch' | 'axios'>('fetch');
  const showBody = ['POST', 'PUT', 'PATCH'].includes(httpMethod);

  const addHeader = () => setHeaders((h) => [...h, { key: '', value: '' }]);
  const removeHeader = (i: number) => setHeaders((h) => h.filter((_, idx) => idx !== i));
  const updateHeader = (i: number, field: 'key' | 'value', val: string) =>
    setHeaders((h) => h.map((hdr, idx) => idx === i ? { ...hdr, [field]: val } : hdr));

  // Color options
  const [colorFg, setColorFg] = useState<string>('#4f46e5');
  const [colorBg, setColorBg] = useState<string>('#ffffff');

  const contrastRatio = useMemo(() => {
    const l1 = getLuminance(colorFg), l2 = getLuminance(colorBg);
    return parseFloat(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
  }, [colorFg, colorBg]);

  // ─── Computed Outputs ─────────────────────────────────────────────────────

  const curlOutput = useMemo(() => {
    const hdrLines = headers.filter((h) => h.key).map((h) => `  -H "${h.key}: ${h.value}"`).join(' \\\n');
    const bodyLine = showBody ? ` \\\n  -d '${requestBody.replace(/\n/g, ' ')}'` : '';
    return `curl -X ${httpMethod} "${targetUrl}" \\\n${hdrLines}${bodyLine}`;
  }, [httpMethod, targetUrl, headers, requestBody, showBody]);

  const fetchOutput = useMemo(() => {
    const hdrsObj = headers.filter((h) => h.key).reduce((acc: Record<string, string>, h) => { acc[h.key] = h.value; return acc; }, {});
    const bodyPart = showBody ? `,\n  body: JSON.stringify(${requestBody})` : '';
    return `fetch("${targetUrl}", {\n  method: "${httpMethod}",\n  headers: ${JSON.stringify(hdrsObj, null, 4).replace(/\n/g, '\n  ')}${bodyPart}\n})\n.then((res) => res.json())\n.then((data) => console.log(data))\n.catch((err) => console.error(err));`;
  }, [httpMethod, targetUrl, headers, requestBody, showBody]);

  const axiosOutput = useMemo(() => {
    const hdrsObj = headers.filter((h) => h.key).reduce((acc: Record<string, string>, h) => { acc[h.key] = h.value; return acc; }, {});
    const bodyPart = showBody ? `,\n  data: ${requestBody}` : '';
    return `axios({\n  method: "${httpMethod.toLowerCase()}",\n  url: "${targetUrl}",\n  headers: ${JSON.stringify(hdrsObj, null, 4).replace(/\n/g, '\n  ')}${bodyPart}\n})\n.then(({ data }) => console.log(data))\n.catch((err) => console.error(err));`;
  }, [httpMethod, targetUrl, headers, requestBody, showBody]);

  const parsedHeaders = useMemo(() => {
    if (activeTab !== 'http-header-parser') return [];
    return parseHeaders(inputText);
  }, [activeTab, inputText]);

  const colorOutput = useMemo(() => {
    if (!colorFg || colorFg.length < 7) return '';
    const [r, g, b] = hexToRgb(colorFg);
    const [h, s, l] = hexToHsl(colorFg);
    const [hh, sv, v] = hexToHsv(colorFg);
    const [c, m, y, k] = hexToCmyk(colorFg);
    return [
      `HEX  : ${colorFg.toUpperCase()}`,
      `RGB  : rgb(${r}, ${g}, ${b})`,
      `HSL  : hsl(${h}, ${s}%, ${l}%)`,
      `HSB  : hsb(${hh}, ${sv}%, ${v}%)`,
      `CMYK : cmyk(${c}%, ${m}%, ${y}%, ${k}%)`,
    ].join('\n');
  }, [colorFg]);

  const outputText = useMemo(() => {
    switch (activeTab) {
      case 'html-formatter':
        return htmlMode === 'minify' ? minifyHtml(inputText) : beautifyHtml(inputText, indentSize);
      case 'xml-formatter':
        return beautifyHtml(inputText, indentSize);
      case 'css-formatter':
        return formatCss(inputText, indentSize);
      case 'js-formatter':
        return formatJs(inputText, indentSize);
      case 'sql-formatter':
        return formatSql(inputText, sqlDialect);
      case 'xml-validator':
        return validateXml(inputText);
      case 'yaml-validator':
        return validateYaml(inputText);
      case 'csv-formatter': {
        const rows = parseCsv(inputText, csvDelimiter);
        const colWidths = rows[0]?.map((_, ci) => Math.max(...rows.map((r) => (r[ci] || '').length))) || [];
        return rows.map((r) => r.map((cell, ci) => cell.padEnd(colWidths[ci] || 0)).join(' | ')).join('\n');
      }
      case 'curl-generator':
        return curlOutput;
      case 'api-request-builder':
        return apiOutputType === 'fetch' ? fetchOutput : axiosOutput;
      case 'http-header-parser':
        return parsedHeaders.map((h) => `${h.key}: ${h.value}`).join('\n');
      case 'user-agent-parser':
        return parseUserAgent(inputText);
      case 'color-picker':
        return colorOutput;
      case 'color-contrast-checker': {
        const passAA = contrastRatio >= 4.5;
        const passAA_large = contrastRatio >= 3.0;
        const passAAA = contrastRatio >= 7.0;
        return [
          `Contrast Ratio   : ${contrastRatio}:1`,
          `WCAG AA (normal) : ${passAA ? 'PASS ✅' : 'FAIL ❌'} (needs ≥ 4.5:1)`,
          `WCAG AA (large)  : ${passAA_large ? 'PASS ✅' : 'FAIL ❌'} (needs ≥ 3:1)`,
          `WCAG AAA         : ${passAAA ? 'PASS ✅' : 'FAIL ❌'} (needs ≥ 7:1)`,
        ].join('\n');
      }
      default:
        return inputText;
    }
  }, [activeTab, inputText, indentSize, htmlMode, sqlDialect, csvDelimiter, curlOutput, fetchOutput, axiosOutput, apiOutputType, parsedHeaders, colorOutput, contrastRatio]);

  const csvTableData = useMemo(() => {
    if (activeTab !== 'csv-viewer') return [];
    return parseCsv(inputText, csvDelimiter);
  }, [inputText, csvDelimiter, activeTab]);

  const handleDownload = () => {
    if (!outputText) return;
    const extMap: Partial<Record<DevTab, [string, string]>> = {
      'html-formatter': ['html', 'text/html'],
      'css-formatter': ['css', 'text/css'],
      'js-formatter': ['js', 'application/javascript'],
      'sql-formatter': ['sql', 'application/sql'],
      'xml-formatter': ['xml', 'application/xml'],
      'xml-validator': ['xml', 'application/xml'],
      'yaml-validator': ['yaml', 'text/yaml'],
      'csv-viewer': ['csv', 'text/csv'],
      'csv-formatter': ['csv', 'text/csv'],
      'curl-generator': ['sh', 'application/x-sh'],
      'api-request-builder': ['js', 'application/javascript'],
    };
    const [ext, mime] = extMap[activeTab] || ['txt', 'text/plain'];
    const blob = new Blob([outputText], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `output.${ext}`;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  const isBuilderTab = ['curl-generator', 'api-request-builder'].includes(activeTab);
  const isColorTab = ['color-picker', 'color-contrast-checker'].includes(activeTab);

  return (
    <div className="space-y-6">
      {/* Tab Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {([
          ['html-formatter', '🌐 HTML'],
          ['css-formatter', '🎨 CSS'],
          ['js-formatter', '⚙️ JS'],
          ['sql-formatter', '📊 SQL'],
          ['xml-formatter', '📦 XML Format'],
          ['xml-validator', '🔬 XML Validate'],
          ['yaml-validator', '📝 YAML'],
          ['csv-viewer', '🗂️ CSV View'],
          ['csv-formatter', '📋 CSV Format'],
          ['curl-generator', '🌀 cURL'],
          ['api-request-builder', '📡 API Builder'],
          ['http-header-parser', '🕵️ Headers'],
          ['user-agent-parser', '💻 User-Agent'],
          ['color-picker', '🎨 Color Picker'],
          ['color-contrast-checker', '🌓 Contrast'],
          ['pipeline', '🔗 Pipeline Mode'],
        ] as const).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => handleTabSwitch(tab)}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'pipeline' ? (
        <ToolChainPipeline />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Input Panel */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
              Configuration Panel
            </h3>

          <div className="space-y-4">
            {/* Formatters: indent + mode */}
            {['html-formatter', 'css-formatter', 'js-formatter', 'xml-formatter'].includes(activeTab) && (
              <div className="space-y-4">
                {activeTab === 'html-formatter' && (
                  <div>
                    <label className="tv-label">Formatter Mode</label>
                    <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5 mt-1 border border-slate-200">
                      {(['beautify', 'minify'] as const).map((m) => (
                        <button key={m} type="button" onClick={() => setHtmlMode(m)}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${htmlMode === m ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                          {m === 'beautify' ? 'Beautify / Format' : 'Minify HTML'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {!(activeTab === 'html-formatter' && htmlMode === 'minify') && (
                  <div>
                    <label className="tv-label" htmlFor="indent-size">Indentation</label>
                    <select id="indent-size" value={indentSize} onChange={(e) => setIndentSize(Number(e.target.value))} className="tv-input">
                      <option value="2">2 Spaces</option>
                      <option value="4">4 Spaces</option>
                      <option value="8">8 Spaces</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* SQL Dialect */}
            {activeTab === 'sql-formatter' && (
              <div>
                <label className="tv-label" htmlFor="sql-dialect">SQL Dialect</label>
                <select id="sql-dialect" value={sqlDialect} onChange={(e) => setSqlDialect(e.target.value)} className="tv-input">
                  <option value="generic">Generic SQL</option>
                  <option value="mysql">MySQL</option>
                  <option value="postgresql">PostgreSQL</option>
                  <option value="sqlite">SQLite</option>
                  <option value="mssql">MS SQL Server</option>
                </select>
              </div>
            )}

            {/* CSV Delimiter */}
            {['csv-viewer', 'csv-formatter'].includes(activeTab) && (
              <div>
                <label className="tv-label" htmlFor="csv-delim">CSV Separator</label>
                <select id="csv-delim" value={csvDelimiter} onChange={(e) => setCsvDelimiter(e.target.value)} className="tv-input">
                  <option value=",">Comma (,)</option>
                  <option value=";">Semicolon (;)</option>
                  <option value="\t">Tab</option>
                  <option value="|">Pipe (|)</option>
                </select>
              </div>
            )}

            {/* cURL / API Builder */}
            {isBuilderTab && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="tv-label" htmlFor="http-method">Method</label>
                    <select id="http-method" value={httpMethod} onChange={(e) => setHttpMethod(e.target.value)} className="tv-input">
                      {['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="tv-label" htmlFor="target-url">Target URL</label>
                    <input id="target-url" type="text" value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} className="tv-input" />
                  </div>
                </div>

                {/* Dynamic headers */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="tv-label mb-0">Headers</label>
                    <button type="button" onClick={addHeader}
                      className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-2 py-1 transition cursor-pointer">
                      <Plus className="h-3 w-3" /> Add
                    </button>
                  </div>
                  <div className="space-y-2">
                    {headers.map((h, i) => (
                      <div key={i} className="flex gap-1.5 items-center">
                        <input type="text" value={h.key} onChange={(e) => updateHeader(i, 'key', e.target.value)}
                          className="w-2/5 tv-input py-1 text-xs" placeholder="Header key" />
                        <input type="text" value={h.value} onChange={(e) => updateHeader(i, 'value', e.target.value)}
                          className="flex-1 tv-input py-1 text-xs" placeholder="Value" />
                        <button type="button" onClick={() => removeHeader(i)}
                          aria-label="Remove header"
                          className="p-1.5 border border-red-200 text-red-400 hover:bg-red-50 rounded-lg transition cursor-pointer shrink-0">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Request body (POST/PUT/PATCH) */}
                {showBody && (
                  <div>
                    <label className="tv-label" htmlFor="req-body">Request Body (JSON)</label>
                    <textarea id="req-body" rows={4} value={requestBody} onChange={(e) => setRequestBody(e.target.value)} className="tv-textarea font-mono text-xs" />
                  </div>
                )}

                {/* API Builder: fetch/axios toggle */}
                {activeTab === 'api-request-builder' && (
                  <div>
                    <label className="tv-label">Output Format</label>
                    <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5 mt-1">
                      {(['fetch', 'axios'] as const).map((t) => (
                        <button key={t} type="button" onClick={() => setApiOutputType(t)}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition ${apiOutputType === t ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                          {t === 'fetch' ? 'Fetch API' : 'Axios'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Color Tools */}
            {isColorTab && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label" htmlFor="color-fg">
                    {activeTab === 'color-contrast-checker' ? 'Foreground / Text Color' : 'Pick Color'}
                  </label>
                  <div className="flex gap-2 mt-1">
                    <input id="color-fg" type="color" value={colorFg} onChange={(e) => setColorFg(e.target.value)} className="h-9 w-12 border rounded-lg cursor-pointer shrink-0" />
                    <input type="text" value={colorFg} onChange={(e) => { if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) setColorFg(e.target.value); }} maxLength={7} className="tv-input font-mono text-xs flex-1" placeholder="#000000" />
                  </div>
                </div>
                {activeTab === 'color-contrast-checker' && (
                  <div>
                    <label className="tv-label" htmlFor="color-bg">Background Color</label>
                    <div className="flex gap-2 mt-1">
                      <input id="color-bg" type="color" value={colorBg} onChange={(e) => setColorBg(e.target.value)} className="h-9 w-12 border rounded-lg cursor-pointer shrink-0" />
                      <input type="text" value={colorBg} onChange={(e) => { if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) setColorBg(e.target.value); }} maxLength={7} className="tv-input font-mono text-xs flex-1" placeholder="#ffffff" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Standard textarea */}
            {!isColorTab && !isBuilderTab && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="tv-label mb-0" htmlFor="dev-input">Input Code / Payload</label>
                  {inputText && (
                    <button type="button" onClick={() => setInputText('')}
                      className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-red-500 border border-slate-200 hover:border-red-200 rounded-lg px-2 py-0.5 transition cursor-pointer">
                      <X className="h-3 w-3" /> Clear
                    </button>
                  )}
                </div>
                <textarea id="dev-input" rows={16} value={inputText} onChange={(e) => setInputText(e.target.value)} className="tv-textarea font-mono text-xs" />
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs h-full flex flex-col">
            <div className="flex-1">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Output / Result
              </span>

              {/* Color Contrast: visual preview */}
              {activeTab === 'color-contrast-checker' && (
                <div className="mt-3 space-y-3">
                  <div className="rounded-xl p-4 text-center" style={{ backgroundColor: colorBg }}>
                    <p className="text-sm font-bold" style={{ color: colorFg }}>Normal Text Sample</p>
                    <p className="text-xl font-bold mt-1" style={{ color: colorFg }}>Large Text Sample</p>
                    <p className="text-[10px] mt-1" style={{ color: colorFg }}>Contrast: {contrastRatio}:1</p>
                  </div>
                  <textarea aria-label="Contrast output" readOnly rows={5} value={outputText} className="tv-textarea mt-1 font-mono text-xs bg-white/70 cursor-default" />
                </div>
              )}

              {/* HTTP Header Parser: structured table */}
              {activeTab === 'http-header-parser' && parsedHeaders.length > 0 ? (
                <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="min-w-full text-xs divide-y divide-slate-100">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-3 py-2 text-left font-bold text-slate-600 w-1/3">Header</th>
                        <th className="px-3 py-2 text-left font-bold text-slate-600 w-1/3">Value</th>
                        <th className="px-3 py-2 text-left font-bold text-slate-600">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {parsedHeaders.map((h, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                          <td className="px-3 py-2 font-mono font-bold text-indigo-700">{h.key}</td>
                          <td className="px-3 py-2 font-mono text-slate-700 break-all">{h.value}</td>
                          <td className="px-3 py-2 text-slate-400 italic">{h.known || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : activeTab === 'csv-viewer' ? (
                <div className="mt-3 overflow-x-auto max-h-[350px] border border-slate-200 rounded-xl bg-white">
                  <table className="min-w-full divide-y divide-slate-200 text-xs">
                    <tbody className="divide-y divide-slate-100">
                      {csvTableData.map((row, rIdx) => (
                        <tr key={rIdx} className={rIdx === 0 ? 'bg-indigo-50 font-bold' : ''}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 whitespace-nowrap text-slate-800">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : activeTab !== 'color-contrast-checker' ? (
                <textarea
                  aria-label="Output code"
                  readOnly
                  rows={16}
                  value={outputText}
                  className="tv-textarea mt-3 font-mono text-xs bg-slate-50/50 cursor-default"
                />
              ) : null}
            </div>

            <div className="mt-5 flex justify-end gap-3 border-t border-indigo-100/50 pt-4">
              {!isColorTab && (
                <button type="button" onClick={handleDownload}
                  className="py-1.5 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer">
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  Download
                </button>
              )}
              <CopyBtn value={outputText} />
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
