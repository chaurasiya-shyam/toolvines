'use client';

import { useState } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

export default function JsonFormatter() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  function run() {
    if (!input.trim()) {
      setOutput('');
      setError('');
      return;
    }

    try {
      const parsed = JSON.parse(input);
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
        <textarea value={input} onChange={(event) => setInput(event.target.value)} rows={10} className="w-full rounded-xl border border-slate-200 px-4 py-3 font-mono text-sm leading-6" placeholder="Paste JSON here" />
        <div className="mt-4"><ActionBtn onClick={run}>Format JSON</ActionBtn></div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
        <textarea value={output} readOnly rows={10} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm leading-6" placeholder="Output appears here" />
        {output ? <div className="mt-3"><CopyBtn value={output} /></div> : null}
        {error ? <div className="mt-3"><StatusBadge type="error">{error}</StatusBadge></div> : null}
      </div>
    </div>
  );
}
