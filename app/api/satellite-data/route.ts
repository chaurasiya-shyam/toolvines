const FALLBACK_TLE_TEXT = [
  'ISS (ZARYA)',
  '1 25544U 98067A   26314.17503267  .00009346  00000+0  17575-3 0  9996',
  '2 25544  51.6322 297.6612 0006745 142.3114 316.0125 15.49521048481203',
  'CSS (TIANHE)',
  '1 48274U 21035A   26314.12000000  .00018500  00000+0  21500-3 0  9991',
  '2 48274  41.4742  44.1120 0005120 280.1500  79.9100 15.61125000315201',
  'HST',
  '1 20580U 90037B   26314.15000000  .00001500  00000+0  75000-4 0  9993',
  '2 20580  28.4698 182.4100 0002450 112.5000 247.6200 15.09810000991234',
].join('\n');

export async function GET() {
  try {
    const targetUrl = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle';

    // Cache the TLE response for 6 hours (21600 seconds)
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'ToolVines/1.0 (https://toolvines.com) SatelliteTrackerProxy',
      },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 21600 }
    });

    if (response.ok) {
      const text = await response.text();
      if (text && text.trim().length > 20) {
        return new Response(text, {
          headers: {
            'Content-Type': 'text/plain',
            'Cache-Control': 'public, max-age=21600, s-maxage=21600',
            'Access-Control-Allow-Origin': '*'
          }
        });
      }
    }
  } catch (error) {
    console.warn('Satellite Data upstream timeout/error, serving fallback TLEs:', error);
  }

  return new Response(FALLBACK_TLE_TEXT, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
