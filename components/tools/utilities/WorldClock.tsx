'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { getCoordinatesForTimezone } from './timezone-coordinates';

interface CityConfig {
  name: string;
  tz: string;
  flag: string;
  region: string;
}

const DEFAULT_CITIES: CityConfig[] = [
  { name: 'New York', tz: 'America/New_York', flag: '🇺🇸', region: 'Americas' },
  { name: 'London', tz: 'Europe/London', flag: '🇬🇧', region: 'Europe' },
  { name: 'Tokyo', tz: 'Asia/Tokyo', flag: '🇯🇵', region: 'Asia' },
  { name: 'Dubai', tz: 'Asia/Dubai', flag: '🇦🇪', region: 'Middle East' },
  { name: 'San Francisco', tz: 'America/Los_Angeles', flag: '🇺🇸', region: 'Americas' },
  { name: 'Mumbai', tz: 'Asia/Kolkata', flag: '🇮🇳', region: 'Asia' },
  { name: 'Sydney', tz: 'Australia/Sydney', flag: '🇦🇺', region: 'Pacific' },
  { name: 'Singapore', tz: 'Asia/Singapore', flag: '🇸🇬', region: 'Asia' },
  { name: 'Paris', tz: 'Europe/Paris', flag: '🇫🇷', region: 'Europe' },
  { name: 'São Paulo', tz: 'America/Sao_Paulo', flag: '🇧🇷', region: 'Americas' },
];

function getFlagAndRegion(tz: string): { flag: string; region: string } {
  const parts = tz.split('/');
  const region = parts[0] || 'Global';
  
  // Basic emoji flags for popular regions
  if (tz.includes('New_York') || tz.includes('Los_Angeles') || tz.includes('Chicago') || tz.includes('Denver')) {
    return { flag: '🇺🇸', region: 'Americas' };
  }
  if (tz.includes('London')) return { flag: '🇬🇧', region: 'Europe' };
  if (tz.includes('Tokyo')) return { flag: '🇯🇵', region: 'Asia' };
  if (tz.includes('Kolkata')) return { flag: '🇮🇳', region: 'Asia' };
  if (tz.includes('Dubai')) return { flag: '🇦🇪', region: 'Middle East' };
  if (tz.includes('Sydney') || tz.includes('Melbourne')) return { flag: '🇦🇺', region: 'Pacific' };
  if (tz.includes('Singapore')) return { flag: '🇸🇬', region: 'Asia' };
  if (tz.includes('Paris') || tz.includes('Berlin') || tz.includes('Rome') || tz.includes('Madrid')) {
    return { flag: '🇪🇺', region: 'Europe' };
  }
  if (tz.includes('Sao_Paulo')) return { flag: '🇧🇷', region: 'Americas' };
  if (tz.includes('Cairo') || tz.includes('Johannesburg')) return { flag: '🇿🇦', region: 'Africa' };
  if (tz.includes('Hong_Kong')) return { flag: '🇭🇰', region: 'Asia' };
  
  let emoji = '🌐';
  if (region === 'America') emoji = '🌎';
  else if (region === 'Europe') emoji = '🇪🇺';
  else if (region === 'Asia') emoji = '🌏';
  else if (region === 'Africa') emoji = '🌍';
  else if (region === 'Australia') emoji = '🇦🇺';
  else if (region === 'Pacific') emoji = '🏝️';
  else if (region === 'Atlantic') emoji = '🌊';
  
  return { flag: emoji, region };
}

function formatTime(tz: string, now: Date, hour12: boolean) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12,
  }).format(now);
}

function formatDate(tz: string, now: Date) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(now);
}

function getTzAbbr(tz: string, now: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(now);
  return parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
}

function getHour(tz: string, now: Date) {
  return parseInt(
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hour12: false }).format(now),
    10,
  );
}

function isDaytime(hour: number) {
  return hour >= 7 && hour < 19;
}

function getOffsetMinutes(tz: string, date: Date): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const getVal = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
    const year = getVal('year');
    const month = getVal('month');
    const day = getVal('day');
    let hour = getVal('hour');
    const minute = getVal('minute');
    if (hour === 24) hour = 0;

    const localUtc = Date.UTC(year, month - 1, day, hour, minute);
    const actualUtc = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes()
    );
    return Math.round((localUtc - actualUtc) / 60000);
  } catch {
    return 0;
  }
}

function isDSTActive(tz: string, date: Date): boolean {
  try {
    const dJan = new Date(date.getFullYear(), 0, 1);
    const offsetJan = getOffsetMinutes(tz, dJan);

    const dJul = new Date(date.getFullYear(), 6, 1);
    const offsetJul = getOffsetMinutes(tz, dJul);

    const currentOffset = getOffsetMinutes(tz, date);
    const maxOffset = Math.max(offsetJan, offsetJul);
    const minOffset = Math.min(offsetJan, offsetJul);

    if (maxOffset === minOffset) return false;
    return currentOffset === maxOffset;
  } catch {
    return false;
  }
}

export default function WorldClock() {
  const [now, setNow] = useState<Date | null>(() => {
    if (typeof window === 'undefined') return null;
    return new Date();
  });
  const [cities, setCities] = useState<CityConfig[]>(() => {
    let baseList = DEFAULT_CITIES;
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('tv_world_clock_cities');
      if (saved) {
        try {
          baseList = JSON.parse(saved);
        } catch {}
      }
    }
    try {
      const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (localTz) {
        const filtered = baseList.filter((c) => c.tz !== localTz);
        const { flag, region } = getFlagAndRegion(localTz);
        const localCityName = localTz.split('/').pop()?.replace(/_/g, ' ') || 'My Location';
        return [
          { name: `${localCityName} (Local)`, tz: localTz, flag, region },
          ...filtered,
        ];
      }
    } catch {}
    return baseList;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [use12Hour, setUse12Hour] = useState(true);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // View state: 'split' = map side-by-side with clocks list, 'grid' = original clocks dashboard grid
  const [viewMode, setViewMode] = useState<'split' | 'grid'>('split');

  // Leaflet state & refs
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});

  // Hover sync state
  const [hoveredTz, setHoveredTz] = useState<string | null>(null);

  // Set interval timer
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Save to local storage whenever list changes
  const saveCities = (updated: CityConfig[]) => {
    setCities(updated);
    localStorage.setItem('tv_world_clock_cities', JSON.stringify(updated));
  };

  // List of all timezones supported by browser
  const allTimezones = useMemo(() => {
    try {
      return Intl.supportedValuesOf('timeZone');
    } catch {
      // Fallback list of common timezones if supportedValuesOf is not supported
      return [
        'UTC', 'America/New_York', 'America/Los_Angeles', 'America/Chicago', 
        'Europe/London', 'Europe/Paris', 'Europe/Berlin', 
        'Asia/Tokyo', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Dubai',
        'Australia/Sydney', 'Pacific/Auckland', 'America/Sao_Paulo'
      ];
    }
  }, []);

  // Filter timezones based on query
  const filteredTimezones = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const lower = searchQuery.toLowerCase();
    return allTimezones
      .filter((tz) => tz.toLowerCase().includes(lower))
      .slice(0, 10); // Limit to top 10 matches
  }, [searchQuery, allTimezones]);

  const handleAddCity = (tz: string) => {
    if (cities.some((c) => c.tz === tz)) {
      setSearchQuery('');
      setShowAddMenu(false);
      setActiveIndex(-1);
      return;
    }
    const name = tz.split('/').pop()?.replace(/_/g, ' ') || tz;
    const { flag, region } = getFlagAndRegion(tz);
    const updated = [...cities, { name, tz, flag, region }];
    saveCities(updated);
    setSearchQuery('');
    setShowAddMenu(false);
    setActiveIndex(-1);

    // Pan map to new city if split view is active
    setTimeout(() => {
      if (viewMode === 'split' && mapRef.current && now) {
        const coords = getCoordinatesForTimezone(tz, now);
        mapRef.current.setView(coords, 4, { animate: true, duration: 1.2 });
      }
    }, 100);
  };

  const handleRemoveCity = (tz: string) => {
    const updated = cities.filter((c) => c.tz !== tz);
    saveCities(updated);
  };

  const handleReset = () => {
    saveCities(DEFAULT_CITIES);
  };

  // Setup Leaflet client-side
  useEffect(() => {
    if (typeof window !== 'undefined') {
      import('leaflet').then((L) => {
        LRef.current = L;
        setLeafletLoaded(true);
      });
    }
  }, []);

  // Initialize Map Instance & Cleanup
  useEffect(() => {
    if (viewMode !== 'split' || !leafletLoaded || !mapContainerRef.current) {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersRef.current = {};
      }
      return;
    }

    const L = LRef.current;

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: true
      }).setView([20, 0], 2);

      const darkLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CARTO &copy; OpenStreetMap'
      });
      darkLayer.addTo(map);

      mapRef.current = map;
    }
  }, [leafletLoaded, viewMode]);

  // Clean up map on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Draw & Update Map Markers dynamically
  useEffect(() => {
    if (viewMode !== 'split' || !leafletLoaded || !mapRef.current || !now) return;
    const L = LRef.current;
    const map = mapRef.current;

    cities.forEach((city) => {
      const coords = getCoordinatesForTimezone(city.tz, now!);
      const hour = getHour(city.tz, now!);
      const day = isDaytime(hour);
      const tzAbbr = getTzAbbr(city.tz, now!);
      const isLocal = city.name.includes('(Local)');
      const dst = isDSTActive(city.tz, now!);
      const timeStr = formatTime(city.tz, now!, use12Hour);
      const dateStr = formatDate(city.tz, now!);

      const isHovered = hoveredTz === city.tz;

      const markerHtml = `
        <div class="relative flex items-center justify-center">
          <div class="absolute w-8 h-8 rounded-full transition-all duration-200 ${
            isHovered 
              ? 'bg-indigo-500 scale-125 opacity-70' 
              : isLocal
                ? 'bg-indigo-400 opacity-40'
                : day 
                  ? 'bg-amber-400 opacity-30' 
                  : 'bg-indigo-600 opacity-30'
          }"></div>
          <div class="relative w-5 h-5 rounded-full border-2 shadow-lg flex items-center justify-center text-xs transition-all duration-200 ${
            isHovered 
              ? 'bg-indigo-400 border-white scale-110 shadow-indigo-500/50' 
              : isLocal
                ? 'bg-indigo-50 border-indigo-200 shadow-indigo-500/30'
                : day 
                  ? 'bg-amber-500 border-amber-200 shadow-amber-500/30 animate-pulse' 
                  : 'bg-indigo-950 border-indigo-800 shadow-black/50'
          }" style="font-size: 10px;">
            ${city.flag}
          </div>
        </div>
      `;

      const tooltipContent = `
        <div class="p-2 min-w-[130px] text-slate-800 font-sans">
          <div class="flex items-center gap-1 mb-1">
            <span class="text-sm">${city.flag}</span>
            <span class="font-bold text-xs text-slate-800 truncate max-w-[90px]">${city.name}</span>
            ${isLocal ? '<span class="text-[8px] bg-indigo-50 text-indigo-600 border border-indigo-100 px-0.5 rounded font-semibold whitespace-nowrap">Local</span>' : ''}
            ${dst ? '<span class="text-[8px] bg-amber-50 text-amber-600 border border-amber-100 px-0.5 rounded font-semibold whitespace-nowrap">DST</span>' : ''}
          </div>
          <div class="font-mono font-bold text-sm text-indigo-600">${timeStr}</div>
          <div class="text-[10px] text-slate-400 mt-0.5">${dateStr} (${tzAbbr})</div>
          <div class="text-[9px] text-slate-400 truncate max-w-[110px]" title="${city.tz}">${city.tz}</div>
        </div>
      `;

      if (!markersRef.current[city.tz]) {
        const icon = L.divIcon({
          className: 'custom-world-clock-marker',
          html: markerHtml,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        const marker = L.marker(coords, { icon }).addTo(map);

        marker.bindTooltip(tooltipContent, {
          direction: 'top',
          offset: [0, -10],
          className: 'custom-leaflet-tooltip bg-white border border-slate-100 shadow-lg rounded-xl p-0'
        });

        marker.on('mouseover', () => {
          setHoveredTz(city.tz);
          marker.openTooltip();
        });
        marker.on('mouseout', () => {
          setHoveredTz(null);
          marker.closeTooltip();
        });

        markersRef.current[city.tz] = marker;
      } else {
        const marker = markersRef.current[city.tz];
        marker.setLatLng(coords);
        
        const icon = L.divIcon({
          className: 'custom-world-clock-marker',
          html: markerHtml,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });
        marker.setIcon(icon);
        marker.setTooltipContent(tooltipContent);

        if (isHovered) {
          if (!marker.isTooltipOpen()) {
            marker.openTooltip();
          }
        } else {
          if (marker.isTooltipOpen() && hoveredTz !== city.tz) {
            marker.closeTooltip();
          }
        }
      }
    });

    // Cleanup markers for removed cities
    const activeTzs = new Set(cities.map(c => c.tz));
    Object.keys(markersRef.current).forEach((tz) => {
      if (!activeTzs.has(tz)) {
        map.removeLayer(markersRef.current[tz]);
        delete markersRef.current[tz];
      }
    });
  }, [cities, now, use12Hour, leafletLoaded, hoveredTz, viewMode]);

  const copyText =
    now
      ? cities.map((c) => `${c.name}: ${formatTime(c.tz, now!, use12Hour)} (${getTzAbbr(c.tz, now!)})`).join('\n')
      : '';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        
        {/* Controls Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌍</span>
            <div>
              <h2 className="font-semibold text-slate-800">Global World Clock</h2>
              <p className="text-xs text-slate-500">Track and compare timezones in real time</p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            {/* View switcher tabs */}
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 mr-2">
              <button
                onClick={() => setViewMode('split')}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                  viewMode === 'split'
                    ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/50'
                    : 'text-slate-500 hover:text-slate-800 border border-transparent'
                }`}
              >
                🌏 Map View
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                  viewMode === 'grid'
                    ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/50'
                    : 'text-slate-500 hover:text-slate-800 border border-transparent'
                }`}
              >
                📊 Grid View
              </button>
            </div>

            <button
              onClick={() => setUse12Hour(!use12Hour)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-100"
            >
              Format: {use12Hour ? '12-Hour' : '24-Hour'}
            </button>
            <button
              onClick={handleReset}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-100"
            >
              Reset Defaults
            </button>
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-600">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live
            </div>
            <CopyBtn value={copyText} disabled={!now} />
          </div>
        </div>

        {/* Add City Interface */}
        <div className="mb-5 relative">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search and add any city/timezone (e.g. Paris, Tokyo, UTC)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowAddMenu(true);
                setActiveIndex(-1);
              }}
              onFocus={() => setShowAddMenu(true)}
              onKeyDown={(e) => {
                if (!showAddMenu || filteredTimezones.length === 0) return;
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActiveIndex((prev) => (prev + 1) % filteredTimezones.length);
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveIndex((prev) => (prev - 1 + filteredTimezones.length) % filteredTimezones.length);
                } else if (e.key === 'Enter') {
                  if (activeIndex >= 0 && activeIndex < filteredTimezones.length) {
                    e.preventDefault();
                    handleAddCity(filteredTimezones[activeIndex]);
                  }
                } else if (e.key === 'Escape') {
                  setShowAddMenu(false);
                  setActiveIndex(-1);
                }
              }}
              className="tv-input flex-1"
              role="combobox"
              aria-expanded={showAddMenu && filteredTimezones.length > 0}
              aria-autocomplete="list"
              aria-controls="timezone-listbox"
              aria-activedescendant={activeIndex >= 0 ? `timezone-option-${activeIndex}` : undefined}
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setShowAddMenu(false);
                  setActiveIndex(-1);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
              >
                Clear
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown */}
          {showAddMenu && filteredTimezones.length > 0 && (
            <div
              id="timezone-listbox"
              role="listbox"
              aria-label="Timezone suggestions"
              className="absolute left-0 right-0 z-10 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg"
            >
              {filteredTimezones.map((tz, index) => (
                <button
                  key={tz}
                  id={`timezone-option-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  type="button"
                  onClick={() => handleAddCity(tz)}
                  className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors focus:bg-indigo-50 focus:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    index === activeIndex
                      ? 'bg-indigo-50 text-indigo-600 ring-2 ring-indigo-500'
                      : 'hover:bg-indigo-50 hover:text-indigo-600'
                  }`}
                >
                  <span className="font-mono">{tz}</span>
                  <span className="text-xs text-slate-400">{getFlagAndRegion(tz).flag} Add</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Dynamic Clocks Container */}
        {!now ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cities.map((c) => (
              <div key={c.tz} className="h-28 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : cities.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            No cities added yet. Search a city above or reset to defaults.
          </div>
        ) : viewMode === 'split' ? (
          /* Split Layout (Interactive Map + Scrollable Clocks List) */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left: Map */}
            <div className="lg:col-span-2 relative h-[380px] lg:h-[450px] rounded-xl overflow-hidden border border-slate-200 bg-slate-950 shadow-inner z-0">
              <div ref={mapContainerRef} className="w-full h-full" />
              {!leafletLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 text-slate-400 gap-2">
                  <span className="text-3xl animate-pulse">🌏</span>
                  <span className="text-[10px] font-semibold tracking-wider">LOADING TIMEZONE MAP...</span>
                </div>
              )}
            </div>

            {/* Right: Scrollable Clocks list */}
            <div className="lg:col-span-1 flex flex-col h-[380px] lg:h-[450px]">
              <div className="mb-2 flex items-center justify-between text-[10px] text-slate-400 font-bold tracking-wider px-1">
                <span>DASHBOARD CITIES ({cities.length})</span>
                <span>CLICK TO CENTER MAP</span>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {cities.map((city) => {
                  const hour = getHour(city.tz, now!);
                  const day = isDaytime(hour);
                  const tzAbbr = getTzAbbr(city.tz, now!);
                  const isLocal = city.name.includes('(Local)');
                  const dst = isDSTActive(city.tz, now!);
                  const isHovered = hoveredTz === city.tz;

                  return (
                    <div
                      key={city.tz}
                      onMouseEnter={() => setHoveredTz(city.tz)}
                      onMouseLeave={() => setHoveredTz(null)}
                      onClick={() => {
                        if (mapRef.current) {
                          const coords = getCoordinatesForTimezone(city.tz, now!);
                          mapRef.current.setView(coords, 5, { animate: true, duration: 1 });
                          const marker = markersRef.current[city.tz];
                          if (marker) {
                            marker.openTooltip();
                          }
                        }
                      }}
                      className={`group relative overflow-hidden rounded-xl border p-3 transition-all duration-200 cursor-pointer ${
                        isHovered 
                          ? 'border-indigo-400 bg-indigo-50/20 shadow-sm ring-1 ring-indigo-300/40' 
                          : isLocal
                            ? 'border-indigo-200 bg-indigo-50/5 hover:border-indigo-300'
                            : 'border-slate-100 bg-gradient-to-r from-slate-50 to-white hover:border-indigo-200 hover:shadow-sm'
                      }`}
                    >
                      {/* Day/Night side indicator bar */}
                      <div
                        className={`absolute inset-y-0 left-0 w-1 transition-all ${
                          day 
                            ? 'bg-gradient-to-b from-amber-400 to-orange-400' 
                            : 'bg-gradient-to-b from-indigo-400 to-violet-500'
                        }`}
                      />

                      <div className="pl-2 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-lg">{city.flag}</span>
                            <h3 className="text-xs font-semibold text-slate-700 truncate" title={city.name}>
                              {city.name}
                            </h3>
                            {dst && (
                              <span className="text-[8px] bg-amber-50 text-amber-700 border border-amber-100 px-1 py-0.2 rounded font-semibold">
                                DST
                              </span>
                            )}
                            {isLocal && (
                              <span className="text-[8px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-1 py-0.2 rounded font-semibold">
                                Local
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 truncate">
                            {formatDate(city.tz, now!)} · {tzAbbr}
                          </p>
                        </div>

                        <div className="text-right min-w-[70px]">
                          <p className="font-mono text-xs font-bold tracking-tight text-slate-800 group-hover:text-indigo-600 transition-colors">
                            {formatTime(city.tz, now!, use12Hour)}
                          </p>
                          <span className={`text-[9px] font-medium ${day ? 'text-amber-500' : 'text-indigo-400'}`}>
                            {day ? '☀️ Day' : '🌙 Night'}
                          </span>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveCity(city.tz);
                          }}
                          className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-500 transition-all"
                          title="Remove from dashboard"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Grid Layout (Original Clocks Grid view) */
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cities.map((city) => {
              const hour = getHour(city.tz, now!);
              const day = isDaytime(hour);
              const tzAbbr = getTzAbbr(city.tz, now!);
              const isLocal = city.name.includes('(Local)');
              const dst = isDSTActive(city.tz, now!);
              const isHovered = hoveredTz === city.tz;

              return (
                <div
                  key={city.tz}
                  onMouseEnter={() => setHoveredTz(city.tz)}
                  onMouseLeave={() => setHoveredTz(null)}
                  className={`group relative overflow-hidden rounded-xl border p-4 transition-all duration-200 hover:shadow-md ${
                    isHovered
                      ? 'border-indigo-400 bg-indigo-50/20 shadow-md ring-1 ring-indigo-300'
                      : isLocal 
                        ? 'border-indigo-300 bg-gradient-to-br from-indigo-50/40 via-slate-50 to-white shadow-sm ring-1 ring-indigo-200/50' 
                        : 'border-slate-100 bg-gradient-to-br from-slate-50 to-white hover:border-indigo-200'
                  }`}
                >
                  {/* Day/Night indicator bar */}
                  <div
                    className={`absolute inset-x-0 top-0 h-0.5 transition-all ${
                      day 
                        ? 'bg-gradient-to-r from-amber-400 to-orange-400' 
                        : 'bg-gradient-to-r from-indigo-400 to-violet-500'
                    }`}
                  />
                  
                  {/* Top row */}
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xl" title={city.region}>{city.flag}</span>
                      {dst && (
                        <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-200 px-1 py-0.5 rounded font-semibold whitespace-nowrap">
                          ☀️ DST
                        </span>
                      )}
                      {isLocal && (
                        <span className="text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-1 py-0.5 rounded font-semibold whitespace-nowrap">
                          Local
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${day ? 'text-amber-500' : 'text-indigo-400'}`}>
                        {day ? '☀️ Day' : '🌙 Night'}
                      </span>
                      <button
                        onClick={() => handleRemoveCity(city.tz)}
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-500 transition-all"
                        title="Remove from dashboard"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* City Name & TZ */}
                  <h3 className="text-sm font-semibold text-slate-700 truncate" title={city.name}>
                    {city.name}
                  </h3>
                  
                  {/* Local Time Display */}
                  <p className="mt-1 font-mono text-lg font-bold tracking-tight text-slate-800 group-hover:text-indigo-600 transition-colors">
                    {formatTime(city.tz, now!, use12Hour)}
                  </p>
                  
                  {/* Footer (Date & Abbr) */}
                  <div className="mt-2 flex items-center justify-between border-t border-slate-50 pt-2 text-[10px]">
                    <span className="text-slate-400">{formatDate(city.tz, now!)}</span>
                    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-medium text-slate-500" title={city.tz}>
                      {tzAbbr}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
        <p>
          ⚡ Fully customizable dashboard. Search from over <strong>400+ native IANA timezones</strong> globally. 
          Your dashboard saves automatically to your browser&apos;s <code>localStorage</code>.
        </p>
      </div>
    </div>
  );
}
