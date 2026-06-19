import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get('url');

    if (!targetUrl) {
      return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
    }

    // Safety check: only proxy specific whitelisted domains to prevent SSRF abuse
    const allowedDomains = ['celestrak.org', 'celestrak.com'];
    const parsedUrl = new URL(targetUrl);
    
    if (!allowedDomains.includes(parsedUrl.hostname)) {
      return NextResponse.json({ error: 'Domain not allowed' }, { status: 403 });
    }

    const response = await fetch(targetUrl, {
      next: { revalidate: 3600 } // Cache results for 1 hour on the server side
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch target resource' },
        { status: response.status }
      );
    }

    const text = await response.text();
    return new Response(text, {
      headers: {
        'Content-Type': 'text/plain',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (error) {
    console.error('Proxy API error:', error);
    return NextResponse.json(
      { error: 'Proxy request failed' },
      { status: 500 }
    );
  }
}
