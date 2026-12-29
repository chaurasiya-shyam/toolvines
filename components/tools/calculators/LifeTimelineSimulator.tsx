'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { differenceInDays, differenceInWeeks, differenceInYears } from 'date-fns';
import { Clock, HelpCircle, Heart, ShieldAlert, Loader2 } from 'lucide-react';
import { ResultsCard } from '@/components/tools/shared/ResultsCard';
import { ShareCard } from '@/components/tools/shared/ShareCard';
import { LocalDateInput } from '@/components/tools/shared/LocalDateInput';
import { trackCalculate, trackToolView } from '@/lib/analytics';
import {
  readCache, writeCache, readExpiredCache,
  TV_CACHE_KEYS, TV_CACHE_TTL
} from '@/lib/apiCache';

const LIFE_EXPECTANCY_DATA: Record<string, { name: string; male: number; female: number }> = {
  IN: { name: 'India', male: 68.7, female: 71.5 },
  US: { name: 'United States', male: 74.8, female: 80.2 },
  GB: { name: 'United Kingdom', male: 78.6, female: 82.6 },
  DE: { name: 'Germany', male: 78.3, female: 83.2 },
  JP: { name: 'Japan', male: 81.1, female: 87.1 },
  CN: { name: 'China', male: 75.3, female: 81.1 },
  CA: { name: 'Canada', male: 79.5, female: 84.0 },
  AU: { name: 'Australia', male: 81.2, female: 85.3 },
  FR: { name: 'France', male: 79.3, female: 85.1 },
  GLOBAL: { name: 'Global Average', male: 70.8, female: 76.0 },
};

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function LifeTimelineSimulator({ tool }: ToolRendererProps) {
  const [isMounted, setIsMounted] = useState(false);

  // User input states
  const [dobString, setDobString] = useState('2026-07-21'); // Base dynamic fallback
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('female');
  const [countryCode, setCountryCode] = useState('IN');

  // Time allocation inputs
  const [sleepHours, setSleepHours] = useState<number>(8); // hours per day
  const [workHours, setWorkHours] = useState<number>(8);   // hours per day
  const [screenHours, setScreenHours] = useState<number>(5); // hours per day

  // REST Countries + World Bank states
  const [countries, setCountries] = useState<Record<string, { name: string; cca2: string; flag: string }>>({
    IN: { name: 'India', cca2: 'IN', flag: '🇮🇳' },
    US: { name: 'United States', cca2: 'US', flag: '🇺🇸' },
    GB: { name: 'United Kingdom', cca2: 'GB', flag: '🇬🇧' },
    DE: { name: 'Germany', cca2: 'DE', flag: '🇩🇪' },
    JP: { name: 'Japan', cca2: 'JP', flag: '🇯🇵' },
    CN: { name: 'China', cca2: 'CN', flag: '🇨🇳' },
    CA: { name: 'Canada', cca2: 'CA', flag: '🇨🇦' },
    AU: { name: 'Australia', cca2: 'AU', flag: '🇦🇺' },
    FR: { name: 'France', cca2: 'FR', flag: '🇫🇷' },
  });
  const [lifeExpectancyData, setLifeExpectancyData] = useState<Record<string, { name: string; male: number; female: number }>>(LIFE_EXPECTANCY_DATA);
  const [searchQuery, setSearchQuery] = useState<string>('India');
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [isLoadingStats, setIsLoadingStats] = useState<boolean>(false);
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

  // Sync searchQuery when countryCode / countries loads
  useEffect(() => {
    if (countries[countryCode]) {
      setTimeout(() => {
        setSearchQuery(countries[countryCode].name);
      }, 0);
    }
  }, [countryCode, countries]);

  // Fetch full countries list from cache or REST Countries (24h unified cache)
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        // First try the unified 24h cache
        const cached = readCache<Record<string, any>>(TV_CACHE_KEYS.REST_COUNTRIES, TV_CACHE_TTL.REST_COUNTRIES);
        if (cached && Object.keys(cached).length > 0) {
          const parsed: Record<string, { name: string; cca2: string; flag: string }> = {};
          Object.values(cached).forEach((item: any) => {
            if (item?.cca2) {
              parsed[item.cca2] = { name: item.name, cca2: item.cca2, flag: item.flag || '🌍' };
            }
          });
          setCountries((prev) => ({ ...prev, ...parsed }));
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

        const parsed: Record<string, { name: string; cca2: string; flag: string }> = {};
        const forCache: Record<string, any> = {};
        data.forEach((item: any) => {
          const name = item.names?.common || item.name?.common;
          const cca2 = item.codes?.alpha_2 || item.cca2;
          if (!name || !cca2) return;
          const flag = item.flag?.url_png || item.flag?.url_svg || item.flags?.png || item.flags?.svg || '🌍';
          parsed[cca2] = { name, cca2, flag };
          forCache[name] = { name, cca2, flag };
        });

        writeCache(TV_CACHE_KEYS.REST_COUNTRIES, forCache);
        setCountries((prev) => ({ ...prev, ...parsed }));
      } catch (err) {
        console.warn('[LifeTimeline] REST Countries failed — using presets:', err);
      }
    };

    fetchCountries();
  }, []);

  // Fetch World Bank life expectancy per country — 24h cache per cca2
  const loadWorldBankLifeExpectancy = async (cca2: string) => {
    const cacheKey = `${TV_CACHE_KEYS.WORLDBANK_PREFIX}${cca2}_le`;

    // 1. Check fresh cache
    const cached = readCache<{ male: number; female: number }>(cacheKey, TV_CACHE_TTL.WORLDBANK);
    if (cached) {
      const countryName = countries[cca2]?.name || cca2;
      setLifeExpectancyData((prev) => ({ ...prev, [cca2]: { name: countryName, ...cached } }));
      return;
    }

    setIsLoadingStats(true);
    try {
      const fetchIndicator = async (code: string) => {
        const url = `/api/worldbank?cca2=${cca2}&indicator=${code}`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = await res.json();
        if (!Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) return null;
        const record = data[1].find((r: any) => r.value !== null);
        return record ? record.value : null;
      };

      const [maleLE, femaleLE] = await Promise.all([
        fetchIndicator('SP.DYN.LE00.MA.IN'),
        fetchIndicator('SP.DYN.LE00.FE.IN'),
      ]);

      if (maleLE || femaleLE) {
        const countryName = countries[cca2]?.name || cca2;
        const updatedMale = maleLE ? Number(maleLE) : (lifeExpectancyData[cca2]?.male || 70.8);
        const updatedFemale = femaleLE ? Number(femaleLE) : (lifeExpectancyData[cca2]?.female || 76.0);
        const entry = {
          name: countryName,
          male: parseFloat(updatedMale.toFixed(1)),
          female: parseFloat(updatedFemale.toFixed(1)),
        };

        // Cache the result
        writeCache(cacheKey, { male: entry.male, female: entry.female });
        setLifeExpectancyData((prev) => ({ ...prev, [cca2]: entry }));
      }
    } catch (e) {
      // 2. Try stale fallback silently
      const stale = readExpiredCache<{ male: number; female: number }>(cacheKey);
      if (stale) {
        const countryName = countries[cca2]?.name || cca2;
        setLifeExpectancyData((prev) => ({ ...prev, [cca2]: { name: countryName, ...stale } }));
      }
      console.warn('[LifeTimeline] World Bank LE fetch failed for', cca2, e);
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    if (countryCode && countryCode !== 'GLOBAL') {
      setTimeout(() => {
        loadWorldBankLifeExpectancy(countryCode);
      }, 0);
    }
  }, [countryCode, countries]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDobString(new Date().toISOString().split('T')[0]);
      setIsMounted(true);
      trackToolView('life-timeline-simulator', 'Life Timeline Simulator');
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const results = useMemo(() => {
    if (!dobString) return null;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;

    const today = new Date();
    if (dob > today) return null;

    const daysLived = differenceInDays(today, dob);
    const weeksLived = differenceInWeeks(today, dob);
    const yearsLived = differenceInYears(today, dob);

    // Get life expectancy from state
    const countryData = lifeExpectancyData[countryCode] || lifeExpectancyData.GLOBAL;
    let expectedYears = countryData.female;
    if (gender === 'male') {
      expectedYears = countryData.male;
    } else if (gender === 'other') {
      expectedYears = (countryData.male + countryData.female) / 2;
    }

    const totalExpectedDays = Math.round(expectedYears * 365.25);
    const remainingDays = Math.max(0, totalExpectedDays - daysLived);
    const remainingYears = parseFloat((remainingDays / 365.25).toFixed(1));

    // Calculate proportions (of total expected life)
    const pctLived = Math.min(100, (daysLived / totalExpectedDays) * 100);
    const pctRemaining = 100 - pctLived;

    // Daily allocations as percentage of a 24h day
    const pctSleep = (sleepHours / 24) * pctRemaining;
    const pctWork = (workHours / 24) * pctRemaining;
    const pctScreen = (screenHours / 24) * pctRemaining;
    const pctFree = Math.max(0, pctRemaining - pctSleep - pctWork - pctScreen);

    // Cumulative stats
    const totalLifetimeSleepHours = totalExpectedDays * sleepHours;
    const totalLifetimeScreenHours = totalExpectedDays * screenHours;
    
    // Project remaining hours
    const remainingSleepHours = remainingDays * sleepHours;
    const remainingScreenHours = remainingDays * screenHours;

    return {
      daysLived,
      weeksLived,
      yearsLived,
      expectedYears,
      remainingDays,
      remainingYears,
      proportions: {
        lived: parseFloat(pctLived.toFixed(1)),
        sleep: parseFloat(pctSleep.toFixed(1)),
        work: parseFloat(pctWork.toFixed(1)),
        screen: parseFloat(pctScreen.toFixed(1)),
        free: parseFloat(pctFree.toFixed(1)),
      },
      remainingSleepHours,
      remainingScreenHours,
    };
  }, [dobString, gender, countryCode, sleepHours, workHours, screenHours, lifeExpectancyData]);

  const handleCalculate = () => {
    trackCalculate('life-timeline-simulator', {
      dob: dobString,
      gender,
      country: countryCode,
      sleep: sleepHours,
      screen: screenHours,
    });
  };

  const copyText = useMemo(() => {
    if (!results) return '';
    return `Life Timeline Simulator Results\n` +
      `Age Lived: ${results.yearsLived} Years (${results.daysLived.toLocaleString('en-US')} Days)\n` +
      `Expected Life Span: ${results.expectedYears} Years\n` +
      `Remaining Life: ${results.remainingYears} Years (${results.remainingDays.toLocaleString('en-US')} Days)\n` +
      `Projected Remaining Screen Time: ${Math.round(results.remainingScreenHours / 24).toLocaleString('en-US')} Days\n` +
      `Projected Remaining Sleep: ${Math.round(results.remainingSleepHours / 24).toLocaleString('en-US')} Days`;
  }, [results]);

  const queryParams = useMemo(() => {
    return {
      tool: 'life-timeline-simulator',
      dob: dobString,
      g: gender,
      c: countryCode,
      s: sleepHours,
      w: workHours,
      sc: screenHours,
    };
  }, [dobString, gender, countryCode, sleepHours, workHours, screenHours]);

  const ogParams = useMemo(() => {
    return {
      title: 'Life Timeline Simulator',
      val1: 'Years Lived',
      num1: results ? `${results.yearsLived} Years` : '',
      val2: 'Time Remaining',
      num2: results ? `${results.remainingYears} Years` : '',
      val3: 'Life Expectancy',
      num3: results ? `${results.expectedYears} Years` : '',
    };
  }, [results]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3">
            Life Parameters
          </h3>

          {/* DOB */}
          <LocalDateInput
            value={dobString}
            onChange={(val) => {
              setDobString(val);
              handleCalculate();
            }}
            label="Date of Birth"
            id="dob"
            className="w-full text-slate-900 dark:text-slate-100"
          />

          {/* Gender */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Gender Context
            </label>
            <div className="flex rounded-lg border border-slate-200 p-1 bg-white dark:border-slate-800 dark:bg-slate-950">
              {(['female', 'male', 'other'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGender(g);
                    handleCalculate();
                  }}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all capitalize ${
                    gender === g 
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400' 
                      : 'text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Country Searchable Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="country-search">
              Country of Residence
            </label>
            <div className="relative">
              <input
                id="country-search"
                type="text"
                placeholder="Search country..."
                value={searchQuery}
                onFocus={() => {
                  setShowDropdown(true);
                  setSearchQuery('');
                }}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-sm border border-slate-200 rounded-xl pl-9 pr-8 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 flex items-center justify-center">
                {isLoadingStats ? (
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                ) : (
                  <span className="text-base leading-none">
                    {countries[countryCode]?.flag?.startsWith('http') ? '🌍' : (countries[countryCode]?.flag || '🌍')}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowDropdown(!showDropdown)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-indigo-500 hover:text-indigo-400"
              >
                {showDropdown ? 'Close' : 'Select'}
              </button>
            </div>

            {isLoadingStats ? (
              <span className="flex items-center gap-1 text-[10px] text-indigo-500 mt-1 font-mono">
                <Loader2 className="h-3 w-3 animate-spin" />
                Querying World Bank demographics...
              </span>
            ) : countryCode !== 'GLOBAL' && lifeExpectancyData[countryCode] ? (
              <span className="flex items-center gap-1 text-[10px] text-emerald-500 mt-1 font-mono">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                World Bank active (LE: Male {lifeExpectancyData[countryCode].male} / Female {lifeExpectancyData[countryCode].female})
              </span>
            ) : null}

            {showDropdown && (
              <div className="absolute left-0 right-0 mt-1 z-30 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-950">
                {Object.keys(countries)
                  .filter((code) => {
                    const c = countries[code];
                    return c.name.toLowerCase().includes(searchQuery.toLowerCase());
                  })
                  .map((code) => {
                    const c = countries[code];
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setCountryCode(code);
                          setSearchQuery(c.name);
                          setShowDropdown(false);
                          handleCalculate();
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors ${
                          countryCode === code ? 'bg-indigo-50/50 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-350'
                        }`}
                      >
                        <span className="flex-shrink-0 w-4 text-center">
                          {c.flag.startsWith('http') ? (
                            <img src={c.flag} alt={c.name} className="w-4 h-3 object-cover rounded-sm inline-block" />
                          ) : (
                            c.flag
                          )}
                        </span>
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Daily Time Allocations */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Projected Time Allocation
            </h4>

            {/* Sleep */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                <label htmlFor="sleep-hours">Sleep (Hours/Day)</label>
                <span className="text-slate-800 dark:text-slate-200">{sleepHours} hrs</span>
              </div>
              <input
                id="sleep-hours"
                type="range"
                min="4"
                max="12"
                step="0.5"
                value={sleepHours}
                onChange={(e) => {
                  setSleepHours(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            {/* Work */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                <label htmlFor="work-hours">Work/Commute (Hours/Day)</label>
                <span className="text-slate-800 dark:text-slate-200">{workHours} hrs</span>
              </div>
              <input
                id="work-hours"
                type="range"
                min="0"
                max="16"
                step="0.5"
                value={workHours}
                onChange={(e) => {
                  setWorkHours(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            {/* Screen Time */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                <label htmlFor="screen-hours">Leisure Screen Time (Hours/Day)</label>
                <span className="text-slate-800 dark:text-slate-200">{screenHours} hrs</span>
              </div>
              <input
                id="screen-hours"
                type="range"
                min="0"
                max="16"
                step="0.5"
                value={screenHours}
                onChange={(e) => {
                  setScreenHours(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full accent-indigo-600"
              />
            </div>
          </div>
        </div>

        {/* Right Outputs Panel */}
        <div className="lg:col-span-7 space-y-6">
          {results && (
            <>
              <ResultsCard
                title="Your Life Timeline Summary"
                subtitle={`Based on average life expectancy of ${results.expectedYears} years`}
                metrics={[
                  {
                    label: 'Remaining Time (Projected)',
                    value: `${results.remainingYears} Years (${results.remainingDays.toLocaleString('en-US')} Days)`,
                    isPrimary: true,
                  },
                  {
                    label: 'Days Lived so far',
                    value: `${results.daysLived.toLocaleString('en-US')} Days`,
                  },
                  {
                    label: 'Weeks Lived so far',
                    value: `${results.weeksLived.toLocaleString('en-US')} Weeks`,
                  },
                ]}
                chart={
                  isMounted ? (
                    <div className="space-y-6 font-sans">
                      {/* Horizontal stacked progress bar with animation */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                          Lifetime Proportion Bar
                        </span>
                        <div className="flex h-6 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
                          {/* Lived */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.lived}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="bg-slate-400 dark:bg-slate-600"
                            title={`Lived: ${results.proportions.lived}%`}
                          />
                          {/* Sleep */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.sleep}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
                            className="bg-sky-500"
                            title={`Sleep: ${results.proportions.sleep}%`}
                          />
                          {/* Work */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.work}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                            className="bg-indigo-500"
                            title={`Work: ${results.proportions.work}%`}
                          />
                          {/* Screen */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.screen}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
                            className="bg-violet-500"
                            title={`Screen Time: ${results.proportions.screen}%`}
                          />
                          {/* Free */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.free}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.4 }}
                            className="bg-emerald-500"
                            title={`Free Time: ${results.proportions.free}%`}
                          />
                        </div>
                      </div>

                      {/* Legend grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-slate-400 dark:bg-slate-600" />
                          <span>Lived: {results.proportions.lived}% ({results.yearsLived} yrs)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-sky-500" />
                          <span>Sleep: {results.proportions.sleep}% ({Math.round(results.remainingSleepHours / 24 / 365.25)} yrs left)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-indigo-500" />
                          <span>Work: {results.proportions.work}% ({Math.round((results.remainingDays * workHours) / 24 / 365.25)} yrs left)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-violet-500" />
                          <span>Screen Time: {results.proportions.screen}% ({Math.round(results.remainingScreenHours / 24 / 365.25)} yrs left)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-emerald-50" />
                          <div className="h-3 w-3 rounded-full bg-emerald-500 -ml-4.5" />
                          <span>Free Time: {results.proportions.free}%</span>
                        </div>
                      </div>

                      {/* Health / Mindful Callout */}
                      <div className="rounded-xl border border-indigo-50 bg-indigo-50/50 p-4 dark:border-indigo-950/20 dark:bg-indigo-950/10 space-y-1">
                        <div className="flex items-center gap-1.5 text-indigo-800 dark:text-indigo-400 font-bold text-xs">
                          <Clock className="h-4 w-4" />
                          <span>Visualizing Screen Time Impact</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                          Over your remaining timeline, you are projected to spend equivalent to{' '}
                          <strong className="text-indigo-700 dark:text-indigo-400">
                            {Math.round(results.remainingScreenHours / 24).toLocaleString('en-US')} full days
                          </strong>{' '}
                          staring at screens. Adjusting daily leisure screen time by just 1 hour recovers weeks of waking life!
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="h-[200px] w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 rounded-xl animate-pulse text-xs text-slate-400">
                      Loading lifetime progress bars...
                    </div>
                  )
                }
                copyValue={copyText}
              />

              <ShareCard
                toolId="life-timeline-simulator"
                title="Life Timeline Simulator"
                queryParams={queryParams}
                ogParams={ogParams}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
