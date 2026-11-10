import { NextRequest, NextResponse } from 'next/server';

// In-memory cache to prevent hitting Nominatim rate limits for identical coordinates
const cache = new Map<string, { data: any; expiry: number }>();
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes cache

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');

    if (!lat || !lon) {
      return NextResponse.json({ error: 'Latitude and Longitude are required' }, { status: 400 });
    }

    const numLat = parseFloat(lat);
    const numLon = parseFloat(lon);
    if (Number.isNaN(numLat) || Number.isNaN(numLon) || numLat < -90 || numLat > 90 || numLon < -180 || numLon > 180) {
      return NextResponse.json({ error: 'Valid numeric latitude (-90 to 90) and longitude (-180 to 180) required' }, { status: 400 });
    }

    // Round coordinates slightly to improve cache hits
    const cacheKey = `${numLat.toFixed(3)},${numLon.toFixed(3)}`;
    const now = Date.now();
    const cached = cache.get(cacheKey);

    if (cached && cached.expiry > now) {
      return NextResponse.json(cached.data);
    }

    const osmUrl = `https://nominatim.openstreetmap.org/reverse?lat=${numLat}&lon=${numLon}&format=json&zoom=10`;
    
    // Fetch from Nominatim from the server-side with policy compliant User-Agent headers
    const response = await fetch(osmUrl, {
      headers: {
        'User-Agent': 'ToolVines/1.0 (contact@neelstack.com) ReverseGeocodingProxy',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      // Graceful local fallback to avoid logging API outages
      return NextResponse.json({ 
        display_name: `${parseFloat(lat).toFixed(2)}°, ${parseFloat(lon).toFixed(2)}°`,
        fallback: true 
      });
    }

    const data = await response.json();
    
    // Store in cache
    cache.set(cacheKey, {
      data,
      expiry: now + CACHE_TTL,
    });

    // Cleanup cache garbage periodically
    if (cache.size > 200) {
      for (const [key, val] of cache.entries()) {
        if (val.expiry < now) cache.delete(key);
      }
    }

    return NextResponse.json(data);
  } catch (err: any) {
    console.error('Geocoding reverse proxy error:', err);
    // Return coordinate fallback representation gracefully
    return NextResponse.json({ 
      display_name: 'Unknown Location',
      fallback: true 
    });
  }
}
