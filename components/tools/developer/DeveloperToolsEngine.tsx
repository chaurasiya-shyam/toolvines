'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useMemo, useRef, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import ToolChainPipeline from '@/components/tools/developer/ToolChainPipeline';
import { triggerDownload } from '@/lib/tool-utils';
import {
  csvToMarkdownTable,
  formatCssCode,
  formatCsvAlignedTable,
  formatJsCode,
  formatSqlCode,
  parseCsvRfc4180,
  serializeCsvRfc4180,
  validateAndParseYaml,
  type FormatterMode,
  type SqlDialect,
  type SqlKeywordCase,
} from '@/lib/developer/dev-formatters';
import {
  beautifyHtml,
  beautifyXml,
  buildApiCodeSnippet,
  buildCurlSnippet,
  getColorHarmonies,
  getContrastReport,
  getTailwindShadeScale,
  hexToCmyk,
  hexToHsl,
  hexToHsv,
  hexToOklch,
  hexToRgb,
  hslToHex,
  minifyHtml,
  minifyXml,
  normalizeFullHex,
  parseCurlSnippet,
  parseHttpHeadersAndAudit,
  parseUserAgentStructured,
  rgbToHex,
  suggestAccessibleForeground,
  validateXmlDoc,
  type QueryParamItem,
} from '@/lib/developer/dev-web-utils';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Download,
  Eye,
  MonitorSmartphone,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

type DevTab =
  | 'html-formatter' | 'css-formatter' | 'js-formatter' | 'sql-formatter' | 'xml-formatter'
  | 'xml-validator' | 'yaml-validator' | 'csv-viewer' | 'csv-formatter' | 'curl-generator'
  | 'api-request-builder' | 'http-header-parser' | 'user-agent-parser' | 'color-picker' | 'color-contrast-checker'
  | 'pipeline';

interface Header { key: string; value: string }

// ─── Component ────────────────────────────────────────────────────────────────

export default function DeveloperToolsEngine({ tool }: ToolRendererProps) {
  const initialTab = (tool?.id || 'html-formatter') as DevTab;
  const [activeTab] = useState<DevTab>(initialTab);

  const defaultExamples: Record<DevTab, string> = {
    'html-formatter': '<div>\n<p>Hello World!</p>\n</div>',
    'css-formatter':
      '/* Primary card theme */\nbody { background-color: #ffffff; color: #1e293b; margin: 0; font-family: "Inter", sans-serif; }\n@media (min-width: 768px) { .card { padding: 1.5rem; border: 1px solid #e2e8f0; } }',
    'js-formatter': 'function greet(name) { const msg = "Hello, " + name + "!"; console.log(msg); return msg; } const result = greet("World");',
    'sql-formatter':
      "SELECT u.id, u.name, u.email, COUNT(o.id) AS total_orders FROM users u LEFT JOIN orders o ON o.user_id = u.id WHERE u.active = 1 AND u.role = 'select from admin' GROUP BY u.id, u.name, u.email ORDER BY total_orders DESC LIMIT 25;",
    'xml-formatter': '<?xml version="1.0" encoding="UTF-8"?><note><to>Tove</to><from>Jani</from><heading>Reminder</heading><body>Don\'t forget me!</body></note>',
    'xml-validator': '<?xml version="1.0" encoding="UTF-8"?><note><to>Tove</to><from>Jani</from><heading>Reminder</heading><body>Don\'t forget me!</body></note>',
    'yaml-validator':
      'service:\n  name: toolvines-api\n  replicas: 3\n  enabled: true\nroutes:\n  - path: /api/health\n    method: GET\n  - path: /api/ai/process\n    method: POST',
    'csv-viewer':
      'Name,Role,Department,"City, State",Revenue\n"Doe, Alice",Staff Engineer,Platform,"Austin, TX",185000\n"Singh, Aarav",Product Lead,Growth,"Bengaluru, KA",142000\n"Chen, Maya",Data Scientist,AI,"San Jose, CA",198000',
    'csv-formatter':
      'Name,Email,Location,Plan\n"Alice, A",alice@example.com,"New York, NY",Pro\n"Bob, B",bob@example.com,"Austin, TX",Starter',
    'curl-generator': '',
    'api-request-builder': '',
    'http-header-parser': 'Host: localhost:3000\nUser-Agent: Mozilla/5.0\nAccept: text/html\nAuthorization: Bearer token123\nContent-Type: application/json',
    'user-agent-parser': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'color-picker': '',
    'color-contrast-checker': '',
    'pipeline': '',
  };

  const [inputText, setInputText] = useState<string>(defaultExamples[initialTab] || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Format options
  const [indentSize, setIndentSize] = useState<number>(2);
  const [formatMode, setFormatMode] = useState<FormatterMode>('beautify');
  const [sortCssProps, setSortCssProps] = useState<boolean>(false);
  const [sqlDialect, setSqlDialect] = useState<SqlDialect>('generic');
  const [sqlKeywordCase, setSqlKeywordCase] = useState<SqlKeywordCase>('upper');

  // YAML options
  const [yamlViewMode, setYamlViewMode] = useState<'report' | 'json'>('report');

  // CSV options
  const [csvDelimiter, setCsvDelimiter] = useState<string>('auto');
  const [csvHasHeader, setCsvHasHeader] = useState<boolean>(true);
  const [csvSearch, setCsvSearch] = useState<string>('');
  const [csvSortCol, setCsvSortCol] = useState<number | null>(null);
  const [csvSortDir, setCsvSortDir] = useState<'asc' | 'desc'>('asc');
  const [csvFormatStyle, setCsvFormatStyle] = useState<'rfc4180' | 'aligned' | 'markdown'>('rfc4180');

  // cURL / API Builder options
  const [httpMethod, setHttpMethod] = useState<string>('GET');
  const [targetUrl, setTargetUrl] = useState<string>('https://api.example.com/data');
  const [queryParams, setQueryParams] = useState<QueryParamItem[]>([]);
  const [headers, setHeaders] = useState<Header[]>([
    { key: 'Authorization', value: 'Bearer token123' },
    { key: 'Content-Type', value: 'application/json' },
  ]);
  const [requestBody, setRequestBody] = useState<string>('{\n  "key": "value"\n}');
  const [apiOutputType, setApiOutputType] = useState<'fetch' | 'axios' | 'node' | 'python' | 'go'>('fetch');
  const [curlFollowRedirects, setCurlFollowRedirects] = useState<boolean>(true);
  const [curlIncludeHeaders, setCurlIncludeHeaders] = useState<boolean>(false);
  const [curlInsecure, setCurlInsecure] = useState<boolean>(false);
  const [curlImportText, setCurlImportText] = useState<string>('');
  const [showCurlImport, setShowCurlImport] = useState<boolean>(false);
  const [liveResponse, setLiveResponse] = useState<{ status: string; timeMs: number; body: string } | null>(null);
  const [isSendingReq, setIsSendingReq] = useState<boolean>(false);
  const showBody = ['POST', 'PUT', 'PATCH'].includes(httpMethod);

  const addHeader = () => setHeaders((h) => [...h, { key: '', value: '' }]);
  const removeHeader = (i: number) => setHeaders((h) => h.filter((_, idx) => idx !== i));
  const updateHeader = (i: number, field: 'key' | 'value', val: string) =>
    setHeaders((h) => h.map((hdr, idx) => (idx === i ? { ...hdr, [field]: val } : hdr)));

  const addParam = () => setQueryParams((p) => [...p, { key: '', value: '' }]);
  const removeParam = (i: number) => setQueryParams((p) => p.filter((_, idx) => idx !== i));
  const updateParam = (i: number, field: 'key' | 'value', val: string) =>
    setQueryParams((p) => p.map((item, idx) => (idx === i ? { ...item, [field]: val } : item)));

  // HTML / XML extra states
  const [htmlPreviewMode, setHtmlPreviewMode] = useState<boolean>(false);

  // Color options
  const [colorFg, setColorFg] = useState<string>('#4f46e5');
  const [colorBg, setColorBg] = useState<string>('#ffffff');
  const validColorFg = normalizeFullHex(colorFg) ?? '#4f46e5';
  const validColorBg = normalizeFullHex(colorBg) ?? '#ffffff';

  const contrastReport = useMemo(
    () => getContrastReport(colorFg, colorBg),
    [colorFg, colorBg]
  );

  const cssResult = useMemo(() => {
    if (activeTab !== 'css-formatter') return null;
    return formatCssCode(inputText, { mode: formatMode, indentSize, sortProperties: sortCssProps });
  }, [activeTab, inputText, formatMode, indentSize, sortCssProps]);

  const yamlResult = useMemo(() => {
    if (activeTab !== 'yaml-validator') return null;
    return validateAndParseYaml(inputText);
  }, [activeTab, inputText]);

  const csvParsed = useMemo(() => {
    if (activeTab !== 'csv-viewer' && activeTab !== 'csv-formatter') return null;
    return parseCsvRfc4180(
      inputText,
      csvDelimiter === 'auto' ? ',' : csvDelimiter,
      csvDelimiter === 'auto'
    );
  }, [activeTab, inputText, csvDelimiter]);

  const csvViewerRows = useMemo(() => {
    if (!csvParsed || activeTab !== 'csv-viewer') return { header: [] as string[], rows: [] as string[][] };
    const allRows = csvParsed.rows;
    if (allRows.length === 0) return { header: [], rows: [] };
    const header = csvHasHeader
      ? allRows[0]
      : Array.from({ length: csvParsed.maxColumns }, (_, idx) => `Column ${idx + 1}`);
    const body = csvHasHeader ? allRows.slice(1) : allRows;
    const q = csvSearch.trim().toLowerCase();
    const filtered = q
      ? body.filter((r) => r.some((cell) => cell.toLowerCase().includes(q)))
      : body;

    if (csvSortCol === null) return { header, rows: filtered };
    const colIdx = csvSortCol;
    const sorted = [...filtered].sort((a, b) => {
      const av = a[colIdx] ?? '';
      const bv = b[colIdx] ?? '';
      const an = Number(av);
      const bn = Number(bv);
      const cmp =
        av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)
          ? an - bn
          : av.localeCompare(bv, undefined, { numeric: true, sensitivity: 'base' });
      return csvSortDir === 'asc' ? cmp : -cmp;
    });
    return { header, rows: sorted };
  }, [csvParsed, activeTab, csvHasHeader, csvSearch, csvSortCol, csvSortDir]);

  // ─── Computed Outputs ─────────────────────────────────────────────────────

  const curlOutput = useMemo(
    () =>
      buildCurlSnippet({
        method: httpMethod,
        url: targetUrl,
        params: queryParams,
        headers,
        body: requestBody,
        showBody,
        followRedirects: curlFollowRedirects,
        includeResponseHeaders: curlIncludeHeaders,
        insecureTls: curlInsecure,
      }),
    [httpMethod, targetUrl, queryParams, headers, requestBody, showBody, curlFollowRedirects, curlIncludeHeaders, curlInsecure]
  );

  const apiSnippetResult = useMemo(
    () =>
      buildApiCodeSnippet(apiOutputType, {
        method: httpMethod,
        url: targetUrl,
        params: queryParams,
        headers,
        body: requestBody,
        showBody,
      }),
    [apiOutputType, httpMethod, targetUrl, queryParams, headers, requestBody, showBody]
  );

  const headerAudit = useMemo(() => {
    if (activeTab !== 'http-header-parser') return null;
    return parseHttpHeadersAndAudit(inputText);
  }, [activeTab, inputText]);

  const parsedHeaders = headerAudit?.headers ?? [];

  const xmlReport = useMemo(() => {
    if (activeTab !== 'xml-validator' && activeTab !== 'xml-formatter') return null;
    return validateXmlDoc(inputText);
  }, [activeTab, inputText]);

  const uaInfo = useMemo(() => {
    if (activeTab !== 'user-agent-parser') return null;
    return parseUserAgentStructured(inputText);
  }, [activeTab, inputText]);

  const colorOutput = useMemo(() => {
    const hex = validColorFg;
    const [r, g, b] = hexToRgb(hex);
    const [h, s, l] = hexToHsl(hex);
    const [hh, sv, v] = hexToHsv(hex);
    const [c, m, y, k] = hexToCmyk(hex);
    const [ol, oc, oh] = hexToOklch(hex);
    return [
      `HEX   : ${hex.toUpperCase()}`,
      `RGB   : rgb(${r}, ${g}, ${b})`,
      `HSL   : hsl(${h}, ${s}%, ${l}%)`,
      `OKLCH : oklch(${ol}% ${oc} ${oh})`,
      `HSB   : hsb(${hh}, ${sv}%, ${v}%)`,
      `CMYK  : cmyk(${c}%, ${m}%, ${y}%, ${k}%)`,
    ].join('\n');
  }, [validColorFg]);

  const outputText = useMemo(() => {
    switch (activeTab) {
      case 'html-formatter':
        return formatMode === 'minify' ? minifyHtml(inputText) : beautifyHtml(inputText, indentSize);
      case 'xml-formatter':
        return formatMode === 'minify' ? minifyXml(inputText) : beautifyXml(inputText, indentSize);
      case 'css-formatter':
        return cssResult?.formatted ?? '';
      case 'js-formatter':
        return formatJsCode(inputText, { mode: formatMode, indentSize });
      case 'sql-formatter':
        return formatSqlCode(inputText, {
          dialect: sqlDialect,
          mode: formatMode,
          keywordCase: sqlKeywordCase,
          indentSize,
        });
      case 'xml-validator':
        return xmlReport ? `${xmlReport.summary}\n${xmlReport.detail}` : '';
      case 'yaml-validator':
        if (!yamlResult) return '';
        if (yamlViewMode === 'json') return yamlResult.jsonPreview;
        return yamlResult.valid
          ? `YAML Valid — ${yamlResult.stats.keys} keys, ${yamlResult.stats.listItems} sequence items across ${yamlResult.stats.lines} lines.`
          : `YAML Invalid (${yamlResult.errors.length} issue${yamlResult.errors.length > 1 ? 's' : ''})\n\n` +
              yamlResult.errors.map((e) => `Line ${e.line}:${e.column} — ${e.message}`).join('\n');
      case 'csv-viewer':
        return serializeCsvRfc4180(csvParsed?.rows ?? [], csvParsed?.delimiter || ',');
      case 'csv-formatter': {
        const rows = csvParsed?.rows ?? [];
        if (csvFormatStyle === 'aligned') return formatCsvAlignedTable(rows);
        if (csvFormatStyle === 'markdown') return csvToMarkdownTable(rows);
        return serializeCsvRfc4180(rows, csvParsed?.delimiter || ',');
      }
      case 'curl-generator':
        return curlOutput;
      case 'api-request-builder':
        return apiSnippetResult.code;
      case 'http-header-parser':
        return JSON.stringify(headerAudit, null, 2);
      case 'user-agent-parser':
        return uaInfo ? JSON.stringify(uaInfo, null, 2) : '';
      case 'color-picker':
        return colorOutput;
      case 'color-contrast-checker':
        return contrastReport.valid
          ? [
              `Contrast Ratio   : ${contrastReport.ratio}:1`,
              `WCAG AA (normal) : ${contrastReport.aaNormal ? 'PASS' : 'FAIL'} (>= 4.5:1)`,
              `WCAG AA (large)  : ${contrastReport.aaLarge ? 'PASS' : 'FAIL'} (>= 3.0:1)`,
              `UI Components    : ${contrastReport.uiComponent ? 'PASS' : 'FAIL'} (>= 3.0:1)`,
              `WCAG AAA (normal): ${contrastReport.aaaNormal ? 'PASS' : 'FAIL'} (>= 7.0:1)`,
              `WCAG AAA (large) : ${contrastReport.aaaLarge ? 'PASS' : 'FAIL'} (>= 4.5:1)`,
            ].join('\n')
          : 'Enter full 3- or 6-digit hex codes to compute contrast.';
      default:
        return inputText;
    }
  }, [
    activeTab,
    inputText,
    indentSize,
    formatMode,
    cssResult,
    sqlDialect,
    sqlKeywordCase,
    yamlResult,
    yamlViewMode,
    csvParsed,
    csvFormatStyle,
    curlOutput,
    apiSnippetResult,
    headerAudit,
    xmlReport,
    uaInfo,
    colorOutput,
    contrastReport,
  ]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return;
    const text = await file.text();
    setInputText(text);
    e.target.value = '';
  };

  const handleDownload = () => {
    let content = outputText;
    if (activeTab === 'yaml-validator' && yamlViewMode === 'report') {
      content = inputText;
    } else if (activeTab === 'xml-validator') {
      content = beautifyXml(inputText, indentSize);
    }
    if (!content) return;

    const extMap: Partial<Record<DevTab, [string, string]>> = {
      'html-formatter': ['html', 'text/html'],
      'css-formatter': ['css', 'text/css'],
      'js-formatter': ['js', 'application/javascript'],
      'sql-formatter': ['sql', 'application/sql'],
      'xml-formatter': ['xml', 'application/xml'],
      'xml-validator': ['xml', 'application/xml'],
      'yaml-validator': yamlViewMode === 'json' ? ['json', 'application/json'] : ['yaml', 'text/yaml'],
      'csv-viewer': ['csv', 'text/csv'],
      'csv-formatter': csvFormatStyle === 'markdown' ? ['md', 'text/markdown'] : ['csv', 'text/csv'],
      'curl-generator': ['sh', 'application/x-sh'],
      'api-request-builder': [apiOutputType === 'python' ? 'py' : apiOutputType === 'go' ? 'go' : 'js', 'text/plain'],
      'http-header-parser': ['json', 'application/json'],
      'user-agent-parser': ['json', 'application/json'],
    };
    const [ext, mime] = extMap[activeTab] || ['txt', 'text/plain'];
    triggerDownload(new Blob([content], { type: `${mime};charset=utf-8` }), `output.${ext}`);
  };

  const handleRunCurlImport = () => {
    const parsed = parseCurlSnippet(curlImportText);
    setHttpMethod(parsed.method);
    if (parsed.url) setTargetUrl(parsed.url);
    setHeaders(parsed.headers);
    if (parsed.body) setRequestBody(parsed.body);
    setCurlFollowRedirects(parsed.followRedirects);
    setCurlIncludeHeaders(parsed.includeResponseHeaders);
    setCurlInsecure(parsed.insecureTls);
    setShowCurlImport(false);
    setCurlImportText('');
  };

  const handleSendTestRequest = async () => {
    if (!targetUrl.trim()) return;
    setIsSendingReq(true);
    const start = performance.now();
    try {
      const hdrs: Record<string, string> = {};
      headers.forEach((h) => {
        if (h.key.trim()) hdrs[h.key.trim()] = h.value;
      });
      const res = await fetch(targetUrl, {
        method: httpMethod,
        headers: hdrs,
        body: showBody && requestBody.trim() ? requestBody : undefined,
      });
      const text = await res.text();
      setLiveResponse({
        status: `${res.status} ${res.statusText}`,
        timeMs: Math.round(performance.now() - start),
        body: text.slice(0, 6000),
      });
    } catch (err) {
      setLiveResponse({
        status: 'No answer',
        timeMs: Math.round(performance.now() - start),
        body: 'The browser could not read an answer. Either the address is wrong, or the server does not allow calls from other websites (CORS). Copy the cURL command and run it in a terminal instead: cURL has no such limit.',
      });
    } finally {
      setIsSendingReq(false);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  const isFormatterTab = ['html-formatter', 'css-formatter', 'js-formatter', 'xml-formatter', 'sql-formatter'].includes(activeTab);
  const isBuilderTab = ['curl-generator', 'api-request-builder'].includes(activeTab);
  const isColorTab = ['color-picker', 'color-contrast-checker'].includes(activeTab);

  return (
    <div className="space-y-6">
      {activeTab === 'pipeline' ? (
        <ToolChainPipeline />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Input Panel */}
          <div className="min-w-0 lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Configuration &amp; Input
              </h3>
              {!isColorTab && !isBuilderTab && (
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".css,.html,.xml,.js,.ts,.sql,.yaml,.yml,.csv,.tsv,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="dev-file-upload"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg px-2 py-1 transition cursor-pointer"
                  >
                    <Upload className="h-3 w-3" /> Upload
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {/* Formatters: Beautify/Minify + Indent */}
              {isFormatterTab && (
                <div className="space-y-4">
                  <div>
                    <span className="tv-label block mb-1">Formatter Mode</span>
                    <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 gap-0.5 border border-slate-200 dark:border-slate-700">
                      {(['beautify', 'minify'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setFormatMode(m)}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all cursor-pointer ${
                            formatMode === m
                              ? 'bg-white dark:bg-slate-950 text-indigo-700 dark:text-indigo-300 shadow-xs'
                              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          {m === 'beautify' ? 'Beautify / Format' : 'Minify'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {formatMode === 'beautify' && (
                    <div>
                      <label className="tv-label" htmlFor="indent-size">Indentation</label>
                      <select
                        id="indent-size"
                        value={indentSize}
                        onChange={(e) => setIndentSize(Number(e.target.value))}
                        className="tv-input"
                      >
                        <option value="2">2 Spaces</option>
                        <option value="4">4 Spaces</option>
                        <option value="8">8 Spaces</option>
                      </select>
                    </div>
                  )}

                  {activeTab === 'css-formatter' && formatMode === 'beautify' && (
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sortCssProps}
                        onChange={(e) => setSortCssProps(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700"
                      />
                      Sort CSS declarations alphabetically within blocks
                    </label>
                  )}
                </div>
              )}

              {/* SQL Dialect & Casing */}
              {activeTab === 'sql-formatter' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="tv-label" htmlFor="sql-dialect">SQL Dialect</label>
                    <select
                      id="sql-dialect"
                      value={sqlDialect}
                      onChange={(e) => setSqlDialect(e.target.value as SqlDialect)}
                      className="tv-input"
                    >
                      <option value="generic">Generic ANSI SQL</option>
                      <option value="postgresql">PostgreSQL</option>
                      <option value="mysql">MySQL / MariaDB</option>
                      <option value="sqlite">SQLite</option>
                      <option value="mssql">MS SQL Server (T-SQL)</option>
                    </select>
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="sql-keyword-case">Keyword Case</label>
                    <select
                      id="sql-keyword-case"
                      value={sqlKeywordCase}
                      onChange={(e) => setSqlKeywordCase(e.target.value as SqlKeywordCase)}
                      className="tv-input"
                    >
                      <option value="upper">UPPERCASE</option>
                      <option value="lower">lowercase</option>
                      <option value="preserve">Preserve Original</option>
                    </select>
                  </div>
                </div>
              )}

              {/* YAML Options */}
              {activeTab === 'yaml-validator' && (
                <div>
                  <span className="tv-label block mb-1">Output View</span>
                  <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 gap-0.5 border border-slate-200 dark:border-slate-700">
                    {(['report', 'json'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setYamlViewMode(m)}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all cursor-pointer ${
                          yamlViewMode === m
                            ? 'bg-white dark:bg-slate-950 text-indigo-700 dark:text-indigo-300 shadow-xs'
                            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {m === 'report' ? 'Validation Diagnostics' : 'Parsed JSON Output'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* CSV Delimiter & Options */}
              {['csv-viewer', 'csv-formatter'].includes(activeTab) && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="tv-label" htmlFor="csv-delim">CSV Separator</label>
                      <select
                        id="csv-delim"
                        value={csvDelimiter}
                        onChange={(e) => setCsvDelimiter(e.target.value)}
                        className="tv-input"
                      >
                        <option value="auto">Auto-detect ({csvParsed?.delimiter === '\t' ? 'Tab' : csvParsed?.delimiter || ','})</option>
                        <option value=",">Comma (,)</option>
                        <option value=";">Semicolon (;)</option>
                        <option value={'\t'}>Tab (\t)</option>
                        <option value="|">Pipe (|)</option>
                      </select>
                    </div>

                    {activeTab === 'csv-formatter' && (
                      <div>
                        <label className="tv-label" htmlFor="csv-style">Output Format</label>
                        <select
                          id="csv-style"
                          value={csvFormatStyle}
                          onChange={(e) => setCsvFormatStyle(e.target.value as 'rfc4180' | 'aligned' | 'markdown')}
                          className="tv-input"
                        >
                          <option value="rfc4180">Clean RFC-4180 CSV</option>
                          <option value="aligned">Aligned Columns View</option>
                          <option value="markdown">Markdown Table</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {activeTab === 'csv-viewer' && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={csvHasHeader}
                          onChange={(e) => setCsvHasHeader(e.target.checked)}
                          className="rounded border-slate-300 dark:border-slate-700"
                        />
                        First row is table header
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* cURL / API Builder */}
              {isBuilderTab && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCurlImport((v) => !v)}
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
                    >
                      {showCurlImport ? 'Hide Import' : 'Paste cURL Command'}
                    </button>
                    {activeTab === 'api-request-builder' && (
                      <button
                        type="button"
                        onClick={handleSendTestRequest}
                        disabled={isSendingReq}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white transition cursor-pointer disabled:opacity-60"
                      >
                        <Play className="h-3 w-3" /> {isSendingReq ? 'Sending...' : 'Send Live Request'}
                      </button>
                    )}
                  </div>

                  {showCurlImport && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2 dark:border-indigo-800 dark:bg-indigo-950/40">
                      <label htmlFor="curl-import-box" className="text-[11px] font-bold text-indigo-700 block dark:text-indigo-300">
                        Paste cURL Command to Import
                      </label>
                      <textarea
                        id="curl-import-box"
                        rows={3}
                        value={curlImportText}
                        onChange={(e) => setCurlImportText(e.target.value)}
                        placeholder={`curl -X POST https://api.example.com -H "Authorization: Bearer x" -d '{"ok":true}'`}
                        className="tv-textarea font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleRunCurlImport}
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                      >
                        Import into Builder
                      </button>
                    </div>
                  )}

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
                      <div className="flex items-center justify-between mb-1">
                        <label className="tv-label mb-0" htmlFor="target-url">Target URL</label>
                        <button
                          type="button"
                          onClick={() => setTargetUrl('https://jsonplaceholder.typicode.com/todos/1')}
                          className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
                        >
                          Live API Sample
                        </button>
                      </div>
                      <input id="target-url" type="url" value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} placeholder="https://api.example.com/data" className="tv-input font-mono text-xs" />
                    </div>
                  </div>

                  {/* Query Params */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="tv-label mb-0">Query Parameters</span>
                      <button
                        type="button"
                        onClick={addParam}
                        className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-2 py-0.5 transition cursor-pointer dark:text-indigo-400 dark:border-indigo-800 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60"
                      >
                        <Plus className="h-3 w-3" /> Add Param
                      </button>
                    </div>
                    {queryParams.length > 0 && (
                      <div className="space-y-1.5">
                        {queryParams.map((p, idx) => (
                          <div key={idx} className="flex gap-1.5 items-center">
                            <input
                              type="text"
                              aria-label={`Query key ${idx + 1}`}
                              value={p.key}
                              onChange={(e) => updateParam(idx, 'key', e.target.value)}
                              className="w-2/5 tv-input py-1 text-xs"
                              placeholder="key"
                            />
                            <input
                              type="text"
                              aria-label={`Query value ${idx + 1}`}
                              value={p.value}
                              onChange={(e) => updateParam(idx, 'value', e.target.value)}
                              className="flex-1 tv-input py-1 text-xs"
                              placeholder="value"
                            />
                            <button
                              type="button"
                              onClick={() => removeParam(idx)}
                              aria-label="Remove query parameter"
                              className="p-1.5 border border-red-200 text-red-400 hover:bg-red-50 rounded-lg cursor-pointer shrink-0 dark:border-red-900 dark:hover:bg-red-950/60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Dynamic headers */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="tv-label mb-0">Headers</span>
                      <button type="button" onClick={addHeader}
                        className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-2 py-1 transition cursor-pointer dark:text-indigo-400 dark:border-indigo-800 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60">
                        <Plus className="h-3 w-3" /> Add
                      </button>
                    </div>
                    <div className="space-y-2">
                      {headers.map((h, i) => (
                        <div key={i} className="flex gap-1.5 items-center">
                          <input type="text" aria-label={`Header key ${i + 1}`} value={h.key} onChange={(e) => updateHeader(i, 'key', e.target.value)}
                            className="w-2/5 tv-input py-1 text-xs" placeholder="Header key" />
                          <input type="text" aria-label={`Header value ${i + 1}`} value={h.value} onChange={(e) => updateHeader(i, 'value', e.target.value)}
                            className="flex-1 tv-input py-1 text-xs" placeholder="Value" />
                          <button type="button" onClick={() => removeHeader(i)}
                            aria-label="Remove header"
                            className="p-1.5 border border-red-200 text-red-400 hover:bg-red-50 rounded-lg transition cursor-pointer shrink-0 dark:border-red-900 dark:hover:bg-red-950/60">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {activeTab === 'curl-generator' && (
                    <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={curlFollowRedirects} onChange={(e) => setCurlFollowRedirects(e.target.checked)} className="rounded" />
                        <code>-L</code> Follow redirects
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={curlIncludeHeaders} onChange={(e) => setCurlIncludeHeaders(e.target.checked)} className="rounded" />
                        <code>-i</code> Include headers
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={curlInsecure} onChange={(e) => setCurlInsecure(e.target.checked)} className="rounded" />
                        <code>-k</code> Allow self-signed TLS
                      </label>
                    </div>
                  )}

                  {showBody && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="tv-label mb-0" htmlFor="req-body">Request Body (JSON)</label>
                        {apiSnippetResult.bodyError && (
                          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">Invalid JSON (sent raw)</span>
                        )}
                      </div>
                      <textarea id="req-body" rows={4} value={requestBody} onChange={(e) => setRequestBody(e.target.value)} className="tv-textarea font-mono text-xs" />
                    </div>
                  )}

                  {activeTab === 'api-request-builder' && (
                    <div>
                      <span className="tv-label block mb-1">Client Codegen Language</span>
                      <div className="flex flex-wrap rounded-xl bg-slate-100 p-0.5 gap-0.5 mt-1 dark:bg-slate-800">
                        {(
                          [
                            { id: 'fetch', label: 'Fetch API' },
                            { id: 'axios', label: 'Axios' },
                            { id: 'node', label: 'Node Fetch' },
                            { id: 'python', label: 'Python' },
                            { id: 'go', label: 'Go HTTP' },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setApiOutputType(t.id)}
                            className={`flex-1 py-1.5 px-2 text-[11px] font-bold rounded-[10px] transition cursor-pointer ${
                              apiOutputType === t.id ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                          >
                            {t.label}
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
                      <input id="color-fg" type="color" value={validColorFg} onChange={(e) => setColorFg(e.target.value)} className="h-9 w-12 border rounded-lg cursor-pointer shrink-0" />
                      <input
                        type="text"
                        aria-label="Foreground hex code"
                        value={colorFg}
                        onChange={(e) => {
                          if (/^#?[0-9a-fA-F]{0,6}$/.test(e.target.value)) {
                            setColorFg(e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`);
                          }
                        }}
                        maxLength={7}
                        className="tv-input font-mono text-xs flex-1"
                        placeholder="#4f46e5"
                      />
                    </div>
                  </div>

                  {activeTab === 'color-picker' && (
                    <div className="grid grid-cols-3 gap-2">
                      {(['R', 'G', 'B'] as const).map((chan, idx) => {
                        const rgb = hexToRgb(validColorFg);
                        return (
                          <div key={chan}>
                            <label htmlFor={`rgb-${chan}`} className="tv-label text-[10px]">
                              RGB {chan}
                            </label>
                            <input
                              id={`rgb-${chan}`}
                              type="number"
                              min={0}
                              max={255}
                              value={rgb[idx]}
                              onChange={(e) => {
                                const next = [...rgb] as [number, number, number];
                                next[idx] = Number(e.target.value || 0);
                                setColorFg(rgbToHex(next[0], next[1], next[2]));
                              }}
                              className="tv-input font-mono text-xs py-1"
                            />
                          </div>
                        );
                      })}
                      {(['H', 'S%', 'L%'] as const).map((chan, idx) => {
                        const hsl = hexToHsl(validColorFg);
                        return (
                          <div key={chan}>
                            <label htmlFor={`hsl-${chan}`} className="tv-label text-[10px]">
                              HSL {chan}
                            </label>
                            <input
                              id={`hsl-${chan}`}
                              type="number"
                              min={0}
                              max={idx === 0 ? 360 : 100}
                              value={hsl[idx]}
                              onChange={(e) => {
                                const next = [...hsl] as [number, number, number];
                                next[idx] = Number(e.target.value || 0);
                                setColorFg(hslToHex(next[0], next[1], next[2]));
                              }}
                              className="tv-input font-mono text-xs py-1"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === 'color-contrast-checker' && (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const prevFg = validColorFg;
                            setColorFg(validColorBg);
                            setColorBg(prevFg);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <ArrowLeftRight className="h-3 w-3" /> Swap Colors
                        </button>
                      </div>
                      <div>
                        <label className="tv-label" htmlFor="color-bg">Background Color</label>
                        <div className="flex gap-2 mt-1">
                          <input id="color-bg" type="color" value={validColorBg} onChange={(e) => setColorBg(e.target.value)} className="h-9 w-12 border rounded-lg cursor-pointer shrink-0" />
                          <input
                            type="text"
                            aria-label="Background hex code"
                            value={colorBg}
                            onChange={(e) => {
                              if (/^#?[0-9a-fA-F]{0,6}$/.test(e.target.value)) {
                                setColorBg(e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`);
                              }
                            }}
                            maxLength={7}
                            className="tv-input font-mono text-xs flex-1"
                            placeholder="#ffffff"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setColorFg(suggestAccessibleForeground(colorFg, colorBg, 4.5))}
                          className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                        >
                          <Sparkles className="h-3 w-3 inline mr-1" /> Fix for AA (4.5:1)
                        </button>
                        <button
                          type="button"
                          onClick={() => setColorFg(suggestAccessibleForeground(colorFg, colorBg, 7.0))}
                          className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
                        >
                          Fix for AAA (7.0:1)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Standard textarea */}
              {!isColorTab && !isBuilderTab && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <label className="tv-label mb-0" htmlFor="dev-input">Your code</label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {activeTab === 'user-agent-parser' && (
                        <button
                          type="button"
                          onClick={() => setInputText(typeof navigator !== 'undefined' ? navigator.userAgent : '')}
                          className="text-[10px] font-bold text-emerald-700 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-2 py-0.5 transition cursor-pointer dark:text-emerald-300 dark:border-emerald-900 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60"
                        >
                          <MonitorSmartphone className="h-3 w-3 inline mr-1" /> My Browser
                        </button>
                      )}
                      {activeTab === 'http-header-parser' && (
                        <button
                          type="button"
                          onClick={() =>
                            setInputText(
                              'HTTP/1.1 200 OK\nContent-Type: application/json\nStrict-Transport-Security: max-age=31536000; includeSubDomains\nX-Content-Type-Options: nosniff\nSet-Cookie: session=xyz; Path=/; HttpOnly'
                            )
                          }
                          className="text-[10px] font-bold text-emerald-700 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-2 py-0.5 transition cursor-pointer dark:text-emerald-300 dark:border-emerald-900 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60"
                        >
                          Response Sample
                        </button>
                      )}
                      {activeTab === 'xml-validator' && (
                        <button
                          type="button"
                          onClick={() => setInputText(beautifyXml(inputText, indentSize))}
                          className="text-[10px] font-bold text-emerald-700 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-lg px-2 py-0.5 transition cursor-pointer dark:text-emerald-300 dark:border-emerald-900 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60"
                        >
                          Auto-Beautify XML
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setInputText(defaultExamples[activeTab] || '')}
                        className="text-[10px] font-bold text-indigo-600 border border-indigo-200 hover:bg-indigo-50 rounded-lg px-2 py-0.5 transition cursor-pointer dark:text-indigo-400 dark:border-indigo-800 dark:hover:bg-indigo-950/40"
                      >
                        Sample
                      </button>
                      {inputText && (
                        <button type="button" onClick={() => setInputText('')}
                          className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-red-500 border border-slate-200 hover:border-red-200 rounded-lg px-2 py-0.5 transition cursor-pointer dark:border-slate-800">
                          <X className="h-3 w-3" /> Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea id="dev-input" rows={14} value={inputText} onChange={(e) => setInputText(e.target.value)} className="tv-textarea font-mono text-xs" />
                </div>
              )}
            </div>
          </div>

          {/* Right Output Panel */}
          <div className="min-w-0 lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50 to-indigo-50 dark:from-slate-900 dark:to-slate-950 p-6 shadow-xs h-full flex flex-col">
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block font-sans">
                    Output / Result
                  </span>

                  {/* Status / Diagnostics Badges */}
                  {activeTab === 'css-formatter' && cssResult && (
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge type={cssResult.valid ? 'success' : 'error'}>{cssResult.valid ? 'Valid CSS' : `${cssResult.diagnostics.length} Warning`}</StatusBadge>
                      <StatusBadge type="info">{cssResult.stats.rules} rules · {cssResult.stats.declarations} props</StatusBadge>
                      <StatusBadge type="info">{cssResult.stats.outputBytes} B</StatusBadge>
                    </div>
                  )}

                  {(activeTab === 'xml-validator' || activeTab === 'xml-formatter') && xmlReport && (
                    <StatusBadge type={xmlReport.valid ? 'success' : 'error'}>
                      {xmlReport.summary}
                    </StatusBadge>
                  )}

                  {activeTab === 'html-formatter' && (
                    <button
                      type="button"
                      onClick={() => setHtmlPreviewMode((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Eye className="h-3 w-3" /> {htmlPreviewMode ? 'Show code' : 'Preview'}
                    </button>
                  )}

                  {activeTab === 'yaml-validator' && yamlResult && (
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge type={yamlResult.valid ? 'success' : 'error'}>
                        {yamlResult.valid ? 'Valid YAML 1.2' : `${yamlResult.errors.length} Syntax Error`}
                      </StatusBadge>
                      <StatusBadge type="info">{yamlResult.stats.keys} keys · {yamlResult.stats.listItems} items</StatusBadge>
                    </div>
                  )}

                  {(activeTab === 'csv-viewer' || activeTab === 'csv-formatter') && csvParsed && (
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge type={csvParsed.consistentColumns ? 'success' : 'info'}>{csvParsed.rows.length} rows × {csvParsed.maxColumns} cols</StatusBadge>
                    </div>
                  )}
                </div>

                {/* CSS / YAML / XML Diagnostic Warnings */}
                {activeTab === 'css-formatter' && cssResult && cssResult.diagnostics.length > 0 && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800 space-y-0.5 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200">
                    {cssResult.diagnostics.map((d, idx) => (
                      <div key={idx}>{d}</div>
                    ))}
                  </div>
                )}

                {activeTab === 'yaml-validator' && yamlResult && !yamlResult.valid && yamlViewMode === 'report' && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800 space-y-1 max-h-40 overflow-y-auto dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300">
                    {yamlResult.errors.map((err, idx) => (
                      <div key={idx} className="font-mono">
                        Line {err.line}, Col {err.column}: {err.message}
                      </div>
                    ))}
                  </div>
                )}

                {/* Color Picker Enhanced Readout, Harmonies & Tailwind Shades */}
                {activeTab === 'color-picker' && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div
                        className="h-14 w-14 rounded-lg border border-slate-200 shrink-0 shadow-inner dark:border-slate-800"
                        style={{ backgroundColor: validColorFg }}
                      />
                      <div className="space-y-0.5">
                        <p className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100">{validColorFg.toUpperCase()}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Click any swatch below to pick</p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 dark:border-slate-800 dark:bg-slate-900">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Color Harmonies</span>
                      <div className="grid grid-cols-2 gap-2">
                        {getColorHarmonies(validColorFg).map((h) => (
                          <div key={h.label} className="space-y-1">
                            <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">{h.label}</span>
                            <div className="flex gap-1">
                              {h.colors.map((c, idx) => (
                                <button
                                  key={`${h.label}-${idx}`}
                                  type="button"
                                  onClick={() => setColorFg(c)}
                                  className="h-6 flex-1 rounded border border-slate-200 cursor-pointer dark:border-slate-800"
                                  style={{ backgroundColor: c }}
                                  aria-label={`Select harmony color ${c}`}
                                  title={c}
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-900">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Tailwind Shade Scale (50–950)</span>
                      <div className="grid grid-cols-11 gap-1">
                        {getTailwindShadeScale(validColorFg).map((s) => (
                          <button
                            key={s.step}
                            type="button"
                            onClick={() => setColorFg(s.hex)}
                            className="flex flex-col items-center cursor-pointer group"
                            aria-label={`Shade ${s.step} ${s.hex}`}
                            title={`${s.step}: ${s.hex}`}
                          >
                            <span className="w-full h-6 rounded border border-slate-200 dark:border-slate-800" style={{ backgroundColor: s.hex }} />
                            <span className="text-[9px] text-slate-500 font-mono mt-0.5 dark:text-slate-400">{s.step}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea aria-label="Color conversions output" readOnly rows={6} value={outputText} className="tv-textarea font-mono text-xs bg-white/80 cursor-default dark:bg-slate-900" />
                  </div>
                )}

                {/* Color Contrast: visual preview */}
                {activeTab === 'color-contrast-checker' && (
                  <div className="space-y-3">
                    <div className="rounded-xl p-4 text-center border border-slate-200 dark:border-slate-800" style={{ backgroundColor: validColorBg }}>
                      <p className="text-sm font-bold" style={{ color: validColorFg }}>Normal Text Sample (16px bold)</p>
                      <p className="text-xl font-bold mt-1" style={{ color: validColorFg }}>Large Text Sample (20px+)</p>
                      <p className="text-xs font-mono font-bold mt-2" style={{ color: validColorFg }}>
                        Contrast: {contrastReport.valid ? `${contrastReport.ratio}:1` : 'Enter valid #Hex'}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] font-bold">
                      {[
                        { label: 'AA Normal (4.5:1)', pass: contrastReport.aaNormal },
                        { label: 'AA Large (3.0:1)', pass: contrastReport.aaLarge },
                        { label: 'UI Border (3.0:1)', pass: contrastReport.uiComponent },
                        { label: 'AAA Normal (7.0:1)', pass: contrastReport.aaaNormal },
                        { label: 'AAA Large (4.5:1)', pass: contrastReport.aaaLarge },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className={`rounded-lg px-2.5 py-1.5 border ${
                            item.pass
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300'
                              : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300'
                          }`}
                        >
                          {item.label}: {item.pass ? 'PASS' : 'FAIL'}
                        </div>
                      ))}
                    </div>
                    <textarea aria-label="Contrast output" readOnly rows={5} value={outputText} className="tv-textarea mt-1 font-mono text-xs bg-white/70 cursor-default dark:bg-slate-900" />
                  </div>
                )}

                {/* User-Agent Visual Cards */}
                {activeTab === 'user-agent-parser' && uaInfo && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { label: 'Browser / Client', value: uaInfo.browser },
                        { label: 'Operating System', value: uaInfo.os },
                        { label: 'Engine', value: uaInfo.engine },
                        { label: 'Device Type', value: uaInfo.deviceType },
                        { label: 'Architecture', value: uaInfo.architecture },
                        { label: 'Bot / Automation', value: uaInfo.isBot ? 'Yes (Bot / CLI)' : 'No (Human Browser)' },
                      ].map((card) => (
                        <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">{card.label}</span>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{card.value}</span>
                        </div>
                      ))}
                    </div>
                    <textarea aria-label="User agent JSON" readOnly rows={8} value={outputText} className="tv-textarea font-mono text-xs bg-white/80 cursor-default dark:bg-slate-900" />
                  </div>
                )}

                {/* Live API Response Sandbox */}
                {activeTab === 'api-request-builder' && liveResponse && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span className="text-indigo-700 dark:text-indigo-300">Live Status: {liveResponse.status}</span>
                      <span className="text-slate-500 dark:text-slate-400">{liveResponse.timeMs} ms</span>
                    </div>
                    <pre className="max-h-36 overflow-auto rounded bg-slate-50 p-2 font-mono text-[11px] text-slate-700 whitespace-pre-wrap dark:bg-slate-950/40 dark:text-slate-300">
                      {liveResponse.body}
                    </pre>
                  </div>
                )}

                {/* HTTP Header Parser: structured table + security findings */}
                {activeTab === 'http-header-parser' && headerAudit && headerAudit.headers.length > 0 ? (
                  <div className="space-y-3">
                    {headerAudit.startLine && (
                      <div className="rounded-lg bg-slate-900 text-emerald-300 font-mono text-xs px-3 py-1.5">
                        {headerAudit.startLine}
                      </div>
                    )}
                    {headerAudit.findings.length > 0 && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-900">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block dark:text-slate-400">Security &amp; Header Audit</span>
                        {headerAudit.findings.map((f, idx) => (
                          <div
                            key={idx}
                            className={`text-[11px] font-semibold px-2 py-1 rounded ${
                              f.level === 'pass' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                            }`}
                          >
                            {f.level === 'pass' ? 'PASS: ' : 'WARN: '}
                            {f.text}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                      <table className="min-w-full text-xs divide-y divide-slate-100">
                        <thead className="bg-slate-50 dark:bg-slate-950/40">
                          <tr>
                            <th className="px-3 py-2 text-left font-bold text-slate-600 w-1/3 dark:text-slate-400">Header</th>
                            <th className="px-3 py-2 text-left font-bold text-slate-600 w-1/3 dark:text-slate-400">Value</th>
                            <th className="px-3 py-2 text-left font-bold text-slate-600 dark:text-slate-400">Description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {parsedHeaders.map((h, i) => (
                            <tr key={i} className={i % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/50 dark:bg-slate-950/40'}>
                              <td className="px-3 py-2 font-mono font-bold text-indigo-700 dark:text-indigo-300">{h.key}</td>
                              <td className="px-3 py-2 font-mono text-slate-700 break-all dark:text-slate-300">{h.value}</td>
                              <td className="px-3 py-2 text-slate-400 italic">{h.known || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : activeTab === 'csv-viewer' ? (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        aria-label="Filter CSV rows"
                        value={csvSearch}
                        onChange={(e) => setCsvSearch(e.target.value)}
                        placeholder="Filter rows by keyword..."
                        className="tv-input pl-8 py-1.5 text-xs bg-white dark:bg-slate-900"
                      />
                    </div>
                    {csvParsed && csvParsed.warnings.length > 0 && (
                      <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-900">
                        {csvParsed.warnings.join(' · ')}
                      </div>
                    )}
                    <div className="overflow-x-auto max-h-[340px] border border-slate-200 rounded-xl bg-white dark:border-slate-800 dark:bg-slate-900">
                      <table className="min-w-full divide-y divide-slate-200 text-xs">
                        {csvViewerRows.header.length > 0 && (
                          <thead className="bg-indigo-50/90 sticky top-0 dark:bg-indigo-950/40">
                            <tr>
                              {csvViewerRows.header.map((col, cIdx) => (
                                <th key={cIdx} className="px-3 py-2 text-left font-bold text-slate-800 whitespace-nowrap dark:text-slate-200">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (csvSortCol === cIdx) {
                                        setCsvSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
                                      } else {
                                        setCsvSortCol(cIdx);
                                        setCsvSortDir('asc');
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 hover:text-indigo-700 cursor-pointer font-bold dark:hover:text-indigo-300"
                                  >
                                    <span>{col || `Col ${cIdx + 1}`}</span>
                                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                                  </button>
                                </th>
                              ))}
                            </tr>
                          </thead>
                        )}
                        <tbody className="divide-y divide-slate-100">
                          {csvViewerRows.rows.map((row, rIdx) => (
                            <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/50 dark:bg-slate-950/40' : 'bg-white dark:bg-slate-900'}>
                              {csvViewerRows.header.map((_, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 whitespace-nowrap text-slate-800 dark:text-slate-200">
                                  {row[cIdx] ?? ''}
                                </td>
                              ))}
                            </tr>
                          ))}
                          {csvViewerRows.rows.length === 0 && (
                            <tr>
                              <td colSpan={Math.max(1, csvViewerRows.header.length)} className="px-3 py-6 text-center text-slate-400">
                                No matching rows found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : activeTab === 'html-formatter' && htmlPreviewMode ? (
                  <iframe
                    title="HTML preview"
                    sandbox=""
                    srcDoc={inputText}
                    className="w-full h-72 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />
                ) : !isColorTab && activeTab !== 'user-agent-parser' ? (
                  <textarea
                    aria-label="Output code"
                    readOnly
                    rows={14}
                    value={outputText}
                    className="tv-textarea font-mono text-xs bg-white/80 dark:bg-slate-950/70 cursor-default"
                  />
                ) : null}
              </div>

              <div className="mt-5 flex justify-end gap-3 border-t border-indigo-100/50 dark:border-slate-800 pt-4">
                {!isColorTab && (
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="py-1.5 px-3 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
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
