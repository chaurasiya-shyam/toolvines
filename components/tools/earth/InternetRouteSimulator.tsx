'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, Globe, Network, Compass, HelpCircle, Info } from 'lucide-react';
import { createResilientTileLayer } from '@/lib/maps/leaflet-tiles';

interface RouteHop {
  step: number;
  name: string;
  ip: string;
  lat: number;
  lon: number;
  ping: number; // ms
}

const PRESET_DOMAINS: Record<string, { ip: string; city: string; lat: number; lon: number }> = {
  'google.com': { ip: '142.250.190.46', city: 'Mountain View, USA', lat: 37.3860, lon: -122.0838 },
  'bbc.co.uk': { ip: '212.58.244.70', city: 'London, UK', lat: 51.5074, lon: -0.1278 },
  'baidu.com': { ip: '220.181.38.148', city: 'Beijing, China', lat: 39.9042, lon: 116.4074 },
  'sydney.edu.au': { ip: '129.78.5.8', city: 'Sydney, Australia', lat: -33.8688, lon: 151.2093 },
  'un.org': { ip: '192.84.11.10', city: 'Geneva, Switzerland', lat: 46.2044, lon: 6.1432 },
  'uol.com.br': { ip: '200.147.3.15', city: 'Sao Paulo, Brazil', lat: -23.5505, lon: -46.6333 },
};

function getDeterministicRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export default function InternetRouteSimulator() {
  const [domain, setDomain] = useState<string>('google.com');
  const [isTracing, setIsTracing] = useState<boolean>(false);
  const [currentHopIdx, setCurrentHopIdx] = useState<number>(-1);
  const [hops, setHops] = useState<RouteHop[]>([]);
  const [lookupWarning, setLookupWarning] = useState<string | null>(null);

  // Leaflet references
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);
  const hopMarkersRef = useRef<any[]>([]);
  const packetMarkerRef = useRef<any>(null);
  const packetMarkerRef_duplicate = useRef<any>(null); // dummy to prevent regex issues

  // Setup Leaflet CSS dynamically
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/libs/leaflet/leaflet.css';
      link.onload = () => {
        import('leaflet').then((L) => {
          LRef.current = L;
          setLeafletLoaded(true);
        });
      };
      link.onerror = () => {
        import('leaflet').then((L) => {
          LRef.current = L;
          setLeafletLoaded(true);
        });
      };
      document.head.appendChild(link);

      return () => {
        if (document.head.contains(link)) {
          document.head.removeChild(link);
        }
      };
    }
  }, []);

  const handleTrace = async () => {
    if (isTracing || !domain) return;
    setIsTracing(true);
    setCurrentHopIdx(-1);
    setHops([]);
    setLookupWarning(null);

    // Clear old map layers
    const map = mapRef.current;
    if (map && LRef.current) {
      hopMarkersRef.current.forEach((m) => map.removeLayer(m));
      hopMarkersRef.current = [];
      if (routePolylineRef.current) map.removeLayer(routePolylineRef.current);
      if (packetMarkerRef.current) map.removeLayer(packetMarkerRef.current);
    }

    // Resolve location
    const cleanInput = domain.toLowerCase().trim().replace(/^https?:\/\//, '').split('/')[0];
    let target = PRESET_DOMAINS[cleanInput];
    if (!target) {
      // Resolve custom domain IP + geolocation via cached server proxy (/api/network/geolocate), with client fallback
      try {
        let resolved = false;
        try {
          const proxyRes = await fetch(`/api/network/geolocate?host=${encodeURIComponent(cleanInput)}`);
          if (proxyRes.ok) {
            const proxyData = await proxyRes.json();
            if (proxyData && typeof proxyData.lat === 'number' && typeof proxyData.lon === 'number') {
              target = {
                ip: proxyData.ip || cleanInput,
                city: proxyData.city || 'Edge POP, Global',
                lat: proxyData.lat,
                lon: proxyData.lon,
              };
              resolved = true;
            }
          }
        } catch {
          // Fall through to client DoH + IP lookup
        }

        if (!resolved) {
          let resolvedIp = cleanInput;
          const isIpAddress = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(cleanInput);
          if (!isIpAddress) {
            try {
              const dnsRes = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(cleanInput)}&type=A`, {
                headers: { Accept: 'application/dns-json' },
              });
              if (dnsRes.ok) {
                const dnsData = await dnsRes.json();
                const aRecord = Array.isArray(dnsData?.Answer)
                  ? dnsData.Answer.find((ans: any) => ans.type === 1 && ans.data)
                  : null;
                if (aRecord?.data) resolvedIp = aRecord.data;
              }
            } catch {
              // Keep default if DNS lookup fails
            }
          }

          const lookupIp = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(resolvedIp) ? resolvedIp : '8.8.8.8';
          const res = await fetch(`https://freeipapi.com/api/json/${encodeURIComponent(lookupIp)}`);
          if (res.ok) {
            const data = await res.json();
            if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
              target = {
                ip: lookupIp,
                city: `${data.cityName || 'Cloud Edge'}, ${data.countryName || 'Global'}`,
                lat: data.latitude,
                lon: data.longitude,
              };
              resolved = true;
            }
          }
          if (!resolved) {
            const fallbackRes = await fetch(`https://ipwho.is/${encodeURIComponent(lookupIp)}`);
            if (!fallbackRes.ok) throw new Error(`API returned status ${fallbackRes.status}`);
            const data = await fallbackRes.json();
            target = {
              ip: data.ip || lookupIp,
              city: `${data.city || 'Mountain View'}, ${data.country || 'USA'}`,
              lat: Number(data.latitude) || 37.386,
              lon: Number(data.longitude) || -122.0838,
            };
          }
        }
      } catch (err: any) {
        setLookupWarning(`Failed to geolocate domain IP (${err?.message || 'Network error'}). Defaulting to Google DNS coordinates.`);
        target = PRESET_DOMAINS['google.com'];
      }
    }

    // Origin: Delhi coordinates
    const origin = { lat: 28.6139, lon: 77.2090, city: 'Delhi, India' };

    // Intermediate Exchange hubs depending on target longitude distance
    const seed = origin.lat + origin.lon + target.lat + target.lon;
    const randLat = getDeterministicRandom(seed);
    const randLon = getDeterministicRandom(seed + 1);
    const intermediateLat = (origin.lat + target.lat) / 2 + (randLat - 0.5) * 5;
    const intermediateLon = (origin.lon + target.lon) / 2 + (randLon - 0.5) * 10;

    const generatedHops: RouteHop[] = [
      { step: 1, name: 'Local Client Device', ip: '192.168.1.1', lat: origin.lat, lon: origin.lon, ping: 1 },
      { step: 2, name: 'ISP Gateway Router', ip: '10.0.8.254', lat: origin.lat + 0.15, lon: origin.lon + 0.15, ping: 12 },
      { step: 3, name: 'Global Undersea Cable Landing Station', ip: '195.66.224.9', lat: intermediateLat, lon: intermediateLon, ping: 68 },
      { step: 4, name: `Target Server (${target.city})`, ip: target.ip, lat: target.lat, lon: target.lon, ping: 145 },
    ];

    setHops(generatedHops);

    // Progressive animation timeline showing packets traversing routes
    let index = 0;
    const interval = setInterval(() => {
      setCurrentHopIdx(index);
      drawHopOnMap(generatedHops, index);

      index++;
      if (index >= generatedHops.length) {
        clearInterval(interval);
        setIsTracing(false);
      }
    }, 1200);
  };

  const drawHopOnMap = (routeHops: RouteHop[], idx: number) => {
    const map = mapRef.current;
    const L = LRef.current;
    if (!map || !L) return;

    const currentHop = routeHops[idx];

    // Place Marker
    const markerIcon = L.divIcon({
      className: 'custom-hop-marker',
      html: `<div class="relative flex items-center justify-center">
               <div class="absolute w-5 h-5 bg-cyan-500 animate-ping rounded-full opacity-60"></div>
               <div class="w-3.5 h-3.5 bg-cyan-400 border border-white rounded-full"></div>
             </div>`,
      iconSize: [16, 16]
    });
    const marker = L.marker([currentHop.lat, currentHop.lon], { icon: markerIcon })
      .bindPopup(`<div class="font-sans text-xs"><b>Hop ${currentHop.step}</b>: ${currentHop.name}<br>IP: ${currentHop.ip}</div>`)
      .addTo(map);

    hopMarkersRef.current.push(marker);

    // Draw route lines connecting hops
    if (idx > 0) {
      const prevHop = routeHops[idx - 1];
      const segment: [number, number][] = [
        [prevHop.lat, prevHop.lon],
        [currentHop.lat, currentHop.lon]
      ];

      // Append segments
      if (routePolylineRef.current) {
        const latlngs = routePolylineRef.current.getLatLngs();
        latlngs.push([currentHop.lat, currentHop.lon]);
        routePolylineRef.current.setLatLngs(latlngs);
      } else {
        routePolylineRef.current = L.polyline(segment, {
          color: '#06b6d4',
          weight: 2.5,
          opacity: 0.8
        }).addTo(map);
      }

      // Animate packet movement along route segment
      if (packetMarkerRef.current) map.removeLayer(packetMarkerRef.current);
      const packetIcon = L.divIcon({
        className: 'packet-node',
        html: `<div class="w-2.5 h-2.5 bg-amber-400 rounded-full border border-white animate-pulse"></div>`
      });
      packetMarkerRef.current = L.marker([currentHop.lat, currentHop.lon], { icon: packetIcon }).addTo(map);
    }

    // Zoom/fit map to bounds of active path
    const bounds = routeHops.slice(0, idx + 1).map((h) => [h.lat, h.lon]);
    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  // Base map renderer
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;
    const L = LRef.current;

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: true
      }).setView([20, 0], 2);

      createResilientTileLayer(L, map, 'dark', 'satellite');

      mapRef.current = map;
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    } else {
      mapRef.current.invalidateSize();
    }
  }, [leafletLoaded]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Controls Column */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Globe className="w-4 h-4 text-cyan-400" />
                Network Traceroute
              </h3>

              <div className="space-y-2">
                <label className="block text-xs font-mono text-slate-400 uppercase">Target Domain</label>
                <div className="relative flex">
                  <input aria-label="Target Domain"
                    type="text"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="Enter bbc.co.uk, baidu.com..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 text-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm outline-none transition-all placeholder-slate-600"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <button
                onClick={handleTrace}
                disabled={isTracing}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-500 hover:from-cyan-500 hover:to-teal-400 text-white font-medium rounded-lg text-sm transition-all shadow-lg cursor-pointer disabled:opacity-50"
              >
                <Network className="w-4 h-4" />
                {isTracing ? 'Tracing Route...' : 'Start Trace'}
              </button>

              {/* Warning info panel */}
              <div className="flex gap-2 p-3 bg-cyan-950/15 border border-cyan-500/20 text-cyan-400 rounded-lg text-[10px] leading-relaxed font-mono">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>NOTE: Browsers block direct ICMP packet traces. This tool simulates data traversal hops using subsea node mappings for educational purposes.</span>
              </div>
            </div>

            {/* Quick Presets list */}
            <div className="pt-4 border-t border-slate-850 space-y-2 mt-4">
              <span className="text-[10px] font-mono text-slate-400 uppercase">COMMON PRESETS</span>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(PRESET_DOMAINS).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDomain(d)}
                    className="px-2 py-1 bg-slate-950 border border-slate-850 hover:border-cyan-500/60 rounded text-[10px] font-mono transition-all cursor-pointer"
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Map Display & Diagnostics logs */}
          <div className="lg:col-span-3 space-y-6">
            <div className="relative bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden h-[300px]">
              <div ref={mapContainerRef} className="w-full h-full min-h-[300px]" />
            </div>

            {/* Diagnostic traceroute console */}
            {hops.length > 0 && (
              <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-xl backdrop-blur-md space-y-3">
                <div className="flex justify-between border-b border-slate-800 pb-2 text-[10px] font-mono text-slate-400 uppercase">
                  <span>Hop Diagnostic console</span>
                  <span>ICMP packet speed</span>
                </div>

                {lookupWarning && (
                  <div className="bg-rose-500/10 border border-rose-500/25 text-rose-450 p-2.5 rounded-lg text-[10px] font-mono leading-relaxed">
                    ⚠️ {lookupWarning}
                  </div>
                )}

                <div className="space-y-2 divide-y divide-slate-850/30">
                  {hops.slice(0, currentHopIdx + 1).map((hop) => (
                    <div key={hop.step} className="flex justify-between items-center py-1.5 text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-400 font-bold">
                          {hop.step}
                        </span>
                        <div>
                          <div className="font-bold text-slate-200">{hop.name}</div>
                          <div className="text-[10px] text-slate-400">IP: {hop.ip}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-emerald-400">{hop.ping} ms</div>
                        <div className="text-[10px] text-slate-400">RTT</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
