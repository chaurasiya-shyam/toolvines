'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Users, BarChart3, TrendingUp, Info, Search, Loader2, Globe2, WifiOff, AlertTriangle } from 'lucide-react';
import {
  readCache, writeCache, readExpiredCache,
  TV_CACHE_KEYS, TV_CACHE_TTL, getInfraErrorMsg
} from '@/lib/apiCache';

interface CountryData {
  name: string;
  cca2: string;
  cca3: string;
  flag: string;
  population: number;
  density: number;
  birthRate: number;
  deathRate: number;
  lifeExpectancy: number;
  medianAge: number;
  projection: { year: number; pop: number }[];
  area?: number;
}

const FALLBACK_COUNTRIES: Record<string, CountryData> = {
  'India': {
    name: 'India',
    cca2: 'IN',
    cca3: 'IND',
    flag: '🇮🇳',
    population: 1441719800,
    density: 435,
    birthRate: 16.5,
    deathRate: 7.3,
    lifeExpectancy: 70.8,
    medianAge: 28.7,
    projection: [
      { year: 2026, pop: 1441 },
      { year: 2040, pop: 1590 },
      { year: 2060, pop: 1700 },
      { year: 2080, pop: 1650 },
      { year: 2100, pop: 1530 }
    ]
  },
  'China': {
    name: 'China',
    cca2: 'CN',
    cca3: 'CHN',
    flag: '🇨🇳',
    population: 1409670000,
    density: 150,
    birthRate: 6.4,
    deathRate: 7.9,
    lifeExpectancy: 78.2,
    medianAge: 38.4,
    projection: [
      { year: 2026, pop: 1409 },
      { year: 2040, pop: 1360 },
      { year: 2060, pop: 1120 },
      { year: 2080, pop: 940 },
      { year: 2100, pop: 770 }
    ]
  },
  'United States': {
    name: 'United States',
    cca2: 'US',
    cca3: 'USA',
    flag: '🇺🇸',
    population: 341814000,
    density: 37,
    birthRate: 11.0,
    deathRate: 8.3,
    lifeExpectancy: 77.5,
    medianAge: 38.5,
    projection: [
      { year: 2026, pop: 341 },
      { year: 2040, pop: 365 },
      { year: 2060, pop: 390 },
      { year: 2080, pop: 410 },
      { year: 2100, pop: 430 }
    ]
  },
  'Indonesia': {
    name: 'Indonesia',
    cca2: 'ID',
    cca3: 'IDN',
    flag: '🇮🇩',
    population: 279798000,
    density: 148,
    birthRate: 15.8,
    deathRate: 6.8,
    lifeExpectancy: 71.3,
    medianAge: 29.9,
    projection: [
      { year: 2026, pop: 279 },
      { year: 2040, pop: 312 },
      { year: 2060, pop: 330 },
      { year: 2080, pop: 325 },
      { year: 2100, pop: 310 }
    ]
  }
};

const computeProjection = (basePop: number, birthRate: number, deathRate: number) => {
  const years = [2026, 2040, 2060, 2080, 2100];
  const netGrowthRate = (birthRate - deathRate) / 1000;

  return years.map((year) => {
    const t = year - 2026;
    const decay = Math.max(0, 1 - t / 150);
    const currentRate = netGrowthRate * decay;
    const pop = basePop * Math.exp(currentRate * t);
    return { year, pop: Math.max(0.1, Math.round(pop / 1000000)) };
  });
};

export default function WorldPopulationSimulator({ workflowConfig }: { workflowConfig?: any }) {
  const [countries, setCountries] = useState<Record<string, CountryData>>(FALLBACK_COUNTRIES);
  const [selectedCountryName, setSelectedCountryName] = useState<string>('India');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(true);
  const [isLoadingStats, setIsLoadingStats] = useState<boolean>(false);

  // Global Ticker State
  const [globalPopulation, setGlobalPopulation] = useState<number>(8178000000);
  const [birthsToday, setBirthsToday] = useState<number>(0);
  const [deathsToday, setDeathsToday] = useState<number>(0);
  const [birthsSinceLoad, setBirthsSinceLoad] = useState<number>(0);
  const [deathsSinceLoad, setDeathsSinceLoad] = useState<number>(0);

  // Local Country Ticker State
  const [countryPopulation, setCountryPopulation] = useState<number>(1441719800);
  const [countryBirthsToday, setCountryBirthsToday] = useState<number>(0);
  const [countryDeathsToday, setCountryDeathsToday] = useState<number>(0);
  const [countryBirthsSinceLoad, setCountryBirthsSinceLoad] = useState<number>(0);
  const [countryDeathsSinceLoad, setCountryDeathsSinceLoad] = useState<number>(0);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch full countries list from REST Countries (24h cache)
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const cached = readCache<Record<string, any>>(TV_CACHE_KEYS.REST_COUNTRIES, TV_CACHE_TTL.REST_COUNTRIES);
        if (cached && Object.keys(cached).length > 0) {
          const parsed: Record<string, CountryData> = {};
          Object.values(cached).forEach((item: any) => {
            if (!item?.name) return;
            const population = item.population || 0;
            const area = item.area || (item.density > 0 ? Math.round(population / item.density) : 1);
            const density = item.density || Math.round(population / area);
            parsed[item.name] = {
              name: item.name,
              cca2: item.cca2 || '',
              cca3: item.cca3 || '',
              flag: item.flag || '',
              population,
              density,
              birthRate: item.birthRate || 17.0,
              deathRate: item.deathRate || 8.0,
              lifeExpectancy: item.lifeExpectancy || 72.0,
              medianAge: item.medianAge || 30.0,
              projection: item.projection || computeProjection(population, item.birthRate || 17.0, item.deathRate || 8.0)
            };
          });
          setCountries((prev) => ({ ...prev, ...parsed }));
          setIsLoadingList(false);
          return;
        }

        const fetchPage = async (offset: number) => {
          const url = `/api/countries?limit=100&offset=${offset}`;
          const response = await fetch(url);
          if (!response.ok) throw new Error(`REST Countries page at offset ${offset} failed with status ${response.status}`);
          const rootData = await response.json();
          if (rootData && rootData.data) {
            if (Array.isArray(rootData.data.objects)) return rootData.data.objects;
            if (Array.isArray(rootData.data)) return rootData.data;
          }
          return Array.isArray(rootData) ? rootData : [];
        };

        const pages = await Promise.all([fetchPage(0), fetchPage(100), fetchPage(200)]);
        const data = pages.flat();

        const parsedCountries: Record<string, CountryData> = {};
        data.forEach((item: any) => {
          const name = item.names?.common || item.name?.common;
          if (!name) return;

          const population = item.population || 0;
          const area = (typeof item.area === 'object' ? item.area?.kilometers : item.area) || 1;
          const density = Math.round(population / area);
          const birthRate = 17.0;
          const deathRate = 8.0;
          const lifeExpectancy = 72.0;
          const medianAge = 30.0;
          const projection = computeProjection(population, birthRate, deathRate);

          const cca2 = item.codes?.alpha_2 || item.cca2 || '';
          const cca3 = item.codes?.alpha_3 || item.cca3 || '';
          const flag = item.flag?.url_png || item.flag?.url_svg || item.flags?.png || item.flags?.svg || '';

          parsedCountries[name] = {
            name,
            cca2,
            cca3,
            flag,
            population,
            area,
            density,
            birthRate,
            deathRate,
            lifeExpectancy,
            medianAge,
            projection
          };
        });

        writeCache(TV_CACHE_KEYS.REST_COUNTRIES, parsedCountries);
        setCountries((prev) => ({ ...prev, ...parsedCountries }));
      } catch (err) {
        console.warn('[WorldPop] REST Countries failed — using fallback presets:', err);
      } finally {
        setIsLoadingList(false);
      }
    };

    fetchCountries();
  }, []);

  // Fetch World Bank indicators when a country is selected — 24h cache per country
  const loadWorldBankIndicators = async (countryName: string, countryObj: CountryData) => {
    if (!countryObj.cca2) return;

    const cacheKey = `${TV_CACHE_KEYS.WORLDBANK_PREFIX}${countryObj.cca2}_pop`;

    // 1. Check fresh cache
    const cached = readCache<{ birthRate: number; deathRate: number; lifeExpectancy: number }>(cacheKey, TV_CACHE_TTL.WORLDBANK);
    if (cached) {
      const updatedProj = computeProjection(countryObj.population, cached.birthRate, cached.deathRate);
      setCountries((prev) => ({
        ...prev,
        [countryName]: { ...countryObj, ...cached, projection: updatedProj }
      }));
      return;
    }

    setIsLoadingStats(true);
    try {
      const fetchIndicator = async (code: string) => {
        const url = `https://api.worldbank.org/v2/country/${countryObj.cca2}/indicator/${code}?format=json&date=2018:2024`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = await res.json();
        if (!Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) return null;
        const record = data[1].find((r: any) => r.value !== null);
        return record ? record.value : null;
      };

      const [br, dr, le] = await Promise.all([
        fetchIndicator('SP.DYN.CBRT.IN'),
        fetchIndicator('SP.DYN.CDRT.IN'),
        fetchIndicator('SP.DYN.LE00.IN')
      ]);

      const updatedBirth = br ? Number(br) : countryObj.birthRate;
      const updatedDeath = dr ? Number(dr) : countryObj.deathRate;
      const updatedLife = le ? Number(le) : countryObj.lifeExpectancy;
      const updatedProj = computeProjection(countryObj.population, updatedBirth, updatedDeath);

      // Cache the result
      writeCache(cacheKey, { birthRate: updatedBirth, deathRate: updatedDeath, lifeExpectancy: updatedLife });

      setCountries((prev) => ({
        ...prev,
        [countryName]: {
          ...countryObj,
          birthRate: updatedBirth,
          deathRate: updatedDeath,
          lifeExpectancy: updatedLife,
          projection: updatedProj
        }
      }));
    } catch (e) {
      // 2. Try stale fallback silently
      const stale = readExpiredCache<{ birthRate: number; deathRate: number; lifeExpectancy: number }>(cacheKey);
      if (stale) {
        const updatedProj = computeProjection(countryObj.population, stale.birthRate, stale.deathRate);
        setCountries((prev) => ({
          ...prev,
          [countryName]: { ...countryObj, ...stale, projection: updatedProj }
        }));
      }
      console.warn('[WorldPop] World Bank fetch failed:', e);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const activeCountry = useMemo(() => {
    return countries[selectedCountryName] || FALLBACK_COUNTRIES.India;
  }, [selectedCountryName, countries]);

  // Support incoming programmatic SEO configurations
  useEffect(() => {
    if (workflowConfig && workflowConfig.selectedCountry) {
      const countryMatch = Object.keys(countries).find(
        (c) => c.toLowerCase() === workflowConfig.selectedCountry.toLowerCase()
      );
      if (countryMatch) {
        setTimeout(() => {
          setSelectedCountryName(countryMatch);
        }, 0);
      }
    }
  }, [workflowConfig, countries]);

  // Handle country change
  const handleSelectCountry = (name: string) => {
    setSelectedCountryName(name);
    setShowDropdown(false);
    setSearchQuery('');
    const target = countries[name];
    if (target && target.birthRate === 17.0 && target.deathRate === 8.0 && target.cca2 !== 'IN' && target.cca2 !== 'US' && target.cca2 !== 'CN' && target.cca2 !== 'ID') {
      loadWorldBankIndicators(name, target);
    }
  };

  // Global & Local Tickers
  useEffect(() => {
    const baseGlobalPop = 8266178000;
    const baseTime = new Date('2026-01-01T00:00:00Z').getTime();

    // Global rates per ms (based on UN WPP 2024: ~132M births, ~63M deaths, ~69M growth annually)
    const globalRatePerMs = 2.188 / 1000;
    const globalBirthRatePerMs = 4.186 / 1000;
    const globalDeathRatePerMs = 1.998 / 1000;

    const startTime = Date.now();

    const getGlobalPopulation = () => {
      const elapsed = Date.now() - baseTime;
      return Math.floor(baseGlobalPop + elapsed * globalRatePerMs);
    };

    const getGlobalTodayStats = () => {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const elapsedToday = Date.now() - startOfDay;
      return {
        births: Math.floor(elapsedToday * globalBirthRatePerMs),
        deaths: Math.floor(elapsedToday * globalDeathRatePerMs),
      };
    };

    const timer = setInterval(() => {
      const currentGlobal = getGlobalPopulation();
      const todayGlobal = getGlobalTodayStats();
      const elapsedSinceLoad = Date.now() - startTime;

      setGlobalPopulation(currentGlobal);
      setBirthsToday(todayGlobal.births);
      setDeathsToday(todayGlobal.deaths);
      setBirthsSinceLoad(Math.floor(elapsedSinceLoad * globalBirthRatePerMs));
      setDeathsSinceLoad(Math.floor(elapsedSinceLoad * globalDeathRatePerMs));

      // Local ticker calculations
      const countryPopRaw = activeCountry.population;
      const cBirthRate = activeCountry.birthRate;
      const cDeathRate = activeCountry.deathRate;

      const countryBirthRatePerMs = ((countryPopRaw * cBirthRate) / 1000) / (365 * 24 * 3600 * 1000);
      const countryDeathRatePerMs = ((countryPopRaw * cDeathRate) / 1000) / (365 * 24 * 3600 * 1000);
      const countryGrowthRatePerMs = countryBirthRatePerMs - countryDeathRatePerMs;

      const elapsedLocal = Date.now() - baseTime;
      const currentLocalPop = Math.floor(countryPopRaw + elapsedLocal * countryGrowthRatePerMs);

      const localNow = new Date();
      const localStartOfDay = new Date(localNow.getFullYear(), localNow.getMonth(), localNow.getDate()).getTime();
      const elapsedLocalToday = Date.now() - localStartOfDay;

      setCountryPopulation(currentLocalPop);
      setCountryBirthsToday(Math.floor(elapsedLocalToday * countryBirthRatePerMs));
      setCountryDeathsToday(Math.floor(elapsedLocalToday * countryDeathRatePerMs));
      setCountryBirthsSinceLoad(Math.floor(elapsedSinceLoad * countryBirthRatePerMs));
      setCountryDeathsSinceLoad(Math.floor(elapsedSinceLoad * countryDeathRatePerMs));
    }, 100);

    return () => clearInterval(timer);
  }, [activeCountry]);

  // Projection SVG Points calculation
  const projectionPoints = useMemo(() => {
    if (!activeCountry.projection || activeCountry.projection.length === 0) return '';
    const maxVal = Math.max(...activeCountry.projection.map((d) => d.pop));
    const minVal = Math.min(...activeCountry.projection.map((d) => d.pop));
    const range = maxVal - minVal || 1;

    return activeCountry.projection
      .map((d, i) => {
        const x = (i / (activeCountry.projection.length - 1)) * 350;
        const y = 90 - ((d.pop - minVal) / range) * 80;
        return `${x},${y}`;
      })
      .join(' ');
  }, [activeCountry]);

  // Top 10 Most Populous Countries List
  const top10Populous = useMemo(() => {
    return Object.values(countries)
      .sort((a, b) => b.population - a.population)
      .slice(0, 10);
  }, [countries]);

  // Filtering country list for search dropdown
  const filteredCountries = useMemo(() => {
    if (!searchQuery) return Object.keys(countries);
    return Object.keys(countries).filter((c) =>
      c.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, countries]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        {/* Main Live Ticker Header */}
        <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-xl backdrop-blur-md text-center space-y-4">
          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-500 uppercase tracking-widest block flex items-center justify-center gap-1.5">
              <Users className="w-4 h-4 text-emerald-400 animate-pulse" />
              WORLD POPULATION LIVE TICKER
            </span>
            <h2 className="text-4xl md:text-6xl font-extrabold font-mono tracking-tight text-emerald-400">
              {globalPopulation.toLocaleString()}
            </h2>
            <span className="text-[10px] text-slate-500 font-mono block">
              Extrapolated from UN WPP 2024 Revision statistics (net +2.2 people/sec)
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-800/80 pt-4 text-left font-mono">
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-500 block uppercase">Births Today</span>
              <span className="text-lg font-bold text-emerald-400">+{birthsToday.toLocaleString()}</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-500 block uppercase">Deaths Today</span>
              <span className="text-lg font-bold text-rose-400">-{deathsToday.toLocaleString()}</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-500 block uppercase">Births Since Load</span>
              <span className="text-lg font-bold text-emerald-500">+{birthsSinceLoad.toLocaleString()}</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-500 block uppercase">Deaths Since Load</span>
              <span className="text-lg font-bold text-rose-500">-{deathsSinceLoad.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Localized Country stats Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls & Country Selector Panel */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                Demographics Panel
              </h3>

              {/* Country Selection Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Select Country</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search 200+ countries..."
                    value={searchQuery}
                    onFocus={() => setShowDropdown(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowDropdown(true);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm outline-none transition-all"
                  />
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  {isLoadingList && (
                    <Loader2 className="w-4 h-4 text-slate-500 absolute right-3 top-2.5 animate-spin" />
                  )}
                </div>

                {showDropdown && (
                  <div className="absolute left-0 right-0 mt-2 bg-slate-950 border border-slate-800 rounded-lg shadow-2xl max-h-60 overflow-y-auto z-50">
                    {filteredCountries.length > 0 ? (
                      filteredCountries.map((name) => (
                        <button
                          key={name}
                          onClick={() => handleSelectCountry(name)}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-emerald-500/10 hover:text-emerald-400 transition-colors border-b border-slate-900/60 last:border-0 flex items-center gap-2"
                        >
                          {countries[name].flag && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={countries[name].flag}
                              alt={name}
                              className="w-5 h-3 object-cover rounded shadow-sm"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          )}
                          <span className="font-medium text-slate-200">{name}</span>
                          <span className="text-[10px] text-slate-500 font-mono ml-auto">
                            {(countries[name].population / 1000000).toFixed(1)} M
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-xs text-slate-500 font-mono">No countries found</div>
                    )}
                  </div>
                )}
              </div>

              {/* Country Telemetry stats */}
              <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-900 space-y-3 text-xs font-mono text-slate-400 relative">
                {isLoadingStats && (
                  <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center rounded-lg z-15">
                    <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
                  </div>
                )}
                <div className="flex items-center gap-2 mb-1">
                  {activeCountry.flag && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeCountry.flag}
                      alt={activeCountry.name}
                      className="w-6 h-4 object-cover rounded shadow"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  )}
                  <span className="text-slate-200 font-bold uppercase">{activeCountry.name} Telemetry</span>
                </div>
                <div className="flex justify-between border-b border-slate-900 pb-1.5">
                  <span>CCA3 CODE:</span>
                  <span className="text-slate-200 font-bold">{activeCountry.cca3}</span>
                </div>
                <div className="flex justify-between border-b border-slate-900 pb-1.5">
                  <span>DENSITY:</span>
                  <span className="text-slate-200 font-bold">{activeCountry.density} / km²</span>
                </div>
                <div className="flex justify-between border-b border-slate-900 pb-1.5">
                  <span>BIRTH RATE:</span>
                  <span className="text-emerald-400 font-bold">{activeCountry.birthRate.toFixed(1)} / 1k</span>
                </div>
                <div className="flex justify-between border-b border-slate-900 pb-1.5">
                  <span>DEATH RATE:</span>
                  <span className="text-rose-400 font-bold">{activeCountry.deathRate.toFixed(1)} / 1k</span>
                </div>
                <div className="flex justify-between border-b border-slate-900 pb-1.5">
                  <span>LIFE EXPECTANCY:</span>
                  <span className="text-slate-200 font-bold">{activeCountry.lifeExpectancy.toFixed(1)} yrs</span>
                </div>
                <div className="flex justify-between">
                  <span>MEDIAN AGE:</span>
                  <span className="text-slate-200 font-bold">{activeCountry.medianAge} yrs</span>
                </div>
              </div>
            </div>

            {/* General Info */}
            <div className="flex gap-2 p-3 bg-emerald-950/15 border border-emerald-500/20 text-emerald-400 rounded-lg text-[10px] leading-relaxed font-mono">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>Demographic transition curves suggest developing nations see rapid growth plateaus before declining, whereas developed markets contract.</span>
            </div>
          </div>

          {/* Interactive World Map & Chart Area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Country Population Ticker Card */}
            <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md">
              <div className="flex items-center gap-2 mb-3">
                <Globe2 className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: '8s' }} />
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                  {activeCountry.name} Live census estimate
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-6 space-y-1">
                  <h3 className="text-3xl font-extrabold font-mono text-emerald-400 tracking-tight">
                    {countryPopulation.toLocaleString()}
                  </h3>
                  <span className="text-[9px] text-slate-500 font-mono block">
                    Calculated live using current World Bank indicator rates
                  </span>
                </div>
                <div className="md:col-span-6 grid grid-cols-2 gap-2 text-left font-mono text-[11px]">
                  <div className="bg-slate-950/40 p-2 rounded border border-slate-900">
                    <span className="text-slate-500 block uppercase text-[9px]">Births Today</span>
                    <span className="font-bold text-emerald-400">+{countryBirthsToday}</span>
                  </div>
                  <div className="bg-slate-950/40 p-2 rounded border border-slate-900">
                    <span className="text-slate-500 block uppercase text-[9px]">Deaths Today</span>
                    <span className="font-bold text-rose-400">-{countryDeathsToday}</span>
                  </div>
                  <div className="bg-slate-950/40 p-2 rounded border border-slate-900">
                    <span className="text-slate-500 block uppercase text-[9px]">Births (Session)</span>
                    <span className="font-bold text-emerald-500">+{countryBirthsSinceLoad}</span>
                  </div>
                  <div className="bg-slate-950/40 p-2 rounded border border-slate-900">
                    <span className="text-slate-500 block uppercase text-[9px]">Deaths (Session)</span>
                    <span className="font-bold text-rose-500">-{countryDeathsSinceLoad}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive World Map SVG */}
            <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide block mb-3">
                REGIONAL DENSITY BRACKET MAP (CLICK TO FOCUS)
              </span>

              <svg viewBox="0 0 800 400" className="w-full h-auto bg-slate-950/80 rounded-lg border border-slate-900">
                <rect width="800" height="400" fill="transparent" />

                {/* North America (USA) */}
                <path
                  d="M100,80 L200,60 L280,100 L250,150 L180,160 L120,130 Z"
                  fill={selectedCountryName === 'United States' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(51, 65, 85, 0.25)'}
                  stroke={selectedCountryName === 'United States' ? '#10b981' : '#475569'}
                  strokeWidth="1.5"
                  className="cursor-pointer transition-all hover:opacity-85"
                  onClick={() => handleSelectCountry('United States')}
                />
                <text x="180" y="110" fill="#94a3b8" fontSize="10" fontFamily="monospace" pointerEvents="none">USA</text>

                {/* Asia / Eurasia continent */}
                <path
                  d="M400,60 L600,80 L700,120 L680,220 L580,250 L530,220 L480,180 Z"
                  fill="rgba(51, 65, 85, 0.15)"
                  stroke="#475569"
                  strokeWidth="1"
                  className="transition-all"
                />
                
                {/* India Path */}
                <path
                  d="M500,170 L530,170 L520,210 L505,210 Z"
                  fill={selectedCountryName === 'India' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(51, 65, 85, 0.35)'}
                  stroke={selectedCountryName === 'India' ? '#10b981' : '#475569'}
                  strokeWidth="1.5"
                  className="cursor-pointer transition-all hover:opacity-85"
                  onClick={() => handleSelectCountry('India')}
                />
                <text x="495" y="190" fill="#94a3b8" fontSize="9" fontFamily="monospace" pointerEvents="none">IND</text>

                {/* China Path */}
                <path
                  d="M540,110 L620,110 L620,160 L540,160 Z"
                  fill={selectedCountryName === 'China' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(51, 65, 85, 0.35)'}
                  stroke={selectedCountryName === 'China' ? '#10b981' : '#475569'}
                  strokeWidth="1.5"
                  className="cursor-pointer transition-all hover:opacity-85"
                  onClick={() => handleSelectCountry('China')}
                />
                <text x="570" y="135" fill="#94a3b8" fontSize="10" fontFamily="monospace" pointerEvents="none">CHN</text>

                {/* Indonesia Path */}
                <path
                  d="M560,240 L620,240 L620,255 L560,255 Z"
                  fill={selectedCountryName === 'Indonesia' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(51, 65, 85, 0.35)'}
                  stroke={selectedCountryName === 'Indonesia' ? '#10b981' : '#475569'}
                  strokeWidth="1.5"
                  className="cursor-pointer transition-all hover:opacity-85"
                  onClick={() => handleSelectCountry('Indonesia')}
                />
                <text x="565" y="250" fill="#94a3b8" fontSize="8" fontFamily="monospace" pointerEvents="none">IDN</text>
              </svg>
            </div>

            {/* Growth chart */}
            <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md space-y-2">
              <div className="flex justify-between text-[10px] font-mono text-slate-500 uppercase">
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  Growth Projection curve (2026 - 2100)
                </span>
                <span className="text-emerald-400 font-bold">
                  PEAK: {activeCountry.projection ? Math.max(...activeCountry.projection.map((d) => d.pop)) : 0}M
                </span>
              </div>

              <div className="h-28 w-full bg-slate-950 rounded-lg overflow-hidden border border-slate-900 relative">
                <svg className="w-full h-full animate-[pulse_5s_infinite]" viewBox="0 0 350 100" preserveAspectRatio="none">
                  <line x1="0" y1="25" x2="350" y2="25" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="0" y1="50" x2="350" y2="50" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="0" y1="75" x2="350" y2="75" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />

                  {projectionPoints && (
                    <polyline
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2"
                      points={projectionPoints}
                    />
                  )}
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Top 10 Leaderboard Dashboard */}
        <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md space-y-3">
          <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            Top 10 Most Populous Countries Global Leaderboard
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {top10Populous.map((c, i) => (
              <div
                key={c.name}
                onClick={() => handleSelectCountry(c.name)}
                className={`bg-slate-950/60 border p-3 rounded-lg transition-all cursor-pointer hover:border-emerald-500/50 flex flex-col justify-between h-20 ${
                  selectedCountryName === c.name ? 'border-emerald-500 bg-emerald-950/10' : 'border-slate-900'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-500 font-mono font-bold">#{i + 1}</span>
                  {c.flag && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.flag}
                      alt={c.name}
                      className="w-4 h-2.5 object-cover rounded"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  )}
                </div>
                <div className="truncate text-xs font-bold text-slate-200 mt-1">{c.name}</div>
                <div className="text-[10px] text-emerald-400 font-mono font-semibold">
                  {(c.population / 1000000).toFixed(0)} M
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
