type ToolEventType = 'tool_viewed' | 'tool_started' | 'tool_completed' | 'tool_failed' | 'tool_recommendation_clicked';

type ToolEventPayload = {
  toolId: string;
  categoryId: string;
  family: string;
  source?: string;
  status?: 'success' | 'error';
  recommendationSection?: string;
  recommendedToolId?: string;
  recommendationRank?: number;
};

function pushToDataLayer(event: string, payload: Record<string, unknown>) {
  if (typeof window === 'undefined') {
    return;
  }

  const runtimeWindow = window as Window & { dataLayer?: unknown[] };
  runtimeWindow.dataLayer = runtimeWindow.dataLayer ?? [];
  runtimeWindow.dataLayer.push({ event, ...payload });
}

export function trackToolEvent(type: ToolEventType, payload: ToolEventPayload) {
  const eventPayload = {
    tool_id: payload.toolId,
    category_id: payload.categoryId,
    family: payload.family,
    source: payload.source ?? 'tool-page',
    status: payload.status,
    recommendation_section: payload.recommendationSection,
    recommended_tool_id: payload.recommendedToolId,
    recommendation_rank: payload.recommendationRank,
    timestamp: Date.now(),
  };

  pushToDataLayer(type, eventPayload);

  if (process.env.NODE_ENV !== 'production') {
    // Keep development tracing centralized and consistent across tools.
    console.info(`[analytics] ${type}`, eventPayload);
  }
}
