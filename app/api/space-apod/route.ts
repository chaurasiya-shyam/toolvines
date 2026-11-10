import { NextResponse } from 'next/server';

const FALLBACK_APOD_ENTRIES = [
  {
    title: 'The Pillars of Creation (James Webb Space Telescope)',
    url: 'https://images.unsplash.com/photo-1543722530-d2c3201371e7?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'Captured in near-infrared light, the Pillars of Creation in the Eagle Nebula (M16) reveal newly forming stars embedded within towering columns of interstellar gas and dust.',
    media_type: 'image',
  },
  {
    title: 'Andromeda Galaxy Deep Field (M31)',
    url: 'https://images.unsplash.com/photo-1464802686167-b939a6910659?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'Located 2.5 million light-years from Earth, the Andromeda Galaxy is the closest spiral galaxy to the Milky Way and contains roughly one trillion stars.',
    media_type: 'image',
  },
  {
    title: 'Carina Nebula Cosmic Cliffs (NGC 3324)',
    url: 'https://images.unsplash.com/photo-1614732414444-096e5f1122d5?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'Cavernous ridges of dust and gas sculpted by intense ultraviolet radiation and stellar winds from massive young stars in the Carina Nebula.',
    media_type: 'image',
  },
  {
    title: 'Deep Space Spiral Nebula',
    url: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'Countless distant galaxies and glowing nebulae illuminate the deep cosmos across billions of light-years of observable space.',
    media_type: 'image',
  },
  {
    title: 'Orion Molecular Cloud Complex',
    url: 'https://images.unsplash.com/photo-1538370965046-79c0d6907d47?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'One of the most active stellar nurseries visible in the night sky, glowing with ionized hydrogen and newborn protostars.',
    media_type: 'image',
  },
];

function getDeterministicFallback(date: string) {
  const numericSeed = date.split('-').reduce((acc, part) => acc + (parseInt(part, 10) || 0), 0);
  const entry = FALLBACK_APOD_ENTRIES[numericSeed % FALLBACK_APOD_ENTRIES.length];
  return {
    ...entry,
    date,
    isFallback: true,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date');

  if (!date) {
    return NextResponse.json({ error: 'Missing date parameter' }, { status: 400 });
  }

  // Validate date format YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) {
    return NextResponse.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, { status: 400 });
  }

  try {
    const apiKey = process.env.NASA_API_KEY || process.env.NEXT_PUBLIC_NASA_API_KEY || 'DEMO_KEY';
    const targetUrl = `https://api.nasa.gov/planetary/apod?api_key=${apiKey}&date=${date}`;

    const response = await fetch(targetUrl, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 2592000 } // Cache results for 30 days
    });

    if (response.ok) {
      const data = await response.json();
      return NextResponse.json(data, {
        headers: {
          'Cache-Control': 'public, max-age=2592000, s-maxage=2592000',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }
  } catch (error: any) {
    console.warn('NASA APOD upstream timeout/error, serving curated fallback:', error?.message || error);
  }

  return NextResponse.json(getDeterministicFallback(date), {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
