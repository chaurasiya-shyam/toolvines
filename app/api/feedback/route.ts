import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { type, message, email, toolId } = await request.json();

    // Log the feedback in server output
    console.info('[FEEDBACK SUBMISSION]', { type, message, email, toolId, timestamp: new Date() });

    // Optional: Integrations (e.g. Discord webhook or Slack notifications)
    const webhookUrl = process.env.FEEDBACK_WEBHOOK_URL;
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `📝 *New Feedback Received*\n*Type:* ${type}\n*Tool:* ${toolId || 'General'}\n*Email:* ${email || 'Anonymous'}\n*Message:* ${message}`,
          }),
        });
      } catch (err) {
        console.error('Failed to dispatch feedback webhook:', err);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Feedback API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process feedback' },
      { status: 500 }
    );
  }
}
