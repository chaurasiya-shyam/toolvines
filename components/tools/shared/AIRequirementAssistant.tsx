import { ChevronDown, Sparkles, Wand2 } from 'lucide-react';
import React from 'react';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { useAiSettings } from '@/hooks/useAiSettings';
import { callOpenAi } from '@/lib/ai-service';

type Props = {
  onApply: (suggestion: ToolAssistantSuggestion) => void;
  title?: string;
  badgeText?: string;
  description?: string;
  placeholder?: string;
  hints?: string[];
  ctaLabel?: string;
};

function parsePrompt(prompt: string): ToolAssistantSuggestion {
  const normalized = prompt.toLowerCase();

  const dimensionMatch = normalized.match(/(\d{2,5})\s*[x×]\s*(\d{2,5})/);
  const maxKbMatch = normalized.match(/(?:under|below|max|less than)\s*(\d{2,5})\s*kb/);
  const qualityMatch = normalized.match(/(?:quality)\s*(\d{1,3})\s*%?/);

  let format: ToolAssistantSuggestion['format'];
  if (/(?:jpg|jpeg)\b/.test(normalized)) format = 'jpeg';
  if (/\bpng\b/.test(normalized)) format = 'png';
  if (/\bwebp\b/.test(normalized)) format = 'webp';

  const suggestion: ToolAssistantSuggestion = {
    width: dimensionMatch ? Number(dimensionMatch[1]) : undefined,
    height: dimensionMatch ? Number(dimensionMatch[2]) : undefined,
    maxKb: maxKbMatch ? Number(maxKbMatch[1]) : undefined,
    quality: qualityMatch ? Math.min(100, Math.max(5, Number(qualityMatch[1]))) : undefined,
    format,
  };

  if (!suggestion.width && !suggestion.height && !suggestion.maxKb && !suggestion.quality && !suggestion.format) {
    suggestion.notes = 'No structured values found. Try: 100x120 under 50KB JPG';
  }

  return suggestion;
}

export function AIRequirementAssistant({
  onApply,
  title = 'AI Requirement Assistant',
  badgeText = 'Prompt to Settings',
  description = 'Describe what you need and auto-fill tool controls in one click.',
  placeholder = 'Example: 100x120 under 50KB JPG',
  hints,
  ctaLabel = 'Apply to Tool',
}: Props) {
  const [prompt, setPrompt] = React.useState('');
  const [lastSuggestion, setLastSuggestion] = React.useState<ToolAssistantSuggestion | null>(null);
  const [expanded, setExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const settings = useAiSettings({ lazy: true });

  React.useEffect(() => {
    if (expanded) {
      settings.triggerServerCheck();
    }
  }, [expanded]);

  const computedHints = React.useMemo(
    () => hints ?? ['100x120 under 50KB JPG', 'passport photo 300x300 png', 'webp quality 70 1200x800'],
    [hints]
  );

  async function applyPrompt() {
    if (!prompt.trim()) return;

    let suggestion: ToolAssistantSuggestion;
    if (settings.hasAiSupport) {
      setLoading(true);
      try {
        const responseText = await callOpenAi({
          apiKey: settings.effectiveApiKey || undefined,
          model: settings.model,
          temperature: 0.1,
          systemPrompt: "You are an AI assistant that parses image processing requirements from user prompts. Extract the following fields as JSON: width (number of pixels or null), height (number of pixels or null), maxKb (file size limit in KB or null), quality (1-100 or null), format (one of: 'jpeg', 'png', 'webp' or null), notes (string or null). Only return a valid JSON object matching this schema. If a field is not specified or cannot be inferred, set it to null.",
          userPrompt: prompt,
          tool: 'requirement-parser',
        });

        let cleanJson = responseText.trim();
        if (cleanJson.startsWith('```')) {
          cleanJson = cleanJson.replace(/^```(json)?/, '').replace(/```$/, '').trim();
        }
        const data = JSON.parse(cleanJson);
        suggestion = {
          width: typeof data.width === 'number' && !isNaN(data.width) ? data.width : undefined,
          height: typeof data.height === 'number' && !isNaN(data.height) ? data.height : undefined,
          maxKb: typeof data.maxKb === 'number' && !isNaN(data.maxKb) ? data.maxKb : undefined,
          quality: typeof data.quality === 'number' && !isNaN(data.quality) ? Math.min(100, Math.max(5, data.quality)) : undefined,
          format: ['jpeg', 'png', 'webp'].includes(data.format) ? data.format : undefined,
          notes: typeof data.notes === 'string' ? data.notes : undefined,
          isFallback: false,
        };
      } catch (err: any) {
        console.error('AI parsing failed, falling back to local parsing:', err);
        setError('AI token is expired or server is offline. Falling back to local parsing. You can continue with manual setup.');
        suggestion = {
          ...parsePrompt(prompt),
          isFallback: true,
        };
      } finally {
        setLoading(false);
      }
    } else {
      suggestion = {
        ...parsePrompt(prompt),
        isFallback: true,
      };
    }

    setLastSuggestion(suggestion);
    onApply(suggestion);
  }

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-start lg:gap-1.5">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="flex min-h-11 items-center gap-2 rounded-xl px-1 py-1 text-left text-lg sm:text-xl lg:text-base font-bold text-slate-900 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          aria-expanded={expanded}
        >
          <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          <span className="line-clamp-2">{title}</span>
        </button>
        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs lg:text-[11px] lg:px-2.5 lg:py-0.5 font-semibold text-indigo-700 self-start sm:self-auto lg:self-start">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          {badgeText}
        </span>
      </div>

      {expanded ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-slate-600">{description}</p>
          <textarea
            value={prompt}
            onChange={(event) => {
              setPrompt(sanitizeUserText(event.target.value, TEXT_LIMITS.maxInputChars));
              setError(null);
            }}
            maxLength={TEXT_LIMITS.maxInputChars}
            rows={3}
            className="tv-textarea"
            placeholder={placeholder}
            disabled={loading}
          />
          {error && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-start gap-2 shadow-xs">
              <span className="font-bold shrink-0">⚠️</span>
              <span>{error}</span>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {computedHints.map((hint) => (
              <button
                key={hint}
                type="button"
                onClick={() => setPrompt(hint)}
                disabled={loading}
                className="min-h-11 rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-50"
              >
                {hint}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={applyPrompt}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:opacity-50"
          >
            {loading ? (
              <div className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            {loading ? 'Analyzing...' : ctaLabel}
          </button>
        </div>
      ) : null}

      {lastSuggestion ? (
        <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs font-medium text-indigo-800">
          Parsed: {lastSuggestion.width ?? '-'}x{lastSuggestion.height ?? '-'} | max {lastSuggestion.maxKb ?? '-'}KB | format {lastSuggestion.format ?? '-'} | quality {lastSuggestion.quality ?? '-'}
          {lastSuggestion.notes ? <p className="mt-1 text-indigo-700">{lastSuggestion.notes}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
