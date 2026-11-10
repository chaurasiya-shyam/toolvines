import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawLimit = searchParams.get('limit') || '100';
    const rawOffset = searchParams.get('offset') || '0';
    const limit = Math.min(Math.max(parseInt(rawLimit, 10) || 100, 1), 250);
    const offset = Math.max(parseInt(rawOffset, 10) || 0, 0);

    const apiKey = process.env.REST_COUNTRIES_API_KEY;

    if (apiKey) {
      const url = `https://api.restcountries.com/countries/v5?limit=${limit}&offset=${offset}`;
      try {
        const res = await fetch(url, {
          headers: {
            'Authorization': `Bearer ${apiKey}`
          },
          signal: AbortSignal.timeout(8000),
          next: { revalidate: 86400 } // Cache on the server side for 24 hours
        });

        if (res.ok) {
          const data = await res.json();
          return NextResponse.json(data);
        }
      } catch (upstreamErr) {
        console.warn('REST Countries v5 upstream failed, trying GitHub dataset fallback:', upstreamErr);
      }
    }

    // Fallback to open-source mledoze/countries dataset on GitHub CDN
    const fallbackRes = await fetch('https://raw.githubusercontent.com/mledoze/countries/master/countries.json', {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86400 }
    });

    if (!fallbackRes.ok) {
      return NextResponse.json(
        { error: `Failed to fetch from REST Countries: ${fallbackRes.status}` },
        { status: fallbackRes.status }
      );
    }

    const allCountries = await fallbackRes.json();
    const sliced = Array.isArray(allCountries)
      ? allCountries.slice(offset, offset + limit).map((c: any) => ({
          ...c,
          flags: {
            svg: c.cca2 ? `https://flagcdn.com/${(c.cca2 || '').toLowerCase()}.svg` : '',
            png: c.cca2 ? `https://flagcdn.com/w320/${(c.cca2 || '').toLowerCase()}.png` : '',
          },
        }))
      : [];
    return NextResponse.json(sliced);
  } catch (error: any) {
    console.error('REST Countries proxy error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
