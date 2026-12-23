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
  [key: string]: any;
};

interface LocalAnalyticsEvent {
  event: string;
  toolId: string;
  timestamp: number;
  processingTimeMs?: number;
  [key: string]: any;
}

function pushToDataLayer(event: string, payload: Record<string, unknown>) {
  if (typeof window === 'undefined') {
    return;
  }

  const runtimeWindow = window as Window & { dataLayer?: unknown[] };
  runtimeWindow.dataLayer = runtimeWindow.dataLayer ?? [];
  runtimeWindow.dataLayer.push({ event, ...payload });
}

function saveLocalEvent(event: string, toolId: string, extra: Record<string, any> = {}) {
  if (typeof window === 'undefined') return;
  try {
    const listRaw = localStorage.getItem('tv_analytics_events') || '[]';
    const list: LocalAnalyticsEvent[] = JSON.parse(listRaw);
    list.push({ event, toolId, timestamp: Date.now(), ...extra });
    // Keep last 500 events
    localStorage.setItem('tv_analytics_events', JSON.stringify(list.slice(-500)));
  } catch (err) {
    console.error('Failed to log analytics locally:', err);
  }
}

export function trackToolEvent(type: ToolEventType, payload: ToolEventPayload) {
  const rawProps: Record<string, any> = {
    tool_id: payload.toolId,
    category_id: payload.categoryId ?? 'none',
    family: payload.family ?? 'none',
    source: payload.source ?? 'tool-page',
    status: payload.status,
    recommendation_section: payload.recommendationSection,
    recommended_tool_id: payload.recommendedToolId,
    recommendation_rank: payload.recommendationRank,
    timestamp: Date.now(),
    ...payload,
  };

  const properties: Record<string, string | number | boolean> = {};
  Object.entries(rawProps).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
        properties[key] = val;
      }
    }
  });

  // Dispatch via multi-provider manager
  analytics.track(type, properties);

  saveLocalEvent(type, payload.toolId, payload);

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
          toolId: payload.toolId,
          path: window.location.pathname || '/',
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

export function trackUpload(toolId: string, fileName: string, fileSize: number) {
  trackToolEvent('upload', { toolId, fileName, fileSize });
}

export function trackDownload(toolId: string, fileName: string, fileSize: number, processingTimeMs?: number) {
  trackToolEvent('download', { toolId, fileName, fileSize, processingTimeMs });
}

export function trackCopy(toolId: string, textLength: number) {
  trackToolEvent('copy', { toolId, textLength });
}

export function trackError(toolId: string, errorMessage: string) {
  trackToolEvent('error', { toolId, errorMessage, status: 'error' });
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
    const listRaw = localStorage.getItem('tv_analytics_events') || '[]';
    const list: LocalAnalyticsEvent[] = JSON.parse(listRaw);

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
