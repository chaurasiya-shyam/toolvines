'use client';

import { useMemo, useState, useRef } from 'react';
import {
  Sparkles,
  Copy,
  Trash2,
  Upload,
  Download,
  CheckCircle2,
  ArrowRightLeft,
  Zap,
  Filter,
  Check,
  FileText,
  RotateCcw,
} from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { triggerDownload } from '@/lib/tool-utils';
import { copyText } from '@/lib/clipboard';

interface CleaningRule {
  id: string;
  label: string;
  desc: string;
  icon: string;
  transform: (val: string) => string;
}

const CLEANING_RULES: CleaningRule[] = [
  {
    id: 'windows-endings',
    label: 'Normalize Windows Line Endings',
    desc: 'Convert \\r\\n to Unix standard \\n',
    icon: '🪟',
    transform: (val) => val.replace(/\r\n/g, '\n').replace(/\r/g, '\n'),
  },
  {
    id: 'extra-spaces',
    label: 'Remove Extra Spaces',
    desc: 'Collapse multiple spaces/tabs into a single space',
    icon: '🧹',
    transform: (val) => val.replace(/[ \t]{2,}/g, ' '),
  },
  {
    id: 'empty-lines',
    label: 'Remove All Empty Lines',
    desc: 'Strip every blank or whitespace-only line',
    icon: '➖',
    transform: (val) =>
      val
        .split('\n')
        .filter((l) => l.trim().length > 0)
        .join('\n'),
  },
  {
    id: 'line-breaks',
    label: 'Collapse Blank Lines',
    desc: 'Reduce 3+ consecutive newlines into 2',
    icon: '⏎',
    transform: (val) => val.replace(/\n{3,}/g, '\n\n'),
  },
  {
    id: 'trim-lines',
    label: 'Trim Line Edges',
    desc: 'Strip leading and trailing whitespace from each line',
    icon: '✂️',
    transform: (val) => val.split('\n').map((l) => l.trim()).join('\n').trim(),
  },
  {
    id: 'strip-all-newlines',
    label: 'Remove All Line Breaks',
    desc: 'Join all lines into a single continuous text block',
    icon: '📄',
    transform: (val) => val.replace(/\r?\n|\r/g, ' ').replace(/\s+/g, ' '),
  },
  {
    id: 'html-tags',
    label: 'Strip HTML Tags',
    desc: 'Remove all HTML tags (e.g. <p>, <span>, <div>)',
    icon: '🏷️',
    transform: (val) => val.replace(/<[^>]*>/g, ''),
  },
  {
    id: 'unsmart-quotes',
    label: 'Straighten Curly Quotes',
    desc: 'Convert curly quotes (“ ” ‘ ’) to straight quotes (" \')',
    icon: '🔤',
    transform: (val) =>
      val
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/\u2013/g, '-')
        .replace(/\u2014/g, '--'),
  },
  {
    id: 'duplicate-lines',
    label: 'Remove Duplicate Lines',
    desc: 'Filter out identical repeating lines',
    icon: '🧼',
    transform: (val) => {
      const lines = val.split('\n');
      const seen = new Set<string>();
      return lines.filter((l) => {
        if (seen.has(l)) return false;
        seen.add(l);
        return true;
      }).join('\n');
    },
  },
  {
    id: 'emojis',
    label: 'Strip Emojis & Symbols',
    desc: 'Remove Unicode emoji icons and graphic symbols',
    icon: '🚫',
    transform: (val) =>
      val.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, ''),
  },
  {
    id: 'numbers',
    label: 'Strip Digits (0-9)',
    desc: 'Remove numeric digits from text',
    icon: '🔢',
    transform: (val) => val.replace(/[0-9]/g, ''),
  },
  {
    id: 'punctuation',
    label: 'Strip Punctuation',
    desc: 'Remove symbols (. , ! ? : ; " \' - _ () [] {})',
    icon: '💬',
    transform: (val) => val.replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, ''),
  },
  {
    id: 'non-ascii',
    label: 'Strip Non-ASCII Characters',
    desc: 'Remove foreign or corrupted special characters',
    icon: '🔀',
    transform: (val) => val.replace(/[^\x00-\x7F]/g, ''),
  },
];

export default function TextCleaner() {
  const [input, setInput] = useState('');
  const [activeRuleIds, setActiveRuleIds] = useState<Set<string>>(
    new Set(['extra-spaces', 'line-breaks', 'trim-lines', 'windows-endings'])
  );
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compute Cleaned Output Dynamically
  const cleanedOutput = useMemo(() => {
    if (!input) return '';
    let result = input;
    CLEANING_RULES.forEach((rule) => {
      if (activeRuleIds.has(rule.id)) {
        result = rule.transform(result);
      }
    });
    return result;
  }, [input, activeRuleIds]);

  // Statistics & Compression Metrics
  const stats = useMemo(() => {
    const inputChars = input.length;
    const outputChars = cleanedOutput.length;
    const inputWords = input.trim() ? input.trim().split(/\s+/).length : 0;
    const outputWords = cleanedOutput.trim() ? cleanedOutput.trim().split(/\s+/).length : 0;
    const charsRemoved = Math.max(0, inputChars - outputChars);
    const reductionPercent = inputChars > 0 ? Math.round((charsRemoved / inputChars) * 100) : 0;

    return { inputChars, outputChars, inputWords, outputWords, charsRemoved, reductionPercent };
  }, [input, cleanedOutput]);

  const toggleRule = (id: string) => {
    setActiveRuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllRules = () => {
    setActiveRuleIds(new Set(CLEANING_RULES.map((r) => r.id)));
  };

  const resetRules = () => {
    setActiveRuleIds(new Set(['extra-spaces', 'line-breaks', 'trim-lines', 'windows-endings']));
  };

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
      {/* Cleaning Rule Selector Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Filter className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              Active Cleaning Presets & Rules ({activeRuleIds.size} selected)
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Toggle cleaning operations to apply in real time as you edit.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetRules}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1"
            >
              Reset Default
            </button>
            <button
              type="button"
              onClick={selectAllRules}
              className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline px-2 py-1"
            >
              Select All
            </button>
          </div>
        </div>

        {/* Rule Chips Grid */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {CLEANING_RULES.map((rule) => {
            const isActive = activeRuleIds.has(rule.id);
            return (
              <button
                key={rule.id}
                type="button"
                onClick={() => toggleRule(rule.id)}
                className={`flex items-start gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-indigo-400 dark:border-indigo-600/80 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-2xs scale-[1.02]'
                    : 'border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-900/40 opacity-70 hover:opacity-100 hover:border-slate-300'
                }`}
              >
                <span className="text-lg leading-none shrink-0 mt-0.5">{rule.icon}</span>
                <div className="min-w-0">
                  <span className={`block text-xs font-extrabold truncate ${isActive ? 'text-indigo-900 dark:text-indigo-200' : 'text-slate-700 dark:text-slate-300'}`}>
                    {rule.label}
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-medium">
                    {rule.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stats Reduction Header Banner */}
      {input && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-cyan-50/50 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-cyan-950/30">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                Cleaned {stats.charsRemoved.toLocaleString('en-US')} characters ({stats.reductionPercent}% size reduction)
              </span>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Input: {stats.inputWords} words ({stats.inputChars} chars) &rarr; Output: {stats.outputWords} words ({stats.outputChars} chars)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-indigo-600 text-white px-4 text-xs font-extrabold shadow-sm hover:bg-indigo-500 transition cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied Cleaned Text!' : 'Copy Cleaned Text'}
          </button>
        </div>
      )}

      {/* Editor Columns: Side by Side Input & Output */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Raw Input Column */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Raw Input Document
            </span>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.text"
                onChange={handleFileUpload}
                className="hidden"
              />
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
              className="w-full resize-y bg-transparent text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Paste raw copied document, PDF excerpt, or website text here to clean extra spaces, HTML tags, duplicate lines..."
            />
          </div>
        </div>

        {/* Cleaned Output Column */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Cleaned Output Text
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
              className="w-full resize-y bg-transparent text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Cleaned document text will automatically render here as rules are selected..."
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
              {copied ? 'Copied Cleaned Text!' : 'Copy Result'}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(new Blob([cleanedOutput], { type: 'text/plain;charset=utf-8' }), 'cleaned-document.txt')}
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
