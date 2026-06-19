'use client';

/**
 * Safely push standard analytics events to Google Analytics 4 (gtag)
 */
export function logEvent(
  eventName: string,
  eventParams: Record<string, string | number | boolean | undefined | null>
) {
  if (typeof window === 'undefined') return;

  if (typeof window.gtag === 'function') {
    // Filter out undefined and null values
    const cleanParams = Object.entries(eventParams).reduce((acc, [key, val]) => {
      if (val !== undefined && val !== null) {
        acc[key] = val;
      }
      return acc;
    }, {} as Record<string, string | number | boolean>);

    window.gtag('event', eventName, cleanParams);
  } else {
    // Fallback console log in development environment if needed
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Analytics Dev Log] Event: ${eventName}`, eventParams);
    }
  }
}

export function trackToolView(toolId: string, toolName: string) {
  logEvent('tool_viewed', {
    tool_id: toolId,
    tool_name: toolName,
  });
}

export function trackCalculate(toolId: string, inputs: Record<string, any>) {
  logEvent('calculate_submitted', {
    tool_id: toolId,
    ...inputs,
  });
}

export function trackShare(toolId: string, platform: string) {
  logEvent('share_clicked', {
    tool_id: toolId,
    platform,
  });
}

export function trackDownload(toolId: string, format: string) {
  logEvent('result_downloaded', {
    tool_id: toolId,
    format,
  });
}
