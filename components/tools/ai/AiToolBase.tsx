'use client';

import { useState } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { useAiSettings } from '@/hooks/useAiSettings';
import AiSettingsPanel from '@/components/tools/ai/AiSettingsPanel';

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
  transform: (
    input: string,
    tone: Tone,
    apiKey: string,
    options?: { model?: string; temperature?: number; hasAiSupport?: boolean }
  ) => string | Promise<string>;
}) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [tone, setTone] = useState<Tone>('concise');
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const settings = useAiSettings();

  async function run() {
    if (!input.trim()) {
      setError('Please enter the text you\'d like to process — paste or type some content in the input field above.');
      return;
    }

    if (input.length >= TEXT_LIMITS.maxInputChars) {
      setError(`Input is too large. Keep it below ${TEXT_LIMITS.maxInputChars.toLocaleString()} characters.`);
      return;
    }

    setError('');
    setIsGenerating(true);
    try {
      const result = await transform(input, tone, settings.effectiveApiKey, {
        model: settings.model,
        temperature: settings.temperature,
        hasAiSupport: settings.hasAiSupport,
      });
      setOutput(result);
    } catch (err: any) {
      try {
        const fallbackResult = await transform(input, tone, '', {
          model: settings.model,
          temperature: settings.temperature,
          hasAiSupport: false,
        });
        setOutput(fallbackResult);
        setError(`AI generation failed (${err?.message || 'network connection'}). Displaying local static template fallback.`);
      } catch (fallbackErr) {
        setError(err?.message || 'AI generation failed. Please check your API key or network connection.');
      }
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* API Settings Panel */}
      <AiSettingsPanel settings={settings} />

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
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              {input.length.toLocaleString()} / {TEXT_LIMITS.maxInputChars.toLocaleString()} chars
            </span>
            {input.length > 0 && (
              <button
                type="button"
                onClick={() => { setInput(''); setOutput(''); setError(''); }}
                className="rounded-lg px-2 py-0.5 text-[11px] font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-300"
              >
                Clear
              </button>
            )}
          </div>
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
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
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
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
            {isGenerating ? (
              <div className="flex h-[240px] flex-col items-center justify-center space-y-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-slate-500">Contacting OpenAI API...</p>
              </div>
            ) : output ? (
              <div className="relative mt-3 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-sans">
                    Output Template
                  </span>
                  <CopyBtn value={output} />
                </div>
                <pre className="max-h-[500px] overflow-auto p-4 font-mono text-xs md:text-sm text-slate-800 whitespace-pre-wrap break-words bg-slate-50/50">
                  <code>{output}</code>
                </pre>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-400 mt-3 animate-pulse">
                Generated output appears here.
              </div>
            )}
          </div>
        </div>
      </div>
      {output && !isGenerating ? (
        <StatusBadge type={settings.hasAiSupport ? 'success' : 'info'}>
          {settings.hasAiSupport
            ? `Real AI response generated via ${settings.apiKey ? 'your client-side API Key' : 'secure server-side API Key'}.`
            : 'AI-style output generated locally for demo workflow.'}
        </StatusBadge>
      ) : null}
    </div>
  );
}
