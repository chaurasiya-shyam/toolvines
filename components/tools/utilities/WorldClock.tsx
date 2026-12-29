'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { getCoordinatesForTimezone, CITY_SEARCH_MAP } from './timezone-coordinates';
import { createResilientTileLayer } from '@/lib/maps/leaflet-tiles';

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

// Country/city flag + region lookup
const TZ_META: Record<string, { flag: string; region: string }> = {
  'America/New_York': { flag: '🇺🇸', region: 'Americas' },
  'America/Los_Angeles': { flag: '🇺🇸', region: 'Americas' },
  'America/Chicago': { flag: '🇺🇸', region: 'Americas' },
  'America/Denver': { flag: '🇺🇸', region: 'Americas' },
  'America/Phoenix': { flag: '🇺🇸', region: 'Americas' },
  'America/Anchorage': { flag: '🇺🇸', region: 'Americas' },
  'America/Detroit': { flag: '🇺🇸', region: 'Americas' },
  'America/Toronto': { flag: '🇨🇦', region: 'Americas' },
  'America/Vancouver': { flag: '🇨🇦', region: 'Americas' },
  'America/Montreal': { flag: '🇨🇦', region: 'Americas' },
  'America/Edmonton': { flag: '🇨🇦', region: 'Americas' },
  'America/Winnipeg': { flag: '🇨🇦', region: 'Americas' },
  'America/Halifax': { flag: '🇨🇦', region: 'Americas' },
  'America/Mexico_City': { flag: '🇲🇽', region: 'Americas' },
  'America/Monterrey': { flag: '🇲🇽', region: 'Americas' },
  'America/Bogota': { flag: '🇨🇴', region: 'Americas' },
  'America/Lima': { flag: '🇵🇪', region: 'Americas' },
  'America/Santiago': { flag: '🇨🇱', region: 'Americas' },
  'America/Sao_Paulo': { flag: '🇧🇷', region: 'Americas' },
  'America/Argentina/Buenos_Aires': { flag: '🇦🇷', region: 'Americas' },
  'America/Buenos_Aires': { flag: '🇦🇷', region: 'Americas' },
  'America/Caracas': { flag: '🇻🇪', region: 'Americas' },
  'America/Havana': { flag: '🇨🇺', region: 'Americas' },
  'America/Panama': { flag: '🇵🇦', region: 'Americas' },
  'America/Costa_Rica': { flag: '🇨🇷', region: 'Americas' },
  'America/Guatemala': { flag: '🇬🇹', region: 'Americas' },
  'America/Montevideo': { flag: '🇺🇾', region: 'Americas' },
  'Europe/London': { flag: '🇬🇧', region: 'Europe' },
  'Europe/Paris': { flag: '🇫🇷', region: 'Europe' },
  'Europe/Berlin': { flag: '🇩🇪', region: 'Europe' },
  'Europe/Madrid': { flag: '🇪🇸', region: 'Europe' },
  'Europe/Rome': { flag: '🇮🇹', region: 'Europe' },
  'Europe/Amsterdam': { flag: '🇳🇱', region: 'Europe' },
  'Europe/Brussels': { flag: '🇧🇪', region: 'Europe' },
  'Europe/Vienna': { flag: '🇦🇹', region: 'Europe' },
  'Europe/Zurich': { flag: '🇨🇭', region: 'Europe' },
  'Europe/Stockholm': { flag: '🇸🇪', region: 'Europe' },
  'Europe/Oslo': { flag: '🇳🇴', region: 'Europe' },
  'Europe/Copenhagen': { flag: '🇩🇰', region: 'Europe' },
  'Europe/Helsinki': { flag: '🇫🇮', region: 'Europe' },
  'Europe/Warsaw': { flag: '🇵🇱', region: 'Europe' },
  'Europe/Prague': { flag: '🇨🇿', region: 'Europe' },
  'Europe/Budapest': { flag: '🇭🇺', region: 'Europe' },
  'Europe/Bucharest': { flag: '🇷🇴', region: 'Europe' },
  'Europe/Athens': { flag: '🇬🇷', region: 'Europe' },
  'Europe/Sofia': { flag: '🇧🇬', region: 'Europe' },
  'Europe/Kyiv': { flag: '🇺🇦', region: 'Europe' },
  'Europe/Kiev': { flag: '🇺🇦', region: 'Europe' },
  'Europe/Moscow': { flag: '🇷🇺', region: 'Europe' },
  'Europe/Istanbul': { flag: '🇹🇷', region: 'Europe' },
  'Europe/Dublin': { flag: '🇮🇪', region: 'Europe' },
  'Europe/Lisbon': { flag: '🇵🇹', region: 'Europe' },
  'Europe/Belgrade': { flag: '🇷🇸', region: 'Europe' },
  'Europe/Zagreb': { flag: '🇭🇷', region: 'Europe' },
  'Europe/Vilnius': { flag: '🇱🇹', region: 'Europe' },
  'Europe/Riga': { flag: '🇱🇻', region: 'Europe' },
  'Europe/Tallinn': { flag: '🇪🇪', region: 'Europe' },
  'Europe/Minsk': { flag: '🇧🇾', region: 'Europe' },
  'Europe/Reykjavik': { flag: '🇮🇸', region: 'Europe' },
  'Atlantic/Reykjavik': { flag: '🇮🇸', region: 'Europe' },
  'Asia/Dubai': { flag: '🇦🇪', region: 'Middle East' },
  'Asia/Riyadh': { flag: '🇸🇦', region: 'Middle East' },
  'Asia/Kuwait': { flag: '🇰🇼', region: 'Middle East' },
  'Asia/Bahrain': { flag: '🇧🇭', region: 'Middle East' },
  'Asia/Qatar': { flag: '🇶🇦', region: 'Middle East' },
  'Asia/Muscat': { flag: '🇴🇲', region: 'Middle East' },
  'Asia/Jerusalem': { flag: '🇮🇱', region: 'Middle East' },
  'Asia/Beirut': { flag: '🇱🇧', region: 'Middle East' },
  'Asia/Amman': { flag: '🇯🇴', region: 'Middle East' },
  'Asia/Baghdad': { flag: '🇮🇶', region: 'Middle East' },
  'Asia/Tehran': { flag: '🇮🇷', region: 'Middle East' },
  'Asia/Kolkata': { flag: '🇮🇳', region: 'Asia' },
  'Asia/Tokyo': { flag: '🇯🇵', region: 'Asia' },
  'Asia/Shanghai': { flag: '🇨🇳', region: 'Asia' },
  'Asia/Singapore': { flag: '🇸🇬', region: 'Asia' },
  'Asia/Hong_Kong': { flag: '🇭🇰', region: 'Asia' },
  'Asia/Seoul': { flag: '🇰🇷', region: 'Asia' },
  'Asia/Bangkok': { flag: '🇹🇭', region: 'Asia' },
  'Asia/Taipei': { flag: '🇹🇼', region: 'Asia' },
  'Asia/Kuala_Lumpur': { flag: '🇲🇾', region: 'Asia' },
  'Asia/Jakarta': { flag: '🇮🇩', region: 'Asia' },
  'Asia/Manila': { flag: '🇵🇭', region: 'Asia' },
  'Asia/Karachi': { flag: '🇵🇰', region: 'Asia' },
  'Asia/Dhaka': { flag: '🇧🇩', region: 'Asia' },
  'Asia/Colombo': { flag: '🇱🇰', region: 'Asia' },
  'Asia/Kathmandu': { flag: '🇳🇵', region: 'Asia' },
  'Asia/Yangon': { flag: '🇲🇲', region: 'Asia' },
  'Asia/Kabul': { flag: '🇦🇫', region: 'Asia' },
  'Asia/Baku': { flag: '🇦🇿', region: 'Asia' },
  'Asia/Tbilisi': { flag: '🇬🇪', region: 'Asia' },
  'Asia/Tashkent': { flag: '🇺🇿', region: 'Asia' },
  'Asia/Almaty': { flag: '🇰🇿', region: 'Asia' },
  'Asia/Ho_Chi_Minh': { flag: '🇻🇳', region: 'Asia' },
  'Asia/Ulaanbaatar': { flag: '🇲🇳', region: 'Asia' },
  'Africa/Cairo': { flag: '🇪🇬', region: 'Africa' },
  'Africa/Johannesburg': { flag: '🇿🇦', region: 'Africa' },
  'Africa/Lagos': { flag: '🇳🇬', region: 'Africa' },
  'Africa/Nairobi': { flag: '🇰🇪', region: 'Africa' },
  'Africa/Casablanca': { flag: '🇲🇦', region: 'Africa' },
  'Africa/Algiers': { flag: '🇩🇿', region: 'Africa' },
  'Africa/Tunis': { flag: '🇹🇳', region: 'Africa' },
  'Africa/Khartoum': { flag: '🇸🇩', region: 'Africa' },
  'Africa/Addis_Ababa': { flag: '🇪🇹', region: 'Africa' },
  'Africa/Dar_es_Salaam': { flag: '🇹🇿', region: 'Africa' },
  'Africa/Accra': { flag: '🇬🇭', region: 'Africa' },
  'Africa/Dakar': { flag: '🇸🇳', region: 'Africa' },
  'Africa/Kampala': { flag: '🇺🇬', region: 'Africa' },
  'Africa/Kinshasa': { flag: '🇨🇩', region: 'Africa' },
  'Africa/Luanda': { flag: '🇦🇴', region: 'Africa' },
  'Australia/Sydney': { flag: '🇦🇺', region: 'Pacific' },
  'Australia/Melbourne': { flag: '🇦🇺', region: 'Pacific' },
  'Australia/Brisbane': { flag: '🇦🇺', region: 'Pacific' },
  'Australia/Perth': { flag: '🇦🇺', region: 'Pacific' },
  'Australia/Adelaide': { flag: '🇦🇺', region: 'Pacific' },
  'Australia/Darwin': { flag: '🇦🇺', region: 'Pacific' },
  'Pacific/Auckland': { flag: '🇳🇿', region: 'Pacific' },
  'Pacific/Fiji': { flag: '🇫🇯', region: 'Pacific' },
  'Pacific/Guam': { flag: '🇬🇺', region: 'Pacific' },
  'Pacific/Honolulu': { flag: '🇺🇸', region: 'Pacific' },
  'UTC': { flag: '🌐', region: 'Global' },
  'GMT': { flag: '🌐', region: 'Global' },
};

function getFlagAndRegion(tz: string): { flag: string; region: string } {
  if (TZ_META[tz]) return TZ_META[tz];
  const parts = tz.split('/');
  const region = parts[0] || 'Global';
  let flag = '🌐';
  if (region === 'America') flag = '🌎';
  else if (region === 'Europe') flag = '🇪🇺';
  else if (region === 'Asia') flag = '🌏';
  else if (region === 'Africa') flag = '🌍';
  else if (region === 'Australia') flag = '🇦🇺';
  else if (region === 'Pacific') flag = '🏝️';
  else if (region === 'Atlantic') flag = '🌊';
  return { flag, region };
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
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const getVal = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
    const year = getVal('year'), month = getVal('month'), day = getVal('day');
    let hour = getVal('hour'); const minute = getVal('minute');
    if (hour === 24) hour = 0;
    const localUtc = Date.UTC(year, month - 1, day, hour, minute);
    const actualUtc = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), date.getUTCHours(), date.getUTCMinutes());
    return Math.round((localUtc - actualUtc) / 60000);
  } catch { return 0; }
}

function isDSTActive(tz: string, date: Date): boolean {
  try {
    const dJan = new Date(date.getFullYear(), 0, 1);
    const dJul = new Date(date.getFullYear(), 6, 1);
    const offsetJan = getOffsetMinutes(tz, dJan);
    const offsetJul = getOffsetMinutes(tz, dJul);
    const currentOffset = getOffsetMinutes(tz, date);
    const maxOffset = Math.max(offsetJan, offsetJul);
    const minOffset = Math.min(offsetJan, offsetJul);
    if (maxOffset === minOffset) return false;
    return currentOffset === maxOffset;
  } catch { return false; }
}

// ─── Search result type ────────────────────────────────────────────────────
interface SearchResult {
  tz: string;
  cityName: string;   // human-readable city name (e.g. "New York")
  flag: string;
  region: string;
}

export default function WorldClock() {
  const [now, setNow] = useState<Date | null>(null);
  const [cities, setCities] = useState<CityConfig[]>(DEFAULT_CITIES);

  // Safely load preferences and local timezone on mount
  useEffect(() => {
    setNow(new Date());

    let baseList = DEFAULT_CITIES;
    const saved = localStorage.getItem('tv_world_clock_cities');
    if (saved) {
      try {
        baseList = JSON.parse(saved);
      } catch {}
    }

    try {
      const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (localTz) {
        const filtered = baseList.filter((c) => c.tz !== localTz);
        const { flag, region } = getFlagAndRegion(localTz);
        const localCityName = localTz.split('/').pop()?.replace(/_/g, ' ') || 'My Location';
        setCities([{ name: `${localCityName} (Local)`, tz: localTz, flag, region }, ...filtered]);
        return;
      }
    } catch {}
    setCities(baseList);
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [use12Hour, setUse12Hour] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = localStorage.getItem('tv_wc_12h');
    return saved !== null ? saved === '1' : true;
  });
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [viewMode, setViewMode] = useState<'split' | 'grid'>('split');
  const [showBizHours, setShowBizHours] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Leaflet state & refs
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const LRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const [hoveredTz, setHoveredTz] = useState<string | null>(null);
  const [mapCollapsed, setMapCollapsed] = useState(true);

  // ─── Tick clock ────────────────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // ─── Save to localStorage ──────────────────────────────────────────────────
  const saveCities = (updated: CityConfig[]) => {
    setCities(updated);
    localStorage.setItem('tv_world_clock_cities', JSON.stringify(updated));
  };

  // ─── All IANA timezones (lazy, cached) ────────────────────────────────────
  const allTimezones = useMemo(() => {
    try { return Intl.supportedValuesOf('timeZone'); } catch {
      return ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris',
        'Asia/Tokyo', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Dubai', 'Australia/Sydney'];
    }
  }, []);

  // ─── Smart search: city names + IANA timezones ────────────────────────────
  const searchResults = useMemo((): SearchResult[] => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const seen = new Set<string>();
    const results: SearchResult[] = [];

    // 1. City name search from our curated map (highest quality results)
    for (const [city, tz] of Object.entries(CITY_SEARCH_MAP)) {
      if (city.toLowerCase().includes(q)) {
        if (!seen.has(tz)) {
          seen.add(tz);
          const meta = getFlagAndRegion(tz);
          results.push({ tz, cityName: city, flag: meta.flag, region: meta.region });
        }
        if (results.length >= 8) break;
      }
    }

    // 2. IANA timezone string search (fallback for power users)
    if (results.length < 12) {
      for (const tz of allTimezones) {
        if (seen.has(tz)) continue;
        if (tz.toLowerCase().includes(q)) {
          seen.add(tz);
          const meta = getFlagAndRegion(tz);
          const cityName = tz.split('/').pop()?.replace(/_/g, ' ') || tz;
          results.push({ tz, cityName, flag: meta.flag, region: meta.region });
        }
        if (results.length >= 12) break;
      }
    }

    return results.slice(0, 12);
  }, [searchQuery, allTimezones]);

  // ─── Click outside to close dropdown ─────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowAddMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ─── Add city ─────────────────────────────────────────────────────────────
  const handleAddCity = useCallback((result: SearchResult) => {
    if (!cities.some((c) => c.tz === result.tz)) {
      const updated = [...cities, { name: result.cityName, tz: result.tz, flag: result.flag, region: result.region }];
      saveCities(updated);
      setTimeout(() => {
        if (viewMode === 'split' && mapRef.current && now) {
          const coords = getCoordinatesForTimezone(result.tz, now);
          mapRef.current.setView(coords, 4, { animate: true, duration: 1.2 });
        }
      }, 100);
    }
    setSearchQuery('');
    setShowAddMenu(false);
    setActiveIndex(-1);
  }, [cities, viewMode, now]);

  const handleRemoveCity = (tz: string) => saveCities(cities.filter((c) => c.tz !== tz));
  const handleReset = () => saveCities(DEFAULT_CITIES);

  // ─── Load Leaflet ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (!document.getElementById('leaflet-css-link')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css-link';
        link.rel = 'stylesheet';
        link.href = '/libs/leaflet/leaflet.css';
        document.head.appendChild(link);
      }
      import('leaflet').then((L) => { LRef.current = L; setLeafletLoaded(true); });
    }
  }, []);

  // ─── Init map ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (viewMode !== 'split' || !leafletLoaded || !mapContainerRef.current) {
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; markersRef.current = {}; }
      return;
    }
    const L = LRef.current;
    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, { zoomControl: true, attributionControl: true }).setView([20, 0], 2);
      createResilientTileLayer(L, map, 'dark', 'satellite');
      mapRef.current = map;
    }
    // Invalidate size when map is expanded from collapsed state
    if (!mapCollapsed && mapRef.current) {
      setTimeout(() => mapRef.current?.invalidateSize(), 320);
    }
  }, [leafletLoaded, viewMode, mapCollapsed]);

  // ─── Cleanup map on unmount ───────────────────────────────────────────────
  useEffect(() => {
    return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
  }, []);

  // ─── Draw/Update markers ──────────────────────────────────────────────────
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
            isHovered ? 'bg-indigo-500 scale-125 opacity-70' : isLocal ? 'bg-indigo-400 opacity-40' : day ? 'bg-amber-400 opacity-30' : 'bg-indigo-600 opacity-30'
          }"></div>
          <div class="relative w-5 h-5 rounded-full border-2 shadow-lg flex items-center justify-center text-xs transition-all duration-200 ${
            isHovered ? 'bg-indigo-400 border-white scale-110 shadow-indigo-500/50' : isLocal ? 'bg-indigo-50 border-indigo-200 shadow-indigo-500/30' : day ? 'bg-amber-500 border-amber-200 shadow-amber-500/30 animate-pulse' : 'bg-indigo-950 border-indigo-800 shadow-black/50'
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
        const icon = L.divIcon({ className: 'custom-world-clock-marker', html: markerHtml, iconSize: [32, 32], iconAnchor: [16, 16] });
        const marker = L.marker(coords, { icon }).addTo(map);
        marker.bindTooltip(tooltipContent, { direction: 'top', offset: [0, -10], className: 'custom-leaflet-tooltip bg-white border border-slate-100 shadow-lg rounded-xl p-0' });
        marker.on('mouseover', () => { setHoveredTz(city.tz); marker.openTooltip(); });
        marker.on('mouseout', () => { setHoveredTz(null); marker.closeTooltip(); });
        markersRef.current[city.tz] = marker;
      } else {
        const marker = markersRef.current[city.tz];
        marker.setLatLng(coords);
        marker.setIcon(L.divIcon({ className: 'custom-world-clock-marker', html: markerHtml, iconSize: [32, 32], iconAnchor: [16, 16] }));
        marker.setTooltipContent(tooltipContent);
        if (isHovered && !marker.isTooltipOpen()) marker.openTooltip();
        else if (!isHovered && marker.isTooltipOpen() && hoveredTz !== city.tz) marker.closeTooltip();
      }
    });

    // Remove markers for deleted cities
    const activeTzs = new Set(cities.map((c) => c.tz));
    Object.keys(markersRef.current).forEach((tz) => {
      if (!activeTzs.has(tz)) { map.removeLayer(markersRef.current[tz]); delete markersRef.current[tz]; }
    });
  }, [cities, now, use12Hour, leafletLoaded, hoveredTz, viewMode]);

  const copyText = now
    ? cities.map((c) => `${c.name}: ${formatTime(c.tz, now!, use12Hour)} (${getTzAbbr(c.tz, now!)})`).join('\n')
    : '';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">

        {/* ── Controls Header ── */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌍</span>
            <div>
              <h2 className="font-semibold text-slate-800">Global World Clock</h2>
              <p className="text-xs text-slate-500">Track and compare timezones in real time</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View switcher */}
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                onClick={() => setViewMode('split')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'split'
                    ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/50'
                    : 'text-slate-500 hover:text-slate-800 border border-transparent'
                }`}
              >
                🌏 Map View
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                  viewMode === 'grid'
                    ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/50'
                    : 'text-slate-500 hover:text-slate-800 border border-transparent'
                }`}
              >
                📊 Grid View
              </button>
            </div>

            <button
              onClick={() => {
                const next = !use12Hour;
                setUse12Hour(next);
                localStorage.setItem('tv_wc_12h', next ? '1' : '0');
              }}
              className="tv-btn-secondary h-8 px-3 text-xs"
            >
              {use12Hour ? '12h' : '24h'}
            </button>
            <button
              onClick={() => setShowBizHours(v => !v)}
              className={`h-8 px-3 text-xs rounded-xl border font-semibold transition-all ${
                showBizHours
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
              }`}
              title="Toggle business hours overlay"
            >
              🕘 Biz Hours
            </button>
            <button
              onClick={handleReset}
              className="tv-btn-secondary h-8 px-3 text-xs"
            >
              Reset
            </button>
            <button
              onClick={() => {
                if (typeof window === 'undefined') return;
                navigator.clipboard.writeText(window.location.href).then(() => {
                  setShareCopied(true);
                  setTimeout(() => setShareCopied(false), 2000);
                });
              }}
              className="h-8 px-3 text-xs rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-indigo-400 hover:text-indigo-600 font-semibold transition-all"
            >
              {shareCopied ? '✓ Copied!' : '🔗 Share'}
            </button>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-600">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live
            </div>
            <CopyBtn value={copyText} disabled={!now} />
          </div>
        </div>

        {/* ── Smart City Search ── */}
        <div className="mb-5 relative" ref={searchRef}>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">🔍</span>
              <input aria-label="Live"
                type="text"
                placeholder="Search city or timezone — e.g. New York, Tokyo, UTC, Asia/Kolkata..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowAddMenu(true);
                  setActiveIndex(-1);
                }}
                onFocus={() => setShowAddMenu(true)}
                onKeyDown={(e) => {
                  if (!showAddMenu || searchResults.length === 0) return;
                  if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex((p) => (p + 1) % searchResults.length); }
                  else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex((p) => (p - 1 + searchResults.length) % searchResults.length); }
                  else if (e.key === 'Enter' && activeIndex >= 0) { e.preventDefault(); handleAddCity(searchResults[activeIndex]); }
                  else if (e.key === 'Escape') { setShowAddMenu(false); setActiveIndex(-1); }
                }}
                className="tv-input pl-10"
                role="combobox"
                aria-expanded={showAddMenu && searchResults.length > 0}
                aria-autocomplete="list"
                aria-controls="timezone-listbox"
                aria-activedescendant={activeIndex >= 0 ? `tz-opt-${activeIndex}` : undefined}
              />
            </div>
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(''); setShowAddMenu(false); setActiveIndex(-1); }}
                className="tv-btn-secondary px-3 h-11 text-xs"
              >
                ✕ Clear
              </button>
            )}
          </div>

          {/* ── Autocomplete Dropdown ── */}
          {showAddMenu && searchResults.length > 0 && (
            <div
              id="timezone-listbox"
              role="listbox"
              aria-label="City suggestions"
              className="absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60"
            >
              {searchResults.map((result, index) => {
                const alreadyAdded = cities.some((c) => c.tz === result.tz);
                return (
                  <button
                    key={result.tz}
                    id={`tz-opt-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    type="button"
                    onClick={() => handleAddCity(result)}
                    disabled={alreadyAdded}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors focus:outline-none ${
                      alreadyAdded
                        ? 'opacity-40 cursor-not-allowed bg-slate-50'
                        : index === activeIndex
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'hover:bg-indigo-50 hover:text-indigo-700'
                    }`}
                  >
                    <span className="text-xl shrink-0">{result.flag}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm truncate">{result.cityName}</div>
                      <div className="text-[10px] text-slate-400 font-mono truncate">{result.tz}</div>
                    </div>
                    <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      alreadyAdded
                        ? 'bg-slate-100 text-slate-400'
                        : 'bg-indigo-50 text-indigo-600'
                    }`}>
                      {alreadyAdded ? 'Added' : result.region}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Empty state when typing but no results */}
          {showAddMenu && searchQuery.trim() && searchResults.length === 0 && (
            <div className="absolute left-0 right-0 z-30 mt-1 rounded-xl border border-slate-200 bg-white shadow-xl p-4 text-center text-sm text-slate-400">
              No cities found for &ldquo;<strong className="text-slate-600">{searchQuery}</strong>&rdquo;
            </div>
          )}
        </div>

        {/* ── Clock Display ── */}
        {!now ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cities.map((c) => <div key={c.tz} className="h-28 animate-pulse rounded-xl bg-slate-100" />)}
          </div>
        ) : cities.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            No cities added. Search a city or timezone above, or <button onClick={handleReset} className="text-indigo-600 underline font-semibold">reset to defaults</button>.
          </div>
        ) : viewMode === 'split' ? (
          /* Split: Map + Clock List */
          <div className="space-y-4">
            {/* ── Map panel with collapsible header ── */}
            <div className="rounded-xl border border-slate-200 bg-slate-950 overflow-hidden shadow-inner">
              {/* Collapse toggle bar */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/80 border-b border-slate-800">
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="text-sm">🌏</span>
                  <span className="text-xs font-semibold tracking-wider text-slate-400">INTERACTIVE TIMEZONE MAP</span>
                </div>
                <button
                  onClick={() => setMapCollapsed((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-indigo-500/60 hover:text-indigo-400 transition-all"
                  aria-expanded={!mapCollapsed}
                  aria-controls="world-clock-map"
                >
                  {mapCollapsed ? (
                    <><span>▶</span> Show Map</>
                  ) : (
                    <><span>▼</span> Hide Map</>
                  )}
                </button>
              </div>

              {/* Collapsible map body */}
              <div
                id="world-clock-map"
                style={{
                  height: mapCollapsed ? 0 : undefined,
                  maxHeight: mapCollapsed ? 0 : '450px',
                  transition: 'max-height 0.3s ease, opacity 0.3s ease',
                  opacity: mapCollapsed ? 0 : 1,
                  overflow: 'hidden',
                }}
              >
                <div
                  className="relative w-full"
                  style={{ height: mapCollapsed ? 0 : '420px' }}
                >
                  <div ref={mapContainerRef} className="w-full h-full" />
                  {!leafletLoaded && !mapCollapsed && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 text-slate-400 gap-2">
                      <span className="text-3xl animate-pulse">🌏</span>
                      <span className="text-[10px] font-semibold tracking-wider">LOADING TIMEZONE MAP...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Clock list — always below map on mobile; on lg+ only shows when map is collapsed */}
            <div>
              <div className="mb-2 flex items-center justify-between text-[10px] text-slate-400 font-bold tracking-wider px-1">
                <span>CITIES ({cities.length})</span>
                <span className={mapCollapsed ? '' : 'hidden lg:block'}>CLICK CARD TO CENTER MAP</span>
              </div>
              <div className={`gap-2 ${
                mapCollapsed
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                  : 'flex flex-col'
              }`}>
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
                        if (mapRef.current && !mapCollapsed) {
                          const coords = getCoordinatesForTimezone(city.tz, now!);
                          mapRef.current.setView(coords, 5, { animate: true, duration: 1 });
                          markersRef.current[city.tz]?.openTooltip();
                        }
                      }}
                      className={`group relative overflow-hidden rounded-xl border p-3 transition-all duration-200 ${mapCollapsed ? '' : 'cursor-pointer'} ${
                        isHovered
                          ? 'border-indigo-400 bg-indigo-50/20 shadow-sm ring-1 ring-indigo-300/40'
                          : isLocal
                          ? 'border-indigo-200 bg-indigo-50/5 hover:border-indigo-300'
                          : 'border-slate-100 bg-gradient-to-r from-slate-50 to-white hover:border-indigo-200 hover:shadow-sm'
                      }`}
                    >
                      <div className={`absolute inset-y-0 left-0 w-1 ${day ? 'bg-gradient-to-b from-amber-400 to-orange-400' : 'bg-gradient-to-b from-indigo-400 to-violet-500'}`} />
                      <div className="pl-2 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-lg">{city.flag}</span>
                            <h3 className="text-xs font-semibold text-slate-700 truncate" title={city.name}>{city.name}</h3>
                            {dst && <span className="text-[8px] bg-amber-50 text-amber-700 border border-amber-100 px-1 rounded font-semibold">DST</span>}
                            {isLocal && <span className="text-[8px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-1 rounded font-semibold">Local</span>}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 truncate">{formatDate(city.tz, now!)} · {tzAbbr}</p>
                        </div>
                        <div className="text-right min-w-[70px]">
                          <p className="font-mono text-xs font-bold tracking-tight text-slate-800 group-hover:text-indigo-600 transition-colors">
                            {formatTime(city.tz, now!, use12Hour)}
                          </p>
                          <span className={`text-[9px] font-medium ${day ? 'text-amber-500' : 'text-indigo-400'}`}>
                            {day ? '☀️ Day' : '🌙 Night'}
                          </span>
                          {showBizHours && (
                            <span className={`block text-[9px] font-bold mt-0.5 ${
                              hour >= 8 && hour < 17 ? 'text-emerald-600' :
                              hour >= 6 && hour < 22 ? 'text-amber-600' :
                              'text-rose-400'
                            }`}>
                              {hour >= 8 && hour < 17 ? '🟢 Work' : hour >= 6 && hour < 22 ? '🟡 Awake' : '🔴 Sleep'}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleRemoveCity(city.tz); }}
                          className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-500 transition-all"
                          title="Remove"
                        >✕</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Grid view */
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cities.map((city) => {
              const hour = getHour(city.tz, now!);
              const day = isDaytime(hour);
              const tzAbbr = getTzAbbr(city.tz, now!);
              const isLocal = city.name.includes('(Local)');
              const dst = isDSTActive(city.tz, now!);
              return (
                <div
                  key={city.tz}
                  onMouseEnter={() => setHoveredTz(city.tz)}
                  onMouseLeave={() => setHoveredTz(null)}
                  className={`group relative overflow-hidden rounded-xl border p-4 transition-all duration-200 hover:shadow-md ${
                    hoveredTz === city.tz
                      ? 'border-indigo-400 bg-indigo-50/20 shadow-md ring-1 ring-indigo-300'
                      : isLocal
                      ? 'border-indigo-300 bg-gradient-to-br from-indigo-50/40 via-slate-50 to-white shadow-sm ring-1 ring-indigo-200/50'
                      : 'border-slate-100 bg-gradient-to-br from-slate-50 to-white hover:border-indigo-200'
                  }`}
                >
                  <div className={`absolute inset-x-0 top-0 h-0.5 ${day ? 'bg-gradient-to-r from-amber-400 to-orange-400' : 'bg-gradient-to-r from-indigo-400 to-violet-500'}`} />
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xl">{city.flag}</span>
                      {dst && <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-200 px-1 py-0.5 rounded font-semibold">☀️ DST</span>}
                      {isLocal && <span className="text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-1 py-0.5 rounded font-semibold">Local</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-medium ${day ? 'text-amber-500' : 'text-indigo-400'}`}>
                        {day ? '☀️ Day' : '🌙 Night'}
                      </span>
                      <button
                        onClick={() => handleRemoveCity(city.tz)}
                        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-500 transition-all"
                        title="Remove"
                      >✕</button>
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-700 truncate" title={city.name}>{city.name}</h3>
                  <p className="mt-1 font-mono text-lg font-bold tracking-tight text-slate-800 group-hover:text-indigo-600 transition-colors">
                    {formatTime(city.tz, now!, use12Hour)}
                  </p>
                  <div className="mt-2 flex items-center justify-between border-t border-slate-50 pt-2 text-[10px]">
                    <span className="text-slate-400">{formatDate(city.tz, now!)}</span>
                    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-medium text-slate-500" title={city.tz}>{tzAbbr}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
        <p>
          ⚡ Search by <strong>city name</strong> (New York, Mumbai, Tokyo) or <strong>IANA timezone</strong> (America/Chicago). 
          Tracks <strong>200+ world cities</strong> plus all 400+ native IANA timezones. Dashboard saves to your browser automatically.
        </p>
      </div>
    </div>
  );
}
