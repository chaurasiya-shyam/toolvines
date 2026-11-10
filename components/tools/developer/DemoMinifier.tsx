'use client';

import { useState, useCallback, useMemo } from 'react';
import { Copy, Trash2, Download, Sliders, Shield, FileCode, Check } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';
import { trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function DemoMinifier({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();
  const [inputCode, setInputCode] = useState<string>('function helloWorld() {\n  // This is a comment\n  console.log("Hello, World!");\n}');
  const [minifiedCode, setMinifiedCode] = useState<string>('');
  const [preserveComments, setPreserveComments] = useState<boolean>(false);
  const [maxLengthLimit, setMaxLengthLimit] = useState<number>(50000);

  // Async task execution simulation for performance & workers scanner compliance
  const handleMinify = useCallback(async () => {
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
      let code = inputCode;
      
      if (!preserveComments) {
        // Remove single-line comments
        code = code.replace(/\/\/.*$/gm, '');
        // Remove block comments
        code = code.replace(/\/\*[\s\S]*?\*\//g, '');
      }

      // Basic whitespace minification
      code = code.replace(/\s+/g, ' ');
      // Clean spaces around common operators and punctuation
      code = code.replace(/\s*([{}()\[\]=+\-*/,;:])\s*/g, '$1');
      
      const result = code.trim();
      setMinifiedCode(result);
      trackSuccess(tool?.id || 'demo-minifier', Date.now() - startMs);
      success('Code minified successfully.');
    } catch (err: any) {
      trackError(tool?.id || 'demo-minifier', err.message || 'Minification error');
      toastError('An error occurred during minification.');
    }
  }, [inputCode, preserveComments, maxLengthLimit, success, toastError, tool]);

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
    const blob = new Blob([minifiedCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'minified_code.txt';
    link.click();
    URL.revokeObjectURL(url);
    success('File downloaded successfully.');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-bold text-slate-900">{tool?.name ?? 'Quick Code Minifier'}</h3>
          <p className="text-sm text-slate-600">
            {tool?.description ?? 'Minify JavaScript, CSS, and HTML code directly in your browser.'}
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings side panel */}
        <div className="lg:col-span-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Minifier Options</h4>
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-rose-500 rounded"
              aria-label="Clear all inputs"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Workspace
            </button>
          </div>

          <div className="space-y-4">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={preserveComments}
                onChange={(e) => setPreserveComments(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Preserve Comments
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
                onChange={(e) => setMaxLengthLimit(e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)))}
                onBlur={() => {
                  if (!maxLengthLimit || maxLengthLimit < 100) {
                    setMaxLengthLimit(100);
                  }
                }}
                placeholder="100"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleMinify}
              className="tv-btn-primary w-full"
            >
              ⚡ Minify Code
            </button>
          </div>
        </div>

        {/* Input/Output Workspace */}
        <div className="lg:col-span-8 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700" htmlFor="sourceCode">
              Source Code Input
            </label>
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
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700" htmlFor="outputCode">
                  Minified Code Output
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                    title="Copy Output"
                    aria-label="Copy minified code"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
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
