'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { Download } from 'lucide-react';

type CaseMode = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'hindi';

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
  return [...text].map(char => {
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
  return [...text].map(char => {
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
  return [...text].map(char => {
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
  return [...text].map(char => {
    if (char === '\n' || char === '\r') return char;
    return char + '\u0332';
  }).join('');
}

import { useEffect } from 'react';

export default function CaseConverter() {
  const [inputText, setInputText] = useState('');
  const [caseMode, setCaseMode] = useState<CaseMode>('upper');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [convertedText, setConvertedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  const handleDownload = () => {
    if (!convertedText) return;
    const blob = new Blob([convertedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'converted-text.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    let active = true;

    const runConversion = async () => {
      if (!inputText) {
        setConvertedText('');
        return;
      }

      if (caseMode === 'hindi') {
        setIsTranslating(true);
        try {
          const { callOpenAi } = await import('@/lib/ai-service');
          const prompt = `Translate the following text to Hindi. If it contains names or phonetic sounds, transliterate them appropriately (e.g., "Rajesh" becomes "राजेश"). Make it sound natural.
CRITICAL: Return ONLY the translated/transliterated Hindi text. No notes, no explanation, no English quotes.
Text: "${inputText}"`;
          const translation = await callOpenAi({
            systemPrompt: 'You are a professional Hindi translator and transliterator. Respond with the translated text only.',
            userPrompt: prompt,
            tool: 'case-converter'
          });
          if (active) {
            let output = translation || '';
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
            setConvertedText(output);
          }
        } catch (err) {
          // Fallback to Google Transliteration if AI fails / is unconfigured
          try {
            const response = await fetch(
              `https://inputtools.google.com/request?text=${encodeURIComponent(inputText)}&itc=hi-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`
            );
            if (response.ok) {
              const data = await response.json();
              if (data[0] === 'SUCCESS') {
                const words = data[1].map((item: any) => item[1][0]);
                let output = words.join(' ');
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
                if (active) {
                  setConvertedText(output);
                }
                return;
              }
            }
          } catch {}
          if (active) {
            setConvertedText('Translation failed. Please check your API keys or network connection.');
          }
        } finally {
          if (active) {
            setIsTranslating(false);
          }
        }
      } else {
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
        setConvertedText(output);
      }
    };

    runConversion();

    return () => {
      active = false;
    };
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
    { id: 'hindi', label: 'Hindi / हिंदी', desc: 'Translate & transliterate text to Hindi' },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Input panel */}
      <div className="relative overflow-hidden lg:col-span-6 space-y-5 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 shadow-md">
        {/* Top-Right Soft Radial Ambient Light Spotlight */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

        <div className="relative z-10 space-y-5">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Source Text Input
            </h3>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {stats.words} words · {stats.chars} chars
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300" htmlFor="case-input-text">
                  Enter your text
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInputText('Hello World! Translate this text into different casing standards.')}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    💡 Use Example
                  </button>
                  {inputText && (
                    <button
                      type="button"
                      onClick={() => setInputText('')}
                      className="text-[11px] font-semibold text-slate-400 hover:text-rose-500"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <textarea
                id="case-input-text"
                rows={7}
                value={inputText}
                onChange={(e) => setInputText(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
                maxLength={TEXT_LIMITS.maxInputChars}
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-3.5 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all"
                placeholder="Type or paste text here..."
              />
              {/* Styling Toolbar */}
              <div className="mt-3 flex gap-2 items-center flex-wrap">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1">Style Text:</span>
                <button
                  type="button"
                  onClick={() => setIsBold(!isBold)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1
                    ${isBold
                      ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                >
                  <span className="font-extrabold">B</span> Bold
                </button>
                <button
                  type="button"
                  onClick={() => setIsItalic(!isItalic)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1
                    ${isItalic
                      ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                >
                  <span className="italic font-serif">I</span> Italic
                </button>
                <button
                  type="button"
                  onClick={() => setIsUnderline(!isUnderline)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1
                    ${isUnderline
                      ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                >
                  <span className="underline decoration-2">U</span> Underline
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 block">Target Casing Style</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {modes.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCaseMode(m.id)}
                    className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border text-center transition-all cursor-pointer min-h-12
                      ${caseMode === m.id
                        ? 'border-transparent bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md font-extrabold scale-[1.02]'
                        : 'border-slate-200/90 dark:border-slate-800/80 bg-white/70 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                      }`}
                  >
                    <span className="text-xs font-extrabold leading-tight">{m.label}</span>
                    <span className={`text-[9px] mt-0.5 line-clamp-1 ${caseMode === m.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>{m.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Output Panel */}
      <div className="relative overflow-hidden lg:col-span-6 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 shadow-md flex flex-col justify-between">
        {/* Top-Right Soft Radial Ambient Light Spotlight */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-purple-500/20 via-cyan-500/20 to-indigo-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col h-full justify-between space-y-4">
          <div>
            <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block">
              Converted Output
            </span>
            <textarea
              id="case-converted-output"
              aria-label="Converted output text"
              readOnly
              rows={11}
              value={isTranslating ? 'Translating / Converting to Hindi...' : convertedText}
              className="w-full mt-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-950/60 p-3.5 font-mono text-xs text-slate-900 dark:text-slate-100 cursor-default focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={handleDownload}
              className="py-2 px-4 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-extrabold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              Download .txt
            </button>
            <CopyBtn value={convertedText} />
          </div>
        </div>
      </div>
    </div>
  );
}
