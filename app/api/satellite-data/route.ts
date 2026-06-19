import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const targetUrl = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle';

    // Cache the TLE response for 6 hours (21600 seconds)
    const response = await fetch(targetUrl, {
      next: { revalidate: 21600 }
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch satellite TLE data from upstream' },
        { status: response.status }
      );
    }

    const text = await response.text();
    return new Response(text, {
      headers: {
        'Content-Type': 'text/plain',
        'Cache-Control': 'public, max-age=21600, s-maxage=21600',
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (error) {
    console.error('Satellite Data API error:', error);
    return NextResponse.json(
      { error: 'Internal server error while retrieving satellite telemetry' },
      { status: 500 }
    );
  }
}
