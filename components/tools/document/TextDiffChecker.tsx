'use client';

import { useMemo, useState, useRef } from 'react';
import {
  ArrowRightLeft,
  Copy,
  Upload,
  Zap,
  Eye,
  Edit3,
} from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { copyText } from '@/lib/clipboard';

// Helper function to tokenize string into words and delimiters
function tokenize(text: string): string[] {
  return text.match(/\S+|\s+/g) || [];
}

// LCS Word Diff Algorithm
interface WordToken {
  text: string;
  type: 'same' | 'added' | 'removed';
}

function computeWordDiffTokens(strA: string, strB: string): { tokensA: WordToken[]; tokensB: WordToken[]; wordsAdded: number; wordsRemoved: number } {
  const a = tokenize(strA);
  const b = tokenize(strB);

  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  let i = m;
  let j = n;
  let wordsAdded = 0;
  let wordsRemoved = 0;

  const resA: WordToken[] = [];
  const resB: WordToken[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      resA.unshift({ text: a[i - 1], type: 'same' });
      resB.unshift({ text: b[j - 1], type: 'same' });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      const isWord = /\S/.test(b[j - 1]);
      if (isWord) wordsAdded++;
      resB.unshift({ text: b[j - 1], type: 'added' });
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      const isWord = /\S/.test(a[i - 1]);
      if (isWord) wordsRemoved++;
      resA.unshift({ text: a[i - 1], type: 'removed' });
      i--;
    }
  }

  return { tokensA: resA, tokensB: resB, wordsAdded, wordsRemoved };
}

export default function TextDiffChecker() {
  const [textA, setTextA] = useState(
    'Hello World!\nThis is the original text version for diff comparison.\nLine to be deleted.'
  );
  const [textB, setTextB] = useState(
    'Hello World!\nThis is the modified text version for diff comparison.\nLine newly added.'
  );
  const [editingB, setEditingB] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRefA = useRef<HTMLInputElement>(null);
  const fileInputRefB = useRef<HTMLInputElement>(null);

  // Compute Word-Level Diffs Line-by-Line for A and B
  const { linesA, linesB, wordsAdded, wordsRemoved } = useMemo(() => {
    const rawLinesA = textA.split(/\r?\n/);
    const rawLinesB = textB.split(/\r?\n/);
    const maxLen = Math.max(rawLinesA.length, rawLinesB.length);

    const linesA: { lineNum: number; tokens: WordToken[] }[] = [];
    const linesB: { lineNum: number; tokens: WordToken[] }[] = [];

    let totalWordsAdded = 0;
    let totalWordsRemoved = 0;

    for (let i = 0; i < maxLen; i++) {
      const lineAStr = rawLinesA[i] ?? '';
      const lineBStr = rawLinesB[i] ?? '';

      const { tokensA, tokensB, wordsAdded, wordsRemoved } = computeWordDiffTokens(lineAStr, lineBStr);
      totalWordsAdded += wordsAdded;
      totalWordsRemoved += wordsRemoved;

      linesA.push({ lineNum: i + 1, tokens: tokensA });
      linesB.push({ lineNum: i + 1, tokens: tokensB });
    }

    return { linesA, linesB, wordsAdded: totalWordsAdded, wordsRemoved: totalWordsRemoved };
  }, [textA, textB]);

  const handleCopyDiffPatch = async () => {
    const summary = linesA.map((lineObjA, idx) => {
      const lineObjB = linesB[idx];
      const strA = lineObjA.tokens.map((t) => t.text).join('');
      const strB = lineObjB.tokens.map((t) => t.text).join('');
      if (strA === strB) return `  ${strA}`;
      return `- ${strA}\n+ ${strB}`;
    }).join('\n');

    if (!(await copyText(summary))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSwap = () => {
    const temp = textA;
    setTextA(textB);
    setTextB(temp);
  };

  const handleFileUploadA = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the picker so the same file can be chosen again.
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) setTextA(sanitizeUserText(text, TEXT_LIMITS.maxInputChars));
    };
    reader.readAsText(file);
  };

  const handleFileUploadB = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the picker so the same file can be chosen again.
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) setTextB(sanitizeUserText(text, TEXT_LIMITS.maxInputChars));
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Word-Level Diff Metrics Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-cyan-50/50 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-cyan-950/30 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Zap className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
              Word Diff: <span className="text-emerald-600 dark:text-emerald-400">+{wordsAdded} words added</span> · <span className="text-rose-600 dark:text-rose-400">-{wordsRemoved} words removed</span>
            </span>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Column A is your Original Text. Column B displays live word diffs with struck-out deleted words in red &amp; additions in green.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex items-center gap-1 min-h-9 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-extrabold hover:border-indigo-400 transition cursor-pointer"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" /> Swap A &amp; B
          </button>

          <button
            type="button"
            onClick={handleCopyDiffPatch}
            className="inline-flex items-center gap-1.5 min-h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 text-xs font-extrabold shadow-sm hover:scale-105 transition cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? 'Copied Patch!' : 'Copy Patch'}
          </button>
        </div>
      </div>

      {/* Clean 2-Column Layout (1 Single Card for A, 1 Single Card for B) */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Column A: Original Version A Input */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-black">A</span>
              Original Version A
            </span>

            <div className="flex items-center gap-2">
              <input ref={fileInputRefA} type="file" accept=".txt,.md,.text" onChange={handleFileUploadA} className="hidden" />
              <button type="button" onClick={() => fileInputRefA.current?.click()} className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                <Upload className="h-3 w-3" /> Upload
              </button>
              <button type="button" onClick={() => setTextA('')} disabled={!textA} className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-40 cursor-pointer">
                Clear
              </button>
            </div>
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md min-h-[380px]">
            <textarea
              value={textA}
              onChange={(e) => setTextA(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
              maxLength={TEXT_LIMITS.maxInputChars}
              rows={15}
              className="w-full resize-y bg-transparent text-xs leading-relaxed font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              placeholder="Type or paste original text A..."
            />
          </div>
        </div>

        {/* Column B: Modified Version B & Visual Diff Output (Single Unified Card!) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white text-[10px] font-black">B</span>
              Modified Version B (Diff Output)
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingB(!editingB)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:border-indigo-500 cursor-pointer"
              >
                {editingB ? <Eye className="h-3 w-3 text-indigo-600" /> : <Edit3 className="h-3 w-3 text-indigo-600" />}
                {editingB ? 'Show Diff' : 'Edit Text B'}
              </button>
              <input ref={fileInputRefB} type="file" accept=".txt,.md,.text" onChange={handleFileUploadB} className="hidden" />
              <button type="button" onClick={() => fileInputRefB.current?.click()} className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                <Upload className="h-3 w-3" /> Upload
              </button>
              <button type="button" onClick={() => setTextB('')} disabled={!textB} className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline disabled:opacity-40 cursor-pointer">
                Clear
              </button>
            </div>
          </div>

          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md min-h-[380px]">
            {editingB ? (
              <textarea
                value={textB}
                onChange={(e) => setTextB(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
                maxLength={TEXT_LIMITS.maxInputChars}
                rows={15}
                className="w-full resize-y bg-transparent text-xs leading-relaxed font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                placeholder="Type or paste modified text B..."
              />
            ) : (
              <div className="font-mono text-xs leading-relaxed space-y-1.5 overflow-y-auto max-h-[360px]">
                {linesB.map((lineObjB, idx) => {
                  const lineObjA = linesA[idx];
                  return (
                    <div key={idx} className="flex items-start gap-2 px-1 py-0.5">
                      <span className="w-6 shrink-0 select-none text-[10px] text-slate-400">{lineObjB.lineNum}</span>
                      <div className="break-all">
                        {/* Struck-through removed words from A */}
                        {lineObjA?.tokens.filter((t) => t.type === 'removed').map((token, tIdx) => (
                          <span
                            key={`rem-${tIdx}`}
                            className="line-through bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 font-extrabold px-1 rounded mx-0.5"
                          >
                            {token.text}
                          </span>
                        ))}
                        {/* Added words and unchanged words in B */}
                        {lineObjB.tokens.map((token, tIdx) => {
                          if (token.type === 'added') {
                            return (
                              <span
                                key={`add-${tIdx}`}
                                className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-extrabold px-1 rounded mx-0.5"
                              >
                                {token.text}
                              </span>
                            );
                          }
                          return <span key={`same-${tIdx}`}>{token.text}</span>;
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
