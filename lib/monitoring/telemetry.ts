/**
 * Dispatch API outage or call error events to Discord telemetry channel.
 */
export async function reportApiError(
  toolId: string,
  errorType: string,
  message: string,
  url: string,
  statusCode?: number
) {
  try {
    const payload = {
      toolId,
      errorType,
      message,
      url,
      statusCode
    };
    
    // Fire-and-forget telemetry notification
    fetch('/api/telemetry/error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch((err) => {
      console.warn('[Telemetry] Discord notifier failed silently:', err);
    });
  } catch (err) {
    console.warn('[Telemetry] Error preparing request:', err);
  }
}
