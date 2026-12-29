import { ChevronDown, Sparkles, Wand2 } from 'lucide-react';
import React from 'react';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import { callAi } from '@/lib/ai-service';
import { extractJsonFromAiResponse } from '@/lib/ai/json-extractor';

type Props = {
  toolId: string;
  toolFamily: string;
  onApply: (suggestion: ToolAssistantSuggestion) => void;
  title?: string;
  badgeText?: string;
  description?: string;
  placeholder?: string;
  hints?: string[];
  ctaLabel?: string;
};

function readSuggestion(data: any): ToolAssistantSuggestion {
    return {
      width: typeof data.width === 'number' && !isNaN(data.width) ? data.width : undefined,
      height: typeof data.height === 'number' && !isNaN(data.height) ? data.height : undefined,
      maxKb: typeof data.maxKb === 'number' && !isNaN(data.maxKb) ? data.maxKb : undefined,
      quality: typeof data.quality === 'number' && !isNaN(data.quality) ? Math.min(100, Math.max(5, data.quality)) : undefined,
      format: ['jpeg', 'png', 'webp', 'mp4', 'webm', 'gif', 'mov', 'mkv', 'mp3', 'wav', 'm4a', 'ogg'].includes(data.format) ? data.format as any : undefined,
      universalFormat: ['jpeg', 'png', 'webp', 'avif', 'bmp', 'tiff'].includes(data.universalFormat) ? data.universalFormat as any : undefined,
      notes: typeof data.notes === 'string' ? data.notes : undefined,
      
      // PDF & general properties
      compressLevel: ['low', 'medium', 'high', 'custom'].includes(data.compressLevel) ? data.compressLevel as any : undefined,
      pageRange: typeof data.pageRange === 'string' || typeof data.pageRange === 'number' ? String(data.pageRange) : undefined,
      rotation: typeof data.rotation === 'number' && !isNaN(data.rotation) ? data.rotation : undefined,
      password: typeof data.password === 'string' || typeof data.password === 'number' ? String(data.password) : undefined,
      watermarkText: typeof data.watermarkText === 'string' || typeof data.watermarkText === 'number' ? String(data.watermarkText) : undefined,
      watermarkColor: typeof data.watermarkColor === 'string' ? data.watermarkColor : undefined,
      watermarkSize: typeof data.watermarkSize === 'number' && !isNaN(data.watermarkSize) ? data.watermarkSize : undefined,
      watermarkOpacity: typeof data.watermarkOpacity === 'number' && !isNaN(data.watermarkOpacity) ? data.watermarkOpacity : undefined,
      watermarkPosition: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'center'].includes(data.watermarkPosition) ? data.watermarkPosition as any : undefined,
      pageNumberFormat: typeof data.pageNumberFormat === 'string' ? data.pageNumberFormat : undefined,
      signatureText: typeof data.signatureText === 'string' || typeof data.signatureText === 'number' ? String(data.signatureText) : undefined,
      ocrLanguage: typeof data.ocrLanguage === 'string' ? data.ocrLanguage : undefined,

      // Image editing specifics
      aspectRatio: typeof data.aspectRatio === 'string' ? data.aspectRatio : undefined,

      // Metadata/Palette search queries
      searchQuery: typeof data.searchQuery === 'string' || typeof data.searchQuery === 'number' ? String(data.searchQuery) : undefined,
      colorCount: typeof data.colorCount === 'number' && !isNaN(data.colorCount) ? data.colorCount : undefined,
    };
}

function parsePrompt(prompt: string, toolId: string): ToolAssistantSuggestion {
  const normalized = prompt.toLowerCase();

  const dimensionMatch = normalized.match(/(\d{2,5})\s*[x×]\s*(\d{2,5})/);
  const maxKbMatch = normalized.match(/(?:under|below|max|less than|size)\s*(\d{2,5})\s*kb/);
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

  // Watermark text local parsing logic
  if (toolId.includes('watermark')) {
    const textMatch = prompt.match(/(?:text|stamp|watermark|word|saying|label)\s+["']?([^"'\n\r]+)["']?/i);
    if (textMatch) suggestion.watermarkText = textMatch[1].trim();
    
    // Opacity
    const opacityMatch = normalized.match(/(?:opacity|alpha)\s*(\d{1,3})\s*%?/);
    if (opacityMatch) suggestion.watermarkOpacity = Math.min(100, Math.max(5, Number(opacityMatch[1])));
    
    // Color matching
    if (normalized.includes('red')) suggestion.watermarkColor = '#EF4444';
    else if (normalized.includes('blue')) suggestion.watermarkColor = '#3B82F6';
    else if (normalized.includes('green')) suggestion.watermarkColor = '#10B981';
    else if (normalized.includes('white')) suggestion.watermarkColor = '#FFFFFF';
    else if (normalized.includes('black')) suggestion.watermarkColor = '#000000';
    
    // Position matching
    if (normalized.includes('top left')) suggestion.watermarkPosition = 'topLeft';
    else if (normalized.includes('top right')) suggestion.watermarkPosition = 'topRight';
    else if (normalized.includes('bottom left')) suggestion.watermarkPosition = 'bottomLeft';
    else if (normalized.includes('bottom right')) suggestion.watermarkPosition = 'bottomRight';
    else if (normalized.includes('center') || normalized.includes('middle')) suggestion.watermarkPosition = 'center';
  }

  // Page ranges logic (Splitter / Remover)
  if (toolId.includes('split') || toolId.includes('remover') || toolId.includes('extractor') || toolId.includes('numbering')) {
    const rangeMatch = normalized.match(/(?:page|pages|range)\s*([0-9\s,-]+)/);
    if (rangeMatch) {
      suggestion.pageRange = rangeMatch[1].trim();
    }
  }

  // Password matching (Unlocker / Protector)
  if (toolId.includes('unlock') || toolId.includes('protect') || toolId.includes('password')) {
    const passMatch = prompt.match(/(?:password|pass|key|code)\s+["']?([^"'\s]+)["']?/i);
    if (passMatch) {
      suggestion.password = passMatch[1];
    }
  }

  // Rotation matching (Rotator)
  if (toolId.includes('rotat')) {
    if (normalized.includes('90')) suggestion.rotation = 90;
    else if (normalized.includes('180')) suggestion.rotation = 180;
    else if (normalized.includes('270')) suggestion.rotation = 270;
  }

  // EXIF / Metadata search queries focus
  if (toolId.includes('exif') || toolId.includes('metadata')) {
    const focusMatch = prompt.match(/(?:extract|check|find|show|focus on|metadata for)\s+([A-Za-z0-9\s,&]+)/i);
    if (focusMatch) {
      suggestion.searchQuery = focusMatch[1].trim();
      suggestion.notes = `focus:${focusMatch[1].trim().toLowerCase()}`;
    }
  }

  // Color palette extractor count matching
  if (toolId.includes('palette')) {
    const countMatch = normalized.match(/(\d+)\s*(?:colors|palette)/);
    if (countMatch) {
      suggestion.colorCount = Math.min(10, Math.max(2, Number(countMatch[1])));
    }
  }

  // Aspect ratio (Cropper)
  if (toolId.includes('cropper')) {
    const ratioMatch = normalized.match(/(\d+)\s*[:/]\s*(\d+)/);
    if (ratioMatch) {
      suggestion.aspectRatio = `${ratioMatch[1]}:${ratioMatch[2]}`;
    }
  }

  if (!suggestion.width && !suggestion.height && !suggestion.maxKb && !suggestion.quality && !suggestion.format &&
      !suggestion.watermarkText && !suggestion.pageRange && !suggestion.password && !suggestion.rotation && !suggestion.searchQuery && !suggestion.colorCount && !suggestion.aspectRatio) {
    suggestion.notes = 'No structured values found. Try custom values matching the settings.';
  }

  return suggestion;
}

export function AIRequirementAssistant({
  toolId,
  toolFamily,
  onApply,
  title = 'AI Requirement Assistant',
  badgeText = 'Uses AI',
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

  const computedHints = React.useMemo(
    () => hints ?? ['100x120 under 50KB JPG', 'passport photo 300x300 png', 'webp quality 70 1200x800'],
    [hints]
  );

  async function applyPrompt() {
    if (!prompt.trim()) return;

    let suggestion: ToolAssistantSuggestion;
    setLoading(true);
    try {
      const result = await callAi({
        tool: 'requirement-parser',
        prompt,
        options: { toolIdContext: toolId, toolFamilyContext: toolFamily },
        mode: 'json',
      });
      suggestion = readSuggestion(result.structuredData ?? extractJsonFromAiResponse(result.text));
    } catch {
      setError('The AI is not available right now, so these settings were read directly from your words. Please check them.');
      suggestion = { ...parsePrompt(prompt, toolId), isFallback: true };
    } finally {
      setLoading(false);
    }

    setLastSuggestion(suggestion);
    onApply(suggestion);
  }

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-start lg:gap-1.5">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="flex min-h-11 items-center gap-2 rounded-xl px-1 py-1 text-left text-lg sm:text-xl lg:text-base font-bold text-slate-900 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 dark:text-slate-100 dark:hover:text-indigo-300"
          aria-expanded={expanded}
        >
          <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          <span className="line-clamp-2">{title}</span>
        </button>
        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs lg:text-[11px] lg:px-2.5 lg:py-0.5 font-semibold text-indigo-700 self-start sm:self-auto lg:self-start dark:bg-indigo-950/40 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          {badgeText}
        </span>
      </div>

      {expanded ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>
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
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-start gap-2 shadow-xs dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200">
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
                className="min-h-11 rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:text-indigo-300"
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
            {loading ? 'Working on it…' : ctaLabel}
          </button>
        </div>
      ) : null}

      {lastSuggestion ? (
        <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs font-medium text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300">
          Parsed: {lastSuggestion.width ?? '-'}x{lastSuggestion.height ?? '-'} | max {lastSuggestion.maxKb ?? '-'}KB | format {lastSuggestion.format ?? '-'} | quality {lastSuggestion.quality ?? '-'}
          {lastSuggestion.notes ? <p className="mt-1 text-indigo-700 dark:text-indigo-300">{lastSuggestion.notes}</p> : null}
        </div>
      ) : null}
    </section>
  );
}
