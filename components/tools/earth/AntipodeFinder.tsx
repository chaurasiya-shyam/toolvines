'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapPin, Info, Compass, HelpCircle, Navigation, Globe, Loader2, Map as MapIcon, BookOpen, ChevronDown } from 'lucide-react';
import { getCoordinatesForTimezone } from '@/components/tools/utilities/timezone-coordinates';
import { toast } from '@/lib/toast';

const CITY_PRESETS = [
  { name: 'New York, USA', lat: 40.7128, lon: -74.0060 },
  { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503 },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093 },
  { name: 'New Delhi, India', lat: 28.6139, lon: 77.2090 },
  { name: 'Cairo, Egypt', lat: 30.0444, lon: 31.2357 },
  { name: 'São Paulo, Brazil', lat: -23.5505, lon: -46.6333 },
  { name: 'Buenos Aires, Argentina', lat: -34.6037, lon: -58.3816 },
  { name: 'Singapore', lat: 1.3521, lon: 103.8198 },
  { name: 'Reykjavik, Iceland', lat: 64.1466, lon: -21.9426 },
];

export default function AntipodeFinder() {
  const [baseLat, setBaseLat] = useState<number>(40.7128); // Default New York
  const [baseLon, setBaseLon] = useState<number>(-74.0060);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationName, setLocationName] = useState<string>('New York, USA');
  const [antipodalLocationName, setAntipodalLocationName] = useState<string>('');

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

  // Fetch location names using reverse geocoding
  useEffect(() => {
    // Only run in browser after hydration
    if (typeof window === 'undefined') return;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    const fetchLocationNames = async () => {
      try {
        // Fetch base location name with timeout via secure local proxy
        const baseResponse = await fetch(
          `/api/geocoding/reverse?lat=${baseLat}&lon=${baseLon}`,
          { signal: controller.signal }
        );
        if (baseResponse.ok) {
          const baseData = await baseResponse.json();
          const baseName = baseData.display_name?.split(',').slice(0, 3).join(',') || 
                          `${baseLat.toFixed(2)}°, ${baseLon.toFixed(2)}°`;
          setLocationName(baseName);
        }

        // Fetch antipodal location name with timeout via secure local proxy
        const antipodeResponse = await fetch(
          `/api/geocoding/reverse?lat=${antipode.lat}&lon=${antipode.lon}`,
          { signal: controller.signal }
        );
        if (antipodeResponse.ok) {
          const antipodeData = await antipodeResponse.json();
          const antiName = antipodeData.display_name?.split(',').slice(0, 3).join(',') || 
                          `${antipode.lat.toFixed(2)}°, ${antipode.lon.toFixed(2)}°`;
          setAntipodalLocationName(antiName);
        }
      } catch (error: any) {
        // Silently fail for aborted requests or network errors
        if (error.name !== 'AbortError') {
          console.error('Error fetching location names:', error);
        }
        // Use coordinates as fallback
        setLocationName(`${baseLat.toFixed(2)}°, ${baseLon.toFixed(2)}°`);
        setAntipodalLocationName(`${antipode.lat.toFixed(2)}°, ${antipode.lon.toFixed(2)}°`);
      } finally {
        clearTimeout(timeoutId);
      }
    };

    const timer = setTimeout(fetchLocationNames, 500);
    return () => {
      clearTimeout(timer);
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [baseLat, baseLon, antipode.lat, antipode.lon]);

  // Get user's current location with timezone-based fallback
  const handleUseMyLocation = () => {
    setLoadingLocation(true);

    const triggerTimezoneFallback = (reason: string) => {
      console.log(`Using timezone fallback: ${reason}`);
      try {
        const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (localTz) {
          const coords = getCoordinatesForTimezone(localTz, new Date()) || [40.7128, -74.0060];
          setBaseLat(coords[0]);
          setBaseLon(coords[1]);
          
          const localCityName = localTz.split('/').pop()?.replace(/_/g, ' ') || 'My Location';
          setLocationName(`${localCityName} (Local timezone)`);
          toast.success(`Used timezone fallback location (${localCityName})`);
        } else {
          toast.error('Unable to retrieve your location or resolve timezone.');
        }
      } catch (e) {
        console.error('Failed to resolve timezone coordinates:', e);
        toast.error('Unable to retrieve your location.');
      }
      setLoadingLocation(false);
    };

    if (!navigator.geolocation) {
      triggerTimezoneFallback('Geolocation API not supported by browser');
      return;
    }

    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setBaseLat(position.coords.latitude);
          setBaseLon(position.coords.longitude);
          setLoadingLocation(false);
          toast.success('Current location loaded successfully!');
        },
        (error) => {
          console.warn('Geolocation failed, falling back to timezone:', error);
          triggerTimezoneFallback(error.message || 'Geolocation error');
        },
        { timeout: 5000, enableHighAccuracy: false } // 5 second timeout
      );
    } catch (err: any) {
      console.warn('Geolocation call threw exception, using fallback:', err);
      triggerTimezoneFallback(err.message || 'Geolocation invocation exception');
    }
  };

  // Load preset city
  const loadPreset = (lat: number, lon: number, name: string) => {
    setBaseLat(lat);
    setBaseLon(lon);
    setLocationName(name);
  };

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
        
        {/* Header with controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
              <Globe className="w-6 h-6 text-indigo-400" />
              Antipode Finder
            </h2>
            <p className="text-sm text-slate-400 mt-1">Discover the exact opposite point on Earth</p>
          </div>
          <button
            onClick={handleUseMyLocation}
            disabled={loadingLocation}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingLocation ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Getting Location...
              </>
            ) : (
              <>
                <Navigation className="w-4 h-4" />
                Use My Location
              </>
            )}
          </button>
        </div>

        {/* City Presets */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <MapIcon className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Quick Locations</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {CITY_PRESETS.map((city) => (
              <button
                key={city.name}
                onClick={() => loadPreset(city.lat, city.lon, city.name)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-all"
              >
                {city.name}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic distance core panel */}
        <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-xl backdrop-blur-md space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-800">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide block mb-2">📍 BASE LOCATION</span>
              <div className="text-base font-bold text-sky-400 mb-1 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-sky-400" />
                {baseLat.toFixed(4)}°, {baseLon.toFixed(4)}°
              </div>
              <div className="text-xs text-slate-400 truncate" title={locationName}>
                {locationName}
              </div>
            </div>

            <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-800">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide block mb-2">🌀 ANTIPODE POINT (OPPOSITE)</span>
              <div className="text-base font-bold text-rose-400 mb-1 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-rose-400" />
                {antipode.lat.toFixed(4)}°, {antipode.lon.toFixed(4)}°
              </div>
              <div className="text-xs text-slate-400 truncate" title={antipodalLocationName}>
                {antipodalLocationName || 'Loading...'}
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-emerald-950/60 to-cyan-950/60 p-4 rounded-lg border border-emerald-800/50 text-center">
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wide block mb-1">🌍 STRAIGHT-LINE DISTANCE THROUGH EARTH&apos;S CORE</span>
            <div className="text-2xl font-bold font-mono text-emerald-300">
              {Math.round(coreDistance).toLocaleString()} km
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {(Math.round(coreDistance * 0.621371)).toLocaleString()} miles
            </div>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-indigo-950/30 border border-indigo-800/50 rounded-xl p-4 flex gap-3">
          <Info className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-slate-300">
            <p className="font-semibold text-indigo-300 mb-1">How to use:</p>
            <p className="text-xs text-slate-400">
              Click anywhere on Map 1 to select a location. Map 2 will automatically show the exact opposite point on Earth. 
              Use the presets above for quick access to major cities, or click &ldquo;Use My Location&rdquo; to find your antipode.
            </p>
          </div>
        </div>

        {/* Maps Container */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Map 1 */}
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[500px]">
            <div className="absolute top-3 left-3 bg-slate-950/90 border border-sky-600/50 px-3 py-2 rounded-lg text-xs font-semibold text-sky-300 z-[1000] pointer-events-none shadow-lg backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5" />
                MAP 1: YOUR LOCATION
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Click anywhere to change</div>
            </div>
            <div ref={map1ContainerRef} className="flex-1 w-full h-full min-h-0" />
          </div>

          {/* Map 2 */}
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[500px]">
            <div className="absolute top-3 left-3 bg-slate-950/90 border border-rose-600/50 px-3 py-2 rounded-lg text-xs font-semibold text-rose-300 z-[1000] pointer-events-none shadow-lg backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <Compass className="w-3.5 h-3.5" />
                MAP 2: ANTIPODAL POINT
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Exact opposite on Earth</div>
            </div>
            <div ref={map2ContainerRef} className="flex-1 w-full h-full min-h-0" />
          </div>
        </div>

        {/* Educational Explainer Section */}
        <div className="w-full mt-4">
          <details className="group border border-slate-800 rounded-xl bg-slate-950/40 p-6 shadow-xl transition-all duration-350">
            <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-300 list-none select-none">
              <div className="flex items-center gap-2.5 text-sm font-mono tracking-wide">
                <BookOpen className="h-5 w-5 text-indigo-400" />
                <span>HOW IT WORKS: THE MATH OF ANTIPODAL MAPPING</span>
              </div>
              <span className="transition-transform duration-300 group-open:rotate-180">
                <ChevronDown className="h-5 w-5 text-slate-500" />
              </span>
            </summary>

            <div className="mt-6 border-t border-slate-900 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 text-sm text-slate-400 leading-relaxed font-sans">
              
              {/* Left Column: Explanations */}
              <div className="lg:col-span-8 space-y-5">
                <div>
                  <h4 className="font-semibold text-slate-200 text-xs flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Compass className="h-4.5 w-4.5 text-indigo-400" />
                    1. Computing the Antipode Coordinates
                  </h4>
                  <p>
                    An antipode represents the point on Earth&apos;s surface diametric to your current position. The coordinates are derived as follows:
                  </p>
                  <ul className="list-disc pl-5 mt-2 space-y-2 text-xs text-slate-500 font-mono">
                    <li>
                      <strong className="text-slate-450">Latitude:</strong> Invert the latitude sign:
                      <br /><span className="text-indigo-400">φ_antipode = -φ_base</span> (swap Northern & Southern hemispheres).
                    </li>
                    <li>
                      <strong className="text-slate-450">Longitude:</strong> Shift by 180 degrees:
                      <br /><span className="text-indigo-400">θ_antipode = θ_base + 180°</span> if base is West (-180° to 0°).
                      <br /><span className="text-indigo-400">θ_antipode = θ_base - 180°</span> if base is East (0° to 180°).
                    </li>
                  </ul>
                </div>

                <hr className="border-slate-900" />

                <div>
                  <h4 className="font-semibold text-slate-200 text-xs flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Globe className="h-4.5 w-4.5 text-indigo-400" />
                    2. Straight-line Core Distance
                  </h4>
                  <p>
                    Instead of traversing Earth&apos;s surface (which takes a semi-circumference of ~20,015 km), drilling straight through the core follows a straight chord line. The math maps spherical coordinates to a 3D Cartesian coordinates grid:
                  </p>
                  <div className="bg-slate-950/70 rounded-xl p-3 my-2.5 font-mono text-indigo-400 text-xs border border-slate-850 space-y-1">
                    <div>x = R × cos(φ) × cos(θ)</div>
                    <div>y = R × cos(φ) × sin(θ)</div>
                    <div>z = R × sin(φ)</div>
                    <div className="text-slate-500 mt-1.5 border-t border-slate-900 pt-1">
                      Distance = √[ (x₁-x₂)² + (y₁-y₂)² + (z₁-z₂)² ]
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 font-sans">
                    Where <strong>R</strong> is Earth&apos;s mean radius (~6,371.0 km). For perfect antipodes, the straight-line chord corresponds exactly to the Earth&apos;s diameter (~12,742 km).
                  </p>
                </div>
              </div>

              {/* Right Column: High Fidelity Drilling Cross-Section Animation */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-900/40 rounded-xl border border-slate-850 space-y-4">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest text-center">
                  Earth Drilling Model
                </span>
                
                {/* SVG Earth Drilling Section */}
                <div className="relative h-44 w-44 rounded-full bg-slate-950 flex items-center justify-center border border-slate-800 shadow-2xl">
                  <svg className="w-full h-full" viewBox="0 0 100 100">
                    {/* Mantle Circle */}
                    <circle cx="50" cy="50" r="45" fill="#3f1e0b" opacity="0.3" stroke="#5c2d12" strokeWidth="0.5" />
                    {/* Outer Core */}
                    <circle cx="50" cy="50" r="28" fill="#d97706" opacity="0.45" stroke="#f59e0b" strokeWidth="0.5" />
                    {/* Inner Core */}
                    <circle cx="50" cy="50" r="14" fill="#fbbf24" className="animate-pulse" stroke="#fff" strokeWidth="0.25" />
                    
                    {/* Drilling Line */}
                    <line x1="12" y1="18" x2="88" y2="82" stroke="rgba(244, 63, 94, 0.3)" strokeWidth="1" />
                    {/* Animated Laser Pulse */}
                    <line x1="12" y1="18" x2="88" y2="82" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="4, 20" strokeLinecap="round" className="animate-[celestial-spin_6s_linear_infinite]" style={{ transformOrigin: '50% 50%' }} />
                    
                    {/* Labels */}
                    <circle cx="12" cy="18" r="2.5" fill="#38bdf8" />
                    <circle cx="88" cy="82" r="2.5" fill="#f43f5e" />
                    
                    <text x="7" y="14" fill="#38bdf8" fontSize="5" fontWeight="bold" fontFamily="monospace">A</text>
                    <text x="89" y="89" fill="#f43f5e" fontSize="5" fontWeight="bold" fontFamily="monospace">B</text>
                  </svg>
                </div>

                <div className="text-center font-mono text-[9px] text-slate-500 space-y-1">
                  <div className="text-indigo-400 font-bold text-[10px] animate-pulse">DRILLING PATH TRAVERSED</div>
                  <div>Crust/Mantle: ~5,780 km chord</div>
                  <div>Outer Core: ~4,520 km chord</div>
                  <div>Inner Core: ~2,442 km chord</div>
                </div>
              </div>

            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
