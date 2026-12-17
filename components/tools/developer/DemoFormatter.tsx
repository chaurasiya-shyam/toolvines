'use client';

import { useState, useCallback, useMemo } from 'react';
import { Copy, Trash2, Download, Sparkles } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';
import { trackSuccess, trackError } from '@/lib/analytics/tool-events';
import { triggerDownload } from '@/lib/tool-utils';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { formatCssCode, formatJsCode, formatSqlCode } from '@/lib/developer/dev-formatters';
import { beautifyHtml, beautifyXml } from '@/lib/developer/dev-web-utils';

type FormatterLang = 'auto' | 'js' | 'css' | 'html' | 'xml' | 'sql' | 'json';

const SAMPLE_BY_LANG: Record<FormatterLang, string> = {
  auto: 'function helloWorld(name){const msg="Hello, "+name+"!";if(name){console.log(msg);}return msg;}',
  js: 'function calculateTotal(items){return items.filter(i=>i.price>0).map(i=>{const tax=i.price*0.1;return i.price+tax;}).reduce((a,b)=>a+b,0);}',
  css: '.card{display:flex;gap:16px;padding:24px;border-radius:12px;background:#fff}@media(max-width:640px){.card{flex-direction:column}}',
  html: '<!DOCTYPE html><html><head><title>Demo</title></head><body><main><h1>ToolVines</h1><pre>const keep =  true;\n  indent();</pre></main></body></html>',
  xml: '<?xml version="1.0" encoding="UTF-8"?><catalog><item id="1"><title>XML Guide</title><link>https://toolvines.com</link></item></catalog>',
  sql: "SELECT u.id, u.email, COUNT(o.id) AS orders FROM users u LEFT JOIN orders o ON o.user_id = u.id WHERE u.status = 'active' GROUP BY u.id, u.email ORDER BY orders DESC;",
  json: '{"service":"toolvines","version":2,"features":["offline","fast","secure"],"limits":{"maxMb":50}}',
};

function detectLanguage(code: string): Exclude<FormatterLang, 'auto'> {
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

export default function DemoFormatter({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();
  const [language, setLanguage] = useState<FormatterLang>('auto');
  const [inputCode, setInputCode] = useState<string>(SAMPLE_BY_LANG.auto);
  const [formattedCode, setFormattedCode] = useState<string>('');
  const [indentSpaces, setIndentSpaces] = useState<number>(2);
  const [maxLengthLimit, setMaxLengthLimit] = useState<number>(100000);

  const detectedLang = useMemo(
    () => (language === 'auto' ? detectLanguage(inputCode) : language),
    [language, inputCode]
  );

  const handleFormat = useCallback(() => {
    if (!inputCode.trim()) {
      toastError('Please enter some code to format.');
      return;
    }
    if (inputCode.length > maxLengthLimit) {
      toastError(`Input code exceeds the character limit of ${maxLengthLimit}.`);
      return;
    }

    const startMs = Date.now();
    try {
      const lang = language === 'auto' ? detectLanguage(inputCode) : language;
      let formatted = '';
      if (lang === 'json') {
        formatted = JSON.stringify(JSON.parse(inputCode), null, indentSpaces);
      } else if (lang === 'css') {
        formatted = formatCssCode(inputCode, { mode: 'beautify', indentSize: indentSpaces }).formatted;
      } else if (lang === 'html') {
        formatted = beautifyHtml(inputCode, indentSpaces);
      } else if (lang === 'xml') {
        formatted = beautifyXml(inputCode, indentSpaces);
      } else if (lang === 'sql') {
        formatted = formatSqlCode(inputCode, { mode: 'beautify', indentSize: indentSpaces });
      } else {
        formatted = formatJsCode(inputCode, { mode: 'beautify', indentSize: indentSpaces });
      }

      setFormattedCode(formatted);
      trackSuccess(tool?.id || 'demo-formatter', Date.now() - startMs);
      success(`Formatted ${lang.toUpperCase()} code successfully.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Formatting error';
      trackError(tool?.id || 'demo-formatter', msg);
      toastError(`Formatting error: ${msg}`);
    }
  }, [inputCode, indentSpaces, language, maxLengthLimit, success, toastError, tool]);

  const handleClear = () => {
    setInputCode('');
    setFormattedCode('');
    info('Workspace cleared.');
  };

  const handleCopy = () => {
    if (!formattedCode) return;
    navigator.clipboard.writeText(formattedCode);
    success('Formatted code copied to clipboard.');
  };

  const handleDownload = () => {
    if (!formattedCode) return;
    const extMap: Record<Exclude<FormatterLang, 'auto'>, string> = {
      js: 'js',
      css: 'css',
      html: 'html',
      xml: 'xml',
      sql: 'sql',
      json: 'json',
    };
    const ext = extMap[detectedLang] || 'txt';
    triggerDownload(new Blob([formattedCode], { type: 'text/plain;charset=utf-8' }), `formatted.${ext}`);
    success('File downloaded successfully.');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-1">
            <h3 className="text-xl font-bold text-slate-900">{tool?.name ?? 'Quick Code Formatter'}</h3>
            <p className="text-sm text-slate-600">
              {tool?.description ?? 'Token-aware formatting for JavaScript, CSS, HTML, XML, SQL, and JSON.'}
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
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Formatter Options</h4>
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
              <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="formatterLang">
                Code Language
              </label>
              <select
                id="formatterLang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as FormatterLang)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
              >
                <option value="auto">Auto-Detect</option>
                <option value="js">JavaScript / TypeScript</option>
                <option value="css">CSS / SCSS</option>
                <option value="html">HTML5 (Preserves pre/script)</option>
                <option value="xml">XML / SVG</option>
                <option value="sql">SQL</option>
                <option value="json">JSON</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1" htmlFor="indentSpaces">
                Indentation Size
              </label>
              <select
                id="indentSpaces"
                value={indentSpaces}
                onChange={(e) => setIndentSpaces(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
              >
                <option value={2}>2 Spaces</option>
                <option value={4}>4 Spaces</option>
                <option value={8}>8 Spaces</option>
              </select>
            </div>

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
              onClick={handleFormat}
              className="tv-btn-primary w-full flex items-center justify-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" /> Format Code
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700" htmlFor="sourceCode">
                Minified Code Input
              </label>
              <button
                type="button"
                onClick={() => setInputCode(SAMPLE_BY_LANG[language])}
                className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                Load {language === 'auto' ? 'Sample' : language.toUpperCase()} Sample
              </button>
            </div>
            <textarea
              id="sourceCode"
              rows={8}
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Paste your minified code here..."
              className="w-full p-4 border border-slate-200 rounded-2xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50/50"
              maxLength={maxLengthLimit}
              aria-label="Source code input area"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-medium px-1">
              <span>Characters: {inputCode.length}</span>
              <span>Limit: {maxLengthLimit}</span>
            </div>
          </div>

          {formattedCode && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-bold text-slate-700" htmlFor="outputCode">
                    Formatted Code Output
                  </label>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                    {formattedCode.split('\n').length} lines · {formattedCode.length} chars
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                    title="Copy Output"
                    aria-label="Copy formatted code"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                    title="Download Output"
                    aria-label="Download formatted code"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <textarea
                id="outputCode"
                readOnly
                rows={8}
                value={formattedCode}
                className="w-full p-4 border border-slate-200 rounded-2xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-slate-50"
                aria-label="Formatted code output area"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
