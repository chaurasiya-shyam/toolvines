'use client';

import { Eye, EyeOff, Settings, Sparkles } from 'lucide-react';
import type { useAiSettings } from '@/hooks/useAiSettings';

interface AiSettingsPanelProps {
  settings: ReturnType<typeof useAiSettings>;
}

export default function AiSettingsPanel({ settings }: AiSettingsPanelProps) {
  const {
    apiKey,
    model,
    temperature,
    isServerActive,
    showApiKeyInput,
    setShowApiKeyInput,
    showPassword,
    setShowPassword,
    isMounted,
    saveApiKey,
    saveModel,
    saveTemperature,
    clearApiKey,
  } = settings;

  if (!isMounted) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-55 p-4 animate-pulse">
        <div className="h-5 bg-slate-200 rounded w-1/4"></div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-slate-500" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">API & Model Settings</span>
          {apiKey ? (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              ● OpenAI Active (My Key)
            </span>
          ) : isServerActive ? (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              ● OpenAI Active (Secure Server)
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
              ○ Demo Workflow Mode
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowApiKeyInput(!showApiKeyInput)}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
        >
          {showApiKeyInput ? 'Hide Configuration' : 'Configure Custom Key & Model'}
        </button>
      </div>

      {showApiKeyInput && (
        <div className="mt-3 space-y-4 border-t border-slate-200/60 pt-3">
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Provide your own OpenAI API key to unlock custom models and temperature adjustments. Your credentials are stored strictly in your browser.
          </p>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-3.5 space-y-2 max-w-xl">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 uppercase tracking-wider">
              <span>🛡️</span> Security &amp; Privacy Assurance
            </div>
            <ul className="list-disc pl-4 text-xs text-slate-500 space-y-1">
              <li><strong>Local Storage:</strong> Your API token is saved strictly in your local browser state and is never exposed publicly or sent to our servers.</li>
              <li><strong>Current Requests Only:</strong> Your token is used only to authorize the current request/session and is never displayed in any generated results.</li>
              <li><strong>No Sharing:</strong> Sensitive credentials are never shared with other users, logged in telemetry, or leaked in error states.</li>
              <li><strong>Input Masking:</strong> Sensitive values are masked visually by default.</li>
            </ul>
          </div>

          {/* API Key Row */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">OpenAI API Key</label>
            <div className="flex max-w-xl gap-2 items-center">
              <div className="relative flex-1">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="sk-proj-..."
                  value={apiKey}
                  onChange={(e) => saveApiKey(e.target.value)}
                  className="tv-input bg-white pr-10 font-mono text-xs w-full"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title={showPassword ? 'Hide Key' : 'Show Key'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {apiKey && (
                <button
                  type="button"
                  onClick={clearApiKey}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-all cursor-pointer"
                >
                  Clear Key
                </button>
              )}
            </div>
          </div>

          {/* Custom Settings Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl">
            {/* Model Selector */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Model Selection</label>
              <select
                value={apiKey ? model : ''}
                onChange={(e) => saveModel(e.target.value)}
                disabled={!apiKey}
                className="tv-input bg-white w-full disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-all"
              >
                {!apiKey ? (
                  <option value="">Enter API key to view models</option>
                ) : (
                  <>
                    <optgroup label="Google">
                      <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
                      <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                      <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                      <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                    </optgroup>
                    <optgroup label="OpenAI">
                      <option value="gpt-4o">GPT-4o</option>
                      <option value="gpt-4o-mini">GPT-4o mini</option>
                      <option value="gpt-4-turbo">GPT-4 Turbo</option>
                      <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                      <option value="o1">o1</option>
                      <option value="o3-mini">o3-mini</option>
                    </optgroup>
                    <optgroup label="Anthropic">
                      <option value="claude-opus-4">Claude Opus 4</option>
                      <option value="claude-sonnet-4">Claude Sonnet 4</option>
                      <option value="claude-haiku-3.5">Claude Haiku 3.5</option>
                    </optgroup>
                    <optgroup label="Meta">
                      <option value="llama-3.3-70b">Llama 3.3 70B</option>
                      <option value="llama-3.1-405b">Llama 3.1 405B</option>
                    </optgroup>
                    <optgroup label="Mistral">
                      <option value="mistral-large">Mistral Large</option>
                      <option value="mistral-small">Mistral Small</option>
                      <option value="mixtral-8x7b">Mixtral 8x7B</option>
                    </optgroup>
                    <optgroup label="xAI">
                      <option value="grok-2">Grok-2</option>
                      <option value="grok-3">Grok-3</option>
                    </optgroup>
                    <optgroup label="Cohere">
                      <option value="command-r-plus">Command R+</option>
                      <option value="command-r">Command R</option>
                    </optgroup>
                    <optgroup label="DeepSeek">
                      <option value="deepseek-v3">DeepSeek V3</option>
                      <option value="deepseek-r1">DeepSeek R1</option>
                    </optgroup>
                  </>
                )}
              </select>
            </div>

            {/* Temperature Selector */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Temperature</label>
              <select
                value={temperature}
                onChange={(e) => saveTemperature(parseFloat(e.target.value))}
                disabled={!apiKey}
                className="tv-input bg-white w-full disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-all"
              >
                <option value="0.2">0.2 - Precise & Factual</option>
                <option value="0.7">0.7 - Balanced (Default)</option>
                <option value="1.0">1.0 - Creative & Expressive</option>
              </select>
            </div>
          </div>

          {/* Locked Notice */}
          {!apiKey && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 italic bg-indigo-50/50 rounded-xl px-3 py-2 border border-indigo-100/50 max-w-xl">
              <Sparkles className="h-3 w-3 text-indigo-500 shrink-0" />
              <span>
                Model & temperature customizations require a custom API key. Secure Server uses locked defaults for security.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
