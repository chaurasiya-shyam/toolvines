'use client';

import { Sparkles, Wand2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

type Props = {
  onApply: (suggestion: ToolAssistantSuggestion) => void;
};

function parsePrompt(prompt: string): ToolAssistantSuggestion {
  const normalized = prompt.toLowerCase();

  const dimensionMatch = normalized.match(/(\d{2,5})\s*[x×]\s*(\d{2,5})/);
  const maxKbMatch = normalized.match(/(?:under|below|max|less than)\s*(\d{2,5})\s*kb/);
  const qualityMatch = normalized.match(/(?:quality)\s*(\d{1,3})\s*%?/);

  let format: ToolAssistantSuggestion['format'];
  if (/(?:jpg|jpeg)\b/.test(normalized)) format = 'jpeg';
  if (/\bpng\b/.test(normalized)) format = 'png';
  if (/\bwebp\b/.test(normalized)) format = 'webp';

  const suggestion: ToolAssistantSuggestion = {
    width: dimensionMatch ? Number(dimensionMatch[1]) : undefined,
    height: dimensionMatch ? Number(dimensionMatch[2]) : undefined,
    maxKb: maxKbMatch ? Number(maxKbMatch[1]) : undefined,
    quality: qualityMatch ? Math.min(100, Math.max(5, Number(qualityMatch[1]))) : undefined,
    format,
  };

  if (!suggestion.width && !suggestion.height && !suggestion.maxKb && !suggestion.quality && !suggestion.format) {
    suggestion.notes = 'No structured values found. Try: 100x120 under 50KB JPG';
  }

  return suggestion;
}

export function AIRequirementAssistant({ onApply }: Props) {
  const [prompt, setPrompt] = useState('');
  const [lastSuggestion, setLastSuggestion] = useState<ToolAssistantSuggestion | null>(null);

  const hints = useMemo(
    () => ['100x120 under 50KB JPG', 'passport photo 300x300 png', 'webp quality 70 1200x800'],
    []
  );

  function applyPrompt() {
    const suggestion = parsePrompt(prompt);
    setLastSuggestion(suggestion);
    onApply(suggestion);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900">AI Requirement Assistant</h2>
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          <Sparkles className="h-3.5 w-3.5" />
          Prompt to Settings
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-600">Describe what you need and auto-fill tool controls in one click.</p>

      <div className="mt-4 space-y-3">
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          rows={3}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6"
          placeholder="Example: 100x120 under 50KB JPG"
        />
        <div className="flex flex-wrap gap-2">
          {hints.map((hint) => (
            <button
              key={hint}
              type="button"
              onClick={() => setPrompt(hint)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
            >
              {hint}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={applyPrompt}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Wand2 className="h-4 w-4" />
          Apply to Tool
        </button>
      </div>

      {lastSuggestion ? (
        <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs font-medium text-indigo-800">
          Parsed: {lastSuggestion.width ?? '-'}x{lastSuggestion.height ?? '-'} | max {lastSuggestion.maxKb ?? '-'}KB | format {lastSuggestion.format ?? '-'} | quality {lastSuggestion.quality ?? '-'}
          {lastSuggestion.notes ? <p className="mt-1 text-indigo-700">{lastSuggestion.notes}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
