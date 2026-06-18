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
          <textarea value={input} onChange={(event) => setInput(sanitizeUserText(event.target.value, TEXT_LIMITS.maxInputChars))} maxLength={TEXT_LIMITS.maxInputChars} rows={10} className="tv-textarea font-mono" placeholder="Paste URL or text to encode/decode (e.g., https://example.com/path?name=val or Hello World!)" />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
            {output ? (
              <div className="relative mt-3 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">
                    Output URL / Text
                  </span>
                  <CopyBtn value={output} />
                </div>
                <pre className="max-h-[500px] overflow-auto p-4 font-mono text-xs md:text-sm text-slate-800 whitespace-pre-wrap break-words bg-slate-50/50">
                  <code>{output}</code>
                </pre>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-400 mt-3">
                Output appears here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
