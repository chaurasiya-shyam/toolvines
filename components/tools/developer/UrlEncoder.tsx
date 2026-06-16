'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';

export default function UrlEncoder() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'auto' | 'encode' | 'decode'>('auto');

  const output = useMemo(() => {
    if (!input.trim()) {
      return '';
    }

    try {
      if (mode === 'encode') {
        return encodeURIComponent(input);
      }
      if (mode === 'decode') {
        return decodeURIComponent(input);
      }
      const decoded = decodeURIComponent(input);
      return decoded !== input ? decoded : encodeURIComponent(input);
    } catch {
      return encodeURIComponent(input);
    }
  }, [input, mode]);

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {(['auto', 'encode', 'decode'] as const).map((value) => (
          <button key={value} type="button" onClick={() => setMode(value)} className={`min-h-11 rounded-full border px-4 py-1.5 text-xs font-semibold capitalize ${mode === value ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>
            {value}
          </button>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <label className="mb-2 block text-sm font-semibold text-slate-700">Input</label>
          <textarea value={input} onChange={(event) => setInput(sanitizeUserText(event.target.value, TEXT_LIMITS.maxInputChars))} maxLength={TEXT_LIMITS.maxInputChars} rows={10} className="tv-textarea font-mono" placeholder="Paste URL or text to encode/decode" />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
          <textarea value={output} readOnly rows={10} className="tv-textarea bg-slate-50 font-mono" placeholder="Output appears here" />
          {output ? <div className="mt-3"><CopyBtn value={output} /></div> : null}
        </div>
      </div>
    </div>
  );
}
