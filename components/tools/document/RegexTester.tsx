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
    sample: 'john.doe@example.com, invalid-email@, test@domain.org'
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
  const [testText, setTestText] = useState('My contact email is support@toolvines.com. You can also reach hello@domain.org for info.');
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const applyPreset = (preset: Preset) => {
    setPattern(preset.pattern);
    setFlags(preset.flags);
    setTestText(preset.sample);
    setStatus({ type: 'info', text: `Applied preset: ${preset.name}` });
  };

  // Compile regex and search test text
  const matchResult = useMemo(() => {
    if (!pattern) return { matches: [], highlightedHtml: testText, error: '' };
    
    try {
      // Create RegExp object
      const rx = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g'); // force global flag for list traversal
      const matches: RegExpMatchArray[] = [...testText.matchAll(rx)];

      if (matches.length === 0) {
        return { matches: [], highlightedHtml: testText, error: '' };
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
        highlightedHtml: testText,
        error: err.message || 'Invalid regular expression syntax'
      };
    }
  }, [pattern, flags, testText]);

  const explanation = useMemo(() => buildExplanation(pattern), [pattern]);

  return (
    <div className="space-y-6">
      {/* Preset libraries */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="h-4.5 w-4.5 text-indigo-600 animate-pulse" /> Common Regex Patterns Library
        </h3>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-full border border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:text-indigo-700 transition cursor-pointer"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Input parameters panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Regex Settings
          </h3>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="tv-label" htmlFor="regex-pattern-field">Regular Expression</label>
                <input
                  id="regex-pattern-field"
                  type="text"
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value)}
                  className="tv-input font-mono text-xs"
                  placeholder="e.g. [a-zA-Z]+"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="regex-flags-field">Flags</label>
                <input
                  id="regex-flags-field"
                  type="text"
                  value={flags}
                  onChange={(e) => setFlags(e.target.value)}
                  className="tv-input font-mono text-xs"
                  placeholder="g, i"
                />
              </div>
            </div>

            <div>
              <label className="tv-label" htmlFor="regex-test-text">Test Text</label>
              <textarea
                id="regex-test-text"
                rows={6}
                value={testText}
                onChange={(e) => setTestText(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
                maxLength={TEXT_LIMITS.maxInputChars}
                className="tv-textarea font-mono text-xs"
                placeholder="Paste sample text to test matches..."
              />
            </div>

            {/* Explanation section */}
            {explanation.length > 0 && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2 text-xs">
                <p className="font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
                  <Info className="h-3.5 w-3.5" /> Syntax Explanation
                </p>
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto pr-1">
                  {explanation.map((item, index) => (
                    <div key={index} className="py-1.5 flex gap-3">
                      <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded border border-indigo-100 shrink-0 min-w-8 text-center">{item.symbol}</span>
                      <span className="text-slate-600 leading-normal">{item.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Output Match results panel */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs h-full flex flex-col justify-between min-h-[350px]">
            <div className="space-y-4">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Real-Time Highlight Matches
              </span>

              {matchResult.error ? (
                <StatusBadge type="error">{matchResult.error}</StatusBadge>
              ) : (
                <div className="space-y-4">
                  <div
                    className="bg-white p-4 border border-slate-200 rounded-xl text-xs md:text-sm text-slate-700 leading-relaxed font-mono whitespace-pre-wrap break-words min-h-[140px]"
                    dangerouslySetInnerHTML={{ __html: matchResult.highlightedHtml }}
                  />

                  {/* Summary items */}
                  <div className="bg-white/80 p-3 rounded-lg border border-indigo-100 flex items-center justify-between text-xs text-slate-700">
                    <span>Total Matches: <strong className="text-indigo-700 font-bold">{matchResult.matches.length}</strong></span>
                    {matchResult.matches.length > 0 && (
                      <span className="text-slate-400 font-medium">Auto-scanned successfully</span>
                    )}
                  </div>

                  {/* List of matched segments */}
                  {matchResult.matches.length > 0 && (
                    <div className="bg-white/60 p-3 rounded-lg border border-slate-200/50 max-h-48 overflow-y-auto space-y-1.5">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Match Group Indexes</p>
                      {matchResult.matches.map((m, index) => (
                        <div key={index} className="flex justify-between items-center text-[11px] border-b border-slate-100 pb-1 font-mono">
                          <span className="text-slate-500 font-bold">#{index + 1}: &quot;{m[0]}&quot;</span>
                          <span className="text-slate-400 font-medium">Index {m.index}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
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
