function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function handleOgSvg(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get('title') || 'Smart Calculators & Utility Tools').slice(0, 64);
  const val1 = (searchParams.get('val1') || 'Total Future Value').slice(0, 32);
  const num1 = (searchParams.get('num1') || 'Instant Results').slice(0, 32);
  const val2 = searchParams.get('val2')?.slice(0, 28) || '';
  const num2 = searchParams.get('num2')?.slice(0, 28) || '';
  const val3 = searchParams.get('val3')?.slice(0, 28) || '';
  const num3 = searchParams.get('num3')?.slice(0, 28) || '';

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#05080f"/>
      <stop offset="50%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#020617"/>
    </linearGradient>
    <linearGradient id="card" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="chip" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="960" cy="120" r="240" fill="#10b981" fill-opacity="0.08"/>
  <circle cx="240" cy="510" r="240" fill="#6366f1" fill-opacity="0.08"/>
  <rect x="200" y="95" width="800" height="440" rx="28" fill="url(#card)" stroke="#334155" stroke-width="1.5"/>
  <rect x="260" y="145" width="44" height="44" rx="12" fill="#10b981"/>
  <text x="282" y="176" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="900" fill="#020617">TV</text>
  <text x="320" y="178" font-family="system-ui, -apple-system, sans-serif" font-size="32" font-weight="900" fill="#ffffff">ToolVines</text>
  <rect x="590" y="149" width="350" height="36" rx="18" fill="#1e293b" stroke="#475569" stroke-width="1"/>
  <text x="765" y="172" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#cbd5e1">${escapeXml(title.toUpperCase())}</text>
  <rect x="260" y="218" width="64" height="48" rx="8" fill="url(#chip)"/>
  <text x="260" y="325" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#94a3b8" letter-spacing="2">${escapeXml(val1.toUpperCase())}</text>
  <text x="260" y="388" font-family="system-ui, -apple-system, sans-serif" font-size="52" font-weight="800" fill="#ffffff">${escapeXml(num1)}</text>
  ${num2 ? `<text x="260" y="455" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" fill="#64748b">${escapeXml(val2.toUpperCase())}</text>
  <text x="260" y="486" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="700" fill="#f1f5f9">${escapeXml(num2)}</text>` : ''}
  ${num3 ? `<text x="510" y="455" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" fill="#64748b">${escapeXml(val3.toUpperCase())}</text>
  <text x="510" y="486" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="700" fill="#10b981">${escapeXml(num3)}</text>` : ''}
  <text x="940" y="465" text-anchor="end" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#64748b">SECURE CLIENT-SIDE &amp; BEDROCK AI</text>
  <text x="940" y="490" text-anchor="end" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" fill="#ffffff">toolvines.com</text>
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800',
    },
  });
}
