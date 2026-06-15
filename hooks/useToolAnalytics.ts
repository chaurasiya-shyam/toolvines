import { useEffect, useRef } from 'react';
import type { Tool } from '@/lib/catalog';
import { trackToolEvent } from '@/lib/analytics/tool-events';

export function useToolAnalytics(tool: Tool) {
  const hasTrackedView = useRef(false);
  const hasTrackedStart = useRef(false);

  useEffect(() => {
    if (hasTrackedView.current) {
      return;
    }

    trackToolEvent('tool_viewed', {
      toolId: tool.id,
      categoryId: tool.categoryId,
      family: tool.family,
    });

    hasTrackedView.current = true;
  }, [tool.categoryId, tool.family, tool.id]);

  function trackStarted() {
    if (hasTrackedStart.current) {
      return;
    }

    trackToolEvent('tool_started', {
      toolId: tool.id,
      categoryId: tool.categoryId,
      family: tool.family,
    });

    hasTrackedStart.current = true;
  }

  function trackCompleted() {
    trackToolEvent('tool_completed', {
      toolId: tool.id,
      categoryId: tool.categoryId,
      family: tool.family,
      status: 'success',
    });
  }

  function trackFailed() {
    trackToolEvent('tool_failed', {
      toolId: tool.id,
      categoryId: tool.categoryId,
      family: tool.family,
      status: 'error',
    });
  }

  return {
    trackStarted,
    trackCompleted,
    trackFailed,
  };
}
