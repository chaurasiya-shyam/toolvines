'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { FileDown, Search, HelpCircle, ChevronDown, BookOpen, Calculator, Compass } from 'lucide-react';

interface StateConfig {
  code: string;
  name: string;
  bighaInSqFt: number;
  kathaRatio: number; // number of Katha in 1 Bigha (usually 20)
  description: string;
}

const STATES_DATA: StateConfig[] = [
  { code: 'up_pucca', name: 'Uttar Pradesh (Pucca Bigha)', bighaInSqFt: 27225, kathaRatio: 20, description: 'Standard high-value Bigha used in western and central UP.' },
  { code: 'up_kucha', name: 'Uttar Pradesh (Kucha Bigha)', bighaInSqFt: 9075, kathaRatio: 20, description: 'Commonly used by farmers in eastern UP, exactly 1/3 of a Pucca Bigha.' },
  { code: 'bihar', name: 'Bihar', bighaInSqFt: 27211, kathaRatio: 20, description: 'Standard Bigha value across Bihar, subdivided into 20 Kattha.' },
  { code: 'rajasthan', name: 'Rajasthan', bighaInSqFt: 27225, kathaRatio: 20, description: 'Equivalent to Pucca Bigha (165 ft x 165 ft).' },
  { code: 'mp', name: 'Madhya Pradesh', bighaInSqFt: 27225, kathaRatio: 20, description: 'Equivalent to 20 Kathas in MP regions.' },
  { code: 'haryana', name: 'Haryana', bighaInSqFt: 27225, kathaRatio: 20, description: 'Standard agricultural Bigha size.' },
  { code: 'punjab', name: 'Punjab (Local Bigha)', bighaInSqFt: 9075, kathaRatio: 20, description: 'Local canal Bigha size, equivalent to 1,000 sq yards.' },
  { code: 'himachal', name: 'Himachal Pradesh', bighaInSqFt: 9075, kathaRatio: 20, description: 'Same as local Punjab Bigha standard.' },
  { code: 'uttarakhand', name: 'Uttarakhand', bighaInSqFt: 24000, kathaRatio: 20, description: 'Specific regional Bigha size.' },
  { code: 'west-bengal', name: 'West Bengal', bighaInSqFt: 14400, kathaRatio: 20, description: 'Standardized by British (120 ft x 120 ft), exactly 1/3 Acre.' },
  { code: 'assam', name: 'Assam', bighaInSqFt: 14400, kathaRatio: 20, description: 'Exactly equal to West Bengal standard Bigha size.' },
  { code: 'jharkhand', name: 'Jharkhand', bighaInSqFt: 27211, kathaRatio: 20, description: 'Shares Bihar conversion factors.' },
];

export default function BighaStateConverter() {
  const [inputValue, setInputValue] = useState<string>('1');
  const [inputUnit, setInputUnit] = useState<'bigha' | 'sqft' | 'acre'>('bigha');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sync URL search parameters to state on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qValue = params.get('value');
    const qUnit = params.get('unit');

    setTimeout(() => {
      if (qValue) setInputValue(qValue);
      if (qUnit && (qUnit === 'bigha' || qUnit === 'sqft' || qUnit === 'acre')) {
        setInputUnit(qUnit as any);
      }
    }, 0);
  }, []);

  // Sync state to URL search parameters on change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('value', inputValue);
    params.set('unit', inputUnit);
    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [inputValue, inputUnit]);

  // Configure slider limits dynamically
  const sliderConfig = useMemo(() => {
    if (inputUnit === 'acre') {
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

  // Compute equivalents for all states
  const allResults = useMemo(() => {
    if (parsedInput <= 0) return [];

    let baselineSqFt = 0;
    if (inputUnit === 'sqft') {
      baselineSqFt = parsedInput;
    } else if (inputUnit === 'acre') {
      baselineSqFt = parsedInput * 43560;
    }

    return STATES_DATA.map((state) => {
      let bighaVal = 0;
      let sqFtVal = 0;

      if (inputUnit === 'bigha') {
        sqFtVal = parsedInput * state.bighaInSqFt;
        bighaVal = parsedInput;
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
  }, [parsedInput, inputUnit]);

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
    let text = `Bigha Comparison Table (${inputValue} ${inputUnit})\n----------------------------------------\n`;
    filteredResults.forEach((r) => {
      text += `${r.name}: ${r.bighas} Bigha = ${r.sqFt} Sq Ft = ${r.acres} Acre\n`;
    });
    return text;
  }, [filteredResults, inputValue, inputUnit]);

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

  return (
    <div className="space-y-6">
      {/* Configurator */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Compass className="h-5 w-5 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Input Area</h3>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Input Value & Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <label htmlFor="bigha-val" className="tv-label font-bold">Value to Convert</label>
              <span className="text-indigo-600 font-bold">{inputValue} {inputUnit === 'bigha' ? 'Bigha' : inputUnit === 'sqft' ? 'Sq Ft' : 'Acre'}</span>
            </div>
            <input
              id="bigha-val-slider"
              type="range"
              min={sliderConfig.min}
              max={sliderConfig.max}
              step={sliderConfig.step}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
            />
            <input
              id="bigha-val"
              type="number"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="tv-input"
              placeholder="e.g. 1"
              min="0"
              step="any"
            />
          </div>

          {/* Unit Selection */}
          <div className="space-y-1">
            <label className="tv-label font-bold" htmlFor="bigha-unit">Input Unit Type</label>
            <select
              id="bigha-unit"
              value={inputUnit}
              onChange={(e) => setInputUnit(e.target.value as any)}
              className="tv-input text-xs"
            >
              <option value="bigha">Bigha (relative to each state)</option>
              <option value="sqft">Square Feet (Absolute)</option>
              <option value="acre">Acre (Absolute)</option>
            </select>
          </div>
        </div>
      </div>

      {/* State-Wise Table Grid */}
      {filteredResults.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-hidden">
            {/* Table Controls */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 mb-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">State-Wise Area Equivalents</h3>
              
              <div className="flex items-center gap-3 flex-wrap">
                {/* Search Bar */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-slate-400" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Indian State..."
                    className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 w-48 font-semibold placeholder:font-normal text-slate-700"
                  />
                </div>

                {/* CSV Download */}
                <button
                  onClick={exportToCsv}
                  disabled={allResults.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all border border-indigo-100 shadow-sm"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Equivalents Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-500 border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider bg-slate-50/50">
                    <th className="py-2.5 px-3">State / Region</th>
                    <th className="py-2.5 px-3">Bigha</th>
                    <th className="py-2.5 px-3">Katha</th>
                    <th className="py-2.5 px-3">Square Feet</th>
                    <th className="py-2.5 px-3">Acre</th>
                    <th className="py-2.5 px-3">Hectare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono">
                  {filteredResults.map((r) => (
                    <tr key={r.code} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 font-sans font-semibold text-slate-700">
                        <div>
                          <span>{r.name}</span>
                          <span className="block text-[10px] text-slate-400 font-normal leading-normal mt-0.5">{r.description}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-bold text-indigo-600">{r.bighas} Bigha</td>
                      <td className="py-3 px-3 text-slate-700">{r.kathas} Katha</td>
                      <td className="py-3 px-3 text-slate-700">{r.sqFt} sq ft</td>
                      <td className="py-3 px-3 text-slate-600">{r.acres} ac</td>
                      <td className="py-3 px-3 text-slate-600">{r.hectares} ha</td>
                    </tr>
                  ))}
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
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all duration-350">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600" />
              <span>Historical Context: Why does Bigha Size Vary across States?</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2">
                <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                The Origin of Bigha, Katha & Biswa
              </h4>
              <p className="mb-4">
                Before British colonization and metric adoption, land measurement in South Asia was done using local instruments like a &quot;Gaj&quot; (measuring stick) or standard rope lengths. 
                A Bigha was defined as the amount of land that could be cultivated by a single farmer with a pair of bullocks in a single day. 
                Because soil conditions, cattle strength, and regional rulers differed, Bighas evolved into unique sizes in different kingdoms.
              </p>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                <h5 className="font-bold text-slate-700 text-xs mb-1">Standard Subdivisions of 1 Bigha:</h5>
                <ul className="list-disc pl-5 text-xs text-slate-500 space-y-1 mt-1">
                  <li><strong>1 Bigha</strong> = 20 Katha (or Kattha)</li>
                  <li><strong>1 Katha</strong> = 20 Dhur</li>
                  <li><strong>1 Bigha (Central India)</strong> = 20 Biswa</li>
                  <li><strong>1 Biswa</strong> = 20 Biswansi</li>
                </ul>
              </div>
            </div>

            <hr className="border-slate-100" />

            <div>
              <h4 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-2">
                <span className="flex items-center justify-center h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">Ex</span>
                Worked Example: Converting Bigha across UP and West Bengal
              </h4>
              <p className="mb-3">
                Let&apos;s say a farmer owns **5 Bighas** of agricultural land. The physical boundary size (in square feet) differs dramatically depending on where that land is located:
              </p>

              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                {/* UP Pucca Bigha */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1.5 font-mono">
                  <span className="font-sans font-bold text-slate-700 text-xs block">A. Uttar Pradesh (Pucca Bigha)</span>
                  <div>Factor = 27,225 sq ft</div>
                  <div>Total Area = 5 x 27,225</div>
                  <div className="font-bold text-indigo-600">Total = 136,125 sq ft (3.12 Acres)</div>
                </div>

                {/* West Bengal */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1.5 font-mono">
                  <span className="font-sans font-bold text-slate-700 text-xs block">B. West Bengal (Standard Bigha)</span>
                  <div>Factor = 14,400 sq ft</div>
                  <div>Total Area = 5 x 14,400</div>
                  <div className="font-bold text-indigo-600">Total = 72,000 sq ft (1.65 Acres)</div>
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
