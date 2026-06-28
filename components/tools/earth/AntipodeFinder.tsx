'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapPin, Info, Compass, HelpCircle, Navigation, Globe, Loader2, Map as MapIcon } from 'lucide-react';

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
        // Fetch base location name with timeout
        const baseResponse = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${baseLat}&lon=${baseLon}&format=json&zoom=10`,
          { signal: controller.signal }
        );
        if (baseResponse.ok) {
          const baseData = await baseResponse.json();
          const baseName = baseData.display_name?.split(',').slice(0, 3).join(',') || 
                          `${baseLat.toFixed(2)}°, ${baseLon.toFixed(2)}°`;
          setLocationName(baseName);
        }

        // Fetch antipodal location name with timeout
        const antipodeResponse = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${antipode.lat}&lon=${antipode.lon}&format=json&zoom=10`,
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

  // Get user's current location
  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setBaseLat(position.coords.latitude);
        setBaseLon(position.coords.longitude);
        setLoadingLocation(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        alert('Unable to retrieve your location');
        setLoadingLocation(false);
      }
    );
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

        {/* Fun Facts */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-cyan-300 mb-2">Did you know?</h3>
              <ul className="text-xs text-slate-400 space-y-1.5">
                <li>• Only about 4% of Earth&apos;s land surface has antipodes that both fall on land</li>
                <li>• Most of the land in the Northern Hemisphere has antipodes in the ocean</li>
                <li>• The antipode of Spain and Portugal is mostly in New Zealand</li>
                <li>• If you could drill straight through Earth&apos;s center, you&apos;d need to go about {Math.round(coreDistance)} km!</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
