'use client';

import { useMemo, useState, useEffect, useCallback } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { ChevronDown, BookOpen, Calculator, Compass, Ruler, ArrowLeftRight, History, Trash2 } from 'lucide-react';

// ─── Conversion history entry ─────────────────────────────────────────────────
interface HistoryEntry {
  id: string;
  value: number;
  fromUnit: string;
  toUnit: string;
  result: string;
}

// Conversion factors relative to Square Feet (1 unit = X sq ft)
const UNIT_FACTORS: Record<string, number> = {
  'square-feet': 1,
  'square-meter': 10.763910416709722,
  'square-yard': 9,
  'square-kilometer': 10763910.41671,
  acre: 43560,
  hectare: 107639.104167,
  are: 1076.391042,
  cent: 435.6,
  guntha: 1089,
  ground: 2400,
  ankanam: 72,
  dhur: 182.25,
  decimal: 435.6,
  kanal: 5445,
  marla: 272.25,
  ropani: 5476,
  aana: 342.25,
  paisa: 85.56,
  dam: 21.39,
  donum: 10763.91,
  dunam: 10763.91,
  feddan: 45208.33,
  gaj: 9,
  jerib: 21527.82,
};

const UNIT_LABELS: Record<string, string> = {
  'square-feet': 'Square Feet (sq ft)',
  'square-meter': 'Square Meter (sq m)',
  'square-yard': 'Square Yard (sq yd)',
  'square-kilometer': 'Square Kilometer (sq km)',
  acre: 'Acre (ac)',
  hectare: 'Hectare (ha)',
  are: 'Are (a)',
  cent: 'Cent',
  guntha: 'Guntha',
  ground: 'Ground',
  ankanam: 'Ankanam',
  dhur: 'Dhur',
  decimal: 'Decimal',
  kanal: 'Kanal',
  marla: 'Marla',
  ropani: 'Ropani',
  aana: 'Aana',
  paisa: 'Paisa',
  dam: 'Dam',
  donum: 'Donum',
  dunam: 'Dunam',
  feddan: 'Feddan',
  jerib: 'Jerib',
  bigha: 'Bigha',
  katha: 'Katha',
  biswa: 'Biswa',
  gaj: 'Gaj',
};

// Regional Indian state factors for Bigha and Katha (values in sq ft)
interface StateFactor {
  bigha: number;
  katha: number;
  biswa: number;
}

const STATE_FACTORS: Record<string, StateFactor> = {
  up: { bigha: 27225, katha: 1361.25, biswa: 1361.25 }, // UP Pucca Bigha
  up_kucha: { bigha: 9075, katha: 453.75, biswa: 453.75 }, // UP Kucha Bigha
  bihar: { bigha: 27211, katha: 1360.55, biswa: 1360.55 },
  rajasthan: { bigha: 27225, katha: 1361.25, biswa: 1361.25 },
  mp: { bigha: 12000, katha: 600, biswa: 600 },
  haryana: { bigha: 27225, katha: 1361.25, biswa: 1361.25 },
  punjab: { bigha: 9075, katha: 453.75, biswa: 453.75 }, // local canal bigha
  himachal: { bigha: 8712, katha: 435.6, biswa: 435.6 },
  uttarakhand: { bigha: 6804, katha: 340.2, biswa: 340.2 },
  'west-bengal': { bigha: 14400, katha: 720, biswa: 720 },
  assam: { bigha: 14400, katha: 2880, biswa: 720 },
  jharkhand: { bigha: 27211, katha: 1360.55, biswa: 1360.55 },
};

const STATE_LABELS: Record<string, string> = {
  up: 'Uttar Pradesh (Pucca Bigha - 27,225 sq ft)',
  up_kucha: 'Uttar Pradesh (Kucha Bigha - 9,075 sq ft)',
  bihar: 'Bihar (27,211 sq ft)',
  rajasthan: 'Rajasthan (27,225 sq ft)',
  mp: 'Madhya Pradesh (12,000 sq ft)',
  haryana: 'Haryana (27,225 sq ft)',
  punjab: 'Punjab / Haryana Local (9,075 sq ft)',
  himachal: 'Himachal Pradesh (8,712 sq ft)',
  uttarakhand: 'Uttarakhand (6,804 sq ft)',
  'west-bengal': 'West Bengal (14,400 sq ft)',
  assam: 'Assam (14,400 sq ft)',
  jharkhand: 'Jharkhand (27,211 sq ft)',
};

const HISTORY_KEY = 'land-unit-converter-history';

function loadHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]'); } catch { return []; }
}

function saveHistory(entries: HistoryEntry[]) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, 5))); } catch { /**/ }
}

export default function UniversalLandUnitConverter() {
  const preset = useToolPreset();
  const [value, setValue] = useState<number>(1);
  const [fromUnit, setFromUnit] = useState<string>('acre');
  const [toUnit, setToUnit] = useState<string>('square-feet');
  const [stateRegion, setStateRegion] = useState<string>('up');
  const [accuracy, setAccuracy] = useState<number>(4);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [showHistory, setShowHistory] = useState(false);

  // Sync URL search parameters to state on mount
  useEffect(() => {
    const params = readToolQuery(preset);
    const qValue = params.get('value');
    const qFrom = params.get('from');
    const qTo = params.get('to');
    const qState = params.get('state');

    setTimeout(() => {
      if (qValue) setValue(Number(qValue));
      if (qFrom && (UNIT_FACTORS[qFrom] || qFrom === 'bigha' || qFrom === 'katha' || qFrom === 'biswa')) {
        setFromUnit(qFrom);
      }
      if (qTo && (UNIT_FACTORS[qTo] || qTo === 'bigha' || qTo === 'katha' || qTo === 'biswa')) {
        setToUnit(qTo);
      }
      if (qState && STATE_FACTORS[qState]) {
        setStateRegion(qState);
      }
    }, 0);
  }, [preset]);

  // Sync state to URL search parameters on change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('value', value.toString());
    params.set('from', fromUnit);
    params.set('to', toUnit);
    params.set('state', stateRegion);
    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [value, fromUnit, toUnit, stateRegion]);

  // Determine dynamic range bounds and steps for sliders depending on unit
  const sliderConfig = useMemo(() => {
    switch (fromUnit) {
      case 'acre':
      case 'hectare':
        return { min: 0.1, max: 100, step: 0.1 };
      case 'square-kilometer':
        return { min: 0.001, max: 5, step: 0.001 };
      case 'square-feet':
        return { min: 1, max: 1000000, step: 500 };
      case 'square-meter':
      case 'square-yard':
      case 'gaj':
        return { min: 1, max: 100000, step: 50 };
      case 'bigha':
      case 'ropani':
      case 'kanal':
        return { min: 0.5, max: 200, step: 0.5 };
      case 'katha':
      case 'biswa':
      case 'marla':
      case 'aana':
      case 'guntha':
      case 'ground':
        return { min: 1, max: 500, step: 1 };
      default:
        return { min: 1, max: 10000, step: 10 };
    }
  }, [fromUnit]);

  // Get square feet factor for a specific unit
  const getFactorInSqFt = useCallback((unit: string) => {
    if (unit === 'bigha') {
      return STATE_FACTORS[stateRegion]?.bigha || 27225;
    } else if (unit === 'katha') {
      return STATE_FACTORS[stateRegion]?.katha || 1361.25;
    } else if (unit === 'biswa') {
      return STATE_FACTORS[stateRegion]?.biswa || 1361.25;
    }
    return UNIT_FACTORS[unit] || 1;
  }, [stateRegion]);

  // Main 1-to-1 conversion
  const result = useMemo(() => {
    const num = value;
    if (isNaN(num) || num < 0) return null;

    const fromSqFt = getFactorInSqFt(fromUnit);
    const toSqFt = getFactorInSqFt(toUnit);

    const valueInSqFt = num * fromSqFt;
    const converted = valueInSqFt / toSqFt;
    return converted.toFixed(accuracy).replace(/\.?0+$/, '');
  }, [value, fromUnit, toUnit, accuracy, getFactorInSqFt]);

  // Scroll up to see result
  const recordHistory = (newResult: string) => {
    if (!newResult || isNaN(value) || value <= 0) return;
    const entry: HistoryEntry = { id: `${Date.now()}`, value, fromUnit, toUnit, result: newResult };
    setHistory((prev) => {
      const deduped = prev.filter((h) => !(h.value === value && h.fromUnit === fromUnit && h.toUnit === toUnit));
      const next = [entry, ...deduped].slice(0, 5);
      saveHistory(next);
      return next;
    });
  };

  // Copy text
  const baselineSqFt = useMemo(() => {
    const num = value;
    if (isNaN(num) || num < 0) return 0;
    return num * getFactorInSqFt(fromUnit);
  }, [value, fromUnit, getFactorInSqFt]);

  // Unified equivalents to display (expanded — 18 units)
  const gridEquivalents = useMemo(() => {
    if (baselineSqFt <= 0) return [];
    const targetUnits = [
      'square-feet', 'square-meter', 'square-yard', 'square-kilometer',
      'acre', 'hectare', 'are', 'guntha', 'cent', 'decimal',
      'bigha', 'katha', 'biswa', 'kanal', 'marla',
      'gaj', 'ground', 'ankanam',
    ];
    return targetUnits.map((u) => {
      const targetSqFt = getFactorInSqFt(u);
      const converted = baselineSqFt / targetSqFt;
      return {
        unit: u,
        label: UNIT_LABELS[u] || u,
        value: converted.toFixed(accuracy).replace(/\.?0+$/, ''),
      };
    });
  }, [baselineSqFt, getFactorInSqFt, accuracy]);

  // Real-world scale comparisons
  const scaleComparisons = useMemo(() => {
    if (baselineSqFt <= 0) return [];
    
    const items = [
      { name: 'Standard Football Fields', size: 76900 },
      { name: 'Olympic Swimming Pools', size: 13450 },
      { name: 'Standard Basketball Courts', size: 4700 },
      { name: 'Standard Tennis Courts', size: 2808 },
    ];

    return items.map((item) => ({
      name: item.name,
      ratio: (baselineSqFt / item.size).toFixed(2).replace(/\.00$/, ''),
    }));
  }, [baselineSqFt]);

  const showStateSelector =
    fromUnit === 'bigha' ||
    fromUnit === 'katha' ||
    fromUnit === 'biswa' ||
    toUnit === 'bigha' ||
    toUnit === 'katha' ||
    toUnit === 'biswa';

  const copyText = result ? `${value} ${UNIT_LABELS[fromUnit] || fromUnit} = ${result} ${UNIT_LABELS[toUnit] || toUnit}` : '';

  // Swap from/to units
  const swapUnits = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Converter Inputs */}
        <div className="lg:col-span-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Compass className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your area</h3>
          </div>

          {/* Area Value Input & Slider */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
              <label htmlFor="conv-val" className="tv-label font-bold">Input Value</label>
              <span className="text-indigo-600 font-bold dark:text-indigo-400">{value.toLocaleString('en-US')} {UNIT_LABELS[fromUnit] || fromUnit}</span>
            </div>
            <input aria-label="Area value slider"
              id="conv-val-slider"
              type="range"
              min={sliderConfig.min}
              max={sliderConfig.max}
              step={sliderConfig.step}
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
            />
            <input
              id="conv-val"
              type="number"
              value={value === 0 ? '' : value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="tv-input"
              placeholder="Enter value"
              min="0"
              step="any"
            />
          </div>

          {/* Swap button row */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={swapUnits}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-bold text-indigo-700 transition-all dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
              aria-label="Swap from and to units"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> Swap Units ⇄
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* From Unit */}
            <div className="space-y-1">
              <label className="tv-label font-bold" htmlFor="from-unit">From Unit</label>
              <select
                id="from-unit"
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="tv-input text-xs"
              >
                <optgroup label="Standard Metric/Imperial">
                  <option value="square-feet">Square Feet</option>
                  <option value="square-meter">Square Meter</option>
                  <option value="square-yard">Square Yard</option>
                  <option value="acre">Acre</option>
                  <option value="hectare">Hectare</option>
                  <option value="are">Are</option>
                  <option value="cent">Cent</option>
                  <option value="decimal">Decimal</option>
                </optgroup>
                <optgroup label="Regional South Asia">
                  <option value="bigha">Bigha</option>
                  <option value="katha">Katha</option>
                  <option value="biswa">Biswa</option>
                  <option value="dhur">Dhur</option>
                  <option value="gaj">Gaj</option>
                  <option value="ground">Ground</option>
                  <option value="ankanam">Ankanam</option>
                  <option value="kanal">Kanal</option>
                  <option value="marla">Marla</option>
                  <option value="ropani">Ropani</option>
                  <option value="aana">Aana</option>
                  <option value="paisa">Paisa</option>
                  <option value="dam">Dam</option>
                </optgroup>
                <optgroup label="Middle East & Africa">
                  <option value="dunam">Dunam</option>
                  <option value="donum">Donum</option>
                  <option value="feddan">Feddan</option>
                  <option value="jerib">Jerib</option>
                </optgroup>
              </select>
            </div>

            {/* To Unit */}
            <div className="space-y-1">
              <label className="tv-label font-bold" htmlFor="to-unit">To Unit</label>
              <select
                id="to-unit"
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="tv-input text-xs"
              >
                <optgroup label="Standard Metric/Imperial">
                  <option value="square-feet">Square Feet</option>
                  <option value="square-meter">Square Meter</option>
                  <option value="square-yard">Square Yard</option>
                  <option value="acre">Acre</option>
                  <option value="hectare">Hectare</option>
                  <option value="are">Are</option>
                  <option value="cent">Cent</option>
                  <option value="decimal">Decimal</option>
                </optgroup>
                <optgroup label="Regional South Asia">
                  <option value="bigha">Bigha</option>
                  <option value="katha">Katha</option>
                  <option value="biswa">Biswa</option>
                  <option value="dhur">Dhur</option>
                  <option value="gaj">Gaj</option>
                  <option value="ground">Ground</option>
                  <option value="ankanam">Ankanam</option>
                  <option value="kanal">Kanal</option>
                  <option value="marla">Marla</option>
                  <option value="ropani">Ropani</option>
                  <option value="aana">Aana</option>
                  <option value="paisa">Paisa</option>
                  <option value="dam">Dam</option>
                </optgroup>
                <optgroup label="Middle East & Africa">
                  <option value="dunam">Dunam</option>
                  <option value="donum">Donum</option>
                  <option value="feddan">Feddan</option>
                  <option value="jerib">Jerib</option>
                </optgroup>
              </select>
            </div>
          </div>

          {showStateSelector && (
            <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-4 transition-all dark:bg-indigo-950/40 dark:border-indigo-900">
              <label className="tv-label text-indigo-950 font-bold dark:text-indigo-300" htmlFor="state-select">
                Select Indian State/Region (for local factors)
              </label>
              <select
                id="state-select"
                value={stateRegion}
                onChange={(e) => setStateRegion(e.target.value)}
                className="tv-input bg-white border-indigo-200 focus:border-indigo-500 mt-1 dark:bg-slate-900 dark:border-indigo-800"
              >
                {Object.entries(STATE_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
              <p className="mt-2 text-[10px] text-indigo-600 leading-normal dark:text-indigo-400">
                *Local land measurements differ. Uttar Pradesh Pucca Bigha equates to 27,225 sq ft, whereas Kucha Bigha is exactly 1/3 of Pucca Bigha (9,075 sq ft).
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400" htmlFor="decimal-accuracy">Decimal places:</label>
            <select
              id="decimal-accuracy"
              value={accuracy}
              onChange={(e) => setAccuracy(Number(e.target.value))}
              className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-600 focus:outline-indigo-600 dark:border-slate-800 dark:text-slate-400"
            >
              {[2, 4, 6, 8].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Outputs Column */}
        <div className="lg:col-span-6 space-y-6">
          {/* Main Converted Output */}
          {result && (
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Converted Value</p>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{result}</span>
                <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{UNIT_LABELS[toUnit] || toUnit}</span>
              </div>
              <p className="mt-2 text-xs text-slate-500 font-medium dark:text-slate-400">
                Equivalent to {value} {UNIT_LABELS[fromUnit] || fromUnit}
              </p>
              <div className="mt-4 flex justify-end" onClick={() => result && recordHistory(result)} role="presentation">
                <CopyBtn value={copyText} />
              </div>
            </div>
          )}

          {/* Unified Equivalents Grid */}
          {gridEquivalents.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 dark:text-slate-300">
                <Ruler className="h-3.5 w-3.5 text-indigo-500" /> All Unit Equivalents ({gridEquivalents.length} units)
              </h3>
              <div className="grid gap-2 grid-cols-2 sm:grid-cols-3">
                {gridEquivalents.map((item) => (
                  <div key={item.unit} className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-center font-mono dark:bg-slate-950/40 dark:border-slate-800">
                    <span className="block text-[10px] font-sans font-bold text-slate-600 uppercase tracking-wider truncate dark:text-slate-400" title={item.label}>
                      {item.unit === 'bigha' || item.unit === 'katha' || item.unit === 'biswa' ? `${item.label} (${stateRegion.toUpperCase()})` : item.label}
                    </span>
                    <span className="block text-sm font-bold text-slate-700 mt-1 truncate dark:text-slate-300" title={item.value}>
                      {Number(item.value).toLocaleString('en-IN', { maximumFractionDigits: 4 })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Conversion History */}
          {history.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 dark:text-slate-300">
                  <History className="h-3.5 w-3.5 text-indigo-500" /> Recent Conversions
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHistory((v) => !v)}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition dark:text-indigo-400 dark:hover:text-indigo-300"
                  >
                    {showHistory ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setHistory([]); saveHistory([]); }}
                    className="text-xs font-semibold text-red-400 hover:text-red-600 flex items-center gap-1 transition dark:hover:text-red-400"
                    aria-label="Clear conversion history"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </button>
                </div>
              </div>
              {showHistory && (
                <div className="space-y-1.5">
                  {history.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => { setValue(h.value); setFromUnit(h.fromUnit); setToUnit(h.toUnit); }}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 hover:bg-indigo-50 hover:border-indigo-100 transition dark:bg-slate-950/40 dark:border-slate-800 dark:hover:bg-indigo-950/40"
                    >
                      <span className="text-xs font-mono text-slate-600 flex-1 dark:text-slate-400">{h.value} {UNIT_LABELS[h.fromUnit] || h.fromUnit} = <strong className="text-indigo-600 dark:text-indigo-400">{h.result}</strong> {UNIT_LABELS[h.toUnit] || h.toUnit}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">Recall</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Real-World Comparisons & Scale Section */}
      {scaleComparisons.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
            <Ruler className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Visualizing the Land Area Scale</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {scaleComparisons.map((item) => (
              <div key={item.name} className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 flex flex-col justify-between dark:border-slate-800 dark:bg-slate-950/40">
                <div>
                  <span className="block text-2xl font-bold text-slate-700 font-mono dark:text-slate-300">{item.ratio}x</span>
                  <span className="block text-xs font-semibold text-slate-500 mt-1 dark:text-slate-400">{item.name}</span>
                </div>
                <span className="text-[10px] text-slate-400 mt-2 block leading-snug">
                  {item.name === 'Standard Football Fields' && 'Based on a standard 105m x 68m pitch.'}
                  {item.name === 'Olympic Swimming Pools' && 'Based on a 50m x 25m size.'}
                  {item.name === 'Standard Basketball Courts' && 'Based on NBA standard 94ft x 50ft.'}
                  {item.name === 'Standard Tennis Courts' && 'Based on a standard doubles court.'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Educational Collapsible Section */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all duration-350 dark:border-slate-800 dark:bg-slate-900">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none dark:text-slate-200">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>Standard Land Measurement Formulas & Definitions</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed dark:border-slate-800 dark:text-slate-400">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2 dark:text-slate-200">
                <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                Land Measurement Units Reference Table
              </h4>
              <p className="mb-4">
                Different systems of measurement are used around the world and across Indian states for land records. Below are the exact sizes in square feet:
              </p>
              
              <div className="overflow-x-auto border border-slate-100 rounded-xl dark:border-slate-800">
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider dark:bg-slate-950/40 dark:text-slate-400 dark:border-slate-800">
                      <th className="p-3">Unit name</th>
                      <th className="p-3">Equivalent in Sq Ft</th>
                      <th className="p-3">Equivalent in Sq Meters</th>
                      <th className="p-3">Historical context</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600 dark:text-slate-400">
                    <tr>
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">1 Acre (ac)</td>
                      <td className="p-3 font-mono">43,560 sq ft</td>
                      <td className="p-3 font-mono">4,046.8 sq m</td>
                      <td className="p-3 text-xs">Traditionally the area that could be plowed by a team of oxen in one day.</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">1 Hectare (ha)</td>
                      <td className="p-3 font-mono">107,639.1 sq ft</td>
                      <td className="p-3 font-mono">10,000 sq m</td>
                      <td className="p-3 text-xs">Standard metric measurement unit equivalent to a square of 100m x 100m.</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">1 Bigha (UP Pucca)</td>
                      <td className="p-3 font-mono">27,225 sq ft</td>
                      <td className="p-3 font-mono">2,529.3 sq m</td>
                      <td className="p-3 text-xs">Calculated based on 55 yards by 55 yards. Standardized across northern India.</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">1 Guntha</td>
                      <td className="p-3 font-mono">1,089 sq ft</td>
                      <td className="p-3 font-mono">101.17 sq m</td>
                      <td className="p-3 text-xs">Commonly used unit in Maharashtra, Gujarat, and parts of southern India (1/40 Acre).</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">1 Cent</td>
                      <td className="p-3 font-mono">435.6 sq ft</td>
                      <td className="p-3 font-mono">40.46 sq m</td>
                      <td className="p-3 text-xs">Standard unit of land area in Southern India, exactly equal to 1/100 of an Acre.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            <div>
              <h4 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-2 dark:text-slate-200">
                Understanding Regional Variations
              </h4>
              <p>
                In many countries, land holdings are described using traditional terminology. In South Asia, units like Bigha, Katha, and Biswa are widely used in official registry documents. However, their value is not standardized and depends entirely on local state revenue board guidelines:
              </p>
              <ul className="list-disc pl-5 mt-2 text-xs space-y-1.5 text-slate-500 dark:text-slate-400">
                <li><strong>Uttar Pradesh:</strong> 1 Pucca Bigha is 27,225 sq ft. However, a local Kucha Bigha is exactly 9,075 sq ft (often used for farm leases).</li>
                <li><strong>West Bengal and Assam:</strong> 1 Bigha is standardized at exactly 14,400 sq ft, which is about one-third of an acre. Assam divides it into 5 Katha, West Bengal into 20.</li>
                <li><strong>Punjab & Haryana:</strong> Local agricultural calculations use Bighas equivalent to 9,075 sq ft (about 1,008 square yards).</li>
              </ul>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
