'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapPin, Info, Compass, HelpCircle } from 'lucide-react';

export default function AntipodeFinder() {
  const [baseLat, setBaseLat] = useState<number>(40.7128); // Default New York
  const [baseLon, setBaseLon] = useState<number>(-74.0060);

  // Leaflet references
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  
  const map1ContainerRef = useRef<HTMLDivElement>(null);
  const map2ContainerRef = useRef<HTMLDivElement>(null);

  const map1Ref = useRef<any>(null);
  const map2Ref = useRef<any>(null);

  const marker1Ref = useRef<any>(null);
  const marker2Ref = useRef<any>(null);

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

  // Compute Antipodal coordinates
  const antipode = useMemo(() => {
    const lat = -baseLat;
    const lon = baseLon > 0 ? baseLon - 180 : baseLon + 180;
    return { lat, lon };
  }, [baseLat, baseLon]);

  // Compute distance through the Earth's core (straight line)
  const coreDistance = useMemo(() => {
    const R = 6371.0; // Earth mean radius in km

    const lat1Rad = (baseLat * Math.PI) / 180;
    const lon1Rad = (baseLon * Math.PI) / 180;
    const lat2Rad = (antipode.lat * Math.PI) / 180;
    const lon2Rad = (antipode.lon * Math.PI) / 180;

    // Spherical to 3D Cartesian coordinates
    const x1 = R * Math.cos(lat1Rad) * Math.cos(lon1Rad);
    const y1 = R * Math.cos(lat1Rad) * Math.sin(lon1Rad);
    const z1 = R * Math.sin(lat1Rad);

    const x2 = R * Math.cos(lat2Rad) * Math.cos(lon2Rad);
    const y2 = R * Math.cos(lat2Rad) * Math.sin(lon2Rad);
    const z2 = R * Math.sin(lat2Rad);

    // Euclidean distance
    const dist = Math.sqrt(Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2) + Math.pow(z1 - z2, 2));
    return dist;
  }, [baseLat, baseLon, antipode]);

  // Maps renderer & click listener
  useEffect(() => {
    if (!leafletLoaded || !map1ContainerRef.current || !map2ContainerRef.current) return;
    const L = LRef.current;

    // Initialize Map 1 (Original)
    if (!map1Ref.current) {
      const map1 = L.map(map1ContainerRef.current, {
        zoomControl: true,
        attributionControl: false
      }).setView([baseLat, baseLon], 3);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png').addTo(map1);

      // Click handler
      map1.on('click', (e: any) => {
        setBaseLat(e.latlng.lat);
        setBaseLon(e.latlng.lng);
      });

      map1Ref.current = map1;
      setTimeout(() => {
        map1.invalidateSize();
      }, 100);
    } else {
      map1Ref.current.invalidateSize();
    }

    // Initialize Map 2 (Antipode)
    if (!map2Ref.current) {
      const map2 = L.map(map2ContainerRef.current, {
        zoomControl: true,
        attributionControl: false
      }).setView([antipode.lat, antipode.lon], 3);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png').addTo(map2);

      map2Ref.current = map2;
      setTimeout(() => {
        map2.invalidateSize();
      }, 100);
    } else {
      map2Ref.current.invalidateSize();
    }

    const map1 = map1Ref.current;
    const map2 = map2Ref.current;

    // Update marker 1
    if (marker1Ref.current) map1.removeLayer(marker1Ref.current);
    marker1Ref.current = L.marker([baseLat, baseLon]).addTo(map1);

    // Update marker 2
    if (marker2Ref.current) map2.removeLayer(marker2Ref.current);
    marker2Ref.current = L.marker([antipode.lat, antipode.lon]).addTo(map2);

    // Pan maps to centers
    map1.panTo([baseLat, baseLon]);
    map2.panTo([antipode.lat, antipode.lon]);

  }, [leafletLoaded, baseLat, baseLon, antipode]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        {/* Dynamic distance core panel */}
        <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide block">BASE LOCATION</span>
            <div className="text-base font-bold text-sky-400 mt-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-sky-400" />
              {baseLat.toFixed(4)}°, {baseLon.toFixed(4)}°
            </div>
          </div>

          <div>
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide block">ANTIPODE POINT (OPPOSITE)</span>
            <div className="text-base font-bold text-rose-400 mt-1 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-rose-400" />
              {antipode.lat.toFixed(4)}°, {antipode.lon.toFixed(4)}°
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-850 text-center">
            <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wide block">THROUGH-CORE DISTANCE</span>
            <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
              {Math.round(coreDistance).toLocaleString()} km
            </div>
          </div>
        </div>

        {/* Maps Container */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[400px]">
          {/* Map 1 */}
          <div className="relative bg-slate-950 border border-slate-900 rounded-xl overflow-hidden flex flex-col">
            <div className="absolute top-3 left-3 bg-slate-950/70 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-sky-400 z-50 pointer-events-none">
              MAP 1: START LOCATION (CLICK TO RE-CENTER)
            </div>
            <div ref={map1ContainerRef} className="flex-1 w-full h-full min-h-0" />
          </div>

          {/* Map 2 */}
          <div className="relative bg-slate-950 border border-slate-900 rounded-xl overflow-hidden flex flex-col">
            <div className="absolute top-3 left-3 bg-slate-950/70 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-rose-400 z-50 pointer-events-none">
              MAP 2: ANTIPODAL POINT
            </div>
            <div ref={map2ContainerRef} className="flex-1 w-full h-full min-h-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
