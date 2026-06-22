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

function toBold(text: string): string {
  return text.split('').map(char => {
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      return String.fromCodePoint(code - 65 + 0x1D400);
    }
    if (code >= 97 && code <= 122) {
      return String.fromCodePoint(code - 97 + 0x1D41A);
    }
    if (code >= 48 && code <= 57) {
      return String.fromCodePoint(code - 48 + 0x1D7CE);
    }
    return char;
  }).join('');
}

function toItalic(text: string): string {
  return text.split('').map(char => {
    const code = char.charCodeAt(0);
    if (code === 104) {
      return String.fromCodePoint(0x210E); // Planck constant h
    }
    if (code >= 65 && code <= 90) {
      return String.fromCodePoint(code - 65 + 0x1D434);
    }
    if (code >= 97 && code <= 122) {
      return String.fromCodePoint(code - 97 + 0x1D44E);
    }
    return char;
  }).join('');
}

function toBoldItalic(text: string): string {
  return text.split('').map(char => {
    const code = char.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      return String.fromCodePoint(code - 65 + 0x1D468);
    }
    if (code >= 97 && code <= 122) {
      return String.fromCodePoint(code - 97 + 0x1D482);
    }
    return char;
  }).join('');
}

function toUnderline(text: string): string {
  return text.split('').map(char => {
    if (char === '\n' || char === '\r') return char;
    return char + '\u0332';
  }).join('');
}

export default function CaseConverter() {
  const [inputText, setInputText] = useState('Hello World! Translate this text into different casing standards.');
  const [caseMode, setCaseMode] = useState<CaseMode>('upper');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);

  const convertedText = useMemo(() => {
    let output = convertCase(inputText, caseMode);
    if (isBold && isItalic) {
      output = toBoldItalic(output);
    } else if (isBold) {
      output = toBold(output);
    } else if (isItalic) {
      output = toItalic(output);
    }
    if (isUnderline) {
      output = toUnderline(output);
    }
    return output;
  }, [inputText, caseMode, isBold, isItalic, isUnderline]);

  const stats = useMemo(() => {
    const trimmed = inputText.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = inputText.length;
    return { words, chars };
  }, [inputText]);

  const modes: { id: CaseMode; label: string; desc: string }[] = [
    { id: 'upper', label: 'UPPERCASE', desc: 'ALL CAPS' },
    { id: 'lower', label: 'lowercase', desc: 'all small' },
    { id: 'title', label: 'Title Case', desc: 'First Letter Capital' },
    { id: 'sentence', label: 'Sentence Case', desc: 'First letter capitalized after period' },
    { id: 'camel', label: 'camelCase', desc: 'wordsJoinedWithLowerFirst' },
    { id: 'pascal', label: 'PascalCase', desc: 'WordsJoinedWithUpperFirst' },
    { id: 'snake', label: 'snake_case', desc: 'words_joined_with_underscores' },
  ];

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
            {/* Styling Toolbar */}
            <div className="mt-3 flex gap-2 items-center">
              <span className="text-xs font-semibold text-slate-500 mr-1.5">Style Text:</span>
              <button
                type="button"
                onClick={() => setIsBold(!isBold)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all outline-none flex items-center gap-1
                  ${isBold
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-650 hover:bg-slate-50'
                  }`}
              >
                <span className="font-extrabold">B</span> Bold
              </button>
              <button
                type="button"
                onClick={() => setIsItalic(!isItalic)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all outline-none flex items-center gap-1
                  ${isItalic
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-650 hover:bg-slate-50'
                  }`}
              >
                <span className="italic font-serif">I</span> Italic
              </button>
              <button
                type="button"
                onClick={() => setIsUnderline(!isUnderline)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all outline-none flex items-center gap-1
                  ${isUnderline
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-650 hover:bg-slate-50'
                  }`}
              >
                <span className="underline decoration-2">U</span> Underline
              </button>
            </div>
          </div>

          <div>
            <label className="tv-label mb-2 block text-slate-700 font-medium">Target Casing Style</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {modes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCaseMode(m.id)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all outline-none min-h-12
                    ${caseMode === m.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs font-bold'
                      : 'border-slate-200 bg-white text-slate-650 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                >
                  <span className="text-xs font-bold leading-tight">{m.label}</span>
                  <span className="text-[9px] text-slate-400 mt-0.5 line-clamp-1">{m.desc}</span>
                </button>
              ))}
            </div>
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
