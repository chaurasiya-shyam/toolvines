'use client';

import { useMemo, useState, useRef } from 'react';
import {
  RotateCcw,
  Copy,
  Upload,
  Download,
  Zap,
  ArrowRightLeft,
} from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { triggerDownload } from '@/lib/tool-utils';
import { copyText } from '@/lib/clipboard';

type ReverseMode = 'chars' | 'words' | 'lines' | 'all';

export default function TextReverser() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<ReverseMode>('chars');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reversedOutput = useMemo(() => {
    if (!input) return '';

    switch (mode) {
      case 'chars':
        return Array.from(input).reverse().join('');
      case 'words':
        return input
          .split('\n')
          .map((line) => line.split(/\s+/).reverse().join(' '))
          .join('\n');
      case 'lines':
        return input.split(/\r?\n/).reverse().join('\n');
      case 'all':
        return input
          .split(/\r?\n/)
          .reverse()
          .map((line) => Array.from(line).reverse().join(''))
          .join('\n');
      default:
        return input;
    }
  }, [input, mode]);

  const handleCopy = async () => {
    if (!reversedOutput) return;
    if (!(await copyText(reversedOutput))) return;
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
      {/* Reverser Mode Controls Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <RotateCcw className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              Reverse Transformation Modes
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Select character, word, or line reversal mode.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!reversedOutput}
            className="inline-flex items-center gap-1.5 min-h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer shrink-0"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied Reversed Text!' : 'Copy Reversed Text'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: 'chars', label: 'Reverse Characters', desc: 'Hello → olleH' },
            { id: 'words', label: 'Reverse Words', desc: 'Hello World → World Hello' },
            { id: 'lines', label: 'Reverse Lines', desc: 'Line 1 \n Line 2 → Line 2 \n Line 1' },
            { id: 'all', label: 'Reverse Lines & Chars', desc: 'Entire text mirror' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id as ReverseMode)}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                mode === m.id
                  ? 'border-transparent bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md font-extrabold scale-[1.02]'
                  : 'border-slate-200/90 dark:border-slate-800/80 bg-white/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              <span className="block text-xs font-extrabold">{m.label}</span>
              <span className={`block text-[10px] mt-0.5 ${mode === m.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>{m.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Side-by-Side Editors */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Original Text Input
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInput('Hello World!\nThis is a sample document for testing text reversing.')}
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
              placeholder="Type or paste text to reverse..."
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Reversed Output Text
            </span>
            {reversedOutput && (
              <button type="button" onClick={() => setInput(reversedOutput)} className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                <ArrowRightLeft className="h-3 w-3" /> Swap as Input
              </button>
            )}
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md">
            <textarea
              value={reversedOutput}
              readOnly
              rows={14}
              className="w-full resize-y bg-transparent text-sm leading-relaxed font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Reversed text appears here..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!reversedOutput}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold shadow-sm hover:scale-105 disabled:opacity-40 transition cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied Reversed Text!' : 'Copy Result'}
            </button>
            <button
              type="button"
              onClick={() => triggerDownload(new Blob([reversedOutput], { type: 'text/plain;charset=utf-8' }), 'reversed-text.txt')}
              disabled={!reversedOutput}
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
