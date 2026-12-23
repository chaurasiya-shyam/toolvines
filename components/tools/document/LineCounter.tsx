'use client';

import { useMemo, useState, useRef } from 'react';
import {
  ListFilter,
  Copy,
  Upload,
  Download,
} from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { triggerDownload } from '@/lib/tool-utils';

export default function LineCounter() {
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const metrics = useMemo(() => {
    if (!input) {
      return { totalLines: 0, nonBlankLines: 0, emptyLines: 0, avgCharsPerLine: 0, maxLineLength: 0 };
    }

    const lines = input.split(/\r?\n/);
    const totalLines = lines.length;
    let nonBlankLines = 0;
    let emptyLines = 0;
    let totalChars = 0;
    let maxLineLength = 0;

    for (const l of lines) {
      const len = l.length;
      totalChars += len;
      if (l.trim().length > 0) {
        nonBlankLines++;
      } else {
        emptyLines++;
      }
      if (len > maxLineLength) {
        maxLineLength = len;
      }
    }

    const avgCharsPerLine = totalLines > 0 ? Math.round(totalChars / totalLines) : 0;

    return { totalLines, nonBlankLines, emptyLines, avgCharsPerLine, maxLineLength };
  }, [input]);

  const handleCopy = () => {
    if (!input) return;
    navigator.clipboard.writeText(input);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) setInput(sanitizeUserText(text, TEXT_LIMITS.maxInputChars));
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* 5 Line Counter KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-sm text-center">
          <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">Total Lines</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 block">{metrics.totalLines.toLocaleString('en-US')}</span>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-sm text-center">
          <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">Populated Lines</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">{metrics.nonBlankLines.toLocaleString('en-US')}</span>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-sm text-center">
          <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">Empty Lines</span>
          <span className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 block">{metrics.emptyLines.toLocaleString('en-US')}</span>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-sm text-center">
          <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">Avg Line Length</span>
          <span className="text-2xl font-black text-cyan-600 dark:text-cyan-400 mt-1 block">{metrics.avgCharsPerLine.toLocaleString('en-US')} ch</span>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-sm text-center">
          <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 block">Max Line Length</span>
          <span className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1 block">{metrics.maxLineLength.toLocaleString('en-US')} ch</span>
        </div>
      </div>

      {/* Input Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <ListFilter className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> Line Counter Editor
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setInput('Line One: Welcome to Line Counter Tool.\nLine Two: Code or logs.\n\nLine Four: Non-empty content.\nLine Five: Final line.')}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              💡 Use Example
            </button>
            <input ref={fileInputRef} type="file" accept=".txt,.md,.text,.csv" onChange={handleFileUpload} className="hidden" />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
              <Upload className="h-3 w-3" /> Upload File
            </button>
            <button type="button" onClick={() => setInput('')} disabled={!input} className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-40 cursor-pointer">
              Clear
            </button>
          </div>
        </div>

        <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md focus-within:border-indigo-500 transition-all">
          <textarea
            aria-label="Line counter input text"
            value={input}
            onChange={(e) => setInput(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
            maxLength={TEXT_LIMITS.maxInputChars}
            rows={14}
            className="w-full resize-y bg-transparent text-sm leading-relaxed font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
            placeholder="Paste code snippet, log file, or document to count lines in real time..."
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!input}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-extrabold transition cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied Text!' : 'Copy Input'}
          </button>
          <button
            type="button"
            onClick={() => {
              const report = [
                `Total Lines: ${metrics.totalLines}`,
                `Populated Lines: ${metrics.nonBlankLines}`,
                `Empty Lines: ${metrics.emptyLines}`,
                `Average Chars/Line: ${metrics.avgCharsPerLine}`,
                `Max Line Length: ${metrics.maxLineLength}`,
              ].join('\n');
              triggerDownload(new Blob([report], { type: 'text/plain;charset=utf-8' }), 'line-count-report.txt');
            }}
            disabled={!input}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-extrabold hover:border-indigo-400 disabled:opacity-40 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export Report .txt
          </button>
        </div>
      </div>
    </div>
  );
}
