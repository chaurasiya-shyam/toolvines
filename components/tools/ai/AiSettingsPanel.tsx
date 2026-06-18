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
          <p className="text-xs text-slate-500 leading-relaxed">
            Provide your own OpenAI API key to unlock custom models and temperature adjustments. Your credentials are saved locally in your browser.
          </p>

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
                value={model}
                onChange={(e) => saveModel(e.target.value)}
                disabled={!apiKey}
                className="tv-input bg-white w-full disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-all"
              >
                <option value="gpt-4o-mini">gpt-4o-mini (Fast, smart, default)</option>
                <option value="gpt-4o">gpt-4o (High intelligence & capability)</option>
                <option value="gpt-3.5-turbo">gpt-3.5-turbo (Legacy chat model)</option>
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
