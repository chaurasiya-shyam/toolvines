'use client';

import { useMemo, useState, useRef } from 'react';
import {
  ArrowUpDown,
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

export default function TextSorter() {
  const [input, setInput] = useState('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [sortType, setSortType] = useState<'alpha' | 'numeric' | 'length'>('alpha');
  const [removeDupes, setRemoveDupes] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { sortedOutput, totalLines, dupesRemoved } = useMemo(() => {
    if (!input) return { sortedOutput: '', totalLines: 0, dupesRemoved: 0 };

    let lines = input.split(/\r?\n/);
    const totalLines = lines.length;
    let dupesRemoved = 0;

    if (removeDupes) {
      const seen = new Set<string>();
      lines = lines.filter((l) => {
        const key = matchCase ? l : l.toLowerCase();
        if (seen.has(key)) {
          dupesRemoved++;
          return false;
        }
        seen.add(key);
        return true;
      });
    }

    lines.sort((a, b) => {
      let comp = 0;
      if (sortType === 'numeric') {
        const numA = parseFloat(a) || 0;
        const numB = parseFloat(b) || 0;
        comp = numA - numB;
      } else if (sortType === 'length') {
        comp = a.length - b.length;
      } else {
        comp = matchCase
          ? a.localeCompare(b)
          : a.localeCompare(b, undefined, { sensitivity: 'base' });
      }
      return sortDirection === 'asc' ? comp : -comp;
    });

    return { sortedOutput: lines.join('\n'), totalLines, dupesRemoved };
  }, [input, sortDirection, sortType, removeDupes, matchCase]);

  const handleCopy = async () => {
    if (!sortedOutput) return;
    if (!(await copyText(sortedOutput))) return;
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
      {/* Sorter Controls Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ArrowUpDown className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              Alphabetical & Numerical Sorter Options
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Sort lists by text, numbers, or line length with deduplication.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!sortedOutput}
            className="inline-flex items-center gap-1.5 min-h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer shrink-0"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied Sorted List!' : 'Copy Sorted List'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Sort Direction */}
          <div className="flex items-center justify-between p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 shrink-0 mr-2">
              Direction:
            </span>
            <select aria-label="Direction"
              value={sortDirection}
              onChange={(e) => setSortDirection(e.target.value as any)}
              className="h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="asc">A &rarr; Z (Ascending)</option>
              <option value="desc">Z &rarr; A (Descending)</option>
            </select>
          </div>

          {/* Sort Criteria */}
          <div className="flex items-center justify-between p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 shrink-0 mr-2">
              Sort By:
            </span>
            <select aria-label="Sort By"
              value={sortType}
              onChange={(e) => setSortType(e.target.value as any)}
              className="h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="alpha">Alphabetical</option>
              <option value="numeric">Numerical (0-9)</option>
              <option value="length">Line Length</option>
            </select>
          </div>

          {/* Deduplicate */}
          <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 cursor-pointer hover:border-indigo-400 transition-all select-none">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
              Remove Duplicates
            </span>
            <input
              type="checkbox"
              checked={removeDupes}
              onChange={(e) => setRemoveDupes(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {/* Case Sensitive */}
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
        </div>
      </div>

      {/* Live Banner */}
      {input && (
        <div className="flex items-center justify-between p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-cyan-50/50 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-cyan-950/30 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Zap className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white">
                Sorted {totalLines} lines ({sortType === 'alpha' ? 'Alphabetical' : sortType === 'numeric' ? 'Numerical' : 'Line Length'} {sortDirection.toUpperCase()})
              </span>
              {removeDupes && (
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Filtered out {dupesRemoved} duplicate lines during sorting.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Editors */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Original Unsorted Text ({totalLines} lines)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInput('banana\norange\napple\ngrape\npear\nwatermelon\napple')}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                💡 Use Example
              </button>
              <input ref={fileInputRef} type="file" accept=".txt,.md,.text" onChange={handleFileUpload} className="hidden" />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                <Upload className="h-3 w-3" /> Upload
              </button>
              <button type="button" onClick={() => setInput('')} disabled={!input} className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-40 cursor-pointer">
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
              placeholder="Paste lines of text here to sort..."
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Sorted Output Text
            </span>
            {sortedOutput && (
              <button type="button" onClick={() => setInput(sortedOutput)} className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                <ArrowRightLeft className="h-3 w-3" /> Swap as Input
              </button>
            )}
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md">
            <textarea
              value={sortedOutput}
              readOnly
              rows={14}
              className="w-full resize-y bg-transparent text-sm leading-relaxed font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Sorted text will render here automatically..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!sortedOutput}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied Sorted Text!' : 'Copy Result'}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(new Blob([sortedOutput], { type: 'text/plain;charset=utf-8' }), 'sorted-text.txt')}
              disabled={!sortedOutput}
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
