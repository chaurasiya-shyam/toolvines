import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawLimit = searchParams.get('limit') || '100';
    const rawOffset = searchParams.get('offset') || '0';
    const limit = Math.min(Math.max(parseInt(rawLimit, 10) || 100, 1), 250);
    const offset = Math.max(parseInt(rawOffset, 10) || 0, 0);

    const apiKey = process.env.REST_COUNTRIES_API_KEY || 'rc_live_96f0d03b056c4fa49cb2c1ba32d6bfb4';

    const url = `https://api.restcountries.com/countries/v5?limit=${limit}&offset=${offset}`;
    const res = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      next: { revalidate: 86400 } // Cache on the server side for 24 hours
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Failed to fetch from REST Countries: ${res.status}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('REST Countries proxy error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
