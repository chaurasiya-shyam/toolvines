'use client';

import { useEffect, useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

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
  };

  const handleRemoveCity = (tz: string) => {
    const updated = cities.filter((c) => c.tz !== tz);
    saveCities(updated);
  };

  const handleReset = () => {
    saveCities(DEFAULT_CITIES);
  };

  const copyText =
    now
      ? cities.map((c) => `${c.name}: ${formatTime(c.tz, now, use12Hour)} (${getTzAbbr(c.tz, now)})`).join('\n')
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

        {/* Clocks Grid */}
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
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {cities.map((city) => {
              const hour = getHour(city.tz, now);
              const day = isDaytime(hour);
              const tzAbbr = getTzAbbr(city.tz, now);
              const isLocal = city.name.includes('(Local)');
              const dst = isDSTActive(city.tz, now);
              return (
                <div
                  key={city.tz}
                  className={`group relative overflow-hidden rounded-xl border p-4 transition-all duration-200 hover:shadow-md ${
                    isLocal 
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
                    {formatTime(city.tz, now, use12Hour)}
                  </p>
                  
                  {/* Footer (Date & Abbr) */}
                  <div className="mt-2 flex items-center justify-between border-t border-slate-50 pt-2 text-[10px]">
                    <span className="text-slate-400">{formatDate(city.tz, now)}</span>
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
