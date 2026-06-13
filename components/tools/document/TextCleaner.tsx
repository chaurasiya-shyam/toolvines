'use client';

import { ArrowLeftRight, Download, ZapIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { triggerDownload } from '@/lib/tool-utils';

const CLEAN_PRESETS = {
  'Extra spaces': (value: string) => value.replace(/[ \t]{2,}/g, ' '),
  'Blank lines': (value: string) => value.replace(/\n{3,}/g, '\n\n'),
  'Windows line endings': (value: string) => value.replace(/\r\n/g, '\n').replace(/\r/g, '\n'),
  'Leading/trailing whitespace': (value: string) => value.split('\n').map((line) => line.trim()).join('\n').trim(),
};

export default function TextCleaner() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [active, setActive] = useState<Set<string>>(new Set(Object.keys(CLEAN_PRESETS)));

  const stats = useMemo(() => ({
    words: input.trim() ? input.trim().split(/\s+/).length : 0,
    chars: input.length,
  }), [input]);

  function clean() {
    let result = input;
    for (const [label, handler] of Object.entries(CLEAN_PRESETS)) {
      if (active.has(label)) {
        result = handler(result);
      }
    }
    setOutput(result);
  }

  function toggle(label: string) {
    setActive((previous) => {
      const next = new Set(previous);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Cleaning options</p>
        <div className="flex flex-wrap gap-2">
          {Object.keys(CLEAN_PRESETS).map((label) => (
            <button key={label} type="button" onClick={() => toggle(label)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${active.has(label) ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">Input</p>
            <span className="text-xs text-slate-500">{stats.words} words · {stats.chars} chars</span>
          </div>
          <textarea value={input} onChange={(event) => setInput(event.target.value)} rows={12} className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6" placeholder="Paste document text here" />
          <div className="mt-3 flex gap-2">
            <ActionBtn onClick={clean} disabled={!input.trim()} icon={<ZapIcon className="h-4 w-4" />}>Clean Text</ActionBtn>
            <ActionBtn variant="ghost" onClick={() => setInput('')}>Clear</ActionBtn>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">Output</p>
            {output ? <button type="button" onClick={() => { setInput(output); setOutput(''); }} className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600"><ArrowLeftRight className="h-3 w-3" />Use as input</button> : null}
          </div>
          <textarea value={output} onChange={(event) => setOutput(event.target.value)} rows={12} className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6" placeholder="Cleaned text appears here" />
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyBtn value={output} disabled={!output} />
            <ActionBtn variant="secondary" disabled={!output} onClick={() => triggerDownload(new Blob([output], { type: 'text/plain' }), 'cleaned-text.txt')} icon={<Download className="h-4 w-4" />}>Download .txt</ActionBtn>
          </div>
          {output ? <div className="mt-4"><StatusBadge type="success">Text cleaned and ready to use.</StatusBadge></div> : null}
        </div>
      </div>
    </div>
  );
}
