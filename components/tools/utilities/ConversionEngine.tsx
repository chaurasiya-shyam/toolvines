'use client';

import { useMemo, useState } from 'react';
import { ArrowLeftRight, Download, RotateCcw } from 'lucide-react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { triggerDownload } from '@/lib/tool-utils';
import {
  FUEL_BENCHMARKS,
  FUEL_ECONOMY_UNITS,
  NON_NEGATIVE_TABS,
  UNIT_GROUPS,
  UNIT_PRESETS,
  buildConversionTableCsv,
  convertLinearOrDomainUnit,
  formatConvertedNumber,
  getDomainInsights,
  getExactFormulaText,
  type ConversionTab,
} from '@/lib/utilities/unit-conversions';

const getCountry = () => {
  if (typeof window === 'undefined') return 'US';
  try {
    const locale = navigator.language;
    const country = locale.split('-')[1]?.toUpperCase();
    if (country) return country;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata')) return 'IN';
    if (tz.includes('London')) return 'GB';
    if (tz.includes('Europe')) return 'DE';
  } catch {
    // ignore
  }
  return 'US';
};

const getCountryDefaults = (
  tab: Exclude<ConversionTab, 'currency'>,
  country: string
): { from: string; to: string; defaultVal: string } => {
  const isImp = ['US', 'GB', 'CA', 'MM', 'LR'].includes(country);
  switch (tab) {
    case 'length':
      return isImp ? { from: 'in', to: 'cm', defaultVal: '12' } : { from: 'm', to: 'ft', defaultVal: '10' };
    case 'weight':
      return isImp ? { from: 'lb', to: 'kg', defaultVal: '150' } : { from: 'kg', to: 'lb', defaultVal: '70' };
    case 'volume':
      return isImp ? { from: 'gal', to: 'l', defaultVal: '5' } : { from: 'l', to: 'gal', defaultVal: '10' };
    case 'area':
      return isImp ? { from: 'acre', to: 'ft2', defaultVal: '1' } : { from: 'm2', to: 'ft2', defaultVal: '100' };
    case 'speed':
      return isImp ? { from: 'mph', to: 'kmh', defaultVal: '60' } : { from: 'kmh', to: 'mph', defaultVal: '100' };
    case 'fuel-economy':
      return isImp ? { from: 'mpg', to: 'l100k', defaultVal: '35' } : { from: 'kml', to: 'l100k', defaultVal: '18' };
    case 'data-storage':
      return { from: 'gb', to: 'gib', defaultVal: '1000' };
    default: {
      const keys = Object.keys(UNIT_GROUPS[tab] || {});
      return { from: keys[0] || '', to: keys[1] || keys[0] || '', defaultVal: '1' };
    }
  }
};

function resolveTab(toolId?: string): Exclude<ConversionTab, 'currency'> {
  const clean = (toolId || 'length-converter').replace('-converter', '');
  if (clean === 'fuel-economy' || clean in UNIT_GROUPS) {
    return clean as Exclude<ConversionTab, 'currency'>;
  }
  return 'length';
}

export default function ConversionEngine({ tool }: ToolRendererProps) {
  const preset = useToolPreset();
  const [searchParams] = useState(() => readToolQuery(preset));
  const initialTab = resolveTab(tool?.id);
  const country = getCountry();
  const countryDefaults = getCountryDefaults(initialTab, country);

  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<Exclude<ConversionTab, 'currency'>>(initialTab);
  const [rawValue, setRawValue] = useState<string>(() => {
    const v = searchParams?.get('val');
    return v !== null && v !== '' ? v : countryDefaults.defaultVal;
  });
  const [fromUnit, setFromUnit] = useState<string>(() => {
    const sp = searchParams?.get('from');
    const available =
      initialTab === 'fuel-economy'
        ? FUEL_ECONOMY_UNITS
        : UNIT_GROUPS[initialTab];
    return sp && sp in available ? sp : countryDefaults.from;
  });
  const [toUnit, setToUnit] = useState<string>(() => {
    const sp = searchParams?.get('to');
    const available =
      initialTab === 'fuel-economy'
        ? FUEL_ECONOMY_UNITS
        : UNIT_GROUPS[initialTab];
    return sp && sp in available ? sp : countryDefaults.to;
  });

  const [precision, setPrecision] = useState(4);
  const [showAllUnits, setShowAllUnits] = useState(true);
  const [shareCopied, setShareCopied] = useState(false);

  // Quick interactive helpers for compound/dimension sub-calculators
  const [compoundFeet, setCompoundFeet] = useState<number>(5);
  const [compoundInches, setCompoundInches] = useState<number>(10);
  const [compoundLbs, setCompoundLbs] = useState<number>(10);
  const [compoundOz, setCompoundOz] = useState<number>(8);
  const [areaLen, setAreaLen] = useState<number>(40);
  const [areaWid, setAreaWid] = useState<number>(30);
  const [forceN, setForceN] = useState<number>(100);
  const [armMeters, setArmMeters] = useState<number>(0.5);
  const [fuelPricePerL, setFuelPricePerL] = useState<number>(1.05);
  const [annualKm, setAnnualKm] = useState<number>(15000);

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    const nextTab = resolveTab(tool.id);
    const defs = getCountryDefaults(nextTab, getCountry());
    setActiveTab(nextTab);
    setFromUnit(defs.from);
    setToUnit(defs.to);
    setRawValue(defs.defaultVal);
  }

  const parsedVal = rawValue.trim() === '' ? 0 : Number(rawValue);
  const isInvalidNum = rawValue.trim() !== '' && !Number.isFinite(parsedVal);
  const isNegativeDisallowed =
    Number.isFinite(parsedVal) && parsedVal < 0 && NON_NEGATIVE_TABS.has(activeTab);
  const isFuelNonPositive =
    activeTab === 'fuel-economy' && rawValue.trim() !== '' && Number.isFinite(parsedVal) && parsedVal <= 0;

  /** Shows "N·cm" instead of the internal key "ncm". */
  const unitSymbol = (key: string) => {
    const units: Record<string, string | { label: string }> =
      activeTab === 'fuel-economy' ? FUEL_ECONOMY_UNITS : UNIT_GROUPS[activeTab];
    const entry = units[key];
    const label = typeof entry === 'string' ? entry : entry?.label;
    const symbol = label?.match(/\(([^)]+)\)/)?.[1];
    return symbol?.split(/ [=/] /)[0] ?? label ?? key;
  };

  const syncUrlParams = (valStr: string, fUnit: string, tUnit: string) => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('val', valStr);
      url.searchParams.set('from', fUnit);
      url.searchParams.set('to', tUnit);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore in restricted contexts
    }
  };

  const conversionResult = useMemo(() => {
    if (isInvalidNum) return 0;
    return convertLinearOrDomainUnit({
      val: parsedVal,
      from: fromUnit,
      to: toUnit,
      tab: activeTab,
    });
  }, [activeTab, parsedVal, fromUnit, toUnit, isInvalidNum]);

  const unitEntries = useMemo(() => {
    if (activeTab === 'fuel-economy') {
      return Object.entries(FUEL_ECONOMY_UNITS).map(([key, label]) => ({ key, label }));
    }
    return Object.entries(UNIT_GROUPS[activeTab]).map(([key, spec]) => ({
      key,
      label: spec.label,
    }));
  }, [activeTab]);

  const allUnitsResults = useMemo(() => {
    return unitEntries.map((u) => ({
      key: u.key,
      label: u.label,
      result: convertLinearOrDomainUnit({
        val: isInvalidNum ? 0 : parsedVal,
        from: fromUnit,
        to: u.key,
        tab: activeTab,
      }),
      isTarget: u.key === toUnit,
    }));
  }, [unitEntries, isInvalidNum, parsedVal, fromUnit, activeTab, toUnit]);

  const explanationText = useMemo(
    () => getExactFormulaText(activeTab, fromUnit, toUnit, parsedVal, precision),
    [activeTab, fromUnit, toUnit, parsedVal, precision]
  );

  const insights = useMemo(
    () => (isInvalidNum ? [] : getDomainInsights(activeTab, parsedVal, fromUnit)),
    [activeTab, parsedVal, fromUnit, isInvalidNum]
  );

  const copyText = useMemo(
    () =>
      `${rawValue || '0'} ${unitSymbol(fromUnit)} = ${formatConvertedNumber(conversionResult, precision)} ${unitSymbol(toUnit)}\n${explanationText}`,
    [rawValue, fromUnit, conversionResult, toUnit, precision, explanationText]
  );

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
    syncUrlParams(rawValue, toUnit, fromUnit);
  };

  const applyPreset = (valNum: number, f: string, t: string) => {
    const valStr = String(valNum);
    setRawValue(valStr);
    setFromUnit(f);
    setToUnit(t);
    syncUrlParams(valStr, f, t);
  };

  const presets = UNIT_PRESETS[activeTab] || [];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              Convert
            </h3>
            <button
              type="button"
              onClick={() => applyPreset(Number(countryDefaults.defaultVal), countryDefaults.from, countryDefaults.to)}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-indigo-600 cursor-pointer dark:text-slate-400 dark:hover:text-indigo-400"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {/* Quick Presets */}
          {presets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Presets:
              </span>
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p.value, p.from, p.to)}
                  className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 cursor-pointer transition dark:hover:text-indigo-400"
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="tv-label" htmlFor="convert-value">
                Value to Convert
              </label>
              <input
                id="convert-value"
                type="number"
                step="any"
                placeholder="0"
                value={rawValue}
                onChange={(e) => {
                  const v = e.target.value;
                  setRawValue(v);
                  syncUrlParams(v, fromUnit, toUnit);
                }}
                className="tv-input font-mono"
              />
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 sm:gap-4">
              <div>
                <label className="tv-label" htmlFor="from-unit-select">
                  From Unit
                </label>
                <select
                  id="from-unit-select"
                  value={fromUnit}
                  onChange={(e) => {
                    const nextFrom = e.target.value;
                    setFromUnit(nextFrom);
                    syncUrlParams(rawValue, nextFrom, toUnit);
                  }}
                  className="tv-input"
                >
                  {unitEntries.map((u) => (
                    <option key={u.key} value={u.key}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pb-1">
                <ActionBtn
                  variant="secondary"
                  icon={<ArrowLeftRight className="h-4 w-4" />}
                  onClick={handleSwap}
                  aria-label="Swap units"
                />
              </div>

              <div>
                <label className="tv-label" htmlFor="to-unit-select">
                  To Unit
                </label>
                <select
                  id="to-unit-select"
                  value={toUnit}
                  onChange={(e) => {
                    const nextTo = e.target.value;
                    setToUnit(nextTo);
                    syncUrlParams(rawValue, fromUnit, nextTo);
                  }}
                  className="tv-input"
                >
                  {unitEntries.map((u) => (
                    <option key={u.key} value={u.key}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Precision Slider */}
            <div>
              <label className="tv-label" htmlFor="precision-slider">
                Decimal Precision: <span className="text-indigo-600 font-bold dark:text-indigo-400">{precision}</span>
              </label>
              <input
                id="precision-slider"
                type="range"
                min={1}
                max={8}
                value={precision}
                onChange={(e) => setPrecision(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            {/* Contextual Engineering / Compound Helper Cards */}
            {activeTab === 'length' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                  Type feet and inches
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <input
                      aria-label="Feet part"
                      type="number"
                      value={compoundFeet}
                      onChange={(e) => setCompoundFeet(Number(e.target.value))}
                      className="tv-input w-20 py-1 text-xs"
                    />
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">ft</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      aria-label="Inches part"
                      type="number"
                      value={compoundInches}
                      onChange={(e) => setCompoundInches(Number(e.target.value))}
                      className="tv-input w-20 py-1 text-xs"
                    />
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">in</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyPreset(Number((compoundFeet * 12 + compoundInches).toFixed(4)), 'in', 'cm')}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                  >
                    Apply ({(compoundFeet * 12 + compoundInches).toFixed(2)} in → cm)
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'weight' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                  Compound Pounds + Ounces Input Helper
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <input
                      aria-label="Pounds part"
                      type="number"
                      value={compoundLbs}
                      onChange={(e) => setCompoundLbs(Number(e.target.value))}
                      className="tv-input w-20 py-1 text-xs"
                    />
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">lb</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      aria-label="Ounces part"
                      type="number"
                      value={compoundOz}
                      onChange={(e) => setCompoundOz(Number(e.target.value))}
                      className="tv-input w-20 py-1 text-xs"
                    />
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">oz</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyPreset(Number((compoundLbs + compoundOz / 16).toFixed(4)), 'lb', 'kg')}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                  >
                    Apply ({(compoundLbs + compoundOz / 16).toFixed(2)} lb → kg)
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'area' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                  Quick Rectangle Area (Length × Width in ft → ft²)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    aria-label="Area length ft"
                    type="number"
                    value={areaLen}
                    onChange={(e) => setAreaLen(Number(e.target.value))}
                    className="tv-input w-20 py-1 text-xs"
                  />
                  <span className="text-xs text-slate-400">×</span>
                  <input
                    aria-label="Area width ft"
                    type="number"
                    value={areaWid}
                    onChange={(e) => setAreaWid(Number(e.target.value))}
                    className="tv-input w-20 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => applyPreset(Math.max(0, areaLen * areaWid), 'ft2', 'm2')}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                  >
                    Convert {(areaLen * areaWid).toLocaleString('en-US')} ft² → m²
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'torque' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                  Torque from Force × Lever Arm (N × m = N·m)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    aria-label="Force in Newtons"
                    type="number"
                    value={forceN}
                    onChange={(e) => setForceN(Number(e.target.value))}
                    className="tv-input w-20 py-1 text-xs"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">N ×</span>
                  <input
                    aria-label="Lever arm in meters"
                    type="number"
                    step="0.05"
                    value={armMeters}
                    onChange={(e) => setArmMeters(Number(e.target.value))}
                    className="tv-input w-20 py-1 text-xs"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">m</span>
                  <button
                    type="button"
                    onClick={() => applyPreset(Number((forceN * armMeters).toFixed(4)), 'nm', 'ftlb')}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                  >
                    Apply {(forceN * armMeters).toFixed(2)} N·m → ft·lb
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50 to-indigo-50 dark:from-slate-900 dark:to-slate-950 p-6 shadow-xs space-y-4">
            {(isInvalidNum || isNegativeDisallowed || isFuelNonPositive) && (
              <StatusBadge type="error">
                {isInvalidNum
                  ? 'Enter a valid numeric value.'
                  : isFuelNonPositive
                    ? 'Fuel efficiency requires a positive value greater than 0.'
                    : 'Negative magnitudes are non-physical for this quantity.'}
              </StatusBadge>
            )}

            <div>
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block font-sans">
                Converted Output
              </span>
              <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300 block mt-2 break-all tabular-nums">
                {formatConvertedNumber(conversionResult, precision)}{' '}
                <span className="text-lg font-medium text-indigo-500">{unitSymbol(toUnit)}</span>
              </span>
            </div>

            <div className="border-t border-indigo-100 dark:border-slate-800 pt-3 text-[11px] text-slate-600 dark:text-slate-300 font-sans leading-relaxed">
              {explanationText}
            </div>

            {insights.length > 0 && (
              <div className="space-y-2 border-t border-indigo-100 dark:border-slate-800 pt-3">
                {insights.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl bg-white/80 dark:bg-slate-900/80 border border-indigo-100/80 dark:border-slate-800 p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-200">{item.title}</span>
                      <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">{item.value}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.detail}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Fuel Trip Cost & Benchmarks Extra Panel */}
            {activeTab === 'fuel-economy' && parsedVal > 0 && (
              <div className="rounded-xl bg-white/80 dark:bg-slate-900/80 border border-indigo-100/80 dark:border-slate-800 p-3 space-y-2 text-xs">
                <div className="font-bold text-slate-700 dark:text-slate-200">Annual Fuel Spend Estimator</div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="fuel-ann-km" className="text-[10px] text-slate-500 block dark:text-slate-400">Annual km</label>
                    <input
                      id="fuel-ann-km"
                      type="number"
                      value={annualKm}
                      onChange={(e) => setAnnualKm(Number(e.target.value))}
                      className="tv-input py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="fuel-price-l" className="text-[10px] text-slate-500 block dark:text-slate-400">Fuel Cost / Liter</label>
                    <input
                      id="fuel-price-l"
                      type="number"
                      step="0.05"
                      value={fuelPricePerL}
                      onChange={(e) => setFuelPricePerL(Number(e.target.value))}
                      className="tv-input py-1 text-xs"
                    />
                  </div>
                </div>
                {(() => {
                  const l100k = convertLinearOrDomainUnit({ val: parsedVal, from: fromUnit, to: 'l100k', tab: 'fuel-economy' });
                  const litersYear = (Math.max(0, annualKm) / 100) * l100k;
                  return (
                    <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800 font-bold text-indigo-700 dark:text-indigo-300">
                      <span>Est. Annual Fuel: {litersYear.toFixed(0)} L</span>
                      <span>{(litersYear * Math.max(0, fuelPricePerL)).toFixed(0)} / yr</span>
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-indigo-100/50 dark:border-slate-800 pt-3">
              <CopyBtn value={copyText} />
              <button
                type="button"
                onClick={() => {
                  if (typeof window === 'undefined') return;
                  navigator.clipboard.writeText(window.location.href).then(() => {
                    setShareCopied(true);
                    setTimeout(() => setShareCopied(false), 2000);
                  });
                }}
                className="rounded-xl border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 shadow-2xs transition-all hover:bg-indigo-600 hover:text-white cursor-pointer"
              >
                {shareCopied ? '✓ Link Copied!' : 'Share'}
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    buildConversionTableCsv(allUnitsResults, rawValue || '0', fromUnit, precision),
                    `${activeTab}-conversions.csv`
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fuel Benchmarks Reference Table */}
      {activeTab === 'fuel-economy' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
            Vehicle Fuel Efficiency Benchmarks
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
            {FUEL_BENCHMARKS.map((b) => (
              <button
                key={b.vehicle}
                type="button"
                onClick={() => applyPreset(b.kml, 'kml', 'mpg')}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 hover:border-indigo-400 transition cursor-pointer"
              >
                <div className="font-bold text-slate-800 dark:text-slate-100">{b.vehicle}</div>
                <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {b.kml} km/L · {(b.kml / 0.4251437).toFixed(1)} US MPG · {(100 / b.kml).toFixed(1)} L/100km
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* All Units Comparison Matrix */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            All {activeTab.replace('-', ' ')} conversions for {rawValue || '0'} {unitSymbol(fromUnit)}
          </h3>
          <button
            type="button"
            onClick={() => setShowAllUnits((v) => !v)}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            {showAllUnits ? 'Collapse ▲' : 'Expand ▼'}
          </button>
        </div>
        {showAllUnits && (
          <div className="divide-y divide-slate-50 dark:divide-slate-800/80">
            {allUnitsResults.map((row) => (
              <div
                key={row.key}
                className={`flex items-center justify-between px-5 py-3 transition-colors ${
                  row.isTarget
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/30 border-l-4 border-l-indigo-500'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                } ${row.key === fromUnit ? 'bg-slate-50 dark:bg-slate-800/40' : ''}`}
              >
                <span
                  className={`text-sm ${
                    row.isTarget
                      ? 'font-bold text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {row.label}
                </span>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums ${
                      row.isTarget
                        ? 'text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {formatConvertedNumber(row.result, precision)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setToUnit(row.key);
                      syncUrlParams(rawValue, fromUnit, row.key);
                    }}
                    className={`text-[10px] px-2.5 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                      row.isTarget
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-100 hover:text-indigo-600 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400'
                    }`}
                  >
                    {row.isTarget ? '✓ Selected' : 'Select'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
