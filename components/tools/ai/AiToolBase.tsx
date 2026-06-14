'use client';

import { useState } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';

type Tone = 'concise' | 'professional' | 'friendly';

export default function AiToolBase({
  placeholder,
  buttonLabel,
  showToneSelector,
  transform,
}: {
  placeholder: string;
  buttonLabel: string;
  showToneSelector?: boolean;
  transform: (input: string, tone: Tone) => string;
}) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [tone, setTone] = useState<Tone>('concise');
  const [error, setError] = useState('');

  function run() {
    if (!input.trim()) {
      setError('Enter some text before generating output.');
      return;
    }

    if (input.length >= TEXT_LIMITS.maxInputChars) {
      setError(`Input is too large. Keep it below ${TEXT_LIMITS.maxInputChars.toLocaleString()} characters.`);
      return;
    }

    setError('');
    setOutput(transform(input, tone));
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <label className="mb-2 block text-sm font-semibold text-slate-700">Input text</label>
          <textarea value={input} onChange={(event) => {
            setInput(sanitizeUserText(event.target.value, TEXT_LIMITS.maxInputChars));
            if (error) {
              setError('');
            }
          }} maxLength={TEXT_LIMITS.maxInputChars} rows={10} className="tv-textarea" placeholder={placeholder} />
          {showToneSelector ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Output tone</label>
              {(['concise', 'professional', 'friendly'] as const).map((option) => (
                <button key={option} type="button" onClick={() => setTone(option)} className={`min-h-11 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${tone === option ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700'}`}>
                  {option}
                </button>
              ))}
            </div>
          ) : null}
          <div className="mt-4">
            <ActionBtn onClick={run}>{buttonLabel}</ActionBtn>
          </div>
          {error ? <div className="mt-4"><StatusBadge type="error">{error}</StatusBadge></div> : null}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
          <textarea value={output} readOnly rows={10} className="tv-textarea bg-slate-50" placeholder="Generated output appears here" />
          {output ? <div className="mt-3"><CopyBtn value={output} /></div> : null}
        </div>
      </div>
      {output ? <StatusBadge type="info">AI-style output generated locally for demo workflow.</StatusBadge> : null}
    </div>
  );
}
