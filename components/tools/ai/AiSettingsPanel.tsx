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
    serverStatus,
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

  const quotaLimit = serverStatus?.quota?.limit ?? 20;
  const quotaRemaining = serverStatus?.quota?.remaining ?? quotaLimit;
  const quotaPct = Math.max(0, Math.min(100, Math.round((quotaRemaining / Math.max(1, quotaLimit)) * 100)));
  const isUserQuotaFull = Boolean(serverStatus?.quota && quotaRemaining <= 0);
  const isCommunityCapacityReached = Boolean(serverStatus?.budgetShieldActive || isUserQuotaFull);

  const providerTitle =
    serverStatus?.budgetShieldActive
      ? 'Free Cloud Pool Full Today'
      : isUserQuotaFull
        ? 'Daily Cloud Credits Used'
        : serverStatus?.primaryProvider === 'bedrock'
          ? `AWS Bedrock Active${serverStatus.region ? ` (${serverStatus.region})` : ''}`
          : serverStatus?.primaryProvider === 'gemini'
            ? 'Cloud AI Active (Gemini)'
            : serverStatus?.primaryProvider === 'groq'
              ? 'Cloud AI Active (Groq)'
              : 'AI Active — Secure Server';

  const quotaText =
    serverStatus?.budgetShieldActive
      ? 'Huge response today! Free cloud AI resets at 00:00 UTC — come back tomorrow, use offline mode, or add your key'
      : isUserQuotaFull
        ? 'Free daily cloud credits complete (resets 00:00 UTC) — come back tomorrow or enter your own OpenAI key'
        : serverStatus?.quota
          ? `${quotaRemaining}/${quotaLimit} credits left today (cached = free)`
          : 'Ready — no setup required';

  if (isServerActive && !apiKey && !showApiKeyInput) {
    return (
      <div
        className={`rounded-2xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 no-print ${
          isCommunityCapacityReached
            ? 'border-amber-200 bg-amber-50/70'
            : 'border-emerald-100 bg-emerald-50/50'
        }`}
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
              isCommunityCapacityReached
                ? 'bg-amber-100 text-amber-800 ring-amber-600/20'
                : 'bg-emerald-100 text-emerald-700 ring-emerald-600/20'
            }`}
          >
            ● {providerTitle}
          </span>
          <span
            className={`text-[11px] font-medium hidden sm:block ${
              isCommunityCapacityReached ? 'text-amber-800' : 'text-emerald-700'
            }`}
          >
            {quotaText}
          </span>
          {serverStatus?.quota && (
            <div
              className="hidden md:flex items-center gap-1.5"
              title={`${quotaRemaining} of ${quotaLimit} daily cloud credits remaining. Cached prompts use 0 credits.`}
            >
              <div className="h-1.5 w-16 rounded-full bg-emerald-200/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    quotaPct <= 20 ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowApiKeyInput(true)}
          className="text-[11px] font-semibold text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
        >
          Use my own key
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-all no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">AI Runtime</span>
          {apiKey ? (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              ● Custom Key Active
            </span>
          ) : isServerActive ? (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                isCommunityCapacityReached
                  ? 'bg-amber-50 text-amber-800 ring-amber-600/20'
                  : 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
              }`}
            >
              ● {providerTitle}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
              ○ Offline Deterministic Engine
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowApiKeyInput(!showApiKeyInput)}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
        >
          {showApiKeyInput ? 'Hide' : apiKey ? 'Manage Key' : 'Use my own OpenAI key'}
        </button>
      </div>

      {showApiKeyInput && (
        <div className="mt-3 space-y-3 border-t border-slate-200/60 pt-3">
          <p className="text-xs text-slate-500 leading-relaxed">
            Optional: enter a personal OpenAI API key to run unlimited prompts directly from your browser without server quota limits. Stored locally in your browser only.
          </p>

          <div className="space-y-1">
            <label
              htmlFor="byok-openai-key"
              className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block"
            >
              Personal OpenAI API Key (Optional)
            </label>
            <div className="flex max-w-xl gap-2 items-center">
              <div className="relative flex-1">
                <input
                  id="byok-openai-key"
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
                  aria-label={showPassword ? 'Hide API key' : 'Show API key'}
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
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 italic bg-white rounded-lg px-3 py-2 border border-slate-200/70 max-w-xl">
              <Sparkles className="h-3 w-3 text-indigo-500 shrink-0" />
              <span>
                {serverStatus?.budgetShieldActive
                  ? quotaText
                  : `Leave blank to use ToolVines Amazon Bedrock cloud AI (${quotaText}).`}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
