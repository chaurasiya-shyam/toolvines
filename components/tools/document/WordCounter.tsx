'use client';

import { useMemo, useState } from 'react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';

export default function WordCounter() {
  const [input, setInput] = useState('');

  const stats = useMemo(() => {
    const trimmed = input.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    const chars = input.length;
    const charsNoSpaces = input.replace(/\s/g, '').length;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 0).length : 0;
    const readingTime = Math.max(1, Math.ceil(words / 200));
    const speakingTime = Math.max(1, Math.ceil(words / 150));
    return { words, chars, charsNoSpaces, sentences, paragraphs, readingTime, speakingTime };
  }, [input]);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">Input text</label>
        <textarea value={input} onChange={(event) => setInput(sanitizeUserText(event.target.value, TEXT_LIMITS.maxInputChars))} maxLength={TEXT_LIMITS.maxInputChars} rows={11} className="tv-textarea" placeholder="Paste or write text here" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Live stats</p>
        <div className="grid gap-3 grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="block text-slate-400 text-[10px] font-bold uppercase">Words</span>
            <span className="text-lg font-bold text-slate-700">{stats.words}</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="block text-slate-400 text-[10px] font-bold uppercase">Paragraphs</span>
            <span className="text-lg font-bold text-slate-700">{stats.paragraphs}</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 col-span-2">
            <span className="block text-slate-400 text-[10px] font-bold uppercase">Characters (with / no spaces)</span>
            <span className="text-sm font-bold text-slate-700">{stats.chars} / {stats.charsNoSpaces}</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="block text-slate-400 text-[10px] font-bold uppercase">Sentences</span>
            <span className="text-lg font-bold text-slate-700">{stats.sentences}</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="block text-slate-400 text-[10px] font-bold uppercase font-sans">Reading / Speaking</span>
            <span className="text-xs font-bold text-indigo-700">{stats.readingTime}m read / {stats.speakingTime}m speak</span>
          </div>
        </div>
      </div>
    </div>
  );
}
