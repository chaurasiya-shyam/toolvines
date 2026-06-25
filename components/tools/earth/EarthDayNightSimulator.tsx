'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Calendar, Clock, Compass, Play, Pause, RefreshCw, MapPin, Sun, Sunrise, Sunset, Timer, Sparkles, Info } from 'lucide-react';
import { trackError } from '@/lib/analytics/tool-events';

const CITY_PRESETS = [
  { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
  { name: 'New York, US', lat: 40.7128, lon: -74.0060 },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503 },
  { name: 'New Delhi, India', lat: 28.6139, lon: 77.2090 },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093 },
  { name: 'Cairo, Egypt', lat: 30.0444, lon: 31.2357 },
  { name: 'Tromsø, Norway (Polar)', lat: 69.6492, lon: 18.9553 },
  { name: 'Reykjavik, Iceland', lat: 64.1466, lon: -21.9426 },
  { name: 'São Paulo, Brazil', lat: -23.5505, lon: -46.6333 },
  { name: 'Johannesburg, South Africa', lat: -26.2041, lon: 28.0473 },
];

function calculateSolarMetrics(lat: number, lon: number, date: Date) {
  const latRad = (lat * Math.PI) / 180;
  
  const startOfYear = new Date(date.getFullYear(), 0, 1).getTime();
  const time = date.getTime();
  const dayOfYear = (time - startOfYear) / 86400000;
  
  const declinationDeg = 23.44 * Math.sin((360 / 365.25) * (dayOfYear - 80) * Math.PI / 180);
  const declinationRad = (declinationDeg * Math.PI) / 180;

  const B = (360 / 365.24) * (dayOfYear - 81) * Math.PI / 180;
  const EoT = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);

  const solarNoonUTC = 12 - lon / 15 - EoT / 60;

  const getHourAngle = (h0Deg: number) => {
    const h0Rad = (h0Deg * Math.PI) / 180;
    const cosH = (Math.sin(h0Rad) - Math.sin(latRad) * Math.sin(declinationRad)) /
                 (Math.cos(latRad) * Math.cos(declinationRad));
    if (cosH >= 1) return null; // Polar Night
    if (cosH <= -1) return 'polar_day'; // Polar Day
    return (Math.acos(cosH) * 180) / Math.PI;
  };

  const H_sunrise = getHourAngle(-0.833);
  
  let sunriseStr = '--:--';
  let sunsetStr = '--:--';
  let dayLengthStr = '--:--';
  let isPolarDay = false;
  let isPolarNight = false;

  const localOffset = -date.getTimezoneOffset() / 60;
  const toLocalString = (utcHours: number) => {
    let localHours = (utcHours + localOffset + 24) % 24;
    const h = Math.floor(localHours);
    const m = Math.floor((localHours - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  if (H_sunrise === 'polar_day') {
    isPolarDay = true;
    dayLengthStr = '24h 00m';
  } else if (H_sunrise === null) {
    isPolarNight = true;
    dayLengthStr = '00h 00m';
  } else {
    const sunriseUTC = solarNoonUTC - H_sunrise / 15;
    const sunsetUTC = solarNoonUTC + H_sunrise / 15;
    sunriseStr = toLocalString(sunriseUTC);
    sunsetStr = toLocalString(sunsetUTC);

    const lengthHours = (H_sunrise * 2) / 15;
    const lenH = Math.floor(lengthHours);
    const lenM = Math.floor((lengthHours - lenH) * 60);
    dayLengthStr = `${lenH}h ${lenM}m`;
  }

  // Golden Hour: Sun altitude between -4 and 6 degrees
  const H_6 = getHourAngle(6);
  const H_minus4 = getHourAngle(-4);
  let goldenHourStr = '--:-- - --:--';

  if (H_6 !== null && H_6 !== 'polar_day' && H_minus4 !== null && H_minus4 !== 'polar_day') {
    const startUTC = solarNoonUTC + H_6 / 15;
    const endUTC = solarNoonUTC + H_minus4 / 15;
    goldenHourStr = `${toLocalString(startUTC)} - ${toLocalString(endUTC)}`;
  } else if (isPolarDay) {
    goldenHourStr = 'N/A (24h Day)';
  } else if (isPolarNight) {
    goldenHourStr = 'N/A (Polar Night)';
  }

  // Blue Hour: Sun altitude between -6 and -4 degrees
  const H_minus6 = getHourAngle(-6);
  let blueHourStr = '--:-- - --:--';

  if (H_minus4 !== null && H_minus4 !== 'polar_day' && H_minus6 !== null && H_minus6 !== 'polar_day') {
    const startUTC = solarNoonUTC + H_minus4 / 15;
    const endUTC = solarNoonUTC + H_minus6 / 15;
    blueHourStr = `${toLocalString(startUTC)} - ${toLocalString(endUTC)}`;
  } else if (isPolarDay) {
    blueHourStr = 'N/A (24h Day)';
  } else if (isPolarNight) {
    blueHourStr = 'N/A (Polar Night)';
  }

  return {
    sunrise: sunriseStr,
    sunset: sunsetStr,
    dayLength: dayLengthStr,
    goldenHour: goldenHourStr,
    blueHour: blueHourStr,
    isPolarDay,
    isPolarNight
  };
}

export default function EarthDayNightSimulator() {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simDate, setSimDate] = useState<string>('2026-06-19');
  const [simTime, setSimTime] = useState<string>('12:00');
  const [timeOffsetHours, setTimeOffsetHours] = useState<number>(0);

  const [selectedCity, setSelectedCity] = useState<string>('New Delhi, India');
  const [customLat, setCustomLat] = useState<string>('28.6139');
  const [customLon, setCustomLon] = useState<string>('77.2090');

  // Leaflet references
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const terminatorLayerRef = useRef<any>(null);
  const subsolarMarkerRef = useRef<any>(null);
  const selectedLocationMarkerRef = useRef<any>(null);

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

  // Browser location detector
  const useBrowserLocation = () => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSelectedCity('Custom Location');
          setCustomLat(pos.coords.latitude.toFixed(4));
          setCustomLon(pos.coords.longitude.toFixed(4));
          if (mapRef.current) {
            mapRef.current.setView([pos.coords.latitude, pos.coords.longitude], 6);
          }
        },
        (err) => {
          trackError('day-night-simulator', `Geolocation failed: ${err.message}`);
          console.error('Could not retrieve location. Please input coordinates manually.');
        }
      );
    }
  };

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

  const activeCoordinates = useMemo(() => {
    if (selectedCity === 'Custom Location') {
      const lat = parseFloat(customLat) || 0;
      const lon = parseFloat(customLon) || 0;
      return { lat, lon };
    }
    const preset = CITY_PRESETS.find((c) => c.name === selectedCity);
    return preset ? { lat: preset.lat, lon: preset.lon } : { lat: 28.6139, lon: 77.2090 };
  }, [selectedCity, customLat, customLon]);

  const solarMetrics = useMemo(() => {
    const { lat, lon } = activeCoordinates;
    return calculateSolarMetrics(lat, lon, activeDate);
  }, [activeCoordinates, activeDate]);

  // Solar position and terminator coordinate calculations
  const terminatorData = useMemo(() => {
    const time = activeDate.getTime();
    const startOfYear = new Date(activeDate.getFullYear(), 0, 1).getTime();
    const dayOfYear = (time - startOfYear) / 86400000;
    
    // Solar declination (delta)
    const declination = 23.44 * Math.sin((360 / 365.25) * (dayOfYear - 80) * Math.PI / 180);

    // Greenwich Mean Sidereal Time + Equation of Time (EoT) correction
    const hours = activeDate.getUTCHours() + activeDate.getUTCMinutes() / 60 + activeDate.getUTCSeconds() / 3600;
    const B = (360 / 365.24) * (dayOfYear - 81) * Math.PI / 180;
    const EoT = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); // in minutes
    // Each minute of EoT shifts subsolar longitude by 0.25 degrees
    const sunLon = 180 - (hours / 24) * 360 - (EoT / 4);

    const sunPos = { lat: declination, lon: ((sunLon + 180) % 360) - 180 }; // normalize between -180 and 180

    // Compute great circle points for day/night terminator boundary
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

    // Draw Selected Location Marker
    if (selectedLocationMarkerRef.current) {
      map.removeLayer(selectedLocationMarkerRef.current);
    }
    const locationIcon = L.divIcon({
      className: 'custom-location-marker',
      html: `<div class="relative flex items-center justify-center">
               <div class="absolute w-5 h-5 bg-indigo-500 rounded-full opacity-45 animate-ping"></div>
               <div class="w-3.5 h-3.5 bg-indigo-400 border-2 border-white rounded-full shadow-lg"></div>
             </div>`,
      iconSize: [20, 20]
    });
    selectedLocationMarkerRef.current = L.marker([activeCoordinates.lat, activeCoordinates.lon], { icon: locationIcon })
      .bindPopup(`<div class="font-sans text-xs font-semibold">${selectedCity}<br>Lat: ${activeCoordinates.lat.toFixed(4)}°<br>Lon: ${activeCoordinates.lon.toFixed(4)}°</div>`)
      .addTo(map);

  }, [leafletLoaded, terminatorData, activeCoordinates, selectedCity]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Controls column */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Compass className="w-4 h-4 text-indigo-400" />
                Day & Night Controller
              </h3>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Simulated Date</label>
                  <input
                    type="date"
                    value={simDate}
                    onChange={(e) => setSimDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Simulated Time</label>
                  <input
                    type="time"
                    value={simTime}
                    onChange={(e) => setSimTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                  />
                </div>

                {/* Location Selection Presets */}
                <div>
                  <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                    Target Location
                  </label>
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all cursor-pointer font-sans"
                  >
                    {CITY_PRESETS.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    <option value="Custom Location">Custom Location...</option>
                  </select>
                </div>

                {selectedCity === 'Custom Location' && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-500 mb-1 uppercase">Latitude</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={customLat}
                        onChange={(e) => setCustomLat(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none transition-all font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-500 mb-1 uppercase">Longitude</label>
                      <input
                        type="number"
                        step="0.0001"
                        value={customLon}
                        onChange={(e) => setCustomLon(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none transition-all font-mono"
                      />
                    </div>
                  </div>
                )}

                {typeof window !== 'undefined' && navigator.geolocation && (
                  <button
                    onClick={useBrowserLocation}
                    type="button"
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 border border-slate-850 bg-slate-950 hover:bg-slate-900 text-slate-350 text-xs font-semibold rounded-lg transition-all active:scale-[0.98]"
                  >
                    <Compass className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Use Current Location</span>
                  </button>
                )}

                {/* Timeline slider for hours offset */}
                <div className="space-y-1.5 pt-2">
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

              {/* Numerical Solar Calculator Results */}
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-900 space-y-3">
                <div className="text-xs font-mono text-slate-500 border-b border-slate-900 pb-1.5 uppercase tracking-wide flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Solar Ephemeris</span>
                </div>
                
                {solarMetrics.isPolarDay && (
                  <div className="flex gap-2 p-2.5 bg-amber-950/20 border border-amber-500/20 text-amber-400 rounded-lg text-[10px] leading-relaxed font-mono">
                    <Sparkles className="w-4 h-4 flex-shrink-0" />
                    <span>Midnight Sun: 24 hours of continuous daylight. Sun does not set below horizon.</span>
                  </div>
                )}
                {solarMetrics.isPolarNight && (
                  <div className="flex gap-2 p-2.5 bg-slate-905/60 border border-slate-850 text-indigo-300 rounded-lg text-[10px] leading-relaxed font-mono">
                    <Info className="w-4 h-4 flex-shrink-0 animate-pulse" />
                    <span>Polar Night: 24 hours of continuous darkness. Sun does not rise above horizon.</span>
                  </div>
                )}

                {!solarMetrics.isPolarDay && !solarMetrics.isPolarNight && (
                  <div className="space-y-2 text-xs font-mono text-slate-400">
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Sunrise className="w-3.5 h-3.5 text-amber-405" />
                        SUNRISE:
                      </span>
                      <span className="text-slate-200 font-bold">{solarMetrics.sunrise}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Sunset className="w-3.5 h-3.5 text-rose-500" />
                        SUNSET:
                      </span>
                      <span className="text-slate-200 font-bold">{solarMetrics.sunset}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Timer className="w-3.5 h-3.5 text-sky-400" />
                        DAY LENGTH:
                      </span>
                      <span className="text-slate-200 font-bold">{solarMetrics.dayLength}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-slate-900/60 pt-1.5 mt-1.5">
                      <span className="text-[10px] text-slate-500">GOLDEN HOUR:</span>
                      <span className="text-[10px] text-amber-300 font-bold">{solarMetrics.goldenHour}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-slate-500">BLUE HOUR:</span>
                      <span className="text-[10px] text-sky-300 font-bold">{solarMetrics.blueHour}</span>
                    </div>
                  </div>
                )}
                
                <div className="text-[9px] font-mono text-slate-500 text-center italic pt-1 border-t border-slate-900/60">
                  Times adjusted to local browser timezone
                </div>
              </div>
            </div>

            {/* Play controls */}
            <div className="flex gap-2 mt-4 pt-3 border-t border-slate-900/60">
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
          <div className="lg:col-span-3 relative bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden h-[500px]">
            <div
              ref={mapContainerRef}
              className="w-full h-full min-h-[500px]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
