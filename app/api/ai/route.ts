import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    // SECURITY: Strictly destructure ONLY the expected fields.
    // Any model, temperature, or key options supplied by client are ignored here.
    // This prevents API token misuse and cost abuse on our server-side key.
    const { systemPrompt, userPrompt, tone } = await request.json();

    // The server-side environment variable is secure and never exposed to the client
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured on the server.' },
        { status: 501 }
      );
    }

    if (!systemPrompt || !userPrompt) {
      return NextResponse.json(
        { error: 'Missing systemPrompt or userPrompt parameters.' },
        { status: 400 }
      );
    }

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt + (tone ? `\n\nDesired output tone: ${tone}` : '') },
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return NextResponse.json(
          { error: 'We are experiencing high traffic right now. Please try again after some time.' },
          { status: 429 }
        );
      }
      const errorData = await response.json().catch(() => ({}));
      const message = errorData?.error?.message || `OpenAI failed with status ${response.status}`;
      return NextResponse.json({ error: sanitizeErrorMessage(message) }, { status: response.status });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    return NextResponse.json({ content });
  } catch (error: any) {
    return NextResponse.json(
      { error: sanitizeErrorMessage(error?.message || 'Server error during completion.') },
      { status: 500 }
    );
  }
}

function sanitizeErrorMessage(message: string): string {
  if (!message) return message;
  return message.replace(/sk-[a-zA-Z0-9-]{12,}/gi, 'sk-...[masked]');
}
