'use client';

import { useMemo, useState, useEffect } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { getLocalCurrencySymbol, numberLocale } from '@/lib/currency-detection';

type ToolTab = 'stamp-duty' | 'capital-gains';

interface StateTaxRule {
  name: string;
  maleDuty: number;
  femaleDuty: number;
  jointDuty: number;
  regFeePct: number; // registration fee percentage
}

const STATE_TAXES: Record<string, StateTaxRule> = {
  delhi: { name: 'Delhi', maleDuty: 6, femaleDuty: 4, jointDuty: 5, regFeePct: 1 },
  maharashtra: { name: 'Maharashtra', maleDuty: 5, femaleDuty: 5, jointDuty: 5, regFeePct: 1 },
  karnataka: { name: 'Karnataka', maleDuty: 5.6, femaleDuty: 5.6, jointDuty: 5.6, regFeePct: 1 },
  tamilnadu: { name: 'Tamil Nadu', maleDuty: 7, femaleDuty: 7, jointDuty: 7, regFeePct: 4 },
  up: { name: 'Uttar Pradesh', maleDuty: 7, femaleDuty: 6, jointDuty: 6.5, regFeePct: 1 },
  west_bengal: { name: 'West Bengal', maleDuty: 6, femaleDuty: 6, jointDuty: 6, regFeePct: 1 },
  other: { name: 'Other Region (Standard 5%)', maleDuty: 5, femaleDuty: 5, jointDuty: 5, regFeePct: 1 },
};

// Cost Inflation Index (CII) factors mapping for India capital gains indexation (example table)
const CII_TABLE: Record<number, number> = {
  2001: 100, 2002: 105, 2003: 109, 2004: 113, 2005: 117,
  2006: 122, 2007: 129, 2008: 137, 2009: 148, 2010: 167,
  2011: 184, 2012: 200, 2013: 220, 2014: 240, 2015: 254,
  2016: 264, 2017: 272, 2018: 280, 2019: 289, 2020: 301,
  2021: 317, 2022: 331, 2023: 348, 2024: 363, 2025: 375,
  2026: 390,
};

/** Which tab each landing page opens. */
export const REVENUE_TAB_BY_PAGE: Record<string, ToolTab> = {
  'stamp-duty-calculator': 'stamp-duty',
  'property-registration-calculator': 'stamp-duty',
  'circle-rate-calculator': 'stamp-duty',
  'property-transfer-cost-calculator': 'stamp-duty',
  'capital-gains-calculator': 'capital-gains',
  'agricultural-land-tax-calculator': 'capital-gains',
};

export default function GovernmentRevenueTools() {
  const preset = useToolPreset();
  const [activeTab, setActiveTab] = useState<ToolTab>(
    () => REVENUE_TAB_BY_PAGE[readToolQuery(preset).get('tool') ?? ''] ?? 'stamp-duty',
  );
  const [currencySymbol, setCurrencySymbol] = useState('₹');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Stamp Duty inputs
  const [propValue, setPropValue] = useState('5000000'); // 50 Lakhs
  const [selectedState, setSelectedState] = useState('delhi');
  const [buyerGender, setBuyerGender] = useState<'male' | 'female' | 'joint'>('male');

  // Capital Gains inputs
  const [purchasePrice, setPurchasePrice] = useState('2000000');
  const [salePrice, setSalePrice] = useState('4500000');
  const [purchaseYear, setPurchaseYear] = useState('2015');
  const [saleYear, setSaleYear] = useState('2024');

  // 1. Stamp Duty calculation
  const stampResult = useMemo(() => {
    const val = parseFloat(propValue);
    if (isNaN(val) || val <= 0) {
      return { error: 'Please enter a valid positive property value.' };
    }

    const stateRule = STATE_TAXES[selectedState] || STATE_TAXES.other;
    let dutyPct = stateRule.maleDuty;
    if (buyerGender === 'female') dutyPct = stateRule.femaleDuty;
    if (buyerGender === 'joint') dutyPct = stateRule.jointDuty;

    const stampDuty = val * (dutyPct / 100);
    const registration = val * (stateRule.regFeePct / 100);
    const total = stampDuty + registration;

    return {
      error: '',
      stamp: stampDuty.toLocaleString(numberLocale(currencySymbol)),
      reg: registration.toLocaleString(numberLocale(currencySymbol)),
      total: total.toLocaleString(numberLocale(currencySymbol)),
      dutyPct,
      regPct: stateRule.regFeePct,
    };
  }, [propValue, selectedState, buyerGender]);

  // 2. Capital Gains calculation
  const gainsResult = useMemo(() => {
    const buy = parseFloat(purchasePrice);
    const sell = parseFloat(salePrice);
    const buyYr = parseInt(purchaseYear, 10);
    const sellYr = parseInt(saleYear, 10);

    if (isNaN(buy) || isNaN(sell) || isNaN(buyYr) || isNaN(sellYr) || buy <= 0 || sell <= 0) {
      return { error: 'Please enter valid positive prices.' };
    }

    if (buyYr > sellYr) {
      return { error: 'Sale year must be after purchase year.' };
    }

    const rawProfit = sell - buy;
    if (rawProfit <= 0) {
      return { error: '', isLoss: true, profit: '0', tax: '0', indexedCost: '0' };
    }

    // Cost Inflation Index logic
    const ciiBuy = CII_TABLE[buyYr] || 100;
    const ciiSell = CII_TABLE[sellYr] || 363; // Default latest index
    
    // Indexed Cost of Acquisition = Purchase Price * (CII of Sale Yr / CII of Purchase Yr)
    const indexedCost = buy * (ciiSell / ciiBuy);
    const indexedProfit = sell - indexedCost;

    let tax = 0;
    const isLTCG = sellYr - buyYr >= 2; // Real estate: 2+ years is Long Term Capital Gain
    
    if (isLTCG) {
      // LTCG is generally taxed at 20% with indexation (in India)
      tax = Math.max(0, indexedProfit) * 0.20;
    } else {
      // STCG is added to income brackets (approximate flat 30% for high value)
      tax = rawProfit * 0.30;
    }

    return {
      error: '',
      isLoss: indexedProfit <= 0,
      profit: rawProfit.toLocaleString(numberLocale(currencySymbol)),
      indexedProfit: indexedProfit > 0 ? indexedProfit.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 }) : '0',
      indexedCost: indexedCost.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 }),
      tax: tax.toLocaleString(numberLocale(currencySymbol), { maximumFractionDigits: 0 }),
      isLTCG,
    };
  }, [purchasePrice, salePrice, purchaseYear, saleYear]);

  const copyText = useMemo(() => {
    if (activeTab === 'stamp-duty') {
      if (stampResult.error) return '';
      return `Stamp Duty Report:\n- Property Value: ${currencySymbol}${parseFloat(propValue).toLocaleString(numberLocale(currencySymbol))}\n- State: ${STATE_TAXES[selectedState]?.name}\n- Buyer: ${buyerGender.toUpperCase()}\n- Total Fees: ${currencySymbol}${stampResult.total} (Stamp: ${currencySymbol}${stampResult.stamp}, Reg: ${currencySymbol}${stampResult.reg})`;
    } else {
      if (gainsResult.error) return '';
      return `Capital Gains Tax Estimate:\n- Purchase: ${currencySymbol}${parseFloat(purchasePrice).toLocaleString(numberLocale(currencySymbol))} (${purchaseYear})\n- Sale: ${currencySymbol}${parseFloat(salePrice).toLocaleString(numberLocale(currencySymbol))} (${saleYear})\n- Profit: ${currencySymbol}${gainsResult.profit}\n- Indexed Gain: ${currencySymbol}${gainsResult.indexedProfit}\n- Estimated Tax: ${currencySymbol}${gainsResult.tax}`;
    }
  }, [activeTab, stampResult, gainsResult, propValue, selectedState, buyerGender, purchasePrice, salePrice, purchaseYear, saleYear, currencySymbol]);

  return (
    <div className="space-y-4">
      {/* Tab toggle */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
        {(['stamp-duty', 'capital-gains'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 text-xs font-semibold text-center transition-all ${
              activeTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab === 'stamp-duty' && 'Stamp Duty & Reg'}
            {tab === 'capital-gains' && 'Capital Gains Tax'}
          </button>
        ))}
      </div>

      {activeTab === 'stamp-duty' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="tv-label" htmlFor="prop-val-input">Property Value</label>
              <input id="prop-val-input" type="number" value={propValue} onChange={(e) => setPropValue(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="stamp-state-select">State / Region</label>
              <select id="stamp-state-select" value={selectedState} onChange={(e) => setSelectedState(e.target.value)} className="tv-input">
                {Object.entries(STATE_TAXES).map(([code, rule]) => (
                  <option key={code} value={code}>{rule.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="tv-label" htmlFor="buyer-gender-select">Ownership Category</label>
              <select id="buyer-gender-select" value={buyerGender} onChange={(e) => setBuyerGender(e.target.value as any)} className="tv-input">
                <option value="male">Male (Individual)</option>
                <option value="female">Female (Individual - Discounted)</option>
                <option value="joint">Joint (Male + Female)</option>
              </select>
            </div>
          </div>

          {stampResult.error ? (
            <StatusBadge type="error">{stampResult.error}</StatusBadge>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-xl font-bold text-slate-700 dark:text-slate-300">{currencySymbol}{stampResult.stamp}</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Stamp Duty ({stampResult.dutyPct}%)</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-xl font-bold text-slate-700 dark:text-slate-300">{currencySymbol}{stampResult.reg}</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Registration ({stampResult.regPct}%)</p>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-center dark:border-indigo-900 dark:bg-indigo-950/40">
                <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">{currencySymbol}{stampResult.total}</p>
                <p className="text-[10px] font-bold text-indigo-400 mt-1">Total Stamp & Registration</p>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'capital-gains' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="tv-label" htmlFor="buy-price">Purchase Price</label>
              <input id="buy-price" type="number" value={purchasePrice} onChange={(e) => setPurchasePrice(e.target.value)} className="tv-input text-xs" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="buy-year">Purchase Year</label>
              <select id="buy-year" value={purchaseYear} onChange={(e) => setPurchaseYear(e.target.value)} className="tv-input text-xs">
                {Object.keys(CII_TABLE).map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="tv-label" htmlFor="sell-price">Sale Price</label>
              <input id="sell-price" type="number" value={salePrice} onChange={(e) => setSalePrice(e.target.value)} className="tv-input text-xs" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="sell-year">Sale Year</label>
              <select id="sell-year" value={saleYear} onChange={(e) => setSaleYear(e.target.value)} className="tv-input text-xs">
                {Object.keys(CII_TABLE).map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </div>
          </div>

          {gainsResult.error ? (
            <StatusBadge type="error">{gainsResult.error}</StatusBadge>
          ) : gainsResult.isLoss ? (
            <StatusBadge type="info">The indexed acquisition cost exceeds the sale price, resulting in a capital loss. No tax is due.</StatusBadge>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Indexed Acquisition Cost</p>
                <p className="text-lg font-bold text-slate-700 mt-1 dark:text-slate-300">{currencySymbol}{gainsResult.indexedCost}</p>
                <p className="text-[9px] text-slate-400 mt-0.5">Adjusted for inflation using CII indices.</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Indexed Capital Gain</p>
                <p className="text-lg font-bold text-slate-700 mt-1 dark:text-slate-300">{currencySymbol}{gainsResult.indexedProfit}</p>
                <p className="text-[9px] text-slate-400 mt-0.5">Raw Profit: {currencySymbol}{gainsResult.profit}</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 dark:bg-emerald-950/40 dark:border-emerald-900">
                <p className="text-[10px] font-bold text-emerald-400 uppercase">Estimated Gain Tax</p>
                <p className="text-2xl font-bold text-emerald-700 mt-1 dark:text-emerald-300">{currencySymbol}{gainsResult.tax}</p>
                <p className="text-[9px] text-emerald-500 mt-0.5">
                  {gainsResult.isLTCG ? 'LTCG Tax @ 20% indexed.' : 'STCG Tax @ 30% short-term flat.'}
                </p>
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
