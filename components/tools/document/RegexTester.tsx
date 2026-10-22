'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { Check, Clipboard, Info, Play, Sparkles } from 'lucide-react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';

interface Preset {
  name: string;
  pattern: string;
  flags: string;
  description: string;
  sample: string;
}

const PRESETS: Preset[] = [
  {
    name: 'Email Address',
    pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
    flags: 'g',
    description: 'Validates standard email addresses.',
    sample: 'user@example.com, invalid-email@, test@domain.org'
  },
  {
    name: 'URL (HTTP/HTTPS)',
    pattern: '^https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*)$',
    flags: 'g',
    description: 'Matches standard URLs.',
    sample: 'https://google.com, http://localhost:3000/dashboard, invalid_url'
  },
  {
    name: 'Phone Number (International)',
    pattern: '^\\+?[1-9]\\d{1,14}$',
    flags: 'g',
    description: 'Matches E.164 formatted international telephone numbers.',
    sample: '+12345678901, 0987654321'
  },
  {
    name: 'Date (YYYY-MM-DD)',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
    flags: 'g',
    description: 'Matches ISO dates.',
    sample: '2026-06-18, 18-06-2026, 9999-12-31'
  },
  {
    name: 'IPv4 Address',
    pattern: '^(?:[0-9]{1,3}\\.){3}[0-9]{1,3}$',
    flags: 'g',
    description: 'Matches IPv4 network addresses.',
    sample: '192.168.1.1, 255.255.255.255, 300.400.500.600'
  }
];

// Helper to explain regex components
const buildExplanation = (pattern: string): { symbol: string; meaning: string }[] => {
  if (!pattern) return [];
  const explanation: { symbol: string; meaning: string }[] = [];

  if (pattern.startsWith('^')) {
    explanation.push({ symbol: '^', meaning: 'Start of string or line boundary' });
  }
  if (pattern.endsWith('$')) {
    explanation.push({ symbol: '$', meaning: 'End of string or line boundary' });
  }
  if (pattern.includes('\\d')) {
    explanation.push({ symbol: '\\d', meaning: 'Any digit from 0 to 9' });
  }
  if (pattern.includes('\\w')) {
    explanation.push({ symbol: '\\w', meaning: 'Any word character (letter, number, underscore)' });
  }
  if (pattern.includes('\\s')) {
    explanation.push({ symbol: '\\s', meaning: 'Any whitespace character (space, tab, newline)' });
  }
  if (pattern.includes('+')) {
    explanation.push({ symbol: '+', meaning: 'Quantifier: Matches 1 or more of the preceding token' });
  }
  if (pattern.includes('*')) {
    explanation.push({ symbol: '*', meaning: 'Quantifier: Matches 0 or more of the preceding token' });
  }
  if (pattern.includes('?')) {
    explanation.push({ symbol: '?', meaning: 'Quantifier: Matches 0 or 1 (optional) of the preceding token' });
  }
  if (pattern.includes('.')) {
    explanation.push({ symbol: '.', meaning: 'Wildcard: Matches any character except newline' });
  }
  if (/\[.*?\]/.test(pattern)) {
    explanation.push({ symbol: '[...]', meaning: 'Character set: Matches any single character in the brackets' });
  }
  if (/\(.*?\)/.test(pattern)) {
    explanation.push({ symbol: '(...)', meaning: 'Capturing group: Groups tokens together for backreferences' });
  }
  if (/\{.*?\}/.test(pattern)) {
    explanation.push({ symbol: '{n,m}', meaning: 'Range quantifier: Matches between n and m repetitions of token' });
  }

  if (explanation.length === 0) {
    explanation.push({ symbol: pattern, meaning: 'Literal character sequence match' });
  }

  return explanation;
};

export default function RegexTester() {
  const [pattern, setPattern] = useState('[a-zA-Z]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [flags, setFlags] = useState('g');
  const [testText, setTestText] = useState('My contact email is contact@neelstack.com. You can also reach hello@domain.org for info.');
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const applyPreset = (preset: Preset) => {
    setPattern(preset.pattern);
    setFlags(preset.flags);
    setTestText(preset.sample);
    setStatus({ type: 'info', text: `Applied preset: ${preset.name}` });
  };

  // Compile regex and search test text
  const matchResult = useMemo(() => {
    if (!pattern) return { matches: [], highlightedHtml: escapeHtml(testText), error: '' };
    
    try {
      // Create RegExp object
      const rx = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g'); // force global flag for list traversal
      const matches: RegExpMatchArray[] = [...testText.matchAll(rx)];

      if (matches.length === 0) {
        return { matches: [], highlightedHtml: escapeHtml(testText), error: '' };
      }

      // Build HTML output highlighting matching sections
      let html = '';
      let lastIndex = 0;
      
      matches.forEach((m, idx) => {
        const start = m.index ?? 0;
        const end = start + m[0].length;
        
        // Append raw text leading to match
        html += escapeHtml(testText.substring(lastIndex, start));
        // Append highlighted match tag
        html += `<mark class="bg-indigo-200 text-indigo-950 px-1 py-0.5 rounded font-semibold font-mono" title="Match ${idx + 1}">${escapeHtml(m[0])}</mark>`;
        
        lastIndex = end;
      });
      
      html += escapeHtml(testText.substring(lastIndex));

      return {
        matches,
        highlightedHtml: html,
        error: ''
      };
    } catch (err: any) {
      return {
        matches: [],
        highlightedHtml: escapeHtml(testText),
        error: err.message || 'Invalid regular expression syntax'
      };
    }
  }, [pattern, flags, testText]);

  const explanation = useMemo(() => buildExplanation(pattern), [pattern]);

  return (
    <div className="space-y-6">
      {/* Preset Buttons Bar */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md">
        <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 block">
          Popular Regex Presets &amp; Templates
        </span>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 hover:border-indigo-500 hover:text-indigo-600 transition cursor-pointer"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Input Configuration Panel */}
        <div className="relative overflow-hidden lg:col-span-6 space-y-6 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 shadow-md">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

          <div className="relative z-10 space-y-5">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/80 pb-3">
              Regex Input Pattern
            </h3>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="regex-pattern-field">Regex Pattern</label>
                <input
                  id="regex-pattern-field"
                  type="text"
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. [a-zA-Z]+"
                />
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="regex-flags-field">Flags</label>
                <input
                  id="regex-flags-field"
                  type="text"
                  value={flags}
                  onChange={(e) => setFlags(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  placeholder="g, i"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="regex-test-text">Test Text String</label>
              <textarea
                id="regex-test-text"
                rows={6}
                value={testText}
                onChange={(e) => setTestText(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
                maxLength={TEXT_LIMITS.maxInputChars}
                className="w-full resize-y rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-3.5 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                placeholder="Paste sample text to test matches..."
              />
            </div>

            {/* Explanation section */}
            {explanation.length > 0 && (
              <div className="bg-slate-50/80 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-2 text-xs">
                <p className="font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" /> Syntax Explanation
                </p>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto pr-1">
                  {explanation.map((item, index) => (
                    <div key={index} className="py-1.5 flex gap-3">
                      <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-200/50 dark:border-indigo-800/50 shrink-0 min-w-8 text-center">{item.symbol}</span>
                      <span className="text-slate-600 dark:text-slate-400 leading-normal">{item.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Output Match results panel */}
        <div className="relative overflow-hidden lg:col-span-6 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 shadow-md flex flex-col justify-between">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-purple-500/20 via-cyan-500/20 to-indigo-400/20 blur-3xl" />

          <div className="relative z-10 flex flex-col h-full justify-between space-y-4">
            <div className="space-y-4">
              <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block font-sans">
                Real-Time Highlight Matches
              </span>

              {matchResult.error ? (
                <StatusBadge type="error">{matchResult.error}</StatusBadge>
              ) : (
                <div className="space-y-4">
                  <div
                    className="bg-white/90 dark:bg-slate-950/80 p-4 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs md:text-sm text-slate-800 dark:text-slate-100 leading-relaxed font-mono whitespace-pre-wrap break-words min-h-[140px]"
                    dangerouslySetInnerHTML={{ __html: matchResult.highlightedHtml }}
                  />

                  {/* Summary items */}
                  <div className="bg-white/80 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span>Total Matches: <strong className="text-indigo-600 dark:text-indigo-400 font-extrabold">{matchResult.matches.length}</strong></span>
                    {matchResult.matches.length > 0 && (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">Auto-scanned successfully</span>
                    )}
                  </div>

                  {/* List of matched segments */}
                  {matchResult.matches.length > 0 && (
                    <div className="bg-white/60 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-200/50 dark:border-slate-800/50 max-h-48 overflow-y-auto space-y-1.5">
                      <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide">Match Group Indexes</p>
                      {matchResult.matches.map((m, index) => (
                        <div key={index} className="flex justify-between items-center text-[11px] border-b border-slate-100 dark:border-slate-800 pb-1 font-mono">
                          <span className="text-slate-700 dark:text-slate-300 font-bold">#{index + 1}: &quot;{m[0]}&quot;</span>
                          <span className="text-slate-400 font-medium">Index {m.index}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 dark:border-slate-800/80 pt-4">
              <CopyBtn value={JSON.stringify(matchResult.matches.map(m => m[0]), null, 2)} />
            </div>
          </div>
        </div>
      </div>

      {status ? <StatusBadge type={status.type}>{status.text}</StatusBadge> : null}
    </div>
  );
}

// Simple HTML escaping helper to prevent XSS injection
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
