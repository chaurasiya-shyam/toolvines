import { analytics } from './analytics';

type ToolEventType =
  | 'tool_viewed'
  | 'tool_started'
  | 'tool_completed'
  | 'tool_failed'
  | 'tool_recommendation_clicked'
  | 'tool_open'
  | 'upload'
  | 'download'
  | 'copy'
  | 'error'
  | 'success'
  | 'processing_time'
  | 'conversion_time';

type ToolEventPayload = {
  toolId: string;
  categoryId?: string;
  family?: string;
  source?: string;
  status?: 'success' | 'error';
  recommendationSection?: string;
  recommendedToolId?: string;
  recommendationRank?: number;
  fileSize?: number;
  textLength?: number;
  processingTimeMs?: number;
  conversionTimeMs?: number;
  platform?: string;
};

interface LocalAnalyticsEvent {
  event: string;
  toolId: string;
  timestamp: number;
  processingTimeMs?: number;
  [key: string]: any;
}

// Only known, non-content measurements leave this module. Discard the old
// unfiltered local history rather than preserving document names/error text.
const LOCAL_KEY = 'tv_analytics_events_v2';
const LEGACY_KEY = 'tv_analytics_events';
const eventNames = new Set<string>([
  'tool_viewed', 'tool_started', 'tool_completed', 'tool_failed',
  'tool_recommendation_clicked', 'tool_open', 'upload', 'download', 'copy',
  'error', 'success', 'processing_time', 'conversion_time',
]);

function readLocalEvents(): LocalAnalyticsEvent[] {
  localStorage.removeItem(LEGACY_KEY);
  const result = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  return Array.isArray(result) ? result : [];
}

function safeToken(value: unknown): string | undefined {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(value)
    ? value : undefined;
}

function safeNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value : undefined;
}

function saveLocalEvent(event: string, toolId: string, processingTimeMs?: number) {
  if (typeof window === 'undefined') return;
  try {
    const list = readLocalEvents();
    list.push({ event, toolId, timestamp: Date.now(), processingTimeMs });
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(-500)));
  } catch {
    // Do not log potentially sensitive browser storage errors.
  }
}

export function trackToolEvent(type: ToolEventType, payload: ToolEventPayload) {
  const toolId = safeToken(payload.toolId);
  if (!toolId || !eventNames.has(type)) return;
  const properties: Record<string, string | number | boolean> = {
    tool_id: toolId, timestamp: Date.now(),
  };
  const tokens = {
    category_id: payload.categoryId,
    family: payload.family,
    source: payload.source ?? 'tool-page',
    recommendation_section: payload.recommendationSection,
    recommended_tool_id: payload.recommendedToolId,
  };
  for (const [key, value] of Object.entries(tokens)) {
    const safe = safeToken(value);
    if (safe !== undefined) properties[key] = safe;
  }
  if (payload.status === 'success' || payload.status === 'error') {
    properties.status = payload.status;
  }
  const measurements = {
    recommendation_rank: payload.recommendationRank,
    processing_time_ms: payload.processingTimeMs,
    conversion_time_ms: payload.conversionTimeMs,
  };
  for (const [key, value] of Object.entries(measurements)) {
    const safe = safeNumber(value);
    if (safe !== undefined) properties[key] = safe;
  }
  analytics.track(type, properties);
  saveLocalEvent(type, toolId, safeNumber(payload.processingTimeMs));

  if (
    type === 'tool_completed' &&
    typeof window !== 'undefined' &&
    window.location?.protocol?.startsWith('http')
  ) {
    try {
      void fetch('/api/analytics/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'tool_completed',
          toolId,
          path: `/tools/${toolId}`,
          host: window.location.hostname || 'toolvines.com',
        }),
        keepalive: true,
        credentials: 'same-origin',
      }).catch(() => {});
    } catch {
      // Never impact UX on telemetry failure
    }
  }
}


export function trackToolOpen(toolId: string, categoryId: string, family: string) {
  trackToolEvent('tool_open', { toolId, categoryId, family });
}

export function trackUpload(toolId: string, _fileName: string, _fileSize: number) {
  trackToolEvent('upload', { toolId });
}

export function trackDownload(toolId: string, _fileName: string, _fileSize: number, processingTimeMs?: number) {
  trackToolEvent('download', { toolId, processingTimeMs });
}

export function trackCopy(toolId: string, _textLength: number) {
  trackToolEvent('copy', { toolId });
}

export function trackError(toolId: string, _errorMessage: string) {
  trackToolEvent('error', { toolId, status: 'error' });
}

export function trackSuccess(toolId: string, processingTimeMs?: number) {
  trackToolEvent('success', { toolId, processingTimeMs, status: 'success' });
}

export function trackProcessingTime(toolId: string, processingTimeMs: number) {
  trackToolEvent('processing_time', { toolId, processingTimeMs });
}

export function trackConversionTime(toolId: string, conversionTimeMs: number) {
  trackToolEvent('conversion_time', { toolId, conversionTimeMs });
}

export interface AnalyticsMetricsSummary {
  mostUsedTools: Array<{ toolId: string; count: number }>;
  failureRate: number; // percentage
  conversionSuccessRate: number; // percentage
  averageProcessingTimeMs: number;
}

export function getLocalAnalyticsMetrics(): AnalyticsMetricsSummary {
  if (typeof window === 'undefined') {
    return { mostUsedTools: [], failureRate: 0, conversionSuccessRate: 100, averageProcessingTimeMs: 0 };
  }
  try {
    const list = readLocalEvents();

    if (list.length === 0) {
      return { mostUsedTools: [], failureRate: 0, conversionSuccessRate: 100, averageProcessingTimeMs: 0 };
    }

    const counts: Record<string, number> = {};
    list.forEach((e) => {
      counts[e.toolId] = (counts[e.toolId] || 0) + 1;
    });
    const mostUsedTools = Object.entries(counts)
      .map(([toolId, count]) => ({ toolId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    let totalAttempts = 0;
    let failures = 0;
    let successes = 0;
    let totalTime = 0;
    let timeCounts = 0;

    list.forEach((e) => {
      if (e.event === 'error') {
        failures++;
        totalAttempts++;
      } else if (e.event === 'success') {
        successes++;
        totalAttempts++;
      }

      if (e.processingTimeMs) {
        totalTime += e.processingTimeMs;
        timeCounts++;
      }
    });

    const failureRate = totalAttempts > 0 ? (failures / totalAttempts) * 100 : 0;
    const conversionSuccessRate = totalAttempts > 0 ? (successes / totalAttempts) * 100 : 100;
    const averageProcessingTimeMs = timeCounts > 0 ? totalTime / timeCounts : 0;

    return {
      mostUsedTools,
      failureRate,
      conversionSuccessRate,
      averageProcessingTimeMs,
    };
  } catch {
    return { mostUsedTools: [], failureRate: 0, conversionSuccessRate: 100, averageProcessingTimeMs: 0 };
  }
}
