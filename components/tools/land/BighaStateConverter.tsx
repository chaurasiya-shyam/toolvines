'use client';

import { useMemo, useState, useEffect } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { FileDown, Search, ChevronDown, BookOpen, Calculator, Compass, ArrowRightLeft, Landmark } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';

interface StateConfig {
  code: string;
  name: string;
  bighaInSqFt: number;
  kathaRatio: number; // number of Katha in 1 Bigha (20 in most states, 5 in Assam)
  description: string;
}

const STATES_DATA: StateConfig[] = [
  { code: 'up_pucca', name: 'Uttar Pradesh (Pucca Bigha)', bighaInSqFt: 27225, kathaRatio: 20, description: 'Standard high-value Bigha used in western and central UP.' },
  { code: 'up_kucha', name: 'Uttar Pradesh (Kucha Bigha)', bighaInSqFt: 9075, kathaRatio: 20, description: 'Commonly used by farmers in eastern UP, exactly 1/3 of a Pucca Bigha.' },
  { code: 'bihar', name: 'Bihar', bighaInSqFt: 27211, kathaRatio: 20, description: 'Standard Bigha value across Bihar, subdivided into 20 Kattha.' },
  { code: 'rajasthan', name: 'Rajasthan', bighaInSqFt: 27225, kathaRatio: 20, description: 'Equivalent to Pucca Bigha (165 ft x 165 ft).' },
  { code: 'mp', name: 'Madhya Pradesh', bighaInSqFt: 12000, kathaRatio: 20, description: '20 Katha of 600 sq ft each, the size commonly used across MP. Some districts differ.' },
  { code: 'haryana', name: 'Haryana', bighaInSqFt: 27225, kathaRatio: 20, description: 'Standard agricultural Bigha size.' },
  { code: 'punjab', name: 'Punjab (Local Bigha)', bighaInSqFt: 9075, kathaRatio: 20, description: 'Local Bigha of about 1,008 sq yards.' },
  { code: 'himachal', name: 'Himachal Pradesh', bighaInSqFt: 8712, kathaRatio: 20, description: 'Exactly one fifth of an acre (968 sq yards).' },
  { code: 'uttarakhand', name: 'Uttarakhand', bighaInSqFt: 6804, kathaRatio: 20, description: 'Hill-region Bigha of 756 sq yards.' },
  { code: 'west-bengal', name: 'West Bengal', bighaInSqFt: 14400, kathaRatio: 20, description: 'Standardized by British (120 ft x 120 ft), about 1/3 Acre.' },
  { code: 'assam', name: 'Assam', bighaInSqFt: 14400, kathaRatio: 5, description: 'Same area as the West Bengal Bigha, but divided into 5 Katha of 2,880 sq ft.' },
  { code: 'jharkhand', name: 'Jharkhand', bighaInSqFt: 27211, kathaRatio: 20, description: 'Shares Bihar conversion factors.' },
];

export default function BighaStateConverter() {
  const preset = useToolPreset();
  const { success } = useToast();
  const [inputValue, setInputValue] = useState<string>('1');
  const [inputUnit, setInputUnit] = useState<'bigha' | 'sqft' | 'acre' | 'hectare'>('bigha');
  const [selectedStateCode, setSelectedStateCode] = useState<string>('mp'); // MP default for mp-bigha-converter route
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sync URL search parameters to state on mount
  useEffect(() => {
    const params = readToolQuery(preset);
    const qValue = params.get('value');
    const qUnit = params.get('unit');
    const qState = params.get('state');

    setTimeout(() => {
      if (qValue) setInputValue(qValue);
      if (qUnit && (qUnit === 'bigha' || qUnit === 'sqft' || qUnit === 'acre' || qUnit === 'hectare')) {
        setInputUnit(qUnit as any);
      }
      if (qState) {
        if (qState === 'up') {
          setSelectedStateCode('up_pucca');
        } else {
          const matched = STATES_DATA.find((s) => s.code === qState || s.code.startsWith(qState));
          if (matched) setSelectedStateCode(matched.code);
        }
      }
    }, 0);
  }, [preset]);

  // Sync state to URL search parameters on change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('value', inputValue);
    params.set('unit', inputUnit);
    const stateSlug = selectedStateCode.split('_')[0];
    params.set('state', stateSlug);
    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [inputValue, inputUnit, selectedStateCode]);

  // Configure slider limits dynamically
  const sliderConfig = useMemo(() => {
    if (inputUnit === 'acre' || inputUnit === 'hectare') {
      return { min: 0.1, max: 100, step: 0.1 };
    } else if (inputUnit === 'sqft') {
      return { min: 500, max: 1000000, step: 500 };
    } else {
      return { min: 0.5, max: 200, step: 0.5 };
    }
  }, [inputUnit]);

  const parsedInput = useMemo(() => {
    const v = parseFloat(inputValue);
    return isNaN(v) || v <= 0 ? 0 : v;
  }, [inputValue]);

  const selectedState = useMemo(() => {
    return STATES_DATA.find((s) => s.code === selectedStateCode) || STATES_DATA[0];
  }, [selectedStateCode]);

  // Compute equivalents for all states
  const allResults = useMemo(() => {
    if (parsedInput <= 0) return [];

    let baselineSqFt = 0;
    if (inputUnit === 'sqft') {
      baselineSqFt = parsedInput;
    } else if (inputUnit === 'acre') {
      baselineSqFt = parsedInput * 43560;
    } else if (inputUnit === 'hectare') {
      baselineSqFt = parsedInput * 107639.1;
    }

    return STATES_DATA.map((state) => {
      let bighaVal = 0;
      let sqFtVal = 0;

      if (inputUnit === 'bigha') {
        // If converting from bigha, it depends on state selected state context
        // If the table calculates equivalents, it shows what this absolute amount of land maps to
        // Wait, if inputUnit is bigha, then 1 Bigha of the selected state is baseline
        const refBighaInSqFt = selectedState.bighaInSqFt;
        sqFtVal = parsedInput * refBighaInSqFt;
        bighaVal = sqFtVal / state.bighaInSqFt;
      } else {
        sqFtVal = baselineSqFt;
        bighaVal = baselineSqFt / state.bighaInSqFt;
      }

      const kathaVal = bighaVal * state.kathaRatio;
      const acreVal = sqFtVal / 43560;
      const hectareVal = sqFtVal / 107639.1;

      return {
        ...state,
        bighas: bighaVal.toFixed(4).replace(/\.?0+$/, ''),
        kathas: kathaVal.toFixed(2).replace(/\.?0+$/, ''),
        sqFt: sqFtVal.toLocaleString('en-IN', { maximumFractionDigits: 0 }),
        sqFtRaw: sqFtVal,
        acres: acreVal.toFixed(4).replace(/\.?0+$/, ''),
        hectares: hectareVal.toFixed(4).replace(/\.?0+$/, ''),
      };
    });
  }, [parsedInput, inputUnit, selectedState]);

  // Filter results by state name or description based on query
  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) return allResults;
    const query = searchQuery.toLowerCase();
    return allResults.filter(
      (r) => r.name.toLowerCase().includes(query) || r.description.toLowerCase().includes(query)
    );
  }, [allResults, searchQuery]);

  const copyText = useMemo(() => {
    if (filteredResults.length === 0) return '';
    let text = `Bigha State Conversion Report (${inputValue} ${inputUnit === 'bigha' ? `${selectedState.name} Bigha` : inputUnit.toUpperCase()})\n----------------------------------------\n`;
    filteredResults.forEach((r) => {
      text += `${r.name}: ${r.bighas} Bigha = ${r.sqFt} Sq Ft = ${r.acres} Acre = ${r.kathas} Katha\n`;
    });
    return text;
  }, [filteredResults, inputValue, inputUnit, selectedState]);

  const exportToCsv = () => {
    const headers = [
      'State / Region',
      'Base Size in Sq Ft',
      'Bighas Equivalent',
      'Kathas Equivalent',
      'Square Feet Equivalent',
      'Acres Equivalent',
      'Hectares Equivalent',
    ];
    
    const rows = allResults.map((r) => [
      r.name,
      r.bighaInSqFt.toString(),
      r.bighas,
      r.kathas,
      r.sqFtRaw.toString(),
      r.acres,
      r.hectares,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `bigha_state_conversions_${inputValue}_${inputUnit}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectedStateEquivalents = useMemo(() => {
    const res = allResults.find((r) => r.code === selectedStateCode);
    if (!res) return null;
    return res;
  }, [allResults, selectedStateCode]);

  return (
    <div className="space-y-6">
      
      {/* Prime State Configurator Card */}
      <div className="grid gap-6 lg:grid-cols-12 no-print">
        {/* Left Inputs Configurator */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Compass className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your land</h3>
          </div>

          <div className="space-y-4">
            {/* Primary State Select */}
            <div>
              <label className="tv-label font-bold" htmlFor="bigha-primary-state-select">Active State Context</label>
              <select
                id="bigha-primary-state-select"
                value={selectedStateCode}
                onChange={(e) => setSelectedStateCode(e.target.value)}
                className="tv-input mt-1"
              >
                {STATES_DATA.map((state) => (
                  <option key={state.code} value={state.code}>
                    {state.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Input Unit */}
            <div>
              <label className="tv-label font-bold" htmlFor="bigha-unit">Input Area Unit</label>
              <select
                id="bigha-unit"
                value={inputUnit}
                onChange={(e) => setInputUnit(e.target.value as any)}
                className="tv-input mt-1"
              >
                <option value="bigha">Bigha (Relative to selected state)</option>
                <option value="sqft">Square Feet (Absolute)</option>
                <option value="acre">Acre (Absolute)</option>
                <option value="hectare">Hectare (Absolute)</option>
              </select>
            </div>

            {/* Value Slider & Numeric Input */}
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Quick Adjust</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">
                  {inputValue} {inputUnit === 'bigha' ? 'Bigha' : inputUnit === 'sqft' ? 'Sq Ft' : inputUnit === 'acre' ? 'Acre' : 'Hectare'}
                </span>
              </div>
              <input aria-label="Area amount slider"
                id="bigha-val-slider"
                type="range"
                min={sliderConfig.min}
                max={sliderConfig.max}
                step={sliderConfig.step}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
              />
              <div className="flex gap-2">
                <input aria-label="Area amount"
                  id="bigha-val"
                  type="number"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="tv-input font-mono font-bold"
                  placeholder="Enter area amount..."
                  min="0"
                  step="any"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Active Conversion Dashboard */}
        <div className="lg:col-span-6 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/50 to-indigo-50/50 p-6 flex flex-col justify-between shadow-xs dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
          <div>
            <div className="flex items-center justify-between border-b border-indigo-100/60 pb-3 dark:border-indigo-900">
              <div className="flex items-center gap-1.5">
                <Landmark className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block dark:text-indigo-400">
                  {selectedState.name} Converter
                </span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 bg-white border border-slate-100 px-2 py-0.5 rounded-full dark:bg-slate-900 dark:border-slate-800">
                1 Bigha = {selectedState.bighaInSqFt.toLocaleString('en-US')} Sq Ft
              </span>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="px-4 py-2.5 bg-white border border-slate-100 rounded-xl shadow-xs dark:bg-slate-900 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block dark:text-slate-400">Input Area</span>
                  <span className="text-lg font-bold text-slate-800 font-mono dark:text-slate-200">
                    {inputValue} {inputUnit === 'bigha' ? 'Bigha' : inputUnit === 'sqft' ? 'Sq Ft' : inputUnit === 'acre' ? 'Acre' : 'Hectare'}
                  </span>
                </div>
                <ArrowRightLeft className="h-4 w-4 text-indigo-400 shrink-0" />
                {selectedStateEquivalents && (
                  <div className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl shadow-sm flex-1">
                    <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider block">Equal Bigha</span>
                    <span className="text-lg font-bold font-mono">
                      {selectedStateEquivalents.bighas} Bigha
                    </span>
                  </div>
                )}
              </div>

              {/* Grid equivalents */}
              {selectedStateEquivalents && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="bg-white/80 border border-slate-200/50 rounded-xl p-3 text-xs dark:bg-slate-900 dark:border-slate-800">
                    <span className="text-[10px] text-slate-600 block font-bold dark:text-slate-400">Square Feet</span>
                    <span className="text-sm font-bold text-slate-700 font-mono mt-1 block dark:text-slate-300">{selectedStateEquivalents.sqFt} Sq Ft</span>
                  </div>
                  <div className="bg-white/80 border border-slate-200/50 rounded-xl p-3 text-xs dark:bg-slate-900 dark:border-slate-800">
                    <span className="text-[10px] text-slate-600 block font-bold dark:text-slate-400">Katha</span>
                    <span className="text-sm font-bold text-slate-700 font-mono mt-1 block dark:text-slate-300">{selectedStateEquivalents.kathas} Katha</span>
                  </div>
                  <div className="bg-white/80 border border-slate-200/50 rounded-xl p-3 text-xs dark:bg-slate-900 dark:border-slate-800">
                    <span className="text-[10px] text-slate-600 block font-bold dark:text-slate-400">Acres</span>
                    <span className="text-sm font-bold text-slate-700 font-mono mt-1 block dark:text-slate-300">{selectedStateEquivalents.acres} Acres</span>
                  </div>
                  <div className="bg-white/80 border border-slate-200/50 rounded-xl p-3 text-xs dark:bg-slate-900 dark:border-slate-800">
                    <span className="text-[10px] text-slate-600 block font-bold dark:text-slate-400">Hectares</span>
                    <span className="text-sm font-bold text-slate-700 font-mono mt-1 block dark:text-slate-300">{selectedStateEquivalents.hectares} ha</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white/50 border border-slate-200/40 p-3 rounded-xl text-[11px] text-slate-500 leading-normal mt-4 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
            <strong>State Standard Factor:</strong> {selectedState.description}
          </div>
        </div>
      </div>

      {/* State-Wise Table Grid */}
      {filteredResults.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-hidden dark:border-slate-800 dark:bg-slate-900">
            {/* Table Controls */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 mb-4 dark:border-slate-800">
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Indian State Wise Bigha Conversion Grid</h3>
                <p className="text-[10px] text-slate-400">Comparing absolute values to local parameters side-by-side.</p>
              </div>
              
              <div className="flex items-center gap-3 flex-wrap">
                {/* Search Bar */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-slate-400" />
                  </span>
                  <input aria-label="Comparing absolute values to local parameters side-by-side."
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Indian State..."
                    className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 w-48 font-semibold placeholder:font-normal text-slate-700 dark:border-slate-800 dark:text-slate-300"
                  />
                </div>

                {/* CSV Download */}
                <button
                  onClick={exportToCsv}
                  disabled={allResults.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all border border-indigo-100 shadow-sm dark:text-indigo-400 dark:bg-indigo-950/40 dark:border-indigo-900 dark:hover:bg-indigo-950/60"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Equivalents Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-500 border-collapse min-w-[700px] dark:text-slate-400">
                <thead>
                  <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-950/40 dark:border-slate-800">
                    <th className="py-2.5 px-3">State / Region</th>
                    <th className="py-2.5 px-3">Bigha Equivalent</th>
                    <th className="py-2.5 px-3">Katha Equivalent</th>
                    <th className="py-2.5 px-3">Square Feet</th>
                    <th className="py-2.5 px-3">Acre</th>
                    <th className="py-2.5 px-3">Hectare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono">
                  {filteredResults.map((r) => {
                    const isSelected = r.code === selectedStateCode;
                    return (
                      <tr
                        key={r.code}
                        className={`transition-colors ${
                          isSelected ? 'bg-indigo-50/40 hover:bg-indigo-50/60 font-semibold dark:bg-indigo-950/40 dark:hover:bg-indigo-950/40' : 'hover:bg-slate-50/80 dark:hover:bg-slate-800'
                        }`}
                      >
                        <td className="py-3 px-3 font-sans font-semibold text-slate-700 flex items-center gap-2 dark:text-slate-300">
                          {isSelected && (
                            <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse shrink-0" />
                          )}
                          <div>
                            <span className={isSelected ? 'text-indigo-900 font-bold dark:text-indigo-300' : ''}>{r.name}</span>
                            <span className="block text-[10px] text-slate-400 font-normal leading-normal mt-0.5">{r.description}</span>
                          </div>
                        </td>
                        <td className={`py-3 px-3 font-bold ${isSelected ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-800 dark:text-slate-200'}`}>{r.bighas} Bigha</td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">{r.kathas} Katha</td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300">{r.sqFt} sq ft</td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{r.acres} ac</td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{r.hectares} ha</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <CopyBtn value={copyText} />
          </div>
        </div>
      )}

      {/* Educational Collapsible Section */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all duration-350 dark:border-slate-800 dark:bg-slate-900">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none dark:text-slate-200">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>Historical Context: Why does Bigha Size Vary across States?</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed dark:border-slate-800 dark:text-slate-400">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2 dark:text-slate-200">
                <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                The Origin of Bigha, Katha & Biswa
              </h4>
              <p className="mb-4">
                Before British colonization and metric adoption, land measurement in South Asia was done using local instruments like a &quot;Gaj&quot; (measuring stick) or standard rope lengths. 
                A Bigha was defined as the amount of land that could be cultivated by a single farmer with a pair of bullocks in a single day. 
                Because soil conditions, cattle strength, and regional rulers differed, Bighas evolved into unique sizes in different kingdoms.
              </p>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                <h5 className="font-bold text-slate-700 text-xs mb-1 dark:text-slate-300">Standard Subdivisions of 1 Bigha:</h5>
                <ul className="list-disc pl-5 text-xs text-slate-500 space-y-1 mt-1 dark:text-slate-400">
                  <li><strong>1 Bigha</strong> = 20 Katha (or Kattha)</li>
                  <li><strong>1 Katha</strong> = 20 Dhur</li>
                  <li><strong>1 Bigha (Central India)</strong> = 20 Biswa</li>
                  <li><strong>1 Biswa</strong> = 20 Biswansi</li>
                </ul>
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            <div>
              <h4 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-2 dark:text-slate-200">
                <span className="flex items-center justify-center h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold dark:text-indigo-300 dark:bg-indigo-950/40">Ex</span>
                Worked Example: Converting Bigha across UP and West Bengal
              </h4>
              <p className="mb-3">
                Let&apos;s say a farmer owns **5 Bighas** of agricultural land. The physical boundary size (in square feet) differs dramatically depending on where that land is located:
              </p>

              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                {/* UP Pucca Bigha */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1.5 font-mono dark:bg-slate-950/40 dark:border-slate-800">
                  <span className="font-sans font-bold text-slate-700 text-xs block dark:text-slate-300">A. Uttar Pradesh (Pucca Bigha)</span>
                  <div>Factor = 27,225 sq ft</div>
                  <div>Total Area = 5 x 27,225</div>
                  <div className="font-bold text-indigo-600 dark:text-indigo-400">Total = 136,125 sq ft (3.12 Acres)</div>
                </div>

                {/* West Bengal */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1.5 font-mono dark:bg-slate-950/40 dark:border-slate-800">
                  <span className="font-sans font-bold text-slate-700 text-xs block dark:text-slate-300">B. West Bengal (Standard Bigha)</span>
                  <div>Factor = 14,400 sq ft</div>
                  <div>Total Area = 5 x 14,400</div>
                  <div className="font-bold text-indigo-600 dark:text-indigo-400">Total = 72,000 sq ft (1.65 Acres)</div>
                </div>
              </div>

              <p className="mt-3">
                Therefore, 5 Bighas in Uttar Pradesh is nearly **double** the physical size of 5 Bighas in West Bengal!
              </p>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
