'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

type ToolTab = 'fsi' | 'carpet' | 'valuation';

export default function PropertyConstructionCalculators() {
  const [activeTab, setActiveTab] = useState<ToolTab>('fsi');

  // FAR / FSI
  const [plotArea, setPlotArea] = useState('2000');
  const [builtUpArea, setBuiltUpArea] = useState('3600');
  const [groundCoverage, setGroundCoverage] = useState('1200');

  // Carpet / Builtup / Super Builtup
  const [carpetArea, setCarpetArea] = useState('1000');
  const [wallLoading, setWallLoading] = useState('10'); // 10% wall thickness
  const [commonLoading, setCommonLoading] = useState('25'); // 25% common area loading

  // Cost & Appreciation
  const [costArea, setCostArea] = useState('1500');
  const [pricePerSqFt, setPricePerSqFt] = useState('5000');
  const [stampDutyRate, setStampDutyRate] = useState('6'); // 6%
  const [appreciationRate, setAppreciationRate] = useState('8'); // 8% annually
  const [years, setYears] = useState('5');

  // URL State Sync
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qTool = query.get('tool');
    if (qTool === 'far' || qTool === 'fsi' || qTool === 'plot-coverage') {
      setActiveTab('fsi');
    } else if (qTool === 'carpet' || qTool === 'built-up-area' || qTool === 'super-built-up-area') {
      setActiveTab('carpet');
    } else if (qTool === 'land-cost' || qTool === 'valuation' || qTool === 'appreciation') {
      setActiveTab('valuation');
    }
  });

  // 1. FSI / FAR Calculations
  const fsiResult = useMemo(() => {
    const plot = parseFloat(plotArea);
    const built = parseFloat(builtUpArea);
    const ground = parseFloat(groundCoverage);

    if (isNaN(plot) || isNaN(built) || isNaN(ground) || plot <= 0 || built < 0 || ground < 0) {
      return { error: 'Please enter valid positive numbers.' };
    }

    const far = built / plot;
    const fsi = far; // FSI and FAR are mathematically identical ratios
    const coveragePct = (ground / plot) * 100;

    return {
      error: '',
      fsi: fsi.toFixed(2),
      far: far.toFixed(2),
      coverage: coveragePct.toFixed(1),
      isExcessive: coveragePct > 100,
    };
  }, [plotArea, builtUpArea, groundCoverage]);

  // 2. Area loading conversions
  const areaConversions = useMemo(() => {
    const carpet = parseFloat(carpetArea);
    const walls = parseFloat(wallLoading);
    const common = parseFloat(commonLoading);

    if (isNaN(carpet) || isNaN(walls) || isNaN(common) || carpet <= 0 || walls < 0 || common < 0) {
      return { error: 'Please enter valid non-negative parameters.' };
    }

    // Builtup = Carpet + wall area.
    const builtup = carpet * (1 + walls / 100);
    // Super Builtup = Builtup + common area loading
    const superBuiltup = builtup * (1 + common / 100);

    return {
      error: '',
      builtup: builtup.toFixed(1),
      superBuiltup: superBuiltup.toFixed(1),
    };
  }, [carpetArea, wallLoading, commonLoading]);

  // 3. Valuation & Appreciation Calculations
  const valuationResult = useMemo(() => {
    const area = parseFloat(costArea);
    const rate = parseFloat(pricePerSqFt);
    const stamp = parseFloat(stampDutyRate);
    const appreciation = parseFloat(appreciationRate);
    const duration = parseFloat(years);

    if (isNaN(area) || isNaN(rate) || isNaN(stamp) || isNaN(appreciation) || isNaN(duration) || area <= 0 || rate <= 0 || stamp < 0 || appreciation < 0 || duration < 0) {
      return { error: 'Please enter valid calculation inputs.' };
    }

    const baseCost = area * rate;
    const stampCost = baseCost * (stamp / 100);
    const totalCost = baseCost + stampCost;
    
    // Future Value = P * (1 + r)^t
    const appreciatedVal = totalCost * Math.pow(1 + appreciation / 100, duration);

    return {
      error: '',
      base: baseCost.toLocaleString(),
      stamp: stampCost.toLocaleString(),
      total: totalCost.toLocaleString(),
      future: appreciatedVal.toLocaleString(undefined, { maximumFractionDigits: 0 }),
    };
  }, [costArea, pricePerSqFt, stampDutyRate, appreciationRate, years]);

  const copyText = useMemo(() => {
    if (activeTab === 'fsi') {
      if (fsiResult.error) return '';
      return `FAR/FSI Zoning Report:\n- Plot Area: ${plotArea} sq ft\n- Built-up Area: ${builtUpArea} sq ft\n- FAR / FSI Ratio: ${fsiResult.far}\n- Plot Coverage: ${fsiResult.coverage}%`;
    } else if (activeTab === 'carpet') {
      if (areaConversions.error) return '';
      return `Carpet Area Conversion:\n- Carpet Area: ${carpetArea} sq ft\n- Built-up Area: ${areaConversions.builtup} sq ft\n- Super Built-up Area: ${areaConversions.superBuiltup} sq ft`;
    } else {
      if (valuationResult.error) return '';
      return `Property Valuation Projections:\n- Initial Cost: $${valuationResult.total} (Base: $${valuationResult.base})\n- Value in ${years} Years: $${valuationResult.future} (@${appreciationRate}% annual growth)`;
    }
  }, [activeTab, fsiResult, areaConversions, valuationResult, plotArea, builtUpArea, carpetArea, years, appreciationRate]);

  return (
    <div className="space-y-4">
      {/* Mode toggle */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {(['fsi', 'carpet', 'valuation'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 text-xs font-semibold text-center transition-all ${
              activeTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab === 'fsi' && '🏢 FAR & FSI'}
            {tab === 'carpet' && '📐 Carpet & Built-up'}
            {tab === 'valuation' && '💰 Valuation & Growth'}
          </button>
        ))}
      </div>

      {activeTab === 'fsi' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="tv-label" htmlFor="plot-size">Plot Area (Sq Ft)</label>
              <input id="plot-size" type="number" value={plotArea} onChange={(e) => setPlotArea(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="built-size">Total Floor Area (Built-up)</label>
              <input id="built-size" type="number" value={builtUpArea} onChange={(e) => setBuiltUpArea(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="ground-coverage">Ground Footprint Coverage</label>
              <input id="ground-coverage" type="number" value={groundCoverage} onChange={(e) => setGroundCoverage(e.target.value)} className="tv-input" min="0" />
            </div>
          </div>

          {fsiResult.error ? (
            <StatusBadge type="error">{fsiResult.error}</StatusBadge>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-center">
                <p className="text-3xl font-black text-indigo-700">{fsiResult.fsi}</p>
                <p className="text-[10px] font-bold text-indigo-400 mt-1 uppercase">FAR / FSI Ratio</p>
              </div>
              <div className={`rounded-xl border p-4 text-center ${fsiResult.isExcessive ? 'bg-rose-50 border-rose-100' : 'bg-emerald-50/50 border-emerald-100'}`}>
                <p className={`text-3xl font-black ${fsiResult.isExcessive ? 'text-rose-700' : 'text-emerald-700'}`}>{fsiResult.coverage}%</p>
                <p className={`text-[10px] font-bold mt-1 uppercase ${fsiResult.isExcessive ? 'text-rose-400' : 'text-emerald-400'}`}>Plot Coverage</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center col-span-1 sm:col-span-1">
                <p className="text-sm text-slate-500 font-medium">FSI measures total built space divided by plot area. Coverage measures ground footprint.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'carpet' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="tv-label" htmlFor="carpet-sqft">Carpet Area (Sq Ft)</label>
              <input id="carpet-sqft" type="number" value={carpetArea} onChange={(e) => setCarpetArea(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="wall-loading-pct">Wall Thickness Loading (%)</label>
              <input id="wall-loading-pct" type="number" value={wallLoading} onChange={(e) => setWallLoading(e.target.value)} className="tv-input" min="0" max="50" />
            </div>
            <div>
              <label className="tv-label" htmlFor="common-loading-pct">Common Space Loading (%)</label>
              <input id="common-loading-pct" type="number" value={commonLoading} onChange={(e) => setCommonLoading(e.target.value)} className="tv-input" min="0" max="100" />
            </div>
          </div>

          {areaConversions.error ? (
            <StatusBadge type="error">{areaConversions.error}</StatusBadge>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                <p className="text-xs font-semibold text-indigo-500">Built-Up Area (Walls Included)</p>
                <p className="text-4xl font-black text-indigo-700 mt-2">{areaConversions.builtup} <span className="text-sm font-bold">sq ft</span></p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <p className="text-xs font-semibold text-emerald-500">Super Built-Up Area (Common Included)</p>
                <p className="text-4xl font-black text-emerald-700 mt-2">{areaConversions.superBuiltup} <span className="text-sm font-bold">sq ft</span></p>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'valuation' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="tv-label" htmlFor="cost-size-sqft">Plot Size (Sq Ft)</label>
              <input id="cost-size-sqft" type="number" value={costArea} onChange={(e) => setCostArea(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="price-sqft">Price Per Sq Ft ($)</label>
              <input id="price-sqft" type="number" value={pricePerSqFt} onChange={(e) => setPricePerSqFt(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="stamp-duty-pct">Stamp Duty Rate (%)</label>
              <input id="stamp-duty-pct" type="number" value={stampDutyRate} onChange={(e) => setStampDutyRate(e.target.value)} className="tv-input" min="0" max="25" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="tv-label" htmlFor="apprec-rate-pct">Annual Appreciation (%)</label>
              <input id="apprec-rate-pct" type="number" value={appreciationRate} onChange={(e) => setAppreciationRate(e.target.value)} className="tv-input" min="0" max="100" />
            </div>
            <div>
              <label className="tv-label" htmlFor="apprec-years">Projection Period (Years)</label>
              <input id="apprec-years" type="number" value={years} onChange={(e) => setYears(e.target.value)} className="tv-input" min="0" max="50" />
            </div>
          </div>

          {valuationResult.error ? (
            <StatusBadge type="error">{valuationResult.error}</StatusBadge>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Plot Base Cost</p>
                <p className="text-xl font-bold text-slate-700 mt-1">${valuationResult.base}</p>
                <p className="text-[10px] text-slate-400 mt-1">Stamp Duty: ${valuationResult.stamp} ({stampDutyRate}%)</p>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                <p className="text-[10px] font-bold text-indigo-400 uppercase">Initial Cost (With Taxes)</p>
                <p className="text-2xl font-black text-indigo-700 mt-1">${valuationResult.total}</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <p className="text-[10px] font-bold text-emerald-400 uppercase">Projected Value ({years} Yr)</p>
                <p className="text-2xl font-black text-emerald-700 mt-1">${valuationResult.future}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {copyText && (
        <div className="flex justify-end">
          <CopyBtn value={copyText} />
        </div>
      )}
    </div>
  );
}
