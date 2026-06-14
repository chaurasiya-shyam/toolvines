'use client';

import { useMemo, useState } from 'react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';

export default function WordCounter() {
  const [input, setInput] = useState('');

  const stats = useMemo(() => {
    const trimmed = input.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = input.length;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter(Boolean).length : 0;
    const readingTime = Math.max(1, Math.ceil(words / 200));
    return { words, chars, sentences, readingTime };
  }, [input]);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">Input text</label>
        <textarea value={input} onChange={(event) => setInput(sanitizeUserText(event.target.value, TEXT_LIMITS.maxInputChars))} maxLength={TEXT_LIMITS.maxInputChars} rows={11} className="tv-textarea" placeholder="Paste or write text here" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Live stats</p>
        <div className="space-y-2 text-sm text-slate-700">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">Words: {stats.words}</div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">Characters: {stats.chars}</div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">Sentences: {stats.sentences}</div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">Reading time: {stats.readingTime} min</div>
        </div>
      </div>
    </div>
  );
}
