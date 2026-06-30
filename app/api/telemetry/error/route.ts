import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Malformed JSON payload.' }, { status: 400 });
    }

    const { toolId, errorType, message, statusCode, url } = body;

    if (!message) {
      return NextResponse.json({ success: false, error: 'Error message is required.' }, { status: 400 });
    }

    const webhookUrl = process.env.TELEMETRY_WEBHOOK_URL || process.env.FEEDBACK_WEBHOOK_URL;
    if (!webhookUrl) {
      console.warn('[TELEMETRY API] Webhook URL environment variable is missing. Skipping Discord notification.');
      return NextResponse.json({
        success: true,
        warning: 'Environment webhook URL is not configured. Telemetry recorded in server logs.'
      });
    }

    // Build rich Discord Embed structure
    const discordPayload = {
      username: 'Earth Telemetry Alerts',
      avatar_url: 'https://raw.githubusercontent.com/lucide-react/lucide/main/icons/globe.png',
      embeds: [
        {
          title: `⚠️ API Outage / Error: ${errorType || 'Unknown Alert'}`,
          description: `An error occurred while interacting with a third-party API dataset.`,
          color: 15680580, // Red
          fields: [
            { name: 'Tool ID', value: toolId || 'earth-tools', inline: true },
            { name: 'Status Code', value: String(statusCode || 'N/A'), inline: true },
            { name: 'Target URL', value: url || 'N/A', inline: false },
            { name: 'Error Message', value: `\`\`\`\n${message.substring(0, 1000)}\n\`\`\``, inline: false },
            { name: 'Environment', value: process.env.NODE_ENV || 'production', inline: true },
            { name: 'Timestamp', value: new Date().toISOString(), inline: true }
          ],
          footer: {
            text: 'System Telemetry Agent'
          }
        }
      ]
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(discordPayload)
    });

    if (!response.ok) {
      console.error('[TELEMETRY API] Discord webhook rejected payload with status:', response.status);
      return NextResponse.json({ success: false, error: `Discord rejected webhook with status ${response.status}` }, { status: 502 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[TELEMETRY API] Error sending notification:', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
