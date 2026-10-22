import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetUrl = searchParams.get('url');

    if (!targetUrl) {
      return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
    }

    // Safety check: only proxy specific whitelisted domains over HTTPS to prevent SSRF abuse
    const allowedDomains = ['celestrak.org', 'celestrak.com'];
    const parsedUrl = new URL(targetUrl);
    
    if (parsedUrl.protocol !== 'https:') {
      return NextResponse.json({ error: 'Only HTTPS protocol allowed' }, { status: 403 });
    }

    if (parsedUrl.port && parsedUrl.port !== '443') {
      return NextResponse.json({ error: 'Port not allowed' }, { status: 403 });
    }

    if (parsedUrl.username || parsedUrl.password) {
      return NextResponse.json({ error: 'Userinfo not allowed' }, { status: 403 });
    }

    if (!allowedDomains.includes(parsedUrl.hostname.toLowerCase())) {
      return NextResponse.json({ error: 'Domain not allowed' }, { status: 403 });
    }

    const response = await fetch(parsedUrl.toString(), {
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
