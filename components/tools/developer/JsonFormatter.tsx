'use client';

import { useState } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';

export default function JsonFormatter() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  function run() {
    const normalizedInput = sanitizeUserText(input, TEXT_LIMITS.maxJsonChars);

    if (!normalizedInput.trim()) {
      setOutput('');
      setError('');
      return;
    }

    if (normalizedInput.length >= TEXT_LIMITS.maxJsonChars) {
      setOutput('');
      setError(`JSON input is too large. Keep it below ${TEXT_LIMITS.maxJsonChars.toLocaleString()} characters.`);
      return;
    }

    try {
      const parsed = JSON.parse(normalizedInput);
      setOutput(JSON.stringify(parsed, null, 2));
      setError('');
    } catch {
      setOutput('');
      setError('Invalid JSON. Please check input syntax.');
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">Input</label>
        <textarea value={input} onChange={(event) => {
          setInput(sanitizeUserText(event.target.value, TEXT_LIMITS.maxJsonChars));
          if (error) {
            setError('');
          }
        }} rows={10} maxLength={TEXT_LIMITS.maxJsonChars} className="tv-textarea font-mono" placeholder="Paste JSON here" />
        <div className="mt-4"><ActionBtn onClick={run}>Format JSON</ActionBtn></div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
        <textarea value={output} readOnly rows={10} className="tv-textarea bg-slate-50 font-mono" placeholder="Output appears here" />
        {output ? <div className="mt-3"><CopyBtn value={output} /></div> : null}
        {error ? <div className="mt-3"><StatusBadge type="error">{error}</StatusBadge></div> : null}
      </div>
    </div>
  );
}
