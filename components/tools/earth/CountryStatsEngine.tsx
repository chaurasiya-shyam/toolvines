'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Loader2, Globe, TrendingUp, HelpCircle, BarChart3, Scale, Award, Info } from 'lucide-react';
import {
  readCache, writeCache, readExpiredCache,
  TV_CACHE_KEYS, TV_CACHE_TTL
} from '@/lib/apiCache';

interface IndicatorData {
  gdp: number | null;
  gdpPerCapita: number | null;
  lifeExpectancy: number | null;
  literacy: number | null;
  internetUsers: number | null;
  co2: number | null;
}

interface CountryProfile {
  name: string;
  cca2: string;
  cca3: string;
  flag: string;
  population: number;
  area: number;
  region: string;
  subregion: string;
  capital: string;
  languages: string[];
  currency: string;
  indicators: IndicatorData | null;
}

const DEFAULT_INDICATORS = {
  gdp: null,
  gdpPerCapita: null,
  lifeExpectancy: null,
  literacy: null,
  internetUsers: null,
  co2: null
};

export default function CountryStatsEngine({ workflowConfig }: { workflowConfig?: any }) {
  const [activeTab, setActiveTab] = useState<'profile' | 'compare' | 'rankings'>('profile');
  const [countries, setCountries] = useState<Record<string, CountryProfile>>({});
  const [isLoadingList, setIsLoadingList] = useState<boolean>(true);

  // Tab 1: Profile Selection
  const [selectedCountryName, setSelectedCountryName] = useState<string>('');
  const [pendingCountryName, setPendingCountryName] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(false);

  // Support programmatic loading from URL or intent suggestions
  useEffect(() => {
    if (isLoadingList || Object.keys(countries).length === 0) return;

    // 1. Check URL country via workflowConfig
    if (workflowConfig?.country) {
      const urlMatch = Object.keys(countries).find(
        (c) =>
          c.toLowerCase() === workflowConfig.country.toLowerCase() ||
          countries[c].cca2.toLowerCase() === workflowConfig.country.toLowerCase() ||
          countries[c].cca3.toLowerCase() === workflowConfig.country.toLowerCase()
      );
      if (urlMatch) {
        setSelectedCountryName(urlMatch);
        setPendingCountryName(urlMatch);
        return;
      }
    }
  }, [workflowConfig, countries, isLoadingList]);

  // Tab 2: Comparison Selection
  const [compareCountryA, setCompareCountryA] = useState<string>('');
  const [compareCountryB, setCompareCountryB] = useState<string>('');
  const [pendingCompareA, setPendingCompareA] = useState<string>('');
  const [pendingCompareB, setPendingCompareB] = useState<string>('');
  const [searchA, setSearchA] = useState<string>('');
  const [searchB, setSearchB] = useState<string>('');
  const [showDropdownA, setShowDropdownA] = useState<boolean>(false);
  const [showDropdownB, setShowDropdownB] = useState<boolean>(false);
  const [isLoadingCompare, setIsLoadingCompare] = useState<boolean>(false);

  // Synchronize search inputs when dropdowns are closed
  useEffect(() => {
    if (!showDropdown) {
      setSearchQuery(pendingCountryName || selectedCountryName);
    }
  }, [selectedCountryName, pendingCountryName, showDropdown]);

  useEffect(() => {
    if (!showDropdownA) {
      setSearchA(pendingCompareA || compareCountryA);
    }
  }, [compareCountryA, pendingCompareA, showDropdownA]);

  useEffect(() => {
    if (!showDropdownB) {
      setSearchB(pendingCompareB || compareCountryB);
    }
  }, [compareCountryB, pendingCompareB, showDropdownB]);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const dropdownARef = useRef<HTMLDivElement>(null);
  const dropdownBRef = useRef<HTMLDivElement>(null);

  // Click outside handlers
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (dropdownARef.current && !dropdownARef.current.contains(event.target as Node)) {
        setShowDropdownA(false);
      }
      if (dropdownBRef.current && !dropdownBRef.current.contains(event.target as Node)) {
        setShowDropdownB(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load countries from REST Countries (24h unified cache)
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        // Try unified cache first
        const cached = readCache<Record<string, any>>(TV_CACHE_KEYS.REST_COUNTRIES, TV_CACHE_TTL.REST_COUNTRIES);
        if (cached && Object.keys(cached).length > 0) {
          const profiles: Record<string, CountryProfile> = {};
          Object.values(cached).forEach((item: any) => {
            if (!item?.name) return;
            const population = item.population || 0;
            const area = item.area || (item.density > 0 ? Math.round(population / item.density) : 1);
            profiles[item.name] = {
              name: item.name,
              cca2: item.cca2 || '',
              cca3: item.cca3 || '',
              flag: item.flag || '',
              population,
              area,
              region: item.region || 'N/A',
              subregion: 'N/A',
              capital: 'N/A',
              languages: [],
              currency: 'N/A',
              indicators: null
            };
          });
          setCountries(profiles);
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

        const profiles: Record<string, CountryProfile> = {};
        const forCache: Record<string, any> = {};
        data.forEach((item: any) => {
          const name = item.names?.common || item.name?.common;
          if (!name) return;

          const population = item.population || 0;
          const area = (typeof item.area === 'object' ? item.area?.kilometers : item.area) || 1;
          
          let curString = 'N/A';
          if (item.currencies) {
            if (Array.isArray(item.currencies)) {
              if (item.currencies.length > 0) {
                const c = item.currencies[0];
                curString = `${c.code || ''} (${c.name || ''})`;
              }
            } else {
              const keys = Object.keys(item.currencies);
              if (keys.length > 0) {
                const key = keys[0];
                curString = `${key} (${item.currencies[key].name || ''})`;
              }
            }
          }

          const cca2 = item.codes?.alpha_2 || item.cca2 || '';
          const cca3 = item.codes?.alpha_3 || item.cca3 || '';
          const flag = item.flag?.url_png || item.flag?.url_svg || item.flags?.png || item.flags?.svg || '';

          const subregion = item.subregion || 'N/A';
          const capital = item.capitals && item.capitals.length > 0
            ? item.capitals[0].name
            : (item.capital ? item.capital[0] : 'N/A');

          let languages: string[] = [];
          if (item.languages) {
            if (Array.isArray(item.languages)) {
              languages = item.languages.map((l: any) => l.name || '');
            } else {
              languages = Object.values(item.languages);
            }
          }

          profiles[name] = {
            name,
            cca2,
            cca3,
            flag,
            population,
            area,
            region: item.region || 'N/A',
            subregion,
            capital,
            languages,
            currency: curString,
            indicators: null
          };

          forCache[name] = {
            name,
            cca2,
            cca3,
            flag,
            population,
            area,
            density: area > 0 ? Math.round(population / area) : 0,
            region: item.region || 'N/A',
          };
        });

        writeCache(TV_CACHE_KEYS.REST_COUNTRIES, forCache);
        setCountries(profiles);
      } catch (err) {
        console.warn('[CountryStats] REST Countries failed:', err);
      } finally {
        setIsLoadingList(false);
      }
    };
    fetchCountries();
  }, []);

  // Fetch World Bank indicators for a country — 24h cache per cca2
  const fetchIndicators = async (cca2: string): Promise<IndicatorData> => {
    const cacheKey = `${TV_CACHE_KEYS.WORLDBANK_PREFIX}${cca2}_stats`;

    // 1. Fresh cache
    const cached = readCache<IndicatorData>(cacheKey, TV_CACHE_TTL.WORLDBANK);
    if (cached) return cached;

    const fetchVal = async (indicator: string) => {
      try {
        const url = `https://api.worldbank.org/v2/country/${cca2}/indicator/${indicator}?format=json&date=2018:2024`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = await res.json();
        if (!Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) return null;
        const record = data[1].find((r: any) => r.value !== null);
        return record ? Number(record.value) : null;
      } catch {
        return null;
      }
    };

    try {
      const [gdp, gdpCap, life, lit, net, co2] = await Promise.all([
        fetchVal('NY.GDP.MKTP.CD'),
        fetchVal('NY.GDP.PCAP.CD'),
        fetchVal('SP.DYN.LE00.IN'),
        fetchVal('SE.ADT.LITR.ZS'),
        fetchVal('IT.NET.USER.ZS'),
        fetchVal('EN.ATM.CO2E.PC')
      ]);

      const result: IndicatorData = {
        gdp, gdpPerCapita: gdpCap, lifeExpectancy: life,
        literacy: lit, internetUsers: net, co2
      };

      // Write to cache
      writeCache(cacheKey, result);
      return result;
    } catch {
      // 2. Stale fallback
      const stale = readExpiredCache<IndicatorData>(cacheKey);
      return stale ?? DEFAULT_INDICATORS;
    }
  };

  // Trigger indicator fetch for single country profile
  useEffect(() => {
    if (isLoadingList || !selectedCountryName || !countries[selectedCountryName]) return;
    const active = countries[selectedCountryName];
    if (active.indicators !== null) return; // already loaded

    const loadProfile = async () => {
      setIsLoadingProfile(true);
      const data = await fetchIndicators(active.cca2);
      setCountries((prev) => ({
        ...prev,
        [selectedCountryName]: {
          ...active,
          indicators: data
        }
      }));
      setIsLoadingProfile(false);
    };
    loadProfile();
  }, [selectedCountryName, isLoadingList, countries]);

  // Trigger indicator fetch for Comparison
  useEffect(() => {
    if (isLoadingList) return;
    const countryA = countries[compareCountryA];
    const countryB = countries[compareCountryB];
    if (!countryA || !countryB) return;

    const loadComparison = async () => {
      setIsLoadingCompare(true);
      const promises = [];
      
      if (countryA.indicators === null) {
        promises.push(
          fetchIndicators(countryA.cca2).then((data) => {
            setCountries((prev) => ({
              ...prev,
              [compareCountryA]: { ...countryA, indicators: data }
            }));
          })
        );
      }
      if (countryB.indicators === null) {
        promises.push(
          fetchIndicators(countryB.cca2).then((data) => {
            setCountries((prev) => ({
              ...prev,
              [compareCountryB]: { ...countryB, indicators: data }
            }));
          })
        );
      }

      if (promises.length > 0) {
        await Promise.all(promises);
      }
      setIsLoadingCompare(false);
    };

    loadComparison();
  }, [compareCountryA, compareCountryB, isLoadingList, countries]);

  const activeCountry = useMemo(() => {
    return countries[selectedCountryName] || null;
  }, [selectedCountryName, countries]);

  const compA = useMemo(() => countries[compareCountryA] || null, [compareCountryA, countries]);
  const compB = useMemo(() => countries[compareCountryB] || null, [compareCountryB, countries]);

  // Search filter
  const filteredList = (q: string) => {
    const list = Object.keys(countries);
    if (!q) return list.slice(0, 20);
    return list.filter((c) => c.toLowerCase().includes(q.toLowerCase())).slice(0, 20);
  };

  // Rankings tab data
  const rankingList = useMemo(() => {
    const raw = Object.values(countries);
    if (raw.length === 0) return { population: [], area: [] };

    const population = [...raw].sort((a, b) => b.population - a.population).slice(0, 10);
    const area = [...raw].sort((a, b) => b.area - a.area).slice(0, 10);

    return { population, area };
  }, [countries]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        {/* Tab Selection */}
        <div className="flex rounded-xl bg-slate-900 border border-slate-800 p-1">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'profile' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Country Profile
          </button>
          <button
            onClick={() => setActiveTab('compare')}
            className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'compare' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            Compare Countries
          </button>
          <button
            onClick={() => setActiveTab('rankings')}
            className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'rankings' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Global Rankings
          </button>
        </div>

        {/* Tab 1: Country Profile */}
        {activeTab === 'profile' && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Control Sidebar */}
            <div className="lg:col-span-4 bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                  <BarChart3 className="w-4 h-4 text-indigo-400" />
                  Profile Configuration
                </h3>

                {/* Country Search Select */}
                <div className="relative animate-fadeIn" ref={dropdownRef}>
                  <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Select Country</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search 200+ countries..."
                      value={searchQuery}
                      onFocus={() => {
                        setSearchQuery('');
                        setShowDropdown(true);
                      }}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowDropdown(true);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm outline-none transition-all"
                    />
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    {isLoadingList && (
                      <Loader2 className="w-4 h-4 text-slate-500 absolute right-3 top-2.5 animate-spin" />
                    )}
                  </div>

                  {showDropdown && (
                    <div className="absolute left-0 right-0 mt-2 bg-slate-950 border border-slate-800 rounded-lg shadow-2xl max-h-60 overflow-y-auto z-50">
                      {filteredList(searchQuery).map((name) => (
                        <button
                          key={name}
                          onClick={() => {
                            setPendingCountryName(name);
                            setSearchQuery(name);
                            setShowDropdown(false);
                          }}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-500/10 hover:text-indigo-400 transition-colors border-b border-slate-900/60 last:border-0 flex items-center gap-2"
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
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Load Country Profile Submit Button */}
                <button
                  onClick={() => {
                    if (pendingCountryName) {
                      setSelectedCountryName(pendingCountryName);
                    }
                  }}
                  disabled={!pendingCountryName || pendingCountryName === selectedCountryName}
                  className="w-full bg-indigo-600 hover:bg-indigo-550 disabled:bg-slate-900 disabled:text-slate-600 text-white font-bold py-2.5 px-4 rounded-lg transition-all text-xs font-mono tracking-wider uppercase flex items-center justify-center gap-1.5 shadow"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Load Country Profile
                </button>

                {/* Info Card */}
                {activeCountry && (
                  <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-900 space-y-2 text-xs font-mono text-slate-400">
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span>CAPITAL:</span>
                      <span className="text-slate-200 font-bold">{activeCountry.capital}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span>REGION:</span>
                      <span className="text-slate-200 font-bold">{activeCountry.region}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-900 pb-1.5">
                      <span>CURRENCY:</span>
                      <span className="text-slate-200 font-bold truncate max-w-[120px]">{activeCountry.currency}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>LANGUAGES:</span>
                      <span className="text-slate-200 font-bold truncate max-w-[120px]">
                        {activeCountry.languages.join(', ') || 'N/A'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2 p-3 bg-indigo-950/15 border border-indigo-500/20 text-indigo-400 rounded-lg text-[10px] leading-relaxed font-mono">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>Economic indicators are loaded live from the World Bank API based on the latest available calendar year records.</span>
              </div>
            </div>

            {/* Profile Overview */}
            <div className="lg:col-span-8 space-y-6 relative">
              {isLoadingProfile && (
                <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center rounded-xl z-20">
                  <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                </div>
              )}

              {activeCountry ? (
                <div className="space-y-6">
                  {/* Country Header */}
                  <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-xl backdrop-blur-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="flex items-center gap-3">
                      {activeCountry.flag && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activeCountry.flag}
                          alt={activeCountry.name}
                          className="w-12 h-8 object-cover rounded shadow"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      )}
                      <div>
                        <h2 className="text-2xl font-extrabold text-slate-100 leading-none">{activeCountry.name}</h2>
                        <span className="text-[10px] text-slate-500 font-mono mt-1 block">
                          CCA3: {activeCountry.cca3} | Subregion: {activeCountry.subregion}
                        </span>
                      </div>
                    </div>
                    <div className="text-left md:text-right font-mono">
                      <div className="text-xs text-slate-500 uppercase">Population</div>
                      <div className="text-xl font-bold text-indigo-400">{activeCountry.population.toLocaleString()}</div>
                    </div>
                  </div>

                  {/* Indicators Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* GDP */}
                    <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md flex flex-col justify-between min-h-[90px]">
                      <span className="text-[10px] font-mono text-slate-500 uppercase block">Gross Domestic Product (GDP)</span>
                      <span className="text-xl font-bold font-mono text-indigo-400 mt-2">
                        {activeCountry.indicators?.gdp
                          ? `$ ${(activeCountry.indicators.gdp / 1000000000).toFixed(1)} Billion`
                          : 'N/A'}
                      </span>
                    </div>

                    {/* GDP Per Capita */}
                    <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md flex flex-col justify-between min-h-[90px]">
                      <span className="text-[10px] font-mono text-slate-500 uppercase block">GDP Per Capita (Nominal)</span>
                      <span className="text-xl font-bold font-mono text-indigo-400 mt-2">
                        {activeCountry.indicators?.gdpPerCapita
                          ? `$ ${activeCountry.indicators.gdpPerCapita.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                          : 'N/A'}
                      </span>
                    </div>

                    {/* Life Expectancy */}
                    <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md flex flex-col justify-between min-h-[90px]">
                      <span className="text-[10px] font-mono text-slate-500 uppercase block">Average Life Expectancy</span>
                      <span className="text-xl font-bold font-mono text-emerald-400 mt-2">
                        {activeCountry.indicators?.lifeExpectancy
                          ? `${activeCountry.indicators.lifeExpectancy.toFixed(1)} Years`
                          : 'N/A'}
                      </span>
                    </div>

                    {/* Internet Users */}
                    <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md flex flex-col justify-between min-h-[90px]">
                      <span className="text-[10px] font-mono text-slate-500 uppercase block">Internet Penetration Rate</span>
                      <span className="text-xl font-bold font-mono text-cyan-400 mt-2">
                        {activeCountry.indicators?.internetUsers
                          ? `${activeCountry.indicators.internetUsers.toFixed(1)} %`
                          : 'N/A'}
                      </span>
                    </div>

                    {/* Literacy */}
                    <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md flex flex-col justify-between min-h-[90px]">
                      <span className="text-[10px] font-mono text-slate-500 uppercase block">Adult Literacy Rate</span>
                      <span className="text-xl font-bold font-mono text-indigo-450 mt-2">
                        {activeCountry.indicators?.literacy
                          ? `${activeCountry.indicators.literacy.toFixed(1)} %`
                          : 'N/A'}
                      </span>
                    </div>

                    {/* CO2 Emissions */}
                    <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md flex flex-col justify-between min-h-[90px]">
                      <span className="text-[10px] font-mono text-slate-500 uppercase block">CO₂ Emissions Per Capita</span>
                      <span className="text-xl font-bold font-mono text-rose-400 mt-2">
                        {activeCountry.indicators?.co2
                          ? `${activeCountry.indicators.co2.toFixed(2)} Metric Tons`
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 bg-slate-900/60 border border-slate-850 rounded-xl">
                  <Globe className="w-8 h-8 text-slate-700 mx-auto mb-2 animate-pulse" />
                  <p className="text-xs text-slate-500 font-mono">Select a country and click &apos;Load Country Profile&apos; to get started</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Compare Countries */}
        {activeTab === 'compare' && (
          <div className="space-y-6">
            {/* Selection Panel */}
            <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-t-xl backdrop-blur-md space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Country A Selection */}
                <div className="relative" ref={dropdownARef}>
                  <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Country A</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search Country A..."
                      value={searchA}
                      onFocus={() => {
                        setSearchA('');
                        setShowDropdownA(true);
                      }}
                      onChange={(e) => {
                        setSearchA(e.target.value);
                        setShowDropdownA(true);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm outline-none transition-all"
                    />
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  </div>
                  {showDropdownA && (
                    <div className="absolute left-0 right-0 mt-2 bg-slate-950 border border-slate-800 rounded-lg shadow-2xl max-h-60 overflow-y-auto z-50">
                      {filteredList(searchA).map((name) => (
                        <button
                          key={name}
                          onClick={() => {
                            setPendingCompareA(name);
                            setSearchA(name);
                            setShowDropdownA(false);
                          }}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-500/10 hover:text-indigo-400 transition-colors border-b border-slate-900/60 last:border-0 flex items-center gap-2"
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
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Country B Selection */}
                <div className="relative" ref={dropdownBRef}>
                  <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Country B</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search Country B..."
                      value={searchB}
                      onFocus={() => {
                        setSearchB('');
                        setShowDropdownB(true);
                      }}
                      onChange={(e) => {
                        setSearchB(e.target.value);
                        setShowDropdownB(true);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 text-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm outline-none transition-all"
                    />
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  </div>
                  {showDropdownB && (
                    <div className="absolute left-0 right-0 mt-2 bg-slate-950 border border-slate-800 rounded-lg shadow-2xl max-h-60 overflow-y-auto z-50">
                      {filteredList(searchB).map((name) => (
                        <button
                          key={name}
                          onClick={() => {
                            setPendingCompareB(name);
                            setSearchB(name);
                            setShowDropdownB(false);
                          }}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-500/10 hover:text-indigo-400 transition-colors border-b border-slate-900/60 last:border-0 flex items-center gap-2"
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
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Compare Button */}
              <button
                onClick={() => {
                  if (pendingCompareA && pendingCompareB) {
                    setCompareCountryA(pendingCompareA);
                    setCompareCountryB(pendingCompareB);
                  }
                }}
                disabled={!pendingCompareA || !pendingCompareB || (pendingCompareA === compareCountryA && pendingCompareB === compareCountryB)}
                className="w-full bg-indigo-650 hover:bg-indigo-600 disabled:bg-slate-900 disabled:text-slate-600 text-white font-bold py-2.5 px-4 rounded-lg transition-all text-xs font-mono tracking-wider uppercase flex items-center justify-center gap-1.5 shadow"
              >
                <Scale className="w-3.5 h-3.5" />
                Compare Selected Countries
              </button>
            </div>

            {/* Comparison Grid view */}
            <div className="relative min-h-[300px]">
              {isLoadingCompare && (
                <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center rounded-xl z-20">
                  <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                </div>
              )}

              {compA && compB ? (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Table side-by-side */}
                  <div className="md:col-span-12 bg-slate-900/60 border border-slate-850 rounded-xl p-5 overflow-x-auto backdrop-blur-md">
                    <table className="w-full text-left border-collapse min-w-[500px]">
                      <thead>
                        <tr className="border-b border-slate-800 font-mono text-slate-500 text-xs">
                          <th className="py-3 px-4">Metric</th>
                          <th className="py-3 px-4 flex items-center gap-2">
                            {compA.flag && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={compA.flag} alt={compA.name} className="w-5 h-3 object-cover rounded" />
                            )}
                            {compA.name}
                          </th>
                          <th className="py-3 px-4">Comparison Visual</th>
                          <th className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {compB.flag && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={compB.flag} alt={compB.name} className="w-5 h-3 object-cover rounded" />
                              )}
                              {compB.name}
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900 font-mono text-sm">
                        {/* Population */}
                        <tr>
                          <td className="py-4 px-4 text-slate-400 font-sans">Population</td>
                          <td className="py-4 px-4 font-bold text-indigo-400">
                            {(compA.population / 1000000).toFixed(1)} M
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center h-2 bg-slate-950 rounded overflow-hidden">
                              <div
                                className="bg-indigo-500 h-full"
                                style={{
                                  width: `${(compA.population / (compA.population + compB.population || 1)) * 100}%`
                                }}
                              />
                              <div
                                className="bg-indigo-300 h-full"
                                style={{
                                  width: `${(compB.population / (compA.population + compB.population || 1)) * 100}%`
                                }}
                              />
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right font-bold text-indigo-300">
                            {(compB.population / 1000000).toFixed(1)} M
                          </td>
                        </tr>

                        {/* GDP */}
                        <tr>
                          <td className="py-4 px-4 text-slate-400 font-sans">Gross GDP (Billion)</td>
                          <td className="py-4 px-4 font-bold text-indigo-400">
                            {compA.indicators?.gdp ? `$ ${(compA.indicators.gdp / 1000000000).toFixed(1)}B` : 'N/A'}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center h-2 bg-slate-950 rounded overflow-hidden">
                              <div
                                className="bg-indigo-500 h-full"
                                style={{
                                  width: `${((compA.indicators?.gdp || 0) / ((compA.indicators?.gdp || 0) + (compB.indicators?.gdp || 0) || 1)) * 100}%`
                                }}
                              />
                              <div
                                className="bg-indigo-300 h-full"
                                style={{
                                  width: `${((compB.indicators?.gdp || 0) / ((compA.indicators?.gdp || 0) + (compB.indicators?.gdp || 0) || 1)) * 100}%`
                                }}
                              />
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right font-bold text-indigo-300">
                            {compB.indicators?.gdp ? `$ ${(compB.indicators.gdp / 1000000000).toFixed(1)}B` : 'N/A'}
                          </td>
                        </tr>

                        {/* GDP per capita */}
                        <tr>
                          <td className="py-4 px-4 text-slate-400 font-sans">GDP per Capita</td>
                          <td className="py-4 px-4 font-bold text-indigo-400">
                            {compA.indicators?.gdpPerCapita ? `$ ${compA.indicators.gdpPerCapita.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : 'N/A'}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center h-2 bg-slate-950 rounded overflow-hidden">
                              <div
                                className="bg-indigo-500 h-full"
                                style={{
                                  width: `${((compA.indicators?.gdpPerCapita || 0) / ((compA.indicators?.gdpPerCapita || 0) + (compB.indicators?.gdpPerCapita || 0) || 1)) * 100}%`
                                }}
                              />
                              <div
                                className="bg-indigo-300 h-full"
                                style={{
                                  width: `${((compB.indicators?.gdpPerCapita || 0) / ((compA.indicators?.gdpPerCapita || 0) + (compB.indicators?.gdpPerCapita || 0) || 1)) * 100}%`
                                }}
                              />
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right font-bold text-indigo-300">
                            {compB.indicators?.gdpPerCapita ? `$ ${compB.indicators.gdpPerCapita.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : 'N/A'}
                          </td>
                        </tr>

                        {/* Life Expectancy */}
                        <tr>
                          <td className="py-4 px-4 text-slate-400 font-sans">Life Expectancy</td>
                          <td className="py-4 px-4 font-bold text-emerald-400">
                            {compA.indicators?.lifeExpectancy ? `${compA.indicators.lifeExpectancy.toFixed(1)} yrs` : 'N/A'}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center h-2 bg-slate-950 rounded overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full"
                                style={{
                                  width: `${((compA.indicators?.lifeExpectancy || 0) / ((compA.indicators?.lifeExpectancy || 0) + (compB.indicators?.lifeExpectancy || 0) || 1)) * 100}%`
                                }}
                              />
                              <div
                                className="bg-emerald-300 h-full"
                                style={{
                                  width: `${((compB.indicators?.lifeExpectancy || 0) / ((compA.indicators?.lifeExpectancy || 0) + (compB.indicators?.lifeExpectancy || 0) || 1)) * 100}%`
                                }}
                              />
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right font-bold text-emerald-300">
                            {compB.indicators?.lifeExpectancy ? `${compB.indicators.lifeExpectancy.toFixed(1)} yrs` : 'N/A'}
                          </td>
                        </tr>

                        {/* Internet penetration */}
                        <tr>
                          <td className="py-4 px-4 text-slate-400 font-sans">Internet Users</td>
                          <td className="py-4 px-4 font-bold text-cyan-400">
                            {compA.indicators?.internetUsers ? `${compA.indicators.internetUsers.toFixed(1)}%` : 'N/A'}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center h-2 bg-slate-950 rounded overflow-hidden">
                              <div
                                className="bg-cyan-500 h-full"
                                style={{
                                  width: `${((compA.indicators?.internetUsers || 0) / ((compA.indicators?.internetUsers || 0) + (compB.indicators?.internetUsers || 0) || 1)) * 100}%`
                                }}
                              />
                              <div
                                className="bg-cyan-300 h-full"
                                style={{
                                  width: `${((compB.indicators?.internetUsers || 0) / ((compA.indicators?.internetUsers || 0) + (compB.indicators?.internetUsers || 0) || 1)) * 100}%`
                                }}
                              />
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right font-bold text-cyan-300">
                            {compB.indicators?.internetUsers ? `${compB.indicators.internetUsers.toFixed(1)}%` : 'N/A'}
                          </td>
                        </tr>

                        {/* CO2 Emissions */}
                        <tr>
                          <td className="py-4 px-4 text-slate-400 font-sans">CO₂ Emissions</td>
                          <td className="py-4 px-4 font-bold text-rose-400">
                            {compA.indicators?.co2 ? `${compA.indicators.co2.toFixed(1)} t` : 'N/A'}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center h-2 bg-slate-950 rounded overflow-hidden">
                              <div
                                className="bg-rose-500 h-full"
                                style={{
                                  width: `${((compA.indicators?.co2 || 0) / ((compA.indicators?.co2 || 0) + (compB.indicators?.co2 || 0) || 1)) * 100}%`
                                }}
                              />
                              <div
                                className="bg-rose-300 h-full"
                                style={{
                                  width: `${((compB.indicators?.co2 || 0) / ((compA.indicators?.co2 || 0) + (compB.indicators?.co2 || 0) || 1)) * 100}%`
                                }}
                              />
                            </div>
                          </td>
                          <td className="py-4 px-4 text-right font-bold text-rose-300">
                            {compB.indicators?.co2 ? `${compB.indicators.co2.toFixed(1)} t` : 'N/A'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 bg-slate-900/60 border border-slate-850 rounded-xl">
                  <Scale className="w-8 h-8 text-slate-700 mx-auto mb-2 animate-pulse" />
                  <p className="text-xs text-slate-500 font-mono">Select comparison targets</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Rankings */}
        {activeTab === 'rankings' && (
          <div className="grid gap-6 md:grid-cols-2">
            {/* Top 10 by Population */}
            <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md space-y-3">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-2 border-b border-slate-800 pb-2">
                <Award className="w-4 h-4 text-indigo-400" />
                Top 10 Most Populous Countries
              </h3>
              <div className="divide-y divide-slate-900 font-mono text-xs">
                {rankingList.population.map((c, i) => (
                  <div key={c.name} className="flex justify-between py-2.5 items-center">
                    <span className="text-slate-500 font-bold">#{i + 1}</span>
                    <div className="flex items-center gap-2 ml-4 flex-1 truncate">
                      {c.flag && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.flag} alt={c.name} className="w-4 h-2.5 object-cover rounded" />
                      )}
                      <span className="font-semibold text-slate-300 truncate">{c.name}</span>
                    </div>
                    <span className="font-bold text-indigo-400">{(c.population / 1000000).toFixed(1)} M</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top 10 by Area */}
            <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md space-y-3">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-2 border-b border-slate-800 pb-2">
                <Award className="w-4 h-4 text-indigo-400" />
                Top 10 Largest Countries (Area)
              </h3>
              <div className="divide-y divide-slate-900 font-mono text-xs">
                {rankingList.area.map((c, i) => (
                  <div key={c.name} className="flex justify-between py-2.5 items-center">
                    <span className="text-slate-500 font-bold">#{i + 1}</span>
                    <div className="flex items-center gap-2 ml-4 flex-1 truncate">
                      {c.flag && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.flag} alt={c.name} className="w-4 h-2.5 object-cover rounded" />
                      )}
                      <span className="font-semibold text-slate-300 truncate">{c.name}</span>
                    </div>
                    <span className="font-bold text-indigo-400">{(c.area / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })}k km²</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
