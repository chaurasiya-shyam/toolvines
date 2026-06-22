import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const requestStartTime = Date.now();

  try {
    // 1. Parse payload and validate request format
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Malformed JSON payload.' },
        { status: 400 }
      );
    }

    const { type, message, email, toolId, url, attachment } = body;

    // 2. Validate Feedback Type
    const validTypes = ['issue', 'feature', 'tool_request'];
    if (!type || !validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, error: `Invalid feedback type. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 }
      );
    }

    // 3. Validate Message content and length limits (Anti-spam)
    if (typeof message !== 'string' || !message.trim()) {
      return NextResponse.json(
        { success: false, error: 'Feedback message is required.' },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { success: false, error: 'Feedback message exceeds the maximum limit of 2000 characters.' },
        { status: 400 }
      );
    }

    // 4. Validate optional Email format (Anti-spam)
    if (email) {
      if (typeof email !== 'string' || email.length > 256) {
        return NextResponse.json(
          { success: false, error: 'Email exceeds maximum allowed character limit.' },
          { status: 400 }
        );
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return NextResponse.json(
          { success: false, error: 'Invalid email address format.' },
          { status: 400 }
        );
      }
    }

    // Log the validated feedback metadata in server stdout
    console.info('[FEEDBACK SUBMISSION] Validated incoming request metadata:', {
      type,
      messageLength: message.length,
      emailLength: email ? email.length : 0,
      toolId: toolId || 'site-wide',
      url: url || 'none',
      timestamp: new Date().toISOString(),
    });

    // 5. Verify Webhook configuration
    const webhookUrl = process.env.FEEDBACK_WEBHOOK_URL;
    const webhookConfigured = Boolean(webhookUrl);
    
    // Obfuscate secret for secure diagnostics logs
    const obfuscatedWebhook = webhookUrl
      ? `${webhookUrl.substring(0, Math.min(25, webhookUrl.length))}... (len: ${webhookUrl.length})`
      : 'NOT_CONFIGURED';
    console.info('[FEEDBACK API] Webhook URL config status:', obfuscatedWebhook);

    if (!webhookConfigured || !webhookUrl) {
      console.warn('[FEEDBACK API] FEEDBACK_WEBHOOK_URL environment variable is missing. Skipping Discord notification.');
      const processDuration = Date.now() - requestStartTime;
      console.info(`[FEEDBACK API] Processed successfully (no-op webhook) in ${processDuration}ms`);
      return NextResponse.json({
        success: true,
        warning: 'Environment webhook URL is not configured. Feedback recorded in server logs.'
      });
    }

    // 6. Detect Host Environment
    const env = process.env.VERCEL_ENV || process.env.NEXT_PUBLIC_VERCEL_ENV || (process.env.NODE_ENV === 'development' ? 'local' : 'production');

    // 7. Map visual styling and descriptors based on feedback type
    let color = 6514417; // Indigo Default (0x6366f1)
    let typeLabel = 'General Feedback 💬';

    if (type === 'issue') {
      color = 15680580; // Red (0xef4444)
      typeLabel = 'Issue / Bug Report 🚨';
    } else if (type === 'feature') {
      color = 1096065; // Green (0x10b981)
      typeLabel = 'Feature Request ✨';
    } else if (type === 'tool_request') {
      color = 6514417; // Indigo (0x6366f1)
      typeLabel = 'New Tool Request 💡';
    }

    // 8. Build rich Discord Embed structure (Fixes the Slack field format issue)
    const hasAttachment = attachment && attachment.data;
    const attachmentFileName = attachment?.name || 'screenshot.png';

    const discordPayload: any = {
      embeds: [
        {
          title: '📝 New Feedback Submitted',
          description: message,
          color: color,
          fields: [
            { name: 'Feedback Type', value: typeLabel, inline: true },
            { name: 'Tool Context', value: toolId || 'Global Site', inline: true },
            { name: 'Environment', value: env.toUpperCase(), inline: true },
            { name: 'Submitter Email', value: email || 'Anonymous (Not provided) 👥', inline: true },
            { name: 'Page URL', value: url || 'Not captured', inline: false }
          ],
          timestamp: new Date().toISOString()
        }
      ]
    };

    if (hasAttachment) {
      discordPayload.embeds[0].image = {
        url: `attachment://${attachmentFileName}`
      };
    }

    // 9. Dispatch webhook call and measure API latency
    const webhookCallStart = Date.now();
    let response;
    let fetchOptions: RequestInit;

    if (hasAttachment) {
      const formData = new FormData();
      formData.append('payload_json', JSON.stringify(discordPayload));

      const matches = attachment.data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const mimeType = matches[1];
        const base64Data = matches[2];
        const buffer = Buffer.from(base64Data, 'base64');
        const blob = new Blob([buffer], { type: mimeType });
        formData.append('files[0]', blob, attachmentFileName);
      } else {
        const buffer = Buffer.from(attachment.data, 'base64');
        const blob = new Blob([buffer], { type: attachment.type || 'image/png' });
        formData.append('files[0]', blob, attachmentFileName);
      }

      fetchOptions = {
        method: 'POST',
        body: formData,
      };
    } else {
      fetchOptions = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discordPayload),
      };
    }

    try {
      response = await fetch(webhookUrl, fetchOptions);
    } catch (fetchError: any) {
      console.error('[FEEDBACK API] Failed to contact Discord webhook endpoint:', fetchError.message || fetchError);
      return NextResponse.json(
        { success: false, error: 'Failed to contact Discord webhook API.' },
        { status: 502 }
      );
    }

    const webhookLatency = Date.now() - webhookCallStart;
    console.info(`[FEEDBACK API] Discord webhook response status: ${response.status} ${response.statusText}. Latency: ${webhookLatency}ms`);

    // 10. Check Discord API response
    if (!response.ok) {
      const errorBody = await response.text().catch(() => 'No response body');
      console.error('[FEEDBACK API] Discord webhook rejected payload:', {
        status: response.status,
        response: errorBody
      });
      return NextResponse.json(
        { success: false, error: `Discord rejected webhook call with status ${response.status}.` },
        { status: 502 }
      );
    }

    // Log complete process latency
    const totalDuration = Date.now() - requestStartTime;
    console.info(`[FEEDBACK API] Request processed successfully. Total time: ${totalDuration}ms`);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[FEEDBACK API] Unhandled route error:', error.message || error);
    return NextResponse.json(
      { success: false, error: 'Internal server error processing feedback.' },
      { status: 500 }
    );
  }
}
