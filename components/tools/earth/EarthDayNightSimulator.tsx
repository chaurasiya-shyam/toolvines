'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar, Clock, Compass, Play, Pause, RefreshCw } from 'lucide-react';

export default function EarthDayNightSimulator() {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simDate, setSimDate] = useState<string>('2026-06-19');
  const [simTime, setSimTime] = useState<string>('12:00');
  const [timeOffsetHours, setTimeOffsetHours] = useState<number>(0);

  // Leaflet references
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const terminatorLayerRef = useRef<any>(null);
  const subsolarMarkerRef = useRef<any>(null);

  // Setup Leaflet CSS dynamically
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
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

  // Time propagation loop
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setTimeOffsetHours((prev) => (prev + 0.1) % 24);
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Derived Date-Time representation
  const activeDate = useMemo(() => {
    try {
      const base = new Date(`${simDate}T${simTime}`);
      return new Date(base.getTime() + timeOffsetHours * 60 * 60 * 1000);
    } catch {
      return new Date();
    }
  }, [simDate, simTime, timeOffsetHours]);

  // Solar position and terminator coordinate calculations
  const terminatorData = useMemo(() => {
    // 1. Julian Date
    const time = activeDate.getTime();
    const julian = time / 86400000 + 2440587.5;
    
    // 2. Solar declination
    const startOfYear = new Date(activeDate.getFullYear(), 0, 1).getTime();
    const dayOfYear = (time - startOfYear) / (86400000);
    const declination = 23.44 * Math.sin((360 / 365.25) * (dayOfYear - 80) * Math.PI / 180);

    // 3. Greenwhich Mean Sidereal Time (approximated for sun longitude)
    const hours = activeDate.getUTCHours() + activeDate.getUTCMinutes() / 60 + activeDate.getUTCSeconds() / 3600;
    const sunLon = 180 - (hours / 24) * 360;

    const sunPos = { lat: declination, lon: sunLon };

    // 4. Compute great circle points for day/night terminator boundary
    const termPoints: [number, number][] = [];
    const sunLatRad = sunPos.lat * Math.PI / 180;
    const sunLonRad = sunPos.lon * Math.PI / 180;
    const denom = Math.tan(sunLatRad) === 0 ? 1e-10 : Math.tan(sunLatRad);

    for (let lonDeg = -180; lonDeg <= 180; lonDeg += 2) {
      const lonRad = lonDeg * Math.PI / 180;
      const latRad = Math.atan(-Math.cos(lonRad - sunLonRad) / denom);
      termPoints.push([latRad * 180 / Math.PI, lonDeg]);
    }

    // Build shaded night polygon boundary covering the poles
    const isNorthDark = sunPos.lat < 0;
    const poleLat = isNorthDark ? 90 : -90;
    const nightPolyPoints: [number, number][] = [
      [termPoints[0][0], -180],
      ...termPoints,
      [termPoints[termPoints.length - 1][0], 180],
      [poleLat, 180],
      [poleLat, -180],
      [termPoints[0][0], -180]
    ];

    return {
      sunPos,
      nightPolyPoints
    };
  }, [activeDate]);

  // Leaflet map renderer
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;
    const L = LRef.current;

    // Initialize Map
    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: true
      }).setView([20, 0], 2);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CARTO &copy; OpenStreetMap'
      }).addTo(map);

      mapRef.current = map;
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    }

    const map = mapRef.current;
    map.invalidateSize();

    // Draw Shaded Night Terminator Overlay
    if (terminatorLayerRef.current) {
      map.removeLayer(terminatorLayerRef.current);
    }
    terminatorLayerRef.current = L.polygon(terminatorData.nightPolyPoints, {
      color: '#000000',
      fillColor: '#000000',
      fillOpacity: 0.45,
      stroke: false,
      interactive: false
    }).addTo(map);

    // Draw Subsolar Marker
    if (subsolarMarkerRef.current) {
      map.removeLayer(subsolarMarkerRef.current);
    }
    const sunIcon = L.divIcon({
      className: 'custom-sun-marker',
      html: `<div class="relative flex items-center justify-center">
               <div class="absolute w-6 h-6 bg-yellow-400 animate-ping rounded-full opacity-65"></div>
               <div class="w-4 h-4 bg-yellow-300 border-2 border-white rounded-full shadow-md"></div>
             </div>`,
      iconSize: [24, 24]
    });
    subsolarMarkerRef.current = L.marker([terminatorData.sunPos.lat, terminatorData.sunPos.lon], { icon: sunIcon })
      .bindPopup(`<div class="font-sans text-xs font-semibold">Subsolar Point<br>Lat: ${terminatorData.sunPos.lat.toFixed(2)}°<br>Lon: ${terminatorData.sunPos.lon.toFixed(2)}°</div>`)
      .addTo(map);

  }, [leafletLoaded, terminatorData]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Controls column */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Compass className="w-4 h-4 text-indigo-400" />
                Day & Night Controller
              </h3>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Simulated Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={simDate}
                      onChange={(e) => setSimDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Simulated Time</label>
                  <div className="relative">
                    <input
                      type="time"
                      value={simTime}
                      onChange={(e) => setSimTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Timeline slider for hours offset */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono text-slate-500">
                    <span>TIME OFFSET (HOURS)</span>
                    <span className="text-indigo-400 font-bold">+{timeOffsetHours.toFixed(1)}h</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="24"
                    step="0.5"
                    value={timeOffsetHours}
                    onChange={(e) => setTimeOffsetHours(parseFloat(e.target.value))}
                    className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-950 rounded-lg outline-none"
                  />
                </div>
              </div>

              {/* Time stats */}
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900 space-y-1 text-xs font-mono text-slate-400">
                <div className="flex justify-between">
                  <span>UTC TIME:</span>
                  <span className="text-slate-200 font-bold">{activeDate.toUTCString().substring(17, 25)}</span>
                </div>
                <div className="flex justify-between">
                  <span>SUN DEC:</span>
                  <span className="text-slate-200 font-bold">{terminatorData.sunPos.lat.toFixed(2)}°</span>
                </div>
              </div>
            </div>

            {/* Play controls */}
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-950 border border-slate-850 hover:border-indigo-500/50 rounded-lg text-xs font-mono font-bold transition-all"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'PAUSE' : 'PLAY'}
              </button>
              <button
                onClick={() => {
                  setTimeOffsetHours(0);
                  setSimDate('2026-06-19');
                  setSimTime('12:00');
                }}
                aria-label="Reset Simulation"
                className="px-3 py-2 bg-slate-950 border border-slate-850 hover:border-indigo-500/50 rounded-lg text-xs font-mono font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive World Map */}
          <div className="lg:col-span-3 relative bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden h-[400px]">
            <div
              ref={mapContainerRef}
              className="w-full h-full min-h-[400px]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
