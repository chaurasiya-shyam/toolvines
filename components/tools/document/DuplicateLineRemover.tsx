'use client';

import { useMemo, useState, useRef } from 'react';
import {
  Copy,
  Upload,
  Download,
  Zap,
  Filter,
  ArrowRightLeft,
} from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { triggerDownload } from '@/lib/tool-utils';
import { copyText } from '@/lib/clipboard';

export default function DuplicateLineRemover() {
  const [input, setInput] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [trimLines, setTrimLines] = useState(true);
  const [ignoreEmpty, setIgnoreEmpty] = useState(true);
  const [sortOption, setSortOption] = useState<'none' | 'asc' | 'desc'>('none');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compute Cleaned Output Lines
  const { cleanedOutput, duplicatesRemoved, totalInputLines, totalOutputLines, percentReduced } = useMemo(() => {
    if (!input) {
      return { cleanedOutput: '', duplicatesRemoved: 0, totalInputLines: 0, totalOutputLines: 0, percentReduced: 0 };
    }

    const rawLines = input.split(/\r?\n/);
    const totalInputLines = rawLines.length;

    const processedLines: string[] = [];
    const seenSet = new Set<string>();
    let duplicatesRemoved = 0;

    for (const rawLine of rawLines) {
      let lineToCompare = trimLines ? rawLine.trim() : rawLine;
      if (ignoreEmpty && !lineToCompare) continue;

      const key = matchCase ? lineToCompare : lineToCompare.toLowerCase();

      if (seenSet.has(key)) {
        duplicatesRemoved++;
      } else {
        seenSet.add(key);
        processedLines.push(trimLines ? rawLine.trim() : rawLine);
      }
    }

    if (sortOption === 'asc') {
      processedLines.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    } else if (sortOption === 'desc') {
      processedLines.sort((a, b) => b.localeCompare(a, undefined, { sensitivity: 'base' }));
    }

    const cleanedOutput = processedLines.join('\n');
    const totalOutputLines = processedLines.length;
    const percentReduced = totalInputLines > 0 ? Math.round((duplicatesRemoved / totalInputLines) * 100) : 0;

    return { cleanedOutput, duplicatesRemoved, totalInputLines, totalOutputLines, percentReduced };
  }, [input, matchCase, trimLines, ignoreEmpty, sortOption]);

  const handleCopy = async () => {
    if (!cleanedOutput) return;
    if (!(await copyText(cleanedOutput))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the picker so the same file can be chosen again.
    e.target.value = '';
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
      {/* Dedup Options Toolbar */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Filter className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              Deduplication Controls & Options
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Customize case sensitivity, line trimming, and sorting order.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!cleanedOutput}
            className="inline-flex items-center gap-1.5 min-h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer shrink-0"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied Cleaned Text!' : 'Copy Cleaned List'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Match Case */}
          <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 cursor-pointer hover:border-indigo-400 transition-all select-none">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
              Case Sensitive
            </span>
            <input
              type="checkbox"
              checked={matchCase}
              onChange={(e) => setMatchCase(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {/* Trim Line Edges */}
          <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 cursor-pointer hover:border-indigo-400 transition-all select-none">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
              Trim Whitespace
            </span>
            <input
              type="checkbox"
              checked={trimLines}
              onChange={(e) => setTrimLines(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {/* Ignore Blank Lines */}
          <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 cursor-pointer hover:border-indigo-400 transition-all select-none">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
              Remove Empty Lines
            </span>
            <input
              type="checkbox"
              checked={ignoreEmpty}
              onChange={(e) => setIgnoreEmpty(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {/* Sort Output */}
          <div className="flex items-center justify-between p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 shrink-0 mr-2">
              Sort Order:
            </span>
            <select aria-label="Sort Order"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as any)}
              className="h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="none">Original Order</option>
              <option value="asc">Alphabetical (A-Z)</option>
              <option value="desc">Reverse (Z-A)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Live Dedup Metrics Banner */}
      {input && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-cyan-50/50 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-cyan-950/30 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Zap className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                Removed {duplicatesRemoved} duplicate lines ({percentReduced}% reduction)
              </span>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Original: {totalInputLines} lines &rarr; Cleaned Unique List: {totalOutputLines} lines
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Side by Side Input & Output Editors */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Raw List Input */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Original Raw List ({totalInputLines} lines)
            </span>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.text,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setInput('apple\nbanana\napple\norange\nbanana\nApple\nGRAPE')}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                💡 Use Example
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <Upload className="h-3 w-3" /> Upload File
              </button>
              <button
                type="button"
                onClick={() => setInput('')}
                disabled={!input}
                className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-40 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md focus-within:border-indigo-500 transition-all">
            <textarea
              value={input}
              onChange={(e) => setInput(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
              maxLength={TEXT_LIMITS.maxInputChars}
              rows={14}
              className="w-full resize-y bg-transparent text-sm leading-relaxed font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Paste raw list of lines here (e.g. email list, logs, URLs, keywords)..."
            />
          </div>
        </div>

        {/* Cleaned Unique Output */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Cleaned Unique List ({totalOutputLines} lines)
            </span>

            {cleanedOutput && (
              <button
                type="button"
                onClick={() => {
                  setInput(cleanedOutput);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <ArrowRightLeft className="h-3 w-3" /> Swap as Input
              </button>
            )}
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md">
            <textarea
              value={cleanedOutput}
              readOnly
              rows={14}
              className="w-full resize-y bg-transparent text-sm leading-relaxed font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Unique deduplicated list will render here instantly..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!cleanedOutput}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied Unique List!' : 'Copy Result'}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(new Blob([cleanedOutput], { type: 'text/plain;charset=utf-8' }), 'deduplicated-list.txt')}
              disabled={!cleanedOutput}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-extrabold hover:border-indigo-400 disabled:opacity-40 transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download .txt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
