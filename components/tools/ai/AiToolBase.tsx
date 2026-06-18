'use client';

import { useState, useEffect } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { checkServerAiStatus } from '@/lib/ai-service';

type Tone = 'concise' | 'professional' | 'friendly';

export default function AiToolBase({
  placeholder,
  buttonLabel,
  showToneSelector,
  transform,
}: {
  placeholder: string;
  buttonLabel: string;
  showToneSelector?: boolean;
  transform: (input: string, tone: Tone, apiKey: string) => string | Promise<string>;
}) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [tone, setTone] = useState<Tone>('concise');
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // OpenAI API Key settings — read localStorage once via lazy initializer (SSR-safe)
  const [apiKey, setApiKey] = useState(() =>
    typeof window !== 'undefined' ? (localStorage.getItem('toolvines_openai_api_key') ?? '') : ''
  );
  const [isServerActive, setIsServerActive] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  // Only the async server-status probe goes in an effect (setState in .then() is allowed)
  useEffect(() => {
    checkServerAiStatus().then((active) => {
      setIsServerActive(active);
    });
  }, []);

  const effectiveApiKey = apiKey || process.env.NEXT_PUBLIC_OPENAI_API_KEY || '';
  const hasAiSupport = Boolean(effectiveApiKey || isServerActive);

  const saveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('toolvines_openai_api_key', key);
  };

  async function run() {
    if (!input.trim()) {
      setError('Enter some text before generating output.');
      return;
    }

    if (input.length >= TEXT_LIMITS.maxInputChars) {
      setError(`Input is too large. Keep it below ${TEXT_LIMITS.maxInputChars.toLocaleString()} characters.`);
      return;
    }

    setError('');
    setIsGenerating(true);
    try {
      const result = await transform(input, tone, effectiveApiKey);
      setOutput(result);
    } catch (err: any) {
      setError(err?.message || 'AI generation failed. Please check your API key or network connection.');
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* API Key Panel */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">API Settings</span>
            {apiKey ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                ● OpenAI Active (My Key)
              </span>
            ) : isServerActive ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                ● OpenAI Active (Secure Server)
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                ○ Demo Workflow Mode
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowApiKeyInput(!showApiKeyInput)}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            {showApiKeyInput ? 'Hide Settings' : 'Configure Custom Key'}
          </button>
        </div>

        {showApiKeyInput && (
          <div className="mt-3 space-y-2 border-t border-slate-200/60 pt-3">
            <p className="text-xs text-slate-500">
              Provide your own OpenAI API key if you want to override the server defaults. Your key is stored securely in your browser.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="sk-proj-..."
                value={apiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                className="tv-input max-w-md bg-white"
              />
              {apiKey && (
                <button
                  type="button"
                  onClick={() => saveApiKey('')}
                  className="rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-rose-600 hover:bg-slate-50"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <label className="mb-2 block text-sm font-semibold text-slate-700">Input text</label>
          <textarea
            value={input}
            onChange={(event) => {
              setInput(sanitizeUserText(event.target.value, TEXT_LIMITS.maxInputChars));
              if (error) {
                setError('');
              }
            }}
            maxLength={TEXT_LIMITS.maxInputChars}
            rows={10}
            className="tv-textarea"
            placeholder={placeholder}
            disabled={isGenerating}
          />
          {showToneSelector ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Output tone</label>
              {(['concise', 'professional', 'friendly'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTone(option)}
                  disabled={isGenerating}
                  className={`min-h-11 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${
                    tone === option
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-55'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          ) : null}
          <div className="mt-4">
            <ActionBtn onClick={run} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : buttonLabel}
            </ActionBtn>
          </div>
          {error ? (
            <div className="mt-4">
              <StatusBadge type="error">{error}</StatusBadge>
            </div>
          ) : null}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
          {isGenerating ? (
            <div className="flex h-[240px] flex-col items-center justify-center space-y-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500">Contacting OpenAI API...</p>
            </div>
          ) : (
            <textarea
              value={output}
              readOnly
              rows={10}
              className="tv-textarea bg-slate-50"
              placeholder="Generated output appears here"
            />
          )}
          {output && !isGenerating ? (
            <div className="mt-3">
              <CopyBtn value={output} />
            </div>
          ) : null}
        </div>
      </div>
      {output && !isGenerating ? (
        <StatusBadge type={hasAiSupport ? 'success' : 'info'}>
          {hasAiSupport
            ? `Real AI response generated via ${apiKey ? 'your client-side API Key' : 'secure server-side API Key'}.`
            : 'AI-style output generated locally for demo workflow.'}
        </StatusBadge>
      ) : null}
    </div>
  );
}
