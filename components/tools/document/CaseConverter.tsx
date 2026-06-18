'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';

type CaseMode = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake';

const convertCase = (text: string, mode: CaseMode): string => {
  if (!text) return '';
  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title':
      return text.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.substring(1).toLowerCase());
    case 'sentence':
      return text.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (m) => m.toUpperCase());
    case 'camel':
      return text
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
        .replace(/^[A-Z]/, (m) => m.toLowerCase());
    case 'pascal':
      return text
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
        .replace(/^[a-z]/, (m) => m.toUpperCase());
    case 'snake':
      return text
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/[^a-z0-9_]/g, '');
    default:
      return text;
  }
};

export default function CaseConverter() {
  const [inputText, setInputText] = useState('Hello World! Translate this text into different casing standards.');
  const [caseMode, setCaseMode] = useState<CaseMode>('upper');

  const convertedText = useMemo(() => {
    return convertCase(inputText, caseMode);
  }, [inputText, caseMode]);

  const stats = useMemo(() => {
    const trimmed = inputText.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = inputText.length;
    return { words, chars };
  }, [inputText]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Input panel */}
      <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Source Text Input
          </h3>
          <span className="text-xs font-semibold text-slate-400">
            {stats.words} words · {stats.chars} chars
          </span>
        </div>

        <div className="space-y-4">
          <div>
            <label className="tv-label" htmlFor="case-input-text">Enter your text</label>
            <textarea
              id="case-input-text"
              rows={8}
              value={inputText}
              onChange={(e) => setInputText(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
              maxLength={TEXT_LIMITS.maxInputChars}
              className="tv-textarea font-mono text-xs"
              placeholder="Type or paste text here..."
            />
          </div>

          <div>
            <label className="tv-label" htmlFor="case-mode-select">Target Casing Style</label>
            <select
              id="case-mode-select"
              value={caseMode}
              onChange={(e) => setCaseMode(e.target.value as CaseMode)}
              className="tv-input"
            >
              <option value="upper">UPPERCASE</option>
              <option value="lower">lowercase</option>
              <option value="title">Title Case</option>
              <option value="sentence">Sentence case</option>
              <option value="camel">camelCase</option>
              <option value="pascal">PascalCase</option>
              <option value="snake">snake_case</option>
            </select>
          </div>
        </div>
      </div>

      {/* Output Panel */}
      <div className="lg:col-span-6">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs h-full flex flex-col justify-between min-h-[300px]">
          <div>
            <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
              Converted Output
            </span>
            <textarea
              id="case-converted-output"
              aria-label="Converted output text"
              readOnly
              rows={9}
              value={convertedText}
              className="tv-input mt-3 font-mono text-xs bg-white/70 border-indigo-150 focus:border-indigo-150 cursor-default"
            />
          </div>

          <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
            <CopyBtn value={convertedText} />
          </div>
        </div>
      </div>
    </div>
  );
}
