'use client';

import { Eye, EyeOff, Settings, Sparkles } from 'lucide-react';
import type { useAiSettings } from '@/hooks/useAiSettings';

interface AiSettingsPanelProps {
  settings: ReturnType<typeof useAiSettings>;
}

export default function AiSettingsPanel({ settings }: AiSettingsPanelProps) {
  const {
    apiKey,
    isServerActive,
    showApiKeyInput,
    setShowApiKeyInput,
    showPassword,
    setShowPassword,
    isMounted,
    saveApiKey,
    clearApiKey,
  } = settings;

  if (!isMounted) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/3" />
      </div>
    );
  }

  // When server is active and no custom key, show minimal status bar only
  if (isServerActive && !apiKey) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            ● AI Active — Secure Server
          </span>
          <span className="text-[11px] text-emerald-600 font-medium hidden sm:block">
            AI is ready. No setup required.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowApiKeyInput(!showApiKeyInput)}
          className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
        >
          {showApiKeyInput ? 'Hide' : 'Use my own key'}
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">API Settings</span>
          {apiKey ? (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              ● Active (My Key)
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
              ○ Demo Mode
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowApiKeyInput(!showApiKeyInput)}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
        >
          {showApiKeyInput ? 'Hide' : apiKey ? 'Manage Key' : '⚙️ Use my own API key'}
        </button>
      </div>

      {showApiKeyInput && (
        <div className="mt-3 space-y-3 border-t border-slate-200/60 pt-3">
          <p className="text-xs text-slate-500 leading-relaxed">
            Enter your OpenAI API key to use your own AI quota. Stored only in your browser — never sent to our servers.
          </p>

          {/* API Key Input */}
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
                  Clear
                </button>
              )}
            </div>
          </div>

          {!apiKey && (
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 italic bg-slate-50 rounded-lg px-3 py-2 border border-slate-200/50 max-w-xl">
              <Sparkles className="h-3 w-3 text-indigo-400 shrink-0" />
              <span>Leave blank to use our secure server AI automatically.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
