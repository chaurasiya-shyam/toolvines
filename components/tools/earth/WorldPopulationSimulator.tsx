'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { 
  Users, BarChart3, TrendingUp, Info, Search, Loader2, Globe2, WifiOff, AlertTriangle, 
  HeartPulse, Zap, Droplet, Utensils, Coins, Globe, ShieldAlert, Sparkles, Flame, Play, HelpCircle, Download
} from 'lucide-react';
import {
  readCache, writeCache, readExpiredCache,
  TV_CACHE_KEYS, TV_CACHE_TTL
} from '@/lib/apiCache';
import { reportApiError as dispatchTelemetry } from '@/lib/monitoring/telemetry';

const CountryFlag = ({ flag, name, className = "w-5 h-3.5" }: { flag: string; name: string; className?: string }) => {
  if (!flag) return null;
  const isUrl = flag.startsWith('http') || flag.includes('/') || flag.includes('.');
  if (isUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={flag}
        alt={`${name} flag`}
        className={`${className} object-cover rounded shadow-sm inline-block`}
      />
    );
  }
  return <span className="inline-block font-emoji text-base leading-none">{flag}</span>;
};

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

const FALLBACK_COUNTRIES: Record<string, CountryData> = {
  'India': { name: 'India', cca2: 'IN', cca3: 'IND', flag: '🇮🇳', population: 1441719800, density: 435, birthRate: 16.5, deathRate: 7.3, lifeExpectancy: 70.8, medianAge: 28.7, projection: computeProjection(1441719800, 16.5, 7.3) },
  'China': { name: 'China', cca2: 'CN', cca3: 'CHN', flag: '🇨🇳', population: 1409670000, density: 150, birthRate: 6.4, deathRate: 7.9, lifeExpectancy: 78.2, medianAge: 38.4, projection: computeProjection(1409670000, 6.4, 7.9) },
  'United States': { name: 'United States', cca2: 'US', cca3: 'USA', flag: '🇺🇸', population: 341814000, density: 37, birthRate: 11.0, deathRate: 8.3, lifeExpectancy: 77.5, medianAge: 38.5, projection: computeProjection(341814000, 11.0, 8.3) },
  'Indonesia': { name: 'Indonesia', cca2: 'ID', cca3: 'IDN', flag: '🇮🇩', population: 279798000, density: 148, birthRate: 15.8, deathRate: 6.8, lifeExpectancy: 71.3, medianAge: 29.9, projection: computeProjection(279798000, 15.8, 6.8) },
  'Brazil': { name: 'Brazil', cca2: 'BR', cca3: 'BRA', flag: '🇧🇷', population: 217637299, density: 26, birthRate: 12.9, deathRate: 6.8, lifeExpectancy: 72.8, medianAge: 33.5, projection: computeProjection(217637299, 12.9, 6.8) },
  'Pakistan': { name: 'Pakistan', cca2: 'PK', cca3: 'PAK', flag: '🇵🇰', population: 245209815, density: 312, birthRate: 26.8, deathRate: 6.5, lifeExpectancy: 66.1, medianAge: 22.0, projection: computeProjection(245209815, 26.8, 6.5) },
  'Nigeria': { name: 'Nigeria', cca2: 'NG', cca3: 'NGA', flag: '🇳🇬', population: 229152217, density: 248, birthRate: 36.5, deathRate: 11.4, lifeExpectancy: 52.7, medianAge: 18.1, projection: computeProjection(229152217, 36.5, 11.4) },
  'Bangladesh': { name: 'Bangladesh', cca2: 'BD', cca3: 'BGD', flag: '🇧🇩', population: 173562364, density: 1265, birthRate: 17.5, deathRate: 5.5, lifeExpectancy: 73.0, medianAge: 27.9, projection: computeProjection(173562364, 17.5, 5.5) },
  'Russia': { name: 'Russia', cca2: 'RU', cca3: 'RUS', flag: '🇷🇺', population: 143957079, density: 9, birthRate: 9.8, deathRate: 13.5, lifeExpectancy: 72.6, medianAge: 40.3, projection: computeProjection(143957079, 9.8, 13.5) },
  'Mexico': { name: 'Mexico', cca2: 'MX', cca3: 'MEX', flag: '🇲🇽', population: 129388000, density: 66, birthRate: 14.3, deathRate: 6.1, lifeExpectancy: 75.3, medianAge: 29.8, projection: computeProjection(129388000, 14.3, 6.1) },
  'Japan': { name: 'Japan', cca2: 'JP', cca3: 'JPN', flag: '🇯🇵', population: 123850000, density: 338, birthRate: 7.1, deathRate: 11.1, lifeExpectancy: 84.6, medianAge: 48.6, projection: computeProjection(123850000, 7.1, 11.1) },
  'Germany': { name: 'Germany', cca2: 'DE', cca3: 'DEU', flag: '🇩🇪', population: 84607017, density: 240, birthRate: 9.6, deathRate: 12.0, lifeExpectancy: 80.8, medianAge: 47.8, projection: computeProjection(84607017, 9.6, 12.0) },
  'United Kingdom': { name: 'United Kingdom', cca2: 'GB', cca3: 'GBR', flag: '🇬🇧', population: 68350000, density: 281, birthRate: 10.2, deathRate: 10.4, lifeExpectancy: 81.3, medianAge: 40.6, projection: computeProjection(68350000, 10.2, 10.4) },
  'France': { name: 'France', cca2: 'FR', cca3: 'FRA', flag: '🇫🇷', population: 68170000, density: 124, birthRate: 11.0, deathRate: 9.5, lifeExpectancy: 82.4, medianAge: 41.7, projection: computeProjection(68170000, 11.0, 9.5) },
  'Italy': { name: 'Italy', cca2: 'IT', cca3: 'ITA', flag: '🇮🇹', population: 58940000, density: 200, birthRate: 6.8, deathRate: 12.1, lifeExpectancy: 82.9, medianAge: 47.3, projection: computeProjection(58940000, 6.8, 12.1) },
  'Canada': { name: 'Canada', cca2: 'CA', cca3: 'CAN', flag: '🇨🇦', population: 40520000, density: 4, birthRate: 9.6, deathRate: 7.7, lifeExpectancy: 81.5, medianAge: 41.1, projection: computeProjection(40520000, 9.6, 7.7) },
  'Australia': { name: 'Australia', cca2: 'AU', cca3: 'AUS', flag: '🇦🇺', population: 26820000, density: 3, birthRate: 12.1, deathRate: 6.7, lifeExpectancy: 83.2, medianAge: 37.5, projection: computeProjection(26820000, 12.1, 6.7) },
  'South Korea': { name: 'South Korea', cca2: 'KR', cca3: 'KOR', flag: '🇰🇷', population: 51740000, density: 527, birthRate: 5.1, deathRate: 6.9, lifeExpectancy: 83.6, medianAge: 43.7, projection: computeProjection(51740000, 5.1, 6.9) },
  'South Africa': { name: 'South Africa', cca2: 'ZA', cca3: 'ZAF', flag: '🇿🇦', population: 60600000, density: 50, birthRate: 19.8, deathRate: 9.4, lifeExpectancy: 62.3, medianAge: 28.0, projection: computeProjection(60600000, 19.8, 9.4) },
  'Turkey': { name: 'Turkey', cca2: 'TR', cca3: 'TUR', flag: '🇹🇷', population: 85370000, density: 110, birthRate: 12.2, deathRate: 6.0, lifeExpectancy: 76.0, medianAge: 32.8, projection: computeProjection(85370000, 12.2, 6.0) },
  'Argentina': { name: 'Argentina', cca2: 'AR', cca3: 'ARG', flag: '🇦🇷', population: 46650000, density: 17, birthRate: 15.6, deathRate: 7.6, lifeExpectancy: 75.4, medianAge: 31.5, projection: computeProjection(46650000, 15.6, 7.6) },
  'Egypt': { name: 'Egypt', cca2: 'EG', cca3: 'EGY', flag: '🇪🇬', population: 113800000, density: 114, birthRate: 21.0, deathRate: 5.8, lifeExpectancy: 70.2, medianAge: 24.8, projection: computeProjection(113800000, 21.0, 5.8) },
  'Saudi Arabia': { name: 'Saudi Arabia', cca2: 'SA', cca3: 'SAU', flag: '🇸🇦', population: 36940000, density: 17, birthRate: 14.5, deathRate: 3.7, lifeExpectancy: 75.4, medianAge: 32.4, projection: computeProjection(36940000, 14.5, 3.7) },
  'United Arab Emirates': { name: 'United Arab Emirates', cca2: 'AE', cca3: 'ARE', flag: '🇦🇪', population: 9520000, density: 114, birthRate: 10.3, deathRate: 1.9, lifeExpectancy: 79.2, medianAge: 32.6, projection: computeProjection(9520000, 10.3, 1.9) },
  'Sweden': { name: 'Sweden', cca2: 'SE', cca3: 'SWE', flag: '🇸🇪', population: 10540000, density: 25, birthRate: 10.9, deathRate: 9.2, lifeExpectancy: 83.2, medianAge: 41.1, projection: computeProjection(10540000, 10.9, 9.2) },
  'Norway': { name: 'Norway', cca2: 'NO', cca3: 'NOR', flag: '🇳🇴', population: 5510000, density: 17, birthRate: 10.4, deathRate: 7.9, lifeExpectancy: 83.2, medianAge: 39.8, projection: computeProjection(5510000, 10.4, 7.9) },
  'New Zealand': { name: 'New Zealand', cca2: 'NZ', cca3: 'NZL', flag: '🇳🇿', population: 5220000, density: 19, birthRate: 12.0, deathRate: 6.8, lifeExpectancy: 82.5, medianAge: 37.9, projection: computeProjection(5220000, 12.0, 6.8) }
};
const MAP_COORDINATES: Record<string, { x: number; y: number }> = {
  'India': { x: 535, y: 180 },
  'China': { x: 585, y: 145 },
  'United States': { x: 160, y: 120 },
  'Indonesia': { x: 600, y: 230 },
  'Brazil': { x: 270, y: 240 },
  'Pakistan': { x: 515, y: 160 },
  'Nigeria': { x: 400, y: 200 },
  'Bangladesh': { x: 555, y: 175 },
  'Russia': { x: 520, y: 80 },
  'Mexico': { x: 150, y: 160 },
  'Japan': { x: 650, y: 130 },
  'Germany': { x: 400, y: 100 },
  'United Kingdom': { x: 375, y: 90 },
  'France': { x: 385, y: 105 },
  'Italy': { x: 405, y: 115 },
  'Canada': { x: 150, y: 80 },
  'Australia': { x: 680, y: 290 },
  'South Korea': { x: 630, y: 135 },
  'South Africa': { x: 440, y: 290 },
  'Turkey': { x: 440, y: 130 },
  'Argentina': { x: 260, y: 300 },
  'Egypt': { x: 435, y: 165 },
  'Saudi Arabia': { x: 470, y: 175 },
  'United Arab Emirates': { x: 485, y: 175 },
  'Sweden': { x: 410, y: 75 },
  'Norway': { x: 395, y: 70 },
  'New Zealand': { x: 720, y: 320 }
};

export default function WorldPopulationSimulator({ workflowConfig }: { workflowConfig?: any }) {
  const preset = useToolPreset();
  const reportApiError = (errorType: string, message: string, url: string, statusCode?: number) => {
    dispatchTelemetry('world-population-simulator', errorType, message, url, statusCode);
  };

  const [countries, setCountries] = useState<Record<string, CountryData>>(FALLBACK_COUNTRIES);
  const [selectedCountryName, setSelectedCountryName] = useState<string>('India');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(true);
  const [isLoadingStats, setIsLoadingStats] = useState<boolean>(false);

  // Selector Tab: census view or live dashboards
  const [activeTab, setActiveTab] = useState<'dashboard' | 'census'>('dashboard');
  const [dashboardCategory, setDashboardCategory] = useState<'all' | 'pop' | 'gov_econ' | 'society' | 'env' | 'food' | 'water' | 'energy' | 'health'>('all');

  // Unified Live Metrics state object updated on high-frequency interval
  const [liveMetrics, setLiveMetrics] = useState<Record<string, number>>({});

  // Simulation Controls Modifiers
  const [fertilityMod, setFertilityMod]   = useState<number>(1.0);
  const [longevityMod, setLongevityMod]   = useState<number>(1.0);
  const [resourceMod, setResourceMod]     = useState<number>(1.0);
  const [hoveredPoint, setHoveredPoint]   = useState<{ year: number; pop: number; x: number; y: number } | null>(null);

  // Local Country Ticker State
  const [countryPopulation, setCountryPopulation] = useState<number>(1441719800);
  const [countryBirthsToday, setCountryBirthsToday] = useState<number>(0);
  const [countryDeathsToday, setCountryDeathsToday] = useState<number>(0);
  const [countryBirthsSinceLoad, setCountryBirthsSinceLoad] = useState<number>(0);
  const [countryDeathsSinceLoad, setCountryDeathsSinceLoad] = useState<number>(0);

  const getExhaustionClass = (days: number | undefined) => {
    if (days === undefined) return 'text-slate-200';
    if (days < 1825) return 'text-red-400 animate-pulse font-black'; // Critical (<5 years)
    if (days < 5475) return 'text-amber-400 font-bold'; // Warning (<15 years)
    return 'text-emerald-450';
  };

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

  // Fetch full countries list from API (24h cache) with offline fallback mapping
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const cached = readCache<Record<string, any>>(TV_CACHE_KEYS.REST_COUNTRIES, TV_CACHE_TTL.REST_COUNTRIES);
        if (cached && Object.keys(cached).length > 0) {
          const parsed: Record<string, CountryData> = {};
          Object.values(cached).forEach((item: any) => {
            if (!item?.name) return;
            const cca2 = item.cca2 || '';
            let population = item.population || 0;
            if (cca2 === 'IN' || item.name === 'India') {
              population = 1441719800;
            } else if (cca2 === 'CN' || item.name === 'China') {
              population = 1409670000;
            }
            const area = item.area || (item.density > 0 ? Math.round(population / item.density) : 1);
            const density = item.density || Math.round(population / area);
            parsed[item.name] = {
              name: item.name,
              cca2,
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

          const cca2 = item.codes?.alpha_2 || item.cca2 || '';
          let population = item.population || 0;
          if (cca2 === 'IN' || name === 'India') {
            population = 1441719800;
          } else if (cca2 === 'CN' || name === 'China') {
            population = 1409670000;
          }

          const area = (typeof item.area === 'object' ? item.area?.kilometers : item.area) || 1;
          const density = Math.round(population / area);
          const birthRate = 17.0;
          const deathRate = 8.0;
          const lifeExpectancy = 72.0;
          const medianAge = 30.0;
          const projection = computeProjection(population, birthRate, deathRate);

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
      } catch (err: any) {
        console.warn('[WorldPop] REST Countries failed — using fallback presets:', err);
        reportApiError(
          'REST_COUNTRIES_OUTAGE',
          err.message || String(err),
          '/api/countries?limit=100'
        );
      } finally {
        setIsLoadingList(false);
      }
    };

    fetchCountries();
  }, []);

  // Fetch World Bank indicators when a country is selected
  const loadWorldBankIndicators = async (countryName: string, countryObj: CountryData) => {
    if (!countryObj.cca2) return;

    const cacheKey = `${TV_CACHE_KEYS.WORLDBANK_PREFIX}${countryObj.cca2}_pop`;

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
        const url = `/api/worldbank?cca2=${countryObj.cca2}&indicator=${code}`;
        try {
          const res = await fetch(url);
          if (!res.ok) {
            reportApiError(
              'WORLDBANK_API_ERROR',
              `Proxy World Bank API rejected request with status ${res.status}`,
              url,
              res.status
            );
            return null;
          }
          const data = await res.json();
          if (!Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) return null;
          const record = data[1].find((r: any) => r.value !== null);
          return record ? record.value : null;
        } catch (err: any) {
          reportApiError(
            'WORLDBANK_API_FAIL',
            err.message || String(err),
            url
          );
          return null;
        }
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
    } catch (e: any) {
      const stale = readExpiredCache<{ birthRate: number; deathRate: number; lifeExpectancy: number }>(cacheKey);
      if (stale) {
        const updatedProj = computeProjection(countryObj.population, stale.birthRate, stale.deathRate);
        setCountries((prev) => ({
          ...prev,
          [countryName]: { ...countryObj, ...stale, projection: updatedProj }
        }));
      }
      console.warn('[WorldPop] World Bank fetch failed:', e);
      reportApiError(
        'WORLDBANK_BATCH_FAIL',
        e.message || String(e),
        `/api/worldbank?cca2=${countryObj.cca2}`
      );
    } finally {
      setIsLoadingStats(false);
    }
  };

  const activeCountry = useMemo(() => {
    return countries[selectedCountryName] || FALLBACK_COUNTRIES.India;
  }, [selectedCountryName, countries]);

  // Sync URL search params to load and cache scenarios
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = readToolQuery(preset);
    const countryParam = params.get('country');
    const fertilityParam = params.get('fertility');
    const longevityParam = params.get('longevity');
    const resourceParam = params.get('resource');

    setTimeout(() => {
      if (countryParam) {
        const match = Object.keys(countries).find(c => c.toLowerCase() === countryParam.toLowerCase());
        if (match) setSelectedCountryName(match);
      }
      if (fertilityParam) setFertilityMod(parseFloat(fertilityParam));
      if (longevityParam) setLongevityMod(parseFloat(longevityParam));
      if (resourceParam) setResourceMod(parseFloat(resourceParam));
    }, 0);
  }, [countries, preset]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('country', selectedCountryName);
    params.set('fertility', fertilityMod.toFixed(2));
    params.set('longevity', longevityMod.toFixed(2));
    params.set('resource', resourceMod.toFixed(2));
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [selectedCountryName, fertilityMod, longevityMod, resourceMod]);

  // Export census simulation card
  const handleExportCard = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dark grid background
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, 600, 420);

    // Glow effects
    ctx.fillStyle = 'rgba(16, 185, 129, 0.05)';
    ctx.beginPath();
    ctx.arc(300, 210, 200, 0, Math.PI * 2);
    ctx.fill();

    // Borders
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(15, 15, 570, 390);

    // Title
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('🌍 WORLD POPULATION SIMULATOR', 40, 50);

    // Subtitle
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.fillText('LAUNCH READINESS CENSUS REPORT & SIMULATION SCENARIO', 40, 68);

    // Global Stats Box
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(40, 95, 240, 100);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.15)';
    ctx.strokeRect(40, 95, 240, 100);

    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('SIMULATION SCENARIO CONFIG', 55, 118);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '9px monospace';
    ctx.fillText(`• Birth Rate Mod:   ${fertilityMod.toFixed(2)}x`, 55, 140);
    ctx.fillText(`• Lifespan Scale:   ${longevityMod.toFixed(2)}x`, 55, 158);
    ctx.fillText(`• Resource Drain:   ${resourceMod.toFixed(2)}x`, 55, 176);

    // Global Tickers Box
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(320, 95, 240, 100);
    ctx.strokeRect(320, 95, 240, 100);

    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('GLOBAL METRICS INSTANT', 335, 118);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '9.5px monospace';
    ctx.fillText(`• World Pop:   ${(liveMetrics['global_pop'] || 8266178000).toLocaleString('en-US')}`, 335, 140);
    ctx.fillText(`• Net growth:  +${(liveMetrics['growth_today'] || 0).toLocaleString('en-US')}/day`, 335, 158);
    ctx.fillText(`• Oil Left:    ${liveMetrics['oil_days'] || 0} days`, 335, 176);

    // Country Stats Box
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(40, 220, 520, 130);
    ctx.strokeRect(40, 220, 520, 130);

    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`📍 ${activeCountry.name.toUpperCase()} DEMOGRAPHICS (${activeCountry.cca3})`, 55, 245);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '9.5px monospace';
    ctx.fillText(`• Current Census: ${countryPopulation.toLocaleString('en-US')}`, 55, 275);
    ctx.fillText(`• Density:        ${activeCountry.density} people/km²`, 55, 292);
    ctx.fillText(`• Life Expectancy: ${(activeCountry.lifeExpectancy * longevityMod).toFixed(1)} years`, 55, 309);
    ctx.fillText(`• Birth Rate:      ${(activeCountry.birthRate * fertilityMod).toFixed(1)} / 1,000`, 55, 326);

    ctx.fillStyle = '#10b981';
    ctx.fillText(`Peak Projection (2100): ${derivedProjection ? Math.max(...derivedProjection.map(d => d.pop)) : 0}M`, 330, 275);

    // Footer
    ctx.fillStyle = '#475569';
    ctx.font = '8px monospace';
    ctx.fillText('Generated via ToolVines World Population Simulator', 40, 385);

    const link = document.createElement('a');
    link.download = `pop-sim-${activeCountry.name.toLowerCase()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Handle country select
  const handleSelectCountry = (name: string) => {
    setSelectedCountryName(name);
    setShowDropdown(false);
    setSearchQuery('');
    const target = countries[name];
    if (target && target.birthRate === 17.0 && target.deathRate === 8.0 && target.cca2 !== 'IN' && target.cca2 !== 'US' && target.cca2 !== 'CN' && target.cca2 !== 'ID') {
      loadWorldBankIndicators(name, target);
    }
  };

  // SVG Projection Chart interactive hover calculations
  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * 350; // map to viewBox 350 width

    if (!derivedProjection || derivedProjection.length === 0) return;

    const maxVal = Math.max(...derivedProjection.map((d) => d.pop));
    const minVal = Math.min(...derivedProjection.map((d) => d.pop));
    const range = maxVal - minVal || 1;

    const stepW = 350 / (derivedProjection.length - 1);
    const idx = Math.max(0, Math.min(derivedProjection.length - 1, Math.round(mouseX / stepW)));
    const pt = derivedProjection[idx];

    const x = idx * stepW;
    const y = 90 - ((pt.pop - minVal) / range) * 80;

    setHoveredPoint({
      year: pt.year,
      pop: pt.pop,
      x,
      y
    });
  };

  const handleSvgMouseLeave = () => {
    setHoveredPoint(null);
  };

  // High Frequency Live Tickers Updates loop
  useEffect(() => {
    const baseTime = new Date('2026-01-01T00:00:00Z').getTime();
    const startTime = Date.now();

    const calculateLiveStats = () => {
      const nowMs = Date.now();
      const now = new Date();
      const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

      const elapsedYear = nowMs - startOfYear;
      const elapsedToday = nowMs - startOfDay;
      const elapsedSinceLoad = nowMs - startTime;

      const stats: Record<string, number> = {};

      // 1. POPULATION (Scales dynamically with modifiers)
      const globalBirthsPerMs = (4.246 * fertilityMod) / 1000;
      const globalDeathsPerMs = (1.998 / longevityMod) / 1000;
      const netGrowthPerMs = globalBirthsPerMs - globalDeathsPerMs;

      stats['global_pop'] = Math.floor(8266178000 + (nowMs - baseTime) * netGrowthPerMs);
      stats['births_year'] = Math.floor(elapsedYear * globalBirthsPerMs);
      stats['births_today'] = Math.floor(elapsedToday * globalBirthsPerMs);
      stats['deaths_year'] = Math.floor(elapsedYear * globalDeathsPerMs);
      stats['deaths_today'] = Math.floor(elapsedToday * globalDeathsPerMs);
      stats['growth_year'] = stats['births_year'] - stats['deaths_year'];
      stats['growth_today'] = stats['births_today'] - stats['deaths_today'];

      // 2. GOV & ECON
      stats['health_exp'] = Math.floor(elapsedToday * 13812.7 * longevityMod);
      stats['edu_exp'] = Math.floor(elapsedToday * 9054.4);
      stats['mil_exp'] = Math.floor(elapsedToday * 3639.2);
      stats['cars_year'] = Math.floor(elapsedYear * 0.00282 * resourceMod);
      stats['bicycles_year'] = Math.floor(elapsedYear * 0.00511);
      stats['computers_year'] = Math.floor(elapsedYear * 0.00698);

      // 3. SOCIETY & MEDIA
      stats['books_year'] = Math.floor(elapsedYear * 0.000091);
      stats['news_today'] = Math.floor(elapsedToday * 0.241);
      stats['tvs_today'] = Math.floor(elapsedToday * 0.00036 * resourceMod);
      stats['phones_today'] = Math.floor(elapsedToday * 0.00446 * resourceMod);
      stats['games_today'] = Math.floor(elapsedToday * 185.3);
      stats['internet_users'] = Math.floor(6700000000 + (nowMs - baseTime) * 0.0000085);
      stats['emails_today'] = Math.floor(elapsedToday * 177300);
      stats['blogs_today'] = Math.floor(elapsedToday * 7.32);
      stats['tweets_today'] = Math.floor(elapsedToday * 578.7);
      stats['searches_today'] = Math.floor(elapsedToday * 7291.6);

      // 4. ENVIRONMENT
      stats['forest_loss'] = Math.floor(elapsedYear * 0.000164 * resourceMod);
      stats['soil_loss'] = Math.floor(elapsedYear * 0.000221 * resourceMod);
      stats['co2_emissions'] = Math.floor(elapsedYear * 1268.4 * resourceMod);
      stats['desertification'] = Math.floor(elapsedYear * 0.000378 * resourceMod);
      stats['toxic_release'] = Math.floor(elapsedYear * 0.309 * resourceMod);

      // 5. FOOD
      stats['undernourished'] = Math.floor(898403759 + (nowMs - baseTime) * 0.000028);
      stats['overweight'] = Math.floor(1797342265 + (nowMs - baseTime) * 0.000057);
      stats['obese'] = Math.floor(917025574 + (nowMs - baseTime) * 0.000032);
      stats['hunger_deaths'] = Math.floor(elapsedToday * 0.0163 / longevityMod);
      stats['obesity_spending'] = Math.floor(elapsedToday * 385.9);
      stats['weightloss_spending'] = Math.floor(elapsedToday * 101.2);

      // 6. WATER
      stats['water_used'] = Math.floor(elapsedYear * 151.2 * resourceMod);
      stats['water_deaths'] = Math.floor(elapsedYear * 0.0264 / longevityMod);
      stats['no_water'] = Math.floor(744720731 - (nowMs - baseTime) * 0.000014);

      // 7. ENERGY (Reactive resources exhaustion)
      stats['energy_today'] = Math.floor(elapsedToday * 249.8 * resourceMod);
      stats['energy_nonrenewable'] = Math.floor(elapsedToday * 212.4 * resourceMod);
      stats['energy_renewable'] = Math.floor(elapsedToday * 37.4);
      stats['solar_today'] = Math.floor(elapsedToday * 1565700);
      stats['oil_pumped'] = Math.floor(elapsedToday * 51.2 * resourceMod);
      
      const totalOilLeft = 1294225705095 - (nowMs - baseTime) * 0.0051 * resourceMod;
      stats['oil_left'] = Math.max(0, Math.floor(totalOilLeft));
      stats['oil_days'] = Math.max(0, Math.round(totalOilLeft / (51.2 * 1000 * 3600 * 24 * resourceMod)));
      
      const totalGasLeft = 1053399189406 - (nowMs - baseTime) * 0.0022 * resourceMod;
      stats['gas_left'] = Math.max(0, Math.floor(totalGasLeft));
      stats['gas_days'] = Math.max(0, Math.round(totalGasLeft / (22.0 * 1000 * 3600 * 24 * resourceMod)));
      
      const totalCoalLeft = 4251664216548 - (nowMs - baseTime) * 0.0011 * resourceMod;
      stats['coal_left'] = Math.max(0, Math.floor(totalCoalLeft));
      stats['coal_days'] = Math.max(0, Math.round(totalCoalLeft / (11.0 * 1000 * 3600 * 24 * resourceMod)));

      // 8. HEALTH
      stats['communicable_deaths'] = Math.floor(elapsedYear * 0.407 / longevityMod);
      stats['flu_deaths'] = Math.floor(elapsedYear * 0.0163 / longevityMod);
      stats['child5_deaths'] = Math.floor(elapsedYear * 0.238 / longevityMod);
      stats['abortions'] = Math.floor(elapsedYear * 1.43);
      stats['mother_deaths'] = Math.floor(elapsedYear * 0.0097 / longevityMod);
      stats['hiv_infected'] = Math.floor(47435162 + (nowMs - baseTime) * 0.00012);
      stats['hiv_deaths'] = Math.floor(elapsedYear * 0.053 / longevityMod);
      stats['cancer_deaths'] = Math.floor(elapsedYear * 0.258 / longevityMod);
      stats['malaria_deaths'] = Math.floor(elapsedYear * 0.012 / longevityMod);
      stats['cigarettes_today'] = Math.floor(elapsedToday * 8100);
      stats['smoking_deaths'] = Math.floor(elapsedYear * 0.158 / longevityMod);
      stats['alcohol_deaths'] = Math.floor(elapsedYear * 0.079 / longevityMod);
      stats['suicides'] = Math.floor(elapsedYear * 0.033);
      stats['drugs_spending'] = Math.floor(elapsedYear * 12.6);
      stats['road_deaths'] = Math.floor(elapsedYear * 0.042);

      setLiveMetrics(stats);

      // Local country statistics
      const countryPopRaw = activeCountry.population;
      const cBirthRate = activeCountry.birthRate * fertilityMod;
      const cDeathRate = activeCountry.deathRate / longevityMod;

      const countryBirthRatePerMs = ((countryPopRaw * cBirthRate) / 1000) / (365 * 24 * 3600 * 1000);
      const countryDeathRatePerMs = ((countryPopRaw * cDeathRate) / 1000) / (365 * 24 * 3600 * 1000);
      const countryGrowthRatePerMs = countryBirthRatePerMs - countryDeathRatePerMs;

      setCountryPopulation(Math.floor(countryPopRaw + (nowMs - baseTime) * countryGrowthRatePerMs));
      setCountryBirthsToday(Math.floor(elapsedToday * countryBirthRatePerMs));
      setCountryDeathsToday(Math.floor(elapsedToday * countryDeathRatePerMs));
      setCountryBirthsSinceLoad(Math.floor(elapsedSinceLoad * countryBirthRatePerMs));
      setCountryDeathsSinceLoad(Math.floor(elapsedSinceLoad * countryDeathRatePerMs));
    };

    calculateLiveStats();
    const timer = setInterval(calculateLiveStats, 80);

    return () => clearInterval(timer);
  }, [activeCountry, fertilityMod, longevityMod, resourceMod]);

  // Derived projection computed reactively on state changes
  const derivedProjection = computeProjection(
    activeCountry.population,
    activeCountry.birthRate * fertilityMod,
    activeCountry.deathRate / longevityMod
  );

  const maxProjectionPop = derivedProjection && derivedProjection.length > 0 ? Math.max(...derivedProjection.map(d => d.pop)) : 0;
  const minProjectionPop = derivedProjection && derivedProjection.length > 0 ? Math.min(...derivedProjection.map(d => d.pop)) : 0;

  // Projection SVG Points
  const projectionPoints = (() => {
    if (!derivedProjection || derivedProjection.length === 0) return '';
    const maxVal = Math.max(...derivedProjection.map((d) => d.pop));
    const minVal = Math.min(...derivedProjection.map((d) => d.pop));
    const range = maxVal - minVal || 1;

    return derivedProjection
      .map((d, i) => {
        const x = (i / (derivedProjection.length - 1)) * 350;
        const y = 90 - ((d.pop - minVal) / range) * 80;
        return `${x},${y}`;
      })
      .join(' ');
  })();

  // Top 10 populous list
  const top10Populous = useMemo(() => {
    return Object.values(countries)
      .sort((a, b) => b.population - a.population)
      .slice(0, 10);
  }, [countries]);

  // Search dropdown filter
  const filteredCountries = useMemo(() => {
    if (!searchQuery) return Object.keys(countries);
    return Object.keys(countries).filter((c) =>
      c.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, countries]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none font-sans">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-950/15 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-4 sm:p-8 space-y-6">
        
        {/* Main Live Ticker Header */}
        <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-xl backdrop-blur-md text-center space-y-4 relative overflow-hidden">
          {/* Export Scenario Button */}
          <button
            onClick={handleExportCard}
            className="absolute top-4 right-4 bg-slate-950 hover:bg-emerald-950/20 border border-slate-800 hover:border-emerald-500/50 text-slate-400 hover:text-emerald-400 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-mono"
            title="Export Demographic Scenario Card"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Scenario</span>
          </button>

          <div className="space-y-1">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-widest block flex items-center justify-center gap-1.5">
              <Globe2 className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: '10s' }} />
              WORLD POPULATION LIVE TICKER
            </span>
            <h2 className="text-4xl sm:text-6xl font-extrabold font-mono tracking-tight text-emerald-400">
              {liveMetrics['global_pop'] ? liveMetrics['global_pop'].toLocaleString('en-US') : '8,301,969,933'}
            </h2>
            <span className="text-[10px] text-slate-400 font-mono block">
              Extrapolated live from UN WPP 2024 revised statistics (net +2.25 people/sec)
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-800/80 pt-4 text-left font-mono">
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-400 block uppercase">Births Today</span>
              <span className="text-base sm:text-lg font-bold text-emerald-400">+{liveMetrics['births_today']?.toLocaleString('en-US') ?? '0'}</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-400 block uppercase">Deaths Today</span>
              <span className="text-base sm:text-lg font-bold text-rose-400">-{liveMetrics['deaths_today']?.toLocaleString('en-US') ?? '0'}</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-400 block uppercase">Net Growth Today</span>
              <span className="text-base sm:text-lg font-bold text-teal-400">+{liveMetrics['growth_today']?.toLocaleString('en-US') ?? '0'}</span>
            </div>
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-400 block uppercase">Net Growth (Year)</span>
              <span className="text-base sm:text-lg font-bold text-teal-500">+{liveMetrics['growth_year']?.toLocaleString('en-US') ?? '0'}</span>
            </div>
          </div>
        </div>

        {/* Display Selector Menu tabs */}
        <div className="flex border-b border-slate-800 pb-px gap-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 text-xs sm:text-sm font-mono font-bold border-t-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'dashboard' 
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5' 
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Global Telemetry Dashboard
          </button>
          <button
            onClick={() => setActiveTab('census')}
            className={`px-4 py-2 text-xs sm:text-sm font-mono font-bold border-t-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'census' 
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5' 
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Regional Census & Demographics
          </button>
        </div>

        {activeTab === 'dashboard' ? (
          /* Real-Time Dashboard view */
          <div className="space-y-6">
            {/* Live Indicator Category filter tags */}
            <div className="flex flex-wrap gap-1.5 border border-slate-900 p-1.5 bg-slate-950/40 rounded-xl">
              {[
                { id: 'all', label: 'All Indicators', icon: Sparkles },
                { id: 'pop', label: 'Population', icon: Users },
                { id: 'gov_econ', label: 'Gov & Economics', icon: Coins },
                { id: 'society', label: 'Society & Media', icon: Globe },
                { id: 'env', label: 'Environment', icon: ShieldAlert },
                { id: 'food', label: 'Food', icon: Utensils },
                { id: 'water', label: 'Water', icon: Droplet },
                { id: 'energy', label: 'Energy & Fuels', icon: Zap },
                { id: 'health', label: 'Health', icon: HeartPulse },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setDashboardCategory(tab.id as any)}
                    className={`px-3 py-1.5 text-[10px] font-mono font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                      dashboardCategory === tab.id
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/35'
                        : 'text-slate-400 hover:bg-slate-900 border border-transparent'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Dashboard Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              
              {/* Category: POPULATION */}
              {(dashboardCategory === 'all' || dashboardCategory === 'pop') && (
                <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-slate-800 pb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-500" />
                    Population statistics
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Current World Population:</span>
                      <span className="text-emerald-400 font-bold">{liveMetrics['global_pop']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Births this year:</span>
                      <span className="text-slate-200 font-bold text-emerald-400">+{liveMetrics['births_year']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Births today:</span>
                      <span className="text-slate-300 font-bold text-emerald-400">+{liveMetrics['births_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Deaths this year:</span>
                      <span className="text-slate-200 font-bold text-rose-400">-{liveMetrics['deaths_year']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Deaths today:</span>
                      <span className="text-slate-300 font-bold text-rose-400">-{liveMetrics['deaths_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Net growth this year:</span>
                      <span className="text-emerald-500 font-black">+{liveMetrics['growth_year']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Category: GOV & ECON */}
              {(dashboardCategory === 'all' || dashboardCategory === 'gov_econ') && (
                <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-slate-800 pb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-emerald-500" />
                    Government & Economics
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Public Healthcare exp. today:</span>
                      <span className="text-slate-200 font-bold">${liveMetrics['health_exp']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Public Education exp. today:</span>
                      <span className="text-slate-200 font-bold">${liveMetrics['edu_exp']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Public Military exp. today:</span>
                      <span className="text-slate-200 font-bold">${liveMetrics['mil_exp']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Cars produced this year:</span>
                      <span className="text-emerald-400 font-bold">{liveMetrics['cars_year']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Bicycles produced this year:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['bicycles_year']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Computers produced this year:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['computers_year']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Category: SOCIETY & MEDIA */}
              {(dashboardCategory === 'all' || dashboardCategory === 'society') && (
                <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-slate-800 pb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-emerald-500" />
                    Society & Media
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">New book titles this year:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['books_year']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Newspapers today:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['news_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">TV sets sold today:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['tvs_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Cellular phones sold today:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['phones_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Spent on videogames today:</span>
                      <span className="text-slate-200 font-bold">${liveMetrics['games_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Internet users in world today:</span>
                      <span className="text-emerald-400 font-bold">{liveMetrics['internet_users']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Emails sent today:</span>
                      <span className="text-emerald-500 font-bold text-[11px]">{liveMetrics['emails_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Blog posts written today:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['blogs_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Tweets sent today:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['tweets_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Google searches today:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['searches_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Category: ENVIRONMENT */}
              {(dashboardCategory === 'all' || dashboardCategory === 'env') && (
                <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-slate-800 pb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-emerald-500" />
                    Environment & Climate
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Forest loss this year (ha):</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['forest_loss']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Soil erosion this year (ha):</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['soil_loss']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">CO2 emissions this year (t):</span>
                      <span className="text-rose-500 font-bold">{liveMetrics['co2_emissions']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Desertification this year (ha):</span>
                      <span className="text-rose-400 font-bold">+{liveMetrics['desertification']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Toxic chemicals released (t):</span>
                      <span className="text-rose-500 font-bold">{liveMetrics['toxic_release']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Category: FOOD */}
              {(dashboardCategory === 'all' || dashboardCategory === 'food') && (
                <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-slate-800 pb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <Utensils className="w-4 h-4 text-emerald-500" />
                    Food & Nutrition
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Undernourished people:</span>
                      <span className="text-rose-400 font-bold">{liveMetrics['undernourished']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Overweight people:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['overweight']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Obese people:</span>
                      <span className="text-rose-400 font-bold">{liveMetrics['obese']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Hunger deaths today:</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['hunger_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Obesity costs USA today:</span>
                      <span className="text-slate-200 font-bold">${liveMetrics['obesity_spending']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Weight loss spend USA today:</span>
                      <span className="text-emerald-400 font-bold">${liveMetrics['weightloss_spending']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Category: WATER */}
              {(dashboardCategory === 'all' || dashboardCategory === 'water') && (
                <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-slate-800 pb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <Droplet className="w-4 h-4 text-emerald-500" />
                    Water reserves
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Water used this year (M L):</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['water_used']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Water disease deaths (year):</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['water_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">No safe drinking water access:</span>
                      <span className="text-rose-400 font-bold">{liveMetrics['no_water']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Category: ENERGY */}
              {(dashboardCategory === 'all' || dashboardCategory === 'energy') && (
                <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-slate-800 pb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-500" />
                    Energy & Resources
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Energy used today (MWh):</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['energy_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">- from non-renewables:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['energy_nonrenewable']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">- from renewables:</span>
                      <span className="text-emerald-400 font-bold">{liveMetrics['energy_renewable']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Solar striking Earth today (MWh):</span>
                      <span className="text-emerald-400 font-bold text-[11px]">{liveMetrics['solar_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Oil pumped today (barrels):</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['oil_pumped']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Oil left (barrels):</span>
                      <span className="text-slate-200 font-bold text-[11px]">{liveMetrics['oil_left']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Days to end of oil:</span>
                      <span className={`font-bold ${getExhaustionClass(liveMetrics['oil_days'])}`}>
                        {liveMetrics['oil_days']?.toLocaleString('en-US') ?? ''} days
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Natural Gas left (boe):</span>
                      <span className="text-slate-200 font-bold text-[11px]">{liveMetrics['gas_left']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Days to end of gas:</span>
                      <span className={`font-bold ${getExhaustionClass(liveMetrics['gas_days'])}`}>
                        {liveMetrics['gas_days']?.toLocaleString('en-US') ?? ''} days
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Coal left (boe):</span>
                      <span className="text-slate-200 font-bold text-[11px]">{liveMetrics['coal_left']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Days to end of coal:</span>
                      <span className={`font-bold ${getExhaustionClass(liveMetrics['coal_days'])}`}>
                        {liveMetrics['coal_days']?.toLocaleString('en-US') ?? ''} days
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Category: HEALTH */}
              {(dashboardCategory === 'all' || dashboardCategory === 'health') && (
                <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl space-y-3 font-mono">
                  <h4 className="text-xs font-bold text-emerald-400 border-b border-slate-800 pb-2 uppercase tracking-wider flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-emerald-500" />
                    Health & Mortality
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Communicable diseases (year):</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['communicable_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Seasonal flu deaths (year):</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['flu_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Deaths of children under 5 (year):</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['child5_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Abortions this year:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['abortions']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Maternal deaths during birth:</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['mother_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">HIV/AIDS infected people:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['hiv_infected']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">HIV/AIDS deaths this year:</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['hiv_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Cancer deaths this year:</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['cancer_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Malaria deaths this year:</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['malaria_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Cigarettes smoked today:</span>
                      <span className="text-slate-200 font-bold">{liveMetrics['cigarettes_today']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Smoking deaths this year:</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['smoking_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Alcohol deaths this year:</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['alcohol_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Suicides this year:</span>
                      <span className="text-rose-400 font-bold">-{liveMetrics['suicides']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span className="text-slate-400">Spent on illegal drugs (year):</span>
                      <span className="text-slate-200 font-bold">${liveMetrics['drugs_spending']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Road accident fatalities (year):</span>
                      <span className="text-rose-500 font-bold">-{liveMetrics['road_deaths']?.toLocaleString('en-US') ?? ''}</span>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        ) : (
          /* Original Census & Choropleth Map View */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Demographic selectors panel */}
            <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  Demographics Panel
                </h3>

                {/* Country Search Selection */}
                <div className="relative" ref={dropdownRef}>
                  <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Select Country</label>
                  <div className="relative">
                    <input aria-label="Select Country"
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
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    {isLoadingList && (
                      <Loader2 className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 animate-spin" />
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
                            <CountryFlag flag={countries[name].flag} name={name} className="w-5 h-3.5" />
                            <span className="font-medium text-slate-200">{name}</span>
                            <span className="text-[10px] text-slate-400 font-mono ml-auto">
                              {(countries[name].population / 1000000).toFixed(1)} M
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-xs text-slate-400 font-mono">No countries found</div>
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
                    <CountryFlag flag={activeCountry.flag} name={activeCountry.name} className="w-6 h-4" />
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

                {/* Simulation Control Room */}
                <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-900 space-y-4">
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5 border-b border-slate-900 pb-2">
                    <Zap className="w-3.5 h-3.5 text-emerald-500" />
                    Simulation Controls
                  </h4>

                  {/* Scenario Presets */}
                  <div className="grid grid-cols-2 gap-1.5 pb-2 border-b border-slate-900">
                    <button
                      onClick={() => {
                        setFertilityMod(0.5);
                        setLongevityMod(1.0);
                        setResourceMod(0.7);
                      }}
                      className="px-2 py-1 bg-slate-900 hover:bg-red-950/20 border border-slate-850 hover:border-red-900/50 rounded text-[9px] font-mono text-slate-400 hover:text-red-400 transition cursor-pointer text-center"
                    >
                      Crisis (0.5x Birth)
                    </button>
                    <button
                      onClick={() => {
                        setFertilityMod(1.2);
                        setLongevityMod(1.4);
                        setResourceMod(0.4);
                      }}
                      className="px-2 py-1 bg-slate-900 hover:bg-emerald-950/20 border border-slate-850 hover:border-emerald-900/50 rounded text-[9px] font-mono text-slate-400 hover:text-emerald-400 transition cursor-pointer text-center"
                    >
                      Utopia (1.4x Life)
                    </button>
                    <button
                      onClick={() => {
                        setFertilityMod(1.0);
                        setLongevityMod(0.85);
                        setResourceMod(2.5);
                      }}
                      className="px-2 py-1 bg-slate-900 hover:bg-amber-950/20 border border-slate-850 hover:border-amber-900/50 rounded text-[9px] font-mono text-slate-400 hover:text-amber-400 transition cursor-pointer text-center"
                    >
                      Drain (2.5x Drain)
                    </button>
                    <button
                      onClick={() => {
                        setFertilityMod(1.8);
                        setLongevityMod(1.1);
                        setResourceMod(1.2);
                      }}
                      className="px-2 py-1 bg-slate-900 hover:bg-teal-950/20 border border-slate-850 hover:border-teal-900/50 rounded text-[9px] font-mono text-slate-400 hover:text-teal-400 transition cursor-pointer text-center"
                    >
                      Boom (1.8x Birth)
                    </button>
                  </div>

                  {/* Fertility Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-slate-400 uppercase">Birth Rate Mod</span>
                      <span className="text-emerald-400 font-bold">{fertilityMod.toFixed(2)}x</span>
                    </div>
                    <input aria-label="Birth Rate Mod"
                      type="range" min="0.5" max="2.5" step="0.05"
                      value={fertilityMod}
                      onChange={(e) => setFertilityMod(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-900 rounded outline-none"
                    />
                  </div>

                  {/* Longevity Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-slate-400 uppercase">Lifespan Scale</span>
                      <span className="text-emerald-400 font-bold">{longevityMod.toFixed(2)}x</span>
                    </div>
                    <input aria-label="Lifespan Scale"
                      type="range" min="0.8" max="1.5" step="0.01"
                      value={longevityMod}
                      onChange={(e) => setLongevityMod(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-900 rounded outline-none"
                    />
                  </div>

                  {/* Resource Consumption Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-slate-400 uppercase">Resource Drain</span>
                      <span className="text-emerald-400 font-bold">{resourceMod.toFixed(2)}x</span>
                    </div>
                    <input aria-label="Resource Drain"
                      type="range" min="0.1" max="3.0" step="0.05"
                      value={resourceMod}
                      onChange={(e) => setResourceMod(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-900 rounded outline-none"
                    />
                  </div>

                  {/* Reset Buttons */}
                  <button
                    onClick={() => {
                      setFertilityMod(1.0);
                      setLongevityMod(1.0);
                      setResourceMod(1.0);
                    }}
                    className="w-full text-center py-1.5 rounded bg-slate-900 hover:bg-slate-850 border border-slate-800 text-[9px] font-mono text-slate-400 hover:text-slate-200 transition cursor-pointer"
                  >
                    Reset Parameters
                  </button>
                </div>

              </div>

              {/* Information disclaimer */}
              <div className="flex gap-2 p-3 bg-emerald-950/15 border border-emerald-500/20 text-emerald-400 rounded-lg text-[10px] leading-relaxed font-mono">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>Transition models suggest developing nations see rapid growth plateaus before declining, whereas developed markets contract.</span>
              </div>
            </div>

            {/* Interactive World Map & Chart Area */}
            <div className="lg:col-span-2 space-y-6">
              {/* Country Population Ticker Card */}
              <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md">
                <div className="flex items-center gap-2 mb-3">
                  <Globe2 className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: '8s' }} />
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                    {activeCountry.name} Live census estimate
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-6 space-y-1">
                    <h3 className="text-3xl font-extrabold font-mono text-emerald-400 tracking-tight">
                      {countryPopulation.toLocaleString('en-US')}
                    </h3>
                    <span className="text-[9px] text-slate-400 font-mono block">
                      Calculated live using current World Bank indicator rates
                    </span>
                  </div>
                  <div className="md:col-span-6 grid grid-cols-2 gap-2 text-left font-mono text-[11px]">
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-900">
                      <span className="text-slate-400 block uppercase text-[9px]">Births Today</span>
                      <span className="font-bold text-emerald-400">+{countryBirthsToday}</span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-900">
                      <span className="text-slate-400 block uppercase text-[9px]">Deaths Today</span>
                      <span className="font-bold text-rose-400">-{countryDeathsToday}</span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-900">
                      <span className="text-slate-400 block uppercase text-[9px]">Births (Session)</span>
                      <span className="font-bold text-emerald-500">+{countryBirthsSinceLoad}</span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-900">
                      <span className="text-slate-400 block uppercase text-[9px]">Deaths (Session)</span>
                      <span className="font-bold text-rose-500">-{countryDeathsSinceLoad}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive World Map SVG */}
              <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide block mb-3">
                  REGIONAL DENSITY BRACKET MAP (CLICK TO FOCUS)
                </span>

                <svg viewBox="0 0 800 400" className="w-full h-auto bg-slate-950/80 rounded-lg border border-slate-900">
                  <rect width="800" height="400" fill="transparent" />

                  {/* World Continent Outlines */}
                  {/* North America */}
                  <path
                    d="M50,80 L180,60 L280,70 L290,140 L210,165 L170,170 L140,200 L110,195 L115,160 L60,110 Z"
                    fill="rgba(51, 65, 85, 0.12)"
                    stroke="#334155"
                    strokeWidth="1"
                  />
                  {/* South America */}
                  <path
                    d="M210,190 L260,195 L295,240 L260,360 L230,360 L200,280 L205,225 Z"
                    fill="rgba(51, 65, 85, 0.12)"
                    stroke="#334155"
                    strokeWidth="1"
                  />
                  {/* Eurasia (Europe + Asia) */}
                  <path
                    d="M320,60 L480,50 L640,55 L740,65 L760,140 L700,190 L600,210 L540,220 L480,210 L440,160 L330,150 Z"
                    fill="rgba(51, 65, 85, 0.12)"
                    stroke="#334155"
                    strokeWidth="1"
                  />
                  {/* Africa */}
                  <path
                    d="M330,165 L430,155 L460,200 L440,300 L395,310 L370,290 L330,220 Z"
                    fill="rgba(51, 65, 85, 0.12)"
                    stroke="#334155"
                    strokeWidth="1"
                  />
                  {/* Australia */}
                  <path
                    d="M620,270 L710,265 L725,320 L640,325 Z"
                    fill="rgba(51, 65, 85, 0.12)"
                    stroke="#334155"
                    strokeWidth="1"
                  />

                  {/* Render Glowing Pins for Available Countries */}
                  {Object.entries(MAP_COORDINATES).map(([name, coords]) => {
                    const isSelected = selectedCountryName === name;
                    const localCountryObj = countries[name];
                    const density = localCountryObj?.density || 0;

                    // Compute dynamic density color mapping
                    const densityColor = density < 50 
                      ? '#10b981' // Green
                      : density < 200 
                        ? '#eab308' // Amber
                        : density < 500 
                          ? '#f97316' // Orange
                          : '#ef4444'; // Red

                    const glowClass = density >= 500 ? 'animate-pulse' : '';

                    return (
                      <g
                        key={name}
                        className="cursor-pointer group"
                        onClick={() => handleSelectCountry(name)}
                      >
                        {/* Ripple Wave Circle */}
                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={isSelected ? 14 : 9}
                          fill="none"
                          stroke={densityColor}
                          strokeWidth="0.8"
                          strokeOpacity="0.45"
                          className="animate-ping"
                          style={{ animationDuration: '3s' }}
                        />
                        {/* Outer Glow Pulse */}
                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={isSelected ? 10 : 6}
                          fill={densityColor}
                          fillOpacity={0.22}
                          className={`transition-all duration-300 ${
                            isSelected ? 'animate-pulse' : 'group-hover:scale-150'
                          } ${glowClass}`}
                        />
                        {/* Inner Pin Dot */}
                        <circle
                          cx={coords.x}
                          cy={coords.y}
                          r={isSelected ? 5.5 : 3.5}
                          fill={isSelected ? '#ffffff' : densityColor}
                          stroke={isSelected ? densityColor : '#475569'}
                          strokeWidth={isSelected ? 2.2 : 0.6}
                          className="transition-all duration-200 group-hover:stroke-white"
                        />
                        {/* Interactive HUD Label Overlay */}
                        <g className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200">
                          {/* Tooltip background */}
                          <rect
                            x={coords.x - 70}
                            y={coords.y - 38}
                            width="140"
                            height="28"
                            rx="5"
                            fill="#020617"
                            stroke={densityColor}
                            strokeWidth="1.2"
                          />
                          {/* Tooltip Text (Country + Flag) */}
                          <text
                            x={coords.x}
                            y={coords.y - 25}
                            fill="#f8fafc"
                            fontSize="8"
                            fontFamily="monospace"
                            fontWeight="bold"
                            textAnchor="middle"
                          >
                            {localCountryObj?.flag} {name}
                          </text>
                          {/* Tooltip Text (Density) */}
                          <text
                            x={coords.x}
                            y={coords.y - 14}
                            fill={densityColor}
                            fontSize="7"
                            fontFamily="monospace"
                            textAnchor="middle"
                          >
                            Density: {density.toLocaleString('en-US')}/km²
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Growth Projection curves */}
              <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md space-y-2">
                <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    Growth Projection Curve (2026 - 2100)
                  </span>
                  <span className="text-emerald-400 font-bold">
                    PEAK: {derivedProjection ? Math.max(...derivedProjection.map((d) => d.pop)) : 0}M
                  </span>
                </div>

                <div className="h-28 w-full bg-slate-950 rounded-lg overflow-hidden border border-slate-900 relative">
                  <svg 
                    className="w-full h-full cursor-crosshair" 
                    viewBox="0 0 350 100" 
                    preserveAspectRatio="none"
                    onMouseMove={handleSvgMouseMove}
                    onMouseLeave={handleSvgMouseLeave}
                  >
                    {/* Horizontal Grid lines */}
                    <line x1="0" y1="20" x2="350" y2="20" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                    <line x1="0" y1="50" x2="350" y2="50" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                    <line x1="0" y1="80" x2="350" y2="80" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />

                    {/* Y-Axis Labels */}
                    <g>
                      <rect x="2" y="10" width="38" height="8" rx="1.5" fill="#020617" opacity="0.85" />
                      <text x="4" y="16.5" fill="#64748b" fontSize="5.2" fontFamily="monospace">MAX:{maxProjectionPop}M</text>
                      <rect x="2" y="74" width="38" height="8" rx="1.5" fill="#020617" opacity="0.85" />
                      <text x="4" y="80.5" fill="#64748b" fontSize="5.2" fontFamily="monospace">MIN:{minProjectionPop}M</text>
                    </g>

                    {/* Vertical Milestone Guides */}
                    <line x1="0" y1="0" x2="0" y2="90" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2" />
                    <line x1="87.5" y1="0" x2="87.5" y2="90" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2" />
                    <line x1="175" y1="0" x2="175" y2="90" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2" />
                    <line x1="262.5" y1="0" x2="262.5" y2="90" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2" />
                    <line x1="350" y1="0" x2="350" y2="90" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="2 2" />

                    {/* Axis Labels (Years) */}
                    <text x="5" y="97" fill="#475569" fontSize="6.5" fontFamily="monospace">2026</text>
                    <text x="87.5" y="97" fill="#475569" fontSize="6.5" fontFamily="monospace" textAnchor="middle">2040</text>
                    <text x="175" y="97" fill="#475569" fontSize="6.5" fontFamily="monospace" textAnchor="middle">2060</text>
                    <text x="262.5" y="97" fill="#475569" fontSize="6.5" fontFamily="monospace" textAnchor="middle">2080</text>
                    <text x="345" y="97" fill="#475569" fontSize="6.5" fontFamily="monospace" textAnchor="end">2100</text>

                    {/* Main Line path */}
                    {projectionPoints && (
                      <polyline
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.2"
                        points={projectionPoints}
                      />
                    )}

                    {/* Interactive Hover Guides & Tooltips */}
                    {hoveredPoint && (
                      <g>
                        {/* Hover vertical hairline */}
                        <line 
                          x1={hoveredPoint.x} 
                          y1={0} 
                          x2={hoveredPoint.x} 
                          y2={90} 
                          stroke="#eab308" 
                          strokeWidth="0.8" 
                          strokeDasharray="2 2" 
                        />
                        {/* Glowing node point */}
                        <circle 
                          cx={hoveredPoint.x} 
                          cy={hoveredPoint.y} 
                          r="3.5" 
                          fill="#10b981" 
                          stroke="#ffffff" 
                          strokeWidth="1.2" 
                        />
                        {/* Tooltip Card */}
                        <g>
                          <rect
                            x={Math.max(3, Math.min(350 - 64, hoveredPoint.x - 32))}
                            y={Math.max(3, hoveredPoint.y - 20)}
                            width="64"
                            height="13"
                            rx="3"
                            fill="#020617"
                            stroke="#10b981"
                            strokeWidth="1"
                          />
                          <text
                            x={Math.max(3, Math.min(350 - 64, hoveredPoint.x - 32)) + 32}
                            y={Math.max(3, hoveredPoint.y - 20) + 9}
                            fill="#ffffff"
                            fontSize="6"
                            fontFamily="monospace"
                            fontWeight="bold"
                            textAnchor="middle"
                          >
                            {hoveredPoint.year}: {hoveredPoint.pop}M
                          </text>
                        </g>
                      </g>
                    )}
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )}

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
                  <span className="text-xs text-slate-400 font-mono font-bold">#{i + 1}</span>
                  <CountryFlag flag={c.flag} name={c.name} className="w-5 h-3.5" />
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
