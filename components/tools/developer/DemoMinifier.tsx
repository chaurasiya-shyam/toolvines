'use client';

import { useState, useCallback, useMemo } from 'react';
import { Copy, Trash2, Download, Zap } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';
import { trackSuccess, trackError } from '@/lib/analytics/tool-events';
import { triggerDownload } from '@/lib/tool-utils';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { formatCssCode, formatJsCode, formatSqlCode } from '@/lib/developer/dev-formatters';
import { minifyHtml, minifyXml } from '@/lib/developer/dev-web-utils';

type MinifierLang = 'auto' | 'js' | 'css' | 'html' | 'xml' | 'sql' | 'json';

const SAMPLE_BY_LANG: Record<MinifierLang, string> = {
  auto: 'function helloWorld() {\n  // Preserves string literals like "a + b = c"\n  console.log("Hello, World!");\n}',
  js: '/*! License MIT */\nfunction greet(user) {\n  // Single-line comment\n  const msg = "Welcome, " + user;\n  return msg;\n}',
  css: '/* Layout grid */\n.container {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 1.5rem;\n}',
  html: '<div class="card">\n  <!-- Comment stripped -->\n  <h1>Hello World</h1>\n  <pre>  keep   spacing\n  here </pre>\n</div>',
  xml: '<?xml version="1.0"?>\n<feed>\n  <!-- note -->\n  <link>https://toolvines.com</link>\n  <content><![CDATA[<b>Raw</b>]]></content>\n</feed>',
  sql: 'SELECT\n  u.id,\n  u.email\nFROM users u\nWHERE u.active = 1;',
  json: '{\n  "name": "toolvines",\n  "mode": "production",\n  "minify": true\n}',
};

function detectLanguage(code: string): Exclude<MinifierLang, 'auto'> {
  const t = code.trim();
  if (t.startsWith('{') || t.startsWith('[')) {
    try {
      JSON.parse(t);
      return 'json';
    } catch {
      // fall through
    }
  }
  if (t.startsWith('<?xml') || (/^<[a-zA-Z][\w:-]*[\s>]/.test(t) && !/<!doctype\s+html|<html|<body|<div|<span|<p>/i.test(t))) {
    return 'xml';
  }
  if (/^<!doctype\s+html|<[a-zA-Z]+[\s>]/i.test(t)) return 'html';
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|WITH)\b/i.test(t)) return 'sql';
  if (/[:;][^{}]*\}|\b@(media|keyframes|import)\b|\.[a-z_-]+\s*\{/i.test(t) && !/\bfunction\b|=>|\bconst\b|\blet\b/.test(t)) {
    return 'css';
  }
  return 'js';
}

export default function DemoMinifier({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();
  const [language, setLanguage] = useState<MinifierLang>('auto');
  const [inputCode, setInputCode] = useState<string>(SAMPLE_BY_LANG.auto);
  const [minifiedCode, setMinifiedCode] = useState<string>('');
  const [preserveComments, setPreserveComments] = useState<boolean>(false);
  const [maxLengthLimit, setMaxLengthLimit] = useState<number>(100000);

  const detectedLang = useMemo(
    () => (language === 'auto' ? detectLanguage(inputCode) : language),
    [language, inputCode]
  );

  const savingsStats = useMemo(() => {
    if (!minifiedCode || !inputCode) return null;
    const origBytes = new TextEncoder().encode(inputCode).length;
    const minBytes = new TextEncoder().encode(minifiedCode).length;
    const savedPct = origBytes > 0 ? Math.max(0, Math.round(((origBytes - minBytes) / origBytes) * 100)) : 0;
    return { origBytes, minBytes, savedPct };
  }, [inputCode, minifiedCode]);

  const handleMinify = useCallback(() => {
    if (!inputCode.trim()) {
      toastError('Please enter some code to minify.');
      return;
    }
    if (inputCode.length > maxLengthLimit) {
      toastError(`Input code exceeds the character limit of ${maxLengthLimit}.`);
      return;
    }

    const startMs = Date.now();
    try {
      const lang = language === 'auto' ? detectLanguage(inputCode) : language;
      let result = '';
      if (lang === 'json') {
        result = JSON.stringify(JSON.parse(inputCode));
      } else if (lang === 'css') {
        result = formatCssCode(inputCode, { mode: 'minify' }).formatted;
      } else if (lang === 'html') {
        result = minifyHtml(inputCode, preserveComments);
      } else if (lang === 'xml') {
        result = minifyXml(inputCode, preserveComments);
      } else if (lang === 'sql') {
        result = formatSqlCode(inputCode, { mode: 'minify' });
      } else {
        result = formatJsCode(inputCode, { mode: 'minify' });
      }

      setMinifiedCode(result);
      trackSuccess(tool?.id || 'demo-minifier', Date.now() - startMs);
      success(`Minified ${lang.toUpperCase()} code safely.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Minification error';
      trackError(tool?.id || 'demo-minifier', msg);
      toastError(`Minification error: ${msg}`);
    }
  }, [inputCode, language, preserveComments, maxLengthLimit, success, toastError, tool]);

  const handleClear = () => {
    setInputCode('');
    setMinifiedCode('');
    info('Workspace cleared.');
  };

  const handleCopy = () => {
    if (!minifiedCode) return;
    navigator.clipboard.writeText(minifiedCode);
    success('Minified code copied to clipboard.');
  };

  const handleDownload = () => {
    if (!minifiedCode) return;
    const extMap: Record<Exclude<MinifierLang, 'auto'>, string> = {
      js: 'min.js',
      css: 'min.css',
      html: 'min.html',
      xml: 'min.xml',
      sql: 'min.sql',
      json: 'min.json',
    };
    const ext = extMap[detectedLang] || 'txt';
    triggerDownload(new Blob([minifiedCode], { type: 'text/plain;charset=utf-8' }), `output.${ext}`);
    success('File downloaded successfully.');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-1">
            <h3 className="text-xl font-bold text-slate-900">{tool?.name ?? 'Quick Code Minifier'}</h3>
            <p className="text-sm text-slate-600">
              {tool?.description ?? 'String-safe compression for JS, CSS, HTML, XML, SQL, and JSON.'}
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
            Language: {detectedLang.toUpperCase()}
          </span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Minifier Options</h4>
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-rose-500 rounded cursor-pointer"
              aria-label="Clear all inputs"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Workspace
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="minifierLang">
                Code Language
              </label>
              <select
                id="minifierLang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as MinifierLang)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
              >
                <option value="auto">Auto-Detect</option>
                <option value="js">JavaScript</option>
                <option value="css">CSS</option>
                <option value="html">HTML5</option>
                <option value="xml">XML / SVG</option>
                <option value="sql">SQL</option>
                <option value="json">JSON</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={preserveComments}
                onChange={(e) => setPreserveComments(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Preserve HTML/XML Comments
            </label>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="maxLength">
                Max Length Limit
              </label>
              <input
                id="maxLength"
                type="number"
                min={100}
                value={maxLengthLimit === 0 ? '' : maxLengthLimit}
                onChange={(e) =>
                  setMaxLengthLimit(e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)))
                }
                onBlur={() => {
                  if (!maxLengthLimit || maxLengthLimit < 100) {
                    setMaxLengthLimit(100);
                  }
                }}
                placeholder="100000"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleMinify}
              className="tv-btn-primary w-full flex items-center justify-center gap-1.5"
            >
              <Zap className="h-3.5 w-3.5" /> Minify Code
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700" htmlFor="sourceCode">
                Source Code Input
              </label>
              <button
                type="button"
                onClick={() => setInputCode(SAMPLE_BY_LANG[language])}
                className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                Load Sample
              </button>
            </div>
            <textarea
              id="sourceCode"
              rows={8}
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Paste your code here..."
              className="w-full p-4 border border-slate-200 rounded-2xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50/50"
              maxLength={maxLengthLimit}
              aria-label="Source code input area"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-medium px-1">
              <span>Characters: {inputCode.length}</span>
              <span>Limit: {maxLengthLimit}</span>
            </div>
          </div>

          {minifiedCode && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-bold text-slate-700" htmlFor="outputCode">
                    Minified Code Output
                  </label>
                  {savingsStats && (
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                      {savingsStats.origBytes} B → {savingsStats.minBytes} B (−{savingsStats.savedPct}%)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                    title="Copy Output"
                    aria-label="Copy minified code"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                    title="Download Output"
                    aria-label="Download minified code"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <textarea
                id="outputCode"
                readOnly
                rows={6}
                value={minifiedCode}
                className="w-full p-4 border border-slate-200 rounded-2xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50"
                aria-label="Minified code output area"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
