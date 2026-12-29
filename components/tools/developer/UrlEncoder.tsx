'use client';

import { useMemo, useCallback } from 'react';
import { useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { Download, X, AlertCircle, Info } from 'lucide-react';

type EncoderMode = 'auto' | 'encode' | 'decode';

const PLACEHOLDERS: Record<EncoderMode, string> = {
  encode:
    'Paste plain text or URL to encode (e.g., Hello World! → Hello%20World%21  or  https://example.com/path?name=Firstname%20Lastname)',
  decode:
    'Paste a URL-encoded string to decode (e.g., Hello%20World%21 → Hello World!  or  https%3A%2F%2Fexample.com)',
  auto: 'Paste any text or encoded URL — auto-detects whether to encode or decode for you',
};

const MODE_LABELS: Record<EncoderMode, string> = {
  auto: 'Auto',
  encode: 'Encode',
  decode: 'Decode',
};

export default function UrlEncoder() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<EncoderMode>('auto');

  const result = useMemo(() => {
    if (!input.trim())
      return { output: '', error: null, autoDetected: null as 'encoded' | 'decoded' | null };

    if (mode === 'encode') {
      return { output: encodeURIComponent(input), error: null, autoDetected: null };
    }

    if (mode === 'decode') {
      try {
        return { output: decodeURIComponent(input), error: null, autoDetected: null };
      } catch {
        return {
          output: '',
          error:
            'Invalid encoded string — contains malformed percent-escape sequences (e.g. a lone % not followed by two hex digits). Switch to Encode mode if you meant to encode this text.',
          autoDetected: null,
        };
      }
    }

    // Auto mode — try decode first, fall back to encode
    try {
      const decoded = decodeURIComponent(input);
      if (decoded !== input) {
        return { output: decoded, error: null, autoDetected: 'encoded' as const };
      }
    } catch {
      // malformed encoded string — fall through to encode
    }
    return { output: encodeURIComponent(input), error: null, autoDetected: 'decoded' as const };
  }, [input, mode]);

  const { output, error, autoDetected } = result;

  const handleDownload = useCallback(() => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `url-${mode === 'decode' ? 'decoded' : 'encoded'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [output, mode]);

  const charCount = output.length;
  const byteSize = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(output).byteLength : charCount;

  return (
    <div className="space-y-5">
      {/* Mode selector */}
      <div className="flex flex-wrap gap-2 items-center">
        {(['auto', 'encode', 'decode'] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            className={`min-h-10 rounded-xl border px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              mode === value
                ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-400'
            }`}
          >
            {MODE_LABELS[value]}
          </button>
        ))}

        {input && (
          <button
            type="button"
            onClick={() => setInput('')}
            className="ml-auto flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-500 border border-slate-200 rounded-xl px-3 py-1.5 hover:border-red-200 transition-all bg-white cursor-pointer dark:text-slate-400 dark:border-slate-800 dark:bg-slate-900"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Error badge */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 font-medium leading-relaxed dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
          {error}
        </div>
      )}

      {/* Auto-detected badge */}
      {autoDetected && mode === 'auto' && (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-2 text-xs text-indigo-700 font-semibold dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300">
          <Info className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
          Auto-detected: Input was{' '}
          <span className="font-bold mx-0.5">{autoDetected}</span> —{' '}
          {autoDetected === 'encoded' ? 'decoded' : 'encoded'} for you
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Input Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <label htmlFor="url-encoder-input" className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
            Input
          </label>
          <textarea
            id="url-encoder-input"
            value={input}
            onChange={(e) =>
              setInput(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))
            }
            maxLength={TEXT_LIMITS.maxInputChars}
            rows={10}
            className="tv-textarea font-mono"
            placeholder={PLACEHOLDERS[mode]}
          />
          <p className="mt-1.5 text-[10px] text-slate-400 text-right">
            {input.length.toLocaleString('en-US')} / {TEXT_LIMITS.maxInputChars.toLocaleString('en-US')} chars
          </p>
        </div>

        {/* Output Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col dark:border-slate-800 dark:bg-slate-900">
          <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">Output</p>

          {output ? (
            <>
              <div className="relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex-1 dark:border-slate-800 dark:bg-slate-950/40">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-slate-950/40">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Output URL / Text
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="flex items-center gap-1 py-1 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold shadow-xs transition cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </button>
                    <CopyBtn value={output} />
                  </div>
                </div>
                <pre className="max-h-[320px] overflow-auto p-4 font-mono text-xs text-slate-800 whitespace-pre-wrap break-all leading-relaxed dark:text-slate-200">
                  <code>{output}</code>
                </pre>
              </div>

              {/* Stats */}
              <div className="mt-2 flex gap-4 text-[10px] text-slate-400 font-mono">
                <span>{charCount.toLocaleString('en-US')} chars</span>
                <span>{byteSize.toLocaleString('en-US')} bytes</span>
              </div>
            </>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-400 flex-1 flex items-center justify-center min-h-[250px] dark:bg-slate-950/40 dark:border-slate-800">
              {error ? 'Fix the error above to see output.' : 'Output appears here.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
