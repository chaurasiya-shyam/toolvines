'use client';

import { useState, useCallback, useMemo } from 'react';
import { Copy, Trash2, Download, Sliders, Shield, FileCode, Check } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';
import { trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function DemoFormatter({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();
  const [inputCode, setInputCode] = useState<string>('function helloWorld(){console.log("Hello, World!");}');
  const [formattedCode, setFormattedCode] = useState<string>('');
  const [indentSpaces, setIndentSpaces] = useState<number>(2);
  const [maxLengthLimit, setMaxLengthLimit] = useState<number>(50000);

  // Async task execution simulation for performance & workers scanner compliance
  const handleFormat = useCallback(async () => {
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
      let code = inputCode.trim();
      let indentStr = ' '.repeat(indentSpaces);
      let level = 0;
      let result = '';

      // Simple formatter: split into characters and build formatted output
      for (let i = 0; i < code.length; i++) {
        let char = code[i];
        if (char === '{') {
          level++;
          result += ' {\n' + indentStr.repeat(level);
        } else if (char === '}') {
          level = Math.max(0, level - 1);
          result += '\n' + indentStr.repeat(level) + '}';
        } else if (char === ';') {
          result += ';\n' + indentStr.repeat(level);
        } else {
          result += char;
        }
      }

      // Clean up multiple empty lines or trailing spaces
      const formatted = result
        .split('\n')
        .map((line) => line.trimEnd())
        .join('\n')
        .replace(/\n\s*\n/g, '\n');

      setFormattedCode(formatted);
      trackSuccess(tool?.id || 'demo-formatter', Date.now() - startMs);
      success('Code formatted successfully.');
    } catch (err: any) {
      trackError(tool?.id || 'demo-formatter', err.message || 'Formatting error');
      toastError('An error occurred during formatting.');
    }
  }, [inputCode, indentSpaces, maxLengthLimit, success, toastError, tool]);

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
    const blob = new Blob([formattedCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'formatted_code.txt';
    link.click();
    URL.revokeObjectURL(url);
    success('File downloaded successfully.');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-bold text-slate-900">{tool?.name ?? 'Quick Code Formatter'}</h3>
          <p className="text-sm text-slate-600">
            {tool?.description ?? 'Format and indent source code with custom indentation rules in your browser.'}
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings side panel */}
        <div className="lg:col-span-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Formatter Options</h4>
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
              onClick={handleFormat}
              className="tv-btn-primary w-full"
            >
              ✨ Format Code
            </button>
          </div>
        </div>

        {/* Input/Output Workspace */}
        <div className="lg:col-span-8 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700" htmlFor="sourceCode">
              Minified Code Input
            </label>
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
                <label className="text-xs font-bold text-slate-700" htmlFor="outputCode">
                  Formatted Code Output
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                    title="Copy Output"
                    aria-label="Copy formatted code"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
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
                rows={6}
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
