export async function handleFeedback(request: Request): Promise<Response> {
  const requestStartTime = Date.now();

  try {
    let body: Record<string, any>;
    try {
      body = (await request.json()) as Record<string, any>;
    } catch {
      return Response.json({ success: false, error: 'Malformed JSON payload.' }, { status: 400 });
    }

    const { type, message, email, toolId, url, attachment } = body;

    const validTypes = ['issue', 'feature', 'tool_request'];
    if (!type || !validTypes.includes(type)) {
      return Response.json(
        { success: false, error: `Invalid feedback type. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 },
      );
    }

    if (typeof message !== 'string' || !message.trim()) {
      return Response.json({ success: false, error: 'Feedback message is required.' }, { status: 400 });
    }

    if (message.length > 2000) {
      return Response.json(
        { success: false, error: 'Feedback message exceeds the maximum limit of 2000 characters.' },
        { status: 400 },
      );
    }

    if (email) {
      if (typeof email !== 'string' || email.length > 256) {
        return Response.json(
          { success: false, error: 'Email exceeds maximum allowed character limit.' },
          { status: 400 },
        );
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return Response.json({ success: false, error: 'Invalid email address format.' }, { status: 400 });
      }
    }

    console.info('[FEEDBACK SUBMISSION] Validated incoming request metadata:', {
      type,
      messageLength: message.length,
      emailLength: email ? email.length : 0,
      toolId: toolId || 'site-wide',
      url: url || 'none',
      timestamp: new Date().toISOString(),
    });

    const webhookUrl = process.env.FEEDBACK_WEBHOOK_URL;
    if (!webhookUrl) {
      console.warn('[FEEDBACK API] FEEDBACK_WEBHOOK_URL environment variable is missing. Skipping Discord notification.');
      return Response.json({
        success: true,
        warning: 'Environment webhook URL is not configured. Feedback recorded in server logs.',
      });
    }

    const env =
      process.env.TOOLVINES_ENV ||
      process.env.VERCEL_ENV ||
      process.env.NEXT_PUBLIC_VERCEL_ENV ||
      (process.env.NODE_ENV === 'development' ? 'local' : 'production');

    let color = 6514417;
    let typeLabel = 'General Feedback';
    if (type === 'issue') {
      color = 15680580;
      typeLabel = 'Issue / Bug Report';
    } else if (type === 'feature') {
      color = 1096065;
      typeLabel = 'Feature Request';
    } else if (type === 'tool_request') {
      color = 6514417;
      typeLabel = 'New Tool Request';
    }

    const hasAttachment = attachment && attachment.data;
    const attachmentFileName = attachment?.name || 'screenshot.png';

    const discordPayload: Record<string, any> = {
      embeds: [
        {
          title: 'New Feedback Submitted',
          description: message,
          color,
          fields: [
            { name: 'Feedback Type', value: typeLabel, inline: true },
            { name: 'Tool Context', value: toolId || 'Global Site', inline: true },
            { name: 'Environment', value: env.toUpperCase(), inline: true },
            { name: 'Submitter Email', value: email || 'Anonymous (Not provided)', inline: true },
            { name: 'Page URL', value: url || 'Not captured', inline: false },
          ],
          timestamp: new Date().toISOString(),
        },
      ],
    };

    if (hasAttachment) {
      discordPayload.embeds[0].image = { url: `attachment://${attachmentFileName}` };
    }

    let fetchOptions: RequestInit;
    if (hasAttachment) {
      const formData = new FormData();
      formData.append('payload_json', JSON.stringify(discordPayload));
      const matches = String(attachment.data).match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const buffer = Buffer.from(matches[2], 'base64');
        formData.append('files[0]', new Blob([buffer], { type: matches[1] }), attachmentFileName);
      } else {
        const buffer = Buffer.from(String(attachment.data), 'base64');
        formData.append('files[0]', new Blob([buffer], { type: attachment.type || 'image/png' }), attachmentFileName);
      }
      fetchOptions = { method: 'POST', body: formData };
    } else {
      fetchOptions = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discordPayload),
      };
    }

    let response: Response;
    try {
      response = await fetch(webhookUrl, fetchOptions);
    } catch (fetchError: unknown) {
      console.error(
        '[FEEDBACK API] Failed to contact Discord webhook endpoint:',
        fetchError instanceof Error ? fetchError.message : fetchError,
      );
      return Response.json(
        { success: false, error: 'Failed to contact Discord webhook API.' },
        { status: 502 },
      );
    }

    if (!response.ok) {
      return Response.json(
        { success: false, error: `Discord rejected webhook call with status ${response.status}.` },
        { status: 502 },
      );
    }

    console.info(`[FEEDBACK API] Request processed successfully in ${Date.now() - requestStartTime}ms`);
    return Response.json({ success: true });
  } catch (error: unknown) {
    console.error('[FEEDBACK API] Unhandled route error:', error instanceof Error ? error.message : error);
    return Response.json(
      { success: false, error: 'Internal server error processing feedback.' },
      { status: 500 },
    );
  }
}

export async function handleTelemetryError(request: Request): Promise<Response> {
  try {
    let body: Record<string, any>;
    try {
      body = (await request.json()) as Record<string, any>;
    } catch {
      return Response.json({ success: false, error: 'Malformed JSON payload.' }, { status: 400 });
    }

    const { toolId, errorType, message, statusCode, url } = body;
    if (!message || typeof message !== 'string') {
      return Response.json({ success: false, error: 'Error message is required.' }, { status: 400 });
    }

    const webhookUrl = process.env.TELEMETRY_WEBHOOK_URL || process.env.FEEDBACK_WEBHOOK_URL;
    if (!webhookUrl) {
      console.warn('[TELEMETRY API] Webhook URL environment variable is missing. Skipping notification.');
      return Response.json({
        success: true,
        warning: 'Environment webhook URL is not configured. Telemetry recorded in server logs.',
      });
    }

    const discordPayload = {
      username: 'Earth Telemetry Alerts',
      avatar_url: 'https://raw.githubusercontent.com/lucide-react/lucide/main/icons/globe.png',
      embeds: [
        {
          title: `API Outage / Error: ${errorType || 'Unknown Alert'}`,
          description: 'An error occurred while interacting with a third-party API dataset.',
          color: 15680580,
          fields: [
            { name: 'Tool ID', value: toolId || 'earth-tools', inline: true },
            { name: 'Status Code', value: String(statusCode || 'N/A'), inline: true },
            { name: 'Target URL', value: url || 'N/A', inline: false },
            { name: 'Error Message', value: `\`\`\`\n${message.substring(0, 1000)}\n\`\`\``, inline: false },
            { name: 'Environment', value: process.env.NODE_ENV || 'production', inline: true },
            { name: 'Timestamp', value: new Date().toISOString(), inline: true },
          ],
          footer: { text: 'System Telemetry Agent' },
        },
      ],
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(discordPayload),
    });

    if (!response.ok) {
      return Response.json(
        { success: false, error: `Discord rejected webhook with status ${response.status}` },
        { status: 502 },
      );
    }

    return Response.json({ success: true });
  } catch (error: unknown) {
    console.error('[TELEMETRY API] Error sending notification:', error);
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 },
    );
  }
}
