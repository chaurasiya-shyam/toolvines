'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Users, BarChart3, TrendingUp, Info } from 'lucide-react';

interface CountryData {
  name: string;
  population: number; // current baseline
  density: number; // per km2
  birthRate: number; // per 1000
  deathRate: number; // per 1000
  lifeExpectancy: number; // years
  medianAge: number; // years
  projection: { year: number; pop: number }[]; // projection to 2100 (in millions)
}

const COUNTRIES: Record<string, CountryData> = {
  'India': {
    name: 'India',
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

export default function WorldPopulationSimulator({ workflowConfig }: { workflowConfig?: any }) {
  const [selectedCountryName, setSelectedCountryName] = useState<string>('India');
  const [globalPopulation, setGlobalPopulation] = useState<number>(8178000000);
  const [birthsToday, setBirthsToday] = useState<number>(0);
  const [deathsToday, setDeathsToday] = useState<number>(0);
  const [birthsSinceLoad, setBirthsSinceLoad] = useState<number>(0);
  const [deathsSinceLoad, setDeathsSinceLoad] = useState<number>(0);

  // Support incoming programmatic SEO configurations
  useEffect(() => {
    if (workflowConfig && workflowConfig.selectedCountry) {
      setTimeout(() => {
        setSelectedCountryName(workflowConfig.selectedCountry);
      }, 0);
    }
  }, [workflowConfig]);

  // Global Population & Birth/Death Ticker (extrapolated from real timestamp)
  useEffect(() => {
    // 8,140,000,000 is the estimated population on Jan 1, 2026.
    const basePop = 8140000000;
    const baseTime = new Date('2026-01-01T00:00:00Z').getTime();
    const ratePerMs = 2.6 / 1000; // Net growth rate per ms

    // Global birth rate: ~4.3 births per second
    const birthRatePerMs = 4.3 / 1000;
    // Global death rate: ~1.7 deaths per second
    const deathRatePerMs = 1.7 / 1000;

    const getPopulation = () => {
      const elapsed = Date.now() - baseTime;
      return Math.floor(basePop + elapsed * ratePerMs);
    };

    const getTodayStats = () => {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const elapsedToday = Date.now() - startOfDay;
      return {
        births: Math.floor(elapsedToday * birthRatePerMs),
        deaths: Math.floor(elapsedToday * deathRatePerMs),
      };
    };

    // Initial computation
    setTimeout(() => {
      setGlobalPopulation(getPopulation());
      const initialToday = getTodayStats();
      setBirthsToday(initialToday.births);
      setDeathsToday(initialToday.deaths);
    }, 0);

    const startTime = Date.now();

    const timer = setInterval(() => {
      const currentPop = getPopulation();
      const today = getTodayStats();
      const elapsedSinceLoad = Date.now() - startTime;

      setGlobalPopulation(currentPop);
      setBirthsToday(today.births);
      setDeathsToday(today.deaths);
      setBirthsSinceLoad(Math.floor(elapsedSinceLoad * birthRatePerMs));
      setDeathsSinceLoad(Math.floor(elapsedSinceLoad * deathRatePerMs));
    }, 100);

    return () => clearInterval(timer);
  }, []);

  const activeCountry = COUNTRIES[selectedCountryName] || COUNTRIES.India;

  // Custom SVG projection chart path compiling
  const projectionPoints = useMemo(() => {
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
              Extrapolated from UN & US Census Bureau statistics (net +2.6 people/sec)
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls & Presets Panel */}
          <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                Demographics Panel
              </h3>

              {/* Country Selection */}
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Select Country</label>
                <select
                  value={selectedCountryName}
                  onChange={(e) => setSelectedCountryName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none cursor-pointer transition-all"
                >
                  {Object.keys(COUNTRIES).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>

              {/* Country Telemetry stats */}
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900 space-y-2 text-xs font-mono text-slate-400">
                <div className="flex justify-between">
                  <span>POPULATION:</span>
                  <span className="text-slate-200 font-bold">{(activeCountry.population / 1000000).toFixed(1)} M</span>
                </div>
                <div className="flex justify-between">
                  <span>DENSITY:</span>
                  <span className="text-slate-200 font-bold">{activeCountry.density} / km²</span>
                </div>
                <div className="flex justify-between">
                  <span>LIFE EXPECTANCY:</span>
                  <span className="text-slate-200 font-bold">{activeCountry.lifeExpectancy} yrs</span>
                </div>
                <div className="flex justify-between">
                  <span>MEDIAN AGE:</span>
                  <span className="text-slate-200 font-bold">{activeCountry.medianAge} yrs</span>
                </div>
              </div>
            </div>

            {/* General Info */}
            <div className="flex gap-2 p-3 bg-emerald-950/15 border border-emerald-500/20 text-emerald-400 rounded-lg text-[10px] leading-relaxed font-mono mt-4">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>Demographic transition curves suggest developing nations see rapid growth plateaus before declining, whereas developed markets contract.</span>
            </div>
          </div>

          {/* Interactive World Map & Chart Area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Interactive Custom Choropleth SVG World Map */}
            <div className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl backdrop-blur-md">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide block mb-3">
                REGIONAL DENSITY BRACKET MAP (CLICK TO FOCUS)
              </span>

              {/* Simple stylized SVG world map layout */}
              <svg viewBox="0 0 800 400" className="w-full h-auto bg-slate-950/80 rounded-lg border border-slate-900">
                {/* Oceans grid */}
                <rect width="800" height="400" fill="transparent" />

                {/* Continents custom coordinates paths */}
                {/* North America (USA) */}
                <path
                  d="M100,80 L200,60 L280,100 L250,150 L180,160 L120,130 Z"
                  fill={selectedCountryName === 'United States' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(51, 65, 85, 0.25)'}
                  stroke={selectedCountryName === 'United States' ? '#10b981' : '#475569'}
                  strokeWidth="1.5"
                  className="cursor-pointer transition-all hover:opacity-85"
                  onClick={() => setSelectedCountryName('United States')}
                />
                <text x="180" y="110" fill="#94a3b8" fontSize="10" fontFamily="monospace" pointerEvents="none">USA</text>

                {/* Asia / Eurasia (China, India) */}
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
                  onClick={() => setSelectedCountryName('India')}
                />
                <text x="495" y="190" fill="#94a3b8" fontSize="9" fontFamily="monospace" pointerEvents="none">IND</text>

                {/* China Path */}
                <path
                  d="M540,110 L620,110 L620,160 L540,160 Z"
                  fill={selectedCountryName === 'China' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(51, 65, 85, 0.35)'}
                  stroke={selectedCountryName === 'China' ? '#10b981' : '#475569'}
                  strokeWidth="1.5"
                  className="cursor-pointer transition-all hover:opacity-85"
                  onClick={() => setSelectedCountryName('China')}
                />
                <text x="570" y="135" fill="#94a3b8" fontSize="10" fontFamily="monospace" pointerEvents="none">CHN</text>

                {/* Indonesia Path */}
                <path
                  d="M560,240 L620,240 L620,255 L560,255 Z"
                  fill={selectedCountryName === 'Indonesia' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(51, 65, 85, 0.35)'}
                  stroke={selectedCountryName === 'Indonesia' ? '#10b981' : '#475569'}
                  strokeWidth="1.5"
                  className="cursor-pointer transition-all hover:opacity-85"
                  onClick={() => setSelectedCountryName('Indonesia')}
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
                  PEAK: {Math.max(...activeCountry.projection.map((d) => d.pop))}M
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
      </div>
    </div>
  );
}
