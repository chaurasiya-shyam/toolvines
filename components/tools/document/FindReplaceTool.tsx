'use client';

import { useMemo, useState, useRef } from 'react';
import {
  Search,
  Copy,
  Upload,
  Download,
  Zap,
  ArrowRightLeft,
} from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { triggerDownload } from '@/lib/tool-utils';
import { copyText } from '@/lib/clipboard';

export default function FindReplaceTool() {
  const [input, setInput] = useState('');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { outputText, matchesCount } = useMemo(() => {
    if (!input || !findText) {
      return { outputText: input, matchesCount: 0 };
    }

    try {
      let pattern: RegExp;
      if (useRegex) {
        pattern = new RegExp(findText, matchCase ? 'g' : 'gi');
      } else {
        const escaped = findText.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        pattern = new RegExp(escaped, matchCase ? 'g' : 'gi');
      }

      const matches = input.match(pattern);
      const matchesCount = matches ? matches.length : 0;
      const outputText = input.replace(pattern, replaceText);

      return { outputText, matchesCount };
    } catch {
      return { outputText: input, matchesCount: 0 };
    }
  }, [input, findText, replaceText, matchCase, useRegex]);

  const handleCopy = async () => {
    if (!outputText) return;
    if (!(await copyText(outputText))) return;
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
      {/* Search & Replace Control Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Search className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              Find & Replace Search Parameters
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Search target strings or Regex patterns and replace across entire document.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!outputText}
            className="inline-flex items-center gap-1.5 min-h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer shrink-0"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied Result!' : 'Copy Result'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Find Text */}
          <div>
            <label className="text-[11px] font-black uppercase text-slate-700 dark:text-slate-300 block mb-1">Find String</label>
            <input aria-label="Find String"
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
              placeholder="Text to find..."
            />
          </div>

          {/* Replace Text */}
          <div>
            <label className="text-[11px] font-black uppercase text-slate-700 dark:text-slate-300 block mb-1">Replace With</label>
            <input aria-label="Replace With"
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
              placeholder="Replacement text..."
            />
          </div>

          {/* Match Case */}
          <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 cursor-pointer hover:border-indigo-400 transition-all select-none self-end h-10">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">Match Case</span>
            <input
              type="checkbox"
              checked={matchCase}
              onChange={(e) => setMatchCase(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {/* Use Regex */}
          <label className="flex items-center justify-between p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/50 cursor-pointer hover:border-indigo-400 transition-all select-none self-end h-10">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">Use Regex</span>
            <input
              type="checkbox"
              checked={useRegex}
              onChange={(e) => setUseRegex(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>
        </div>
      </div>

      {/* Matches Count Banner */}
      {findText && (
        <div className="flex items-center justify-between p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-cyan-50/50 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-cyan-950/30 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Zap className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white">
                Found {matchesCount} matches for &quot;{findText}&quot;
              </span>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Replaced with &quot;{replaceText}&quot; ({matchCase ? 'Case sensitive' : 'Case insensitive'})
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Editors */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Raw Source Text
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setInput('The quick brown fox jumps over the lazy dog. The quick fox is fast!');
                  setFindText('fox');
                  setReplaceText('cat');
                }}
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
              className="w-full resize-y bg-transparent text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Paste document text here..."
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Replaced Output Text
            </span>
            {outputText && (
              <button type="button" onClick={() => setInput(outputText)} className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                <ArrowRightLeft className="h-3 w-3" /> Swap as Input
              </button>
            )}
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md">
            <textarea
              value={outputText}
              readOnly
              rows={14}
              className="w-full resize-y bg-transparent text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Replaced output text will render here automatically..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!outputText}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied Replaced Text!' : 'Copy Result'}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(new Blob([outputText], { type: 'text/plain;charset=utf-8' }), 'replaced-text.txt')}
              disabled={!outputText}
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
