'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { AlertTriangle, Shield, Droplets, Compass, BookOpen, ChevronDown } from 'lucide-react';
import { createResilientTileLayer } from '@/lib/maps/leaflet-tiles';

interface ElevationPoint {
  name: string;
  lat: number;
  lon: number;
  elevation: number; // in meters
  population: number; // estimated population factor
}

interface CityConfig {
  name: string;
  center: [number, number];
  zoom: number;
  baseElevation: number;
  grid: ElevationPoint[];
}

const CITIES: Record<string, CityConfig> = {
  'mumbai': {
    name: 'Mumbai, India',
    center: [18.9750, 72.8258],
    zoom: 12,
    baseElevation: 3,
    grid: [
      { name: 'Colaba Point', lat: 18.9056, lon: 72.8123, elevation: 1.2, population: 45000 },
      { name: 'Gateway of India', lat: 18.9220, lon: 72.8347, elevation: 1.5, population: 35000 },
      { name: 'Marine Drive', lat: 18.9430, lon: 72.8228, elevation: 2.1, population: 80000 },
      { name: 'Girgaon Chowpatty', lat: 18.9540, lon: 72.8150, elevation: 1.8, population: 95000 },
      { name: 'Dharavi lowlands', lat: 19.0380, lon: 72.8538, elevation: 1.1, population: 650000 },
      { name: 'Worli coast', lat: 19.0130, lon: 72.8180, elevation: 3.2, population: 120000 },
      { name: 'Malabar Hill', lat: 18.9548, lon: 72.7985, elevation: 18.5, population: 60000 },
      { name: 'Bandra Reclamation', lat: 19.0430, lon: 72.8310, elevation: 2.8, population: 150000 },
      { name: 'Juhu Beach', lat: 19.1026, lon: 72.8266, elevation: 1.6, population: 220000 },
      { name: 'Sion levels', lat: 19.0360, lon: 72.8680, elevation: 1.4, population: 280000 }
    ]
  },
  'new-york': {
    name: 'New York City, USA',
    center: [40.7128, -74.0060],
    zoom: 12,
    baseElevation: 6,
    grid: [
      { name: 'Battery Park', lat: 40.7033, lon: -74.0170, elevation: 1.1, population: 25000 },
      { name: 'Financial District', lat: 40.7074, lon: -74.0118, elevation: 2.4, population: 60000 },
      { name: 'Williamsburg coast', lat: 40.7180, lon: -73.9680, elevation: 1.8, population: 75000 },
      { name: 'DUMBO Brooklyn', lat: 40.7033, lon: -73.9889, elevation: 1.5, population: 40000 },
      { name: 'Central Park High', lat: 40.7851, lon: -73.9683, elevation: 22.0, population: 5000 },
      { name: 'JFK Airport Runway', lat: 40.6413, lon: -73.7781, elevation: 0.8, population: 15000 },
      { name: 'LaGuardia Airfields', lat: 40.7769, lon: -73.8740, elevation: 0.9, population: 12000 },
      { name: 'Staten Island lowlands', lat: 40.5800, lon: -74.1500, elevation: 1.3, population: 55000 }
    ]
  },
  'london': {
    name: 'London, UK',
    center: [51.5074, -0.1278],
    zoom: 12,
    baseElevation: 10,
    grid: [
      { name: 'Tower Bridge Banks', lat: 51.5055, lon: -0.0754, elevation: 2.1, population: 18000 },
      { name: 'Westminster Palace', lat: 51.4998, lon: -0.1246, elevation: 3.4, population: 22000 },
      { name: 'Canary Wharf', lat: 51.5054, lon: -0.0195, elevation: 2.8, population: 85000 },
      { name: 'Greenwich coast', lat: 51.4874, lon: 0.0014, elevation: 1.9, population: 45000 },
      { name: 'Hampstead Heath Hill', lat: 51.5608, lon: -0.1631, elevation: 85.0, population: 2000 },
      { name: 'Richmond lower bank', lat: 51.4478, lon: -0.3060, elevation: 6.8, population: 35000 },
      { name: 'Docklands Basin', lat: 51.5080, lon: 0.0310, elevation: 1.2, population: 70000 }
    ]
  },
  'tokyo': {
    name: 'Tokyo, Japan',
    center: [35.6762, 139.7603],
    zoom: 12,
    baseElevation: 8,
    grid: [
      { name: 'Toyosu Island', lat: 35.6530, lon: 139.7950, elevation: 0.6, population: 95000 },
      { name: 'Odaiba Bayfront', lat: 35.6264, lon: 139.7761, elevation: 1.1, population: 40000 },
      { name: 'Ginza lower levels', lat: 35.6715, lon: 139.7650, elevation: 2.2, population: 120000 },
      { name: 'Haneda Airport Coast', lat: 35.5494, lon: 139.7798, elevation: 0.7, population: 25000 },
      { name: 'Shinjuku High', lat: 35.6895, lon: 139.6917, elevation: 36.0, population: 350000 },
      { name: 'Koto Ward Delta', lat: 35.6720, lon: 139.8170, elevation: -0.4, population: 450000 }, // Sub-sea level zones
      { name: 'Ueno Park', lat: 35.7140, lon: 139.7740, elevation: 14.0, population: 50000 }
    ]
  }
};

export default function FloodSimulator({ workflowConfig }: { workflowConfig?: any }) {
  const [selectedCityKey, setSelectedCityKey] = useState<string>('mumbai');
  const [seaLevelRise, setSeaLevelRise] = useState<number>(2); // in meters

  // Support incoming programmatic SEO configurations
  useEffect(() => {
    if (workflowConfig) {
      setTimeout(() => {
        if (workflowConfig.selectedCity) setSelectedCityKey(workflowConfig.selectedCity);
        if (workflowConfig.height) setSeaLevelRise(workflowConfig.height);
      }, 0);
    }
  }, [workflowConfig]);

  // Leaflet references
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const floodOverlaysRef = useRef<any[]>([]);

  const city = CITIES[selectedCityKey] || CITIES.mumbai;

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

  // Compute flood metrics
  const floodStats = useMemo(() => {
    let floodedCount = 0;
    let displacedPop = 0;
    let totalPop = 0;

    city.grid.forEach((pt) => {
      totalPop += pt.population;
      if (pt.elevation <= seaLevelRise) {
        floodedCount++;
        displacedPop += pt.population;
      }
    });

    const percentFlooded = (floodedCount / city.grid.length) * 100;

    return {
      percentFlooded,
      displacedPop,
      totalPop
    };
  }, [city, seaLevelRise]);

  // Re-draw map and flood contours
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;
    const L = LRef.current;

    // Center map
    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: true
      }).setView(city.center, city.zoom);

      createResilientTileLayer(L, map, 'voyager', 'satellite');

      mapRef.current = map;
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    } else {
      mapRef.current.setView(city.center, city.zoom);
      mapRef.current.invalidateSize();
    }

    const map = mapRef.current;

    // Clear old flood rings
    floodOverlaysRef.current.forEach((layer) => map.removeLayer(layer));
    floodOverlaysRef.current = [];

    // Place flood nodes
    city.grid.forEach((pt) => {
      const isFlooded = pt.elevation <= seaLevelRise;

      const circle = L.circle([pt.lat, pt.lon], {
        radius: isFlooded ? 450 : 250, // bigger radius if underwater
        color: isFlooded ? 'rgba(59, 130, 246, 0.75)' : 'rgba(16, 185, 129, 0.6)',
        fillColor: isFlooded ? 'rgba(59, 130, 246, 0.35)' : 'rgba(16, 185, 129, 0.1)',
        weight: 1.5,
      })
      .bindPopup(`<div class="font-sans text-xs">
                    <b>${pt.name}</b><br>
                    Elevation: ${pt.elevation}m<br>
                    Status: <span class="${isFlooded ? 'text-blue-500 font-bold' : 'text-emerald-500 font-bold'}">${isFlooded ? 'Submerged' : 'Safe'}</span>
                  </div>`)
      .addTo(map);

      floodOverlaysRef.current.push(circle);
    });

  }, [leafletLoaded, selectedCityKey, city, seaLevelRise]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Controls column */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Droplets className="w-4 h-4 text-blue-400" />
                Flood Risk Simulator
              </h3>

              {/* City Selection */}
              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Select City</label>
                <select aria-label="Select City"
                  value={selectedCityKey}
                  onChange={(e) => setSelectedCityKey(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none cursor-pointer transition-all"
                >
                  {Object.entries(CITIES).map(([key, config]) => (
                    <option key={key} value={key}>{config.name}</option>
                  ))}
                </select>
              </div>

              {/* Sea level rise slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>SEA LEVEL RISE</span>
                  <span className="text-blue-400 font-bold">{seaLevelRise} meters</span>
                </div>
                <input aria-label="Sea level rise"
                  type="range"
                  min="0"
                  max="20"
                  step="0.5"
                  value={seaLevelRise}
                  onChange={(e) => setSeaLevelRise(parseFloat(e.target.value))}
                  className="w-full accent-blue-500 cursor-pointer h-1.5 bg-slate-950 rounded-lg outline-none"
                />
              </div>

              {/* Stats telemetry */}
              <div className="pt-4 border-t border-slate-850 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">IMPACTED STATIONS:</span>
                  <span className="text-blue-400 font-bold">
                    {floodStats.percentFlooded.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400">DISPLACED POP:</span>
                  <span className="text-rose-400 font-bold">
                    {floodStats.displacedPop.toLocaleString('en-US')}
                  </span>
                </div>
              </div>
            </div>

            {/* Alert / Warning panel */}
            <div className="flex gap-2 p-3.5 bg-rose-950/15 border border-rose-500/20 text-rose-300 rounded-lg text-xs leading-relaxed font-mono mt-4">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
              <div>
                <b>CLIMATE PREDICTION:</b> Sea levels rising above 1.5m will displace millions in low-lying deltas. Managed coastal retreat is critical.
              </div>
            </div>
          </div>

          {/* Map display */}
          <div className="lg:col-span-3 relative bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden h-[400px]">
            <div ref={mapContainerRef} className="w-full h-full min-h-[400px]" />
          </div>
        </div>

        {/* Educational Explainer Section */}
        <div className="w-full mt-8 border-t border-slate-900 pt-8 z-10 relative">
          <details className="group border border-slate-800 rounded-xl bg-slate-950/40 p-6 shadow-xl transition-all duration-350">
            <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-300 list-none select-none">
              <div className="flex items-center gap-2.5 text-sm font-mono tracking-wide">
                <BookOpen className="h-5 w-5 text-blue-400" />
                <span>HOW IT WORKS: THE SCIENCE OF SEA LEVEL SIMULATIONS</span>
              </div>
              <span className="transition-transform duration-300 group-open:rotate-180">
                <ChevronDown className="h-5 w-5 text-slate-400" />
              </span>
            </summary>

            <div className="mt-6 border-t border-slate-900 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 text-sm text-slate-400 leading-relaxed font-sans">
              
              {/* Left Column: Physics Text */}
              <div className="lg:col-span-8 space-y-5">
                <div>
                  <h4 className="font-semibold text-slate-200 text-xs flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Droplets className="h-4.5 w-4.5 text-blue-400" />
                    1. Calculating Submergence Risk
                  </h4>
                  <p>
                    Flooding risk is a direct function of local elevation coordinates. When the sea level rises by $H$ meters, any coastal coordinates with an elevation $E$ where:
                  </p>
                  <div className="bg-slate-950/70 rounded-xl p-3 my-2.5 font-mono text-blue-400 text-xs border border-slate-850 flex justify-center">
                    E ≤ H
                  </div>
                  <p className="text-xs text-slate-400">
                    will be directly submerged. Coastal cities like Mumbai (average elevation ~3m) or Tokyo delta regions are highly vulnerable because large, high-population areas lie at or below 1m to 2m elevations.
                  </p>
                </div>

                <hr className="border-slate-900" />

                <div>
                  <h4 className="font-semibold text-slate-200 text-xs flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Shield className="h-4.5 w-4.5 text-blue-400" />
                    2. Protective Infrastructure & Dynamics
                  </h4>
                  <p>
                    In real-world geography, simple elevation checks are supplemented by hydrological connectivity (whether water can actually reach a low-lying zone) and storm-surge/tidal cycles. Large dykes and storm barriers (like London&apos;s Thames Barrier or Tokyo&apos;s G-Cans) protect areas that would otherwise be submerged below sea level.
                  </p>
                </div>
              </div>

              {/* Right Column: High Fidelity Submergence SVG Animation */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-900/40 rounded-xl border border-slate-850 space-y-4">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest text-center">
                  Submergence Slope model
                </span>
                
                {/* Coastal Cross Section */}
                <div className="relative h-44 w-44 rounded-full bg-slate-950 flex items-center justify-center border border-slate-800 shadow-2xl overflow-hidden">
                  <svg className="w-full h-full" viewBox="0 0 100 100">
                    {/* Slope Terrain */}
                    <path d="M 0 90 L 40 90 L 70 60 L 100 30 L 100 100 L 0 100 Z" fill="#2d1a0a" stroke="#452a16" strokeWidth="0.5" />
                    
                    {/* Vegetation and Buildings on Slope */}
                    <rect x="75" y="52" width="6" height="8" fill="#475569" stroke="#334155" strokeWidth="0.25" />
                    <rect x="88" y="38" width="6" height="4" fill="#94a3b8" stroke="#475569" strokeWidth="0.25" />
                    <polygon points="75,52 78,48 81,52" fill="#ef4444" />
                    <polygon points="88,38 91,34 94,38" fill="#b91c1c" />
                    
                    {/* Lowlands Houses (Submerged Risk) */}
                    <rect x="42" y="82" width="5" height="8" fill="#475569" stroke="#334155" strokeWidth="0.25" />
                    <polygon points="42,82 44.5,79 47,82" fill="#ef4444" />

                    {/* Rising Sea Water Level Overlay */}
                    <path d="M 0 85 Q 25 84, 50 85 T 100 85 L 100 100 L 0 100 Z" fill="rgba(56, 189, 248, 0.4)" stroke="#0ea5e9" strokeWidth="0.75" className="animate-[pulse_4s_ease-in-out_infinite]" />
                    <path d="M 0 80 Q 20 78, 45 80 T 100 80 L 100 100 L 0 100 Z" fill="rgba(14, 165, 233, 0.3)" className="animate-[pulse_3s_ease-in-out_infinite]" />
                  </svg>
                  
                  {/* Floating Marker */}
                  <div className="absolute top-2 right-2 flex items-center gap-1 bg-slate-900/90 border border-blue-500/20 px-1.5 py-0.5 rounded text-[8px] font-mono text-blue-300">
                    <span className="h-1 w-1 rounded-full bg-blue-500 animate-ping" />
                    <span>SEA +{seaLevelRise}m</span>
                  </div>
                </div>

                <div className="text-center font-mono text-[9px] text-slate-400 space-y-1">
                  <div className="text-blue-400 font-bold text-[10px] animate-pulse">ELEVATION PROFILE ZONES</div>
                  <div>Highlands (20m+): Safe Zone</div>
                  <div>Slope (5m-15m): Low Risk</div>
                  <div>Deltas (0m-3m): High Flood Risk</div>
                </div>
              </div>

            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
