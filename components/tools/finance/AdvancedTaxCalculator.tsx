/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { ChevronDown } from 'lucide-react';

type TaxTab = 'estimator' | 'advance-tax' | 'deductions-planner';
type FiscalYear = '2025-26' | '2024-25' | '2023-24';

const fmtIN = (n: number) => `₹ ${Math.round(n).toLocaleString('en-IN')}`;
const fmtK = (n: number) => {
  if (n >= 10000000) return `₹ ${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (n >= 100000) return `₹ ${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return fmtIN(n);
};

interface SlabRow { slab: string; rate: number; taxAmt: number }
interface TaxResult {
  tax: number; rebate: number; slabs: SlabRow[]
}

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function AdvancedTaxCalculator({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<TaxTab>('estimator');
  const [fiscalYear, setFiscalYear] = useState<FiscalYear>('2025-26');

  // Core Income States
  const [grossIncome, setGrossIncome] = useState<number>(1500000);
  const [isSalaried, setIsSalaried] = useState<boolean>(true);
  const [otherIncome, setOtherIncome] = useState<number>(0);
  const [interestIncome, setInterestIncome] = useState<number>(10000);
  const [rentalIncome, setRentalIncome] = useState<number>(0);
  const [stcgIncome, setStcgIncome] = useState<number>(0); // Short term cap gains
  const [ltcgIncome, setLtcgIncome] = useState<number>(0); // Long term cap gains (above 1.25L exempt)

  // Deductions (Old Regime)
  const [ded80C, setDed80C] = useState<number>(150000);
  const [ded80D, setDed80D] = useState<number>(25000);
  const [dedNps, setDedNps] = useState<number>(50000);
  const [homeLoanInterest, setHomeLoanInterest] = useState<number>(0);
  const [ded80E, setDed80E] = useState<number>(0);
  const [ded80G, setDed80G] = useState<number>(0);
  const [ded80TTA, setDed80TTA] = useState<number>(0); // Savings interest (max 10k)
  const [hraExemption, setHraExemption] = useState<number>(0);
  const [ltaExemption, setLtaExemption] = useState<number>(0);

  // Advance Tax States
  const [tdsPaid, setTdsPaid] = useState<number>(80000);
  const [advanceTaxPaid, setAdvanceTaxPaid] = useState<number>(0);

  // URL param hooks
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qMonthly = query.get('monthly');
    const qTool = query.get('tool');
    if (qMonthly) {
      const monthlyVal = parseInt(qMonthly, 10);
      if (!isNaN(monthlyVal) && monthlyVal > 0) { setGrossIncome(monthlyVal * 12); setActiveTab('estimator'); }
    } else if (qTool) {
      if (qTool === 'advance-tax-calculator') setActiveTab('advance-tax');
      else if (qTool === 'tax-deductions-planner') setActiveTab('deductions-planner');
    }
  }, []);

  const taxResults = useMemo(() => {
    // FY 2025-26 new slab: 0-4L: nil, 4-8L: 5%, 8-12L: 10%, 12-16L: 15%, 16-20L: 20%, 20-24L: 25%, 24L+: 30%
    // Budget 2025: rebate u/s 87A up to ₹12L taxable income (net tax = 0)
    // FY 2024-25 new slab: 0-3L: nil, 3-7L: 5%, 7-10L: 10%, 10-12L: 15%, 12-15L: 20%, 15L+: 30%
    // Rebate u/s 87A: up to 7L taxable income

    const totalGross = grossIncome + otherIncome + interestIncome + rentalIncome * 0.70; // 30% std ded on rental

    const stdNew = isSalaried ? (fiscalYear === '2025-26' ? 75000 : fiscalYear === '2024-25' ? 75000 : 50000) : 0;
    const stdOld = isSalaried ? 50000 : 0;

    const capped80C = Math.min(Math.max(0, ded80C), 150000);
    const capped80D = Math.min(Math.max(0, ded80D), 100000);
    const cappedNps = Math.min(Math.max(0, dedNps), 50000);
    const cappedHomeLoan = Math.min(Math.max(0, homeLoanInterest), 200000);
    const clean80E = Math.max(0, ded80E);
    const clean80G = Math.max(0, ded80G);
    const capped80TTA = Math.min(Math.max(0, ded80TTA), 10000);
    const cappedHra = Math.max(0, hraExemption);
    const cappedLta = Math.max(0, ltaExemption);

    const totalDeductionsOld = stdOld + capped80C + capped80D + cappedNps + cappedHomeLoan + clean80E + clean80G + capped80TTA + cappedHra + cappedLta;
    const totalDeductionsNew = stdNew;

    const taxableNew = Math.max(0, totalGross - totalDeductionsNew);
    const taxableOld = Math.max(0, totalGross - totalDeductionsOld);

    const computeBaseTax = (taxable: number, regime: 'new' | 'old'): TaxResult => {
      let tax = 0;
      const slabs: SlabRow[] = [];

      if (regime === 'new') {
        if (fiscalYear === '2025-26') {
          // Budget 2025 revised slabs
          const bands = [
            { from: 0, to: 400000, rate: 0, label: 'Up to ₹4L' },
            { from: 400000, to: 800000, rate: 0.05, label: '₹4L – ₹8L' },
            { from: 800000, to: 1200000, rate: 0.10, label: '₹8L – ₹12L' },
            { from: 1200000, to: 1600000, rate: 0.15, label: '₹12L – ₹16L' },
            { from: 1600000, to: 2000000, rate: 0.20, label: '₹16L – ₹20L' },
            { from: 2000000, to: 2400000, rate: 0.25, label: '₹20L – ₹24L' },
            { from: 2400000, to: Infinity, rate: 0.30, label: 'Above ₹24L' },
          ];
          let remaining = taxable;
          for (const band of bands) {
            const size = band.to === Infinity ? remaining : Math.min(band.to - band.from, Math.max(0, remaining));
            const taxAmt = size * band.rate;
            slabs.push({ slab: band.label, rate: band.rate * 100, taxAmt });
            tax += taxAmt;
            remaining = Math.max(0, remaining - size);
            if (remaining <= 0) break;
          }
          // Rebate: taxable ≤ 12L → net tax = 0 (max rebate = ₹60,000)
          const rebate = taxable <= 1200000 ? tax : 0;
          return { tax, rebate, slabs };
        } else if (fiscalYear === '2024-25') {
          const bands = [
            { from: 0, to: 300000, rate: 0, label: 'Up to ₹3L' },
            { from: 300000, to: 700000, rate: 0.05, label: '₹3L – ₹7L' },
            { from: 700000, to: 1000000, rate: 0.10, label: '₹7L – ₹10L' },
            { from: 1000000, to: 1200000, rate: 0.15, label: '₹10L – ₹12L' },
            { from: 1200000, to: 1500000, rate: 0.20, label: '₹12L – ₹15L' },
            { from: 1500000, to: Infinity, rate: 0.30, label: 'Above ₹15L' },
          ];
          let remaining = taxable;
          for (const band of bands) {
            const size = band.to === Infinity ? remaining : Math.min(band.to - band.from, Math.max(0, remaining));
            const taxAmt = size * band.rate;
            slabs.push({ slab: band.label, rate: band.rate * 100, taxAmt });
            tax += taxAmt;
            remaining = Math.max(0, remaining - size);
            if (remaining <= 0) break;
          }
          const rebate = taxable <= 700000 ? tax : 0;
          return { tax, rebate, slabs };
        } else {
          // 2023-24
          const bands = [
            { from: 0, to: 300000, rate: 0, label: 'Up to ₹3L' },
            { from: 300000, to: 600000, rate: 0.05, label: '₹3L – ₹6L' },
            { from: 600000, to: 900000, rate: 0.10, label: '₹6L – ₹9L' },
            { from: 900000, to: 1200000, rate: 0.15, label: '₹9L – ₹12L' },
            { from: 1200000, to: 1500000, rate: 0.20, label: '₹12L – ₹15L' },
            { from: 1500000, to: Infinity, rate: 0.30, label: 'Above ₹15L' },
          ];
          let remaining = taxable;
          for (const band of bands) {
            const size = band.to === Infinity ? remaining : Math.min(band.to - band.from, Math.max(0, remaining));
            const taxAmt = size * band.rate;
            slabs.push({ slab: band.label, rate: band.rate * 100, taxAmt });
            tax += taxAmt;
            remaining = Math.max(0, remaining - size);
            if (remaining <= 0) break;
          }
          const rebate = taxable <= 700000 ? tax : 0;
          return { tax, rebate, slabs };
        }
      } else {
        // Old Regime
        const bands = [
          { from: 0, to: 250000, rate: 0, label: 'Up to ₹2.5L' },
          { from: 250000, to: 500000, rate: 0.05, label: '₹2.5L – ₹5L' },
          { from: 500000, to: 1000000, rate: 0.20, label: '₹5L – ₹10L' },
          { from: 1000000, to: Infinity, rate: 0.30, label: 'Above ₹10L' },
        ];
        let remaining = taxable;
        for (const band of bands) {
          const size = band.to === Infinity ? remaining : Math.min(band.to - band.from, Math.max(0, remaining));
          const taxAmt = size * band.rate;
          slabs.push({ slab: band.label, rate: band.rate * 100, taxAmt });
          tax += taxAmt;
          remaining = Math.max(0, remaining - size);
          if (remaining <= 0) break;
        }
        const rebate = taxable <= 500000 ? tax : 0;
        return { tax, rebate, slabs };
      }
    };

    const resNew = computeBaseTax(taxableNew, 'new');
    const resOld = computeBaseTax(taxableOld, 'old');

    // STCG taxed at 20% (Section 111A – equity STCG), LTCG at 12.5% above ₹1.25L (Section 112A)
    const stcgTax = stcgIncome * 0.20;
    const ltcgExempt = 125000;
    const ltcgTaxable = Math.max(0, ltcgIncome - ltcgExempt);
    const ltcgTax = ltcgTaxable * 0.125;
    const capitalGainsTax = Math.round(stcgTax + ltcgTax);

    const getSurcharge = (taxable: number, baseTax: number, regime: 'new' | 'old'): number => {
      if (baseTax <= 0) return 0;
      if (regime === 'new') {
        if (taxable > 20000000) return baseTax * 0.25;
        if (taxable > 10000000) return baseTax * 0.15;
        if (taxable > 5000000) return baseTax * 0.10;
      } else {
        if (taxable > 50000000) return baseTax * 0.37;
        if (taxable > 20000000) return baseTax * 0.25;
        if (taxable > 10000000) return baseTax * 0.15;
        if (taxable > 5000000) return baseTax * 0.10;
      }
      return 0;
    };

    const netBaseTaxNew = Math.max(0, resNew.tax - resNew.rebate);
    const netBaseTaxOld = Math.max(0, resOld.tax - resOld.rebate);

    const surchargeNew = getSurcharge(taxableNew, netBaseTaxNew, 'new');
    const surchargeOld = getSurcharge(taxableOld, netBaseTaxOld, 'old');

    const withSurchargeNew = netBaseTaxNew + surchargeNew;
    const withSurchargeOld = netBaseTaxOld + surchargeOld;

    const cessNew = withSurchargeNew * 0.04;
    const cessOld = withSurchargeOld * 0.04;

    const incomeTaxNew = Math.round(withSurchargeNew + cessNew);
    const incomeTaxOld = Math.round(withSurchargeOld + cessOld);

    const finalTaxNew = incomeTaxNew + capitalGainsTax;
    const finalTaxOld = incomeTaxOld + capitalGainsTax;

    const netLiabilityNew = Math.max(0, finalTaxNew - tdsPaid);
    const isAdvanceTaxApplicable = netLiabilityNew >= 10000;

    const installments = [
      { date: '15th June', pct: 0.15, amt: Math.round(netLiabilityNew * 0.15) },
      { date: '15th September', pct: 0.45, amt: Math.round(netLiabilityNew * 0.45) },
      { date: '15th December', pct: 0.75, amt: Math.round(netLiabilityNew * 0.75) },
      { date: '15th March', pct: 1.00, amt: Math.round(netLiabilityNew * 1.00) },
    ];

    const saTaxOwed = Math.max(0, finalTaxNew - tdsPaid - advanceTaxPaid);
    const refundOwed = Math.max(0, tdsPaid + advanceTaxPaid - finalTaxNew);

    const effectiveRateNew = totalGross > 0 ? (finalTaxNew / totalGross) * 100 : 0;
    const effectiveRateOld = totalGross > 0 ? (finalTaxOld / totalGross) * 100 : 0;

    return {
      taxableNew, taxableOld, totalGross,
      baseTaxNew: resNew.tax, baseTaxOld: resOld.tax,
      rebateNew: resNew.rebate, rebateOld: resOld.rebate,
      surchargeNew, surchargeOld,
      cessNew, cessOld,
      incomeTaxNew, incomeTaxOld,
      capitalGainsTax, stcgTax: Math.round(stcgTax), ltcgTax: Math.round(ltcgTax),
      finalTaxNew, finalTaxOld,
      slabsNew: resNew.slabs, slabsOld: resOld.slabs,
      netLiabilityNew, isAdvanceTaxApplicable, installments,
      saTaxOwed, refundOwed,
      deductionsSumOld: totalDeductionsOld - stdOld,
      totalDeductionsOld, totalDeductionsNew,
      effectiveRateNew, effectiveRateOld,
    };
  }, [grossIncome, otherIncome, interestIncome, rentalIncome, stcgIncome, ltcgIncome, isSalaried, fiscalYear, ded80C, ded80D, dedNps, homeLoanInterest, ded80E, ded80G, ded80TTA, hraExemption, ltaExemption, tdsPaid, advanceTaxPaid]);

  const copyResultsText = useMemo(() => {
    return `Income Tax Estimate (FY ${fiscalYear})\n` +
      `Total Gross Income: ${fmtIN(taxResults.totalGross)}\n` +
      `Taxable Income (New Regime): ${fmtIN(taxResults.taxableNew)}\n` +
      `Taxable Income (Old Regime): ${fmtIN(taxResults.taxableOld)}\n` +
      `Final Tax (New Regime): ${fmtIN(taxResults.finalTaxNew)} (Effective: ${taxResults.effectiveRateNew.toFixed(1)}%)\n` +
      `Final Tax (Old Regime): ${fmtIN(taxResults.finalTaxOld)} (Effective: ${taxResults.effectiveRateOld.toFixed(1)}%)\n` +
      `Regime to Prefer: ${taxResults.finalTaxNew <= taxResults.finalTaxOld ? 'New Regime' : 'Old Regime'} saves ${fmtIN(Math.abs(taxResults.finalTaxNew - taxResults.finalTaxOld))}`;
  }, [fiscalYear, taxResults]);

  const deductionRows = [
    { label: 'Standard Deduction (Salaried)', newVal: taxResults.totalDeductionsNew, oldVal: isSalaried ? 50000 : 0, note: 'Auto-applied' },
    { label: 'Section 80C (PPF, ELSS, EPF)', newVal: 0, oldVal: Math.min(ded80C, 150000), note: 'Max ₹1.5L' },
    { label: 'Section 80D (Health Premium)', newVal: 0, oldVal: Math.min(ded80D, 100000), note: 'Max ₹1L' },
    { label: 'Section 80CCD(1B) (NPS)', newVal: 0, oldVal: Math.min(dedNps, 50000), note: 'Max ₹50k' },
    { label: 'Section 24(b) (Home Loan Interest)', newVal: 0, oldVal: Math.min(homeLoanInterest, 200000), note: 'Max ₹2L' },
    { label: 'HRA Exemption', newVal: 0, oldVal: hraExemption, note: 'Actual exempt portion' },
    { label: 'LTA Exemption', newVal: 0, oldVal: ltaExemption, note: 'Actual exempt portion' },
    { label: 'Section 80TTA (Savings Interest)', newVal: 0, oldVal: Math.min(ded80TTA, 10000), note: 'Max ₹10k' },
    { label: 'Section 80E (Education Loan)', newVal: 0, oldVal: ded80E, note: 'Actual interest paid' },
    { label: 'Section 80G (Donations)', newVal: 0, oldVal: ded80G, note: '50% / 100% deductible' },
  ];

  return (
    <div className="space-y-5">
      {/* Settings Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Income Tax Calculator & Regime Planner</h3>
          <p className="text-xs text-slate-500">Compare New vs Old Regime · FY 2023-24, 2024-25, 2025-26</p>
        </div>
        <div className="flex rounded-lg bg-slate-100 p-1">
          {(['2025-26', '2024-25', '2023-24'] as FiscalYear[]).map(fy => (
            <button key={fy} onClick={() => setFiscalYear(fy)}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${fiscalYear === fy ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}`}>
              FY {fy}
            </button>
          ))}
        </div>
      </div>

      {fiscalYear === '2025-26' && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800 font-semibold">
          🎉 <strong>Budget 2025 Update:</strong> Under the New Regime, income up to ₹12 Lakhs is <strong>effectively tax-free</strong> (Sec 87A rebate). New slab structure applies (0–4L: 0%, 4–8L: 5%, 8–12L: 10%, 12–16L: 15%, 16–20L: 20%, 20–24L: 25%, 24L+: 30%).
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1">
        {[
          { key: 'estimator', label: '⚖️ Regime Estimator' },
          { key: 'deductions-planner', label: '📝 Deductions Planner' },
          { key: 'advance-tax', label: '🏦 Advance Tax & SA' },
        ].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key as TaxTab)}
            className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${activeTab === t.key ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── ESTIMATOR TAB ── */}
      {activeTab === 'estimator' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Income Sources</h4>

            {/* Salary */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>Annual {isSalaried ? 'Salary' : 'Business'} Income</span>
                <span className="text-indigo-600">{fmtK(grossIncome)}</span>
              </div>
              <input type="range" min="100000" max="10000000" step="50000" value={grossIncome} onChange={e => setGrossIncome(Number(e.target.value))} className="w-full accent-indigo-600" />
              <input type="number" value={grossIncome === 0 ? '' : grossIncome} onChange={e => setGrossIncome(Number(e.target.value))} className="tv-input mt-2" placeholder="e.g. 1500000 (15 Lakhs)" />
            </div>

            <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
              <label className="text-xs font-semibold text-slate-700" htmlFor="salaried-toggle">Salaried Employee?</label>
              <input id="salaried-toggle" type="checkbox" checked={isSalaried} onChange={e => setIsSalaried(e.target.checked)} className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="other-income">Other Income (₹)</label>
                <input id="other-income" type="number" value={otherIncome === 0 ? '' : otherIncome} onChange={e => setOtherIncome(Number(e.target.value))} className="tv-input mt-1" placeholder="Business, freelance" />
              </div>
              <div>
                <label className="tv-label" htmlFor="interest-income">Interest Income (₹)</label>
                <input id="interest-income" type="number" value={interestIncome === 0 ? '' : interestIncome} onChange={e => setInterestIncome(Number(e.target.value))} className="tv-input mt-1" placeholder="FD, savings bank" />
              </div>
              <div>
                <label className="tv-label" htmlFor="rental-income">Gross Rental Income (₹)</label>
                <input id="rental-income" type="number" value={rentalIncome === 0 ? '' : rentalIncome} onChange={e => setRentalIncome(Number(e.target.value))} className="tv-input mt-1" placeholder="Annual rent received" />
                <p className="text-[10px] text-slate-400 mt-0.5">30% standard deduction applied</p>
              </div>
              <div>
                <label className="tv-label" htmlFor="stcg-income">STCG (Equity, ₹)</label>
                <input id="stcg-income" type="number" value={stcgIncome === 0 ? '' : stcgIncome} onChange={e => setStcgIncome(Number(e.target.value))} className="tv-input mt-1" placeholder="Short-term gains" />
                <p className="text-[10px] text-slate-400 mt-0.5">Taxed at flat 20%</p>
              </div>
              <div className="sm:col-span-2">
                <label className="tv-label" htmlFor="ltcg-income">LTCG — Equity/MF (₹)</label>
                <input id="ltcg-income" type="number" value={ltcgIncome === 0 ? '' : ltcgIncome} onChange={e => setLtcgIncome(Number(e.target.value))} className="tv-input mt-1" placeholder="Long-term gains (₹1.25L exempt)" />
                <p className="text-[10px] text-slate-400 mt-0.5">First ₹1.25L exempt; balance at 12.5%</p>
              </div>
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-5">
            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 shadow-sm">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">New Regime Net Tax</span>
                <div className="mt-1">
                  <span className="text-3xl font-black text-indigo-700">{fmtIN(taxResults.finalTaxNew)}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[10px] text-slate-500 border-t border-indigo-100/50 pt-3">
                  <div><span className="block">Taxable Income</span><span className="font-bold text-slate-700">{fmtK(taxResults.taxableNew)}</span></div>
                  <div><span className="block">Effective Rate</span><span className="font-bold text-indigo-700">{taxResults.effectiveRateNew.toFixed(1)}%</span></div>
                  <div><span className="block">Cess (4%)</span><span className="font-bold text-slate-700">{fmtIN(taxResults.cessNew)}</span></div>
                  {taxResults.rebateNew > 0 && <div><span className="block text-emerald-600">87A Rebate</span><span className="font-bold text-emerald-600">−{fmtIN(taxResults.rebateNew)}</span></div>}
                  {taxResults.capitalGainsTax > 0 && <div className="col-span-2"><span className="block">Capital Gains Tax</span><span className="font-bold text-orange-600">{fmtIN(taxResults.capitalGainsTax)}</span></div>}
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-fuchsia-50 p-5 shadow-sm">
                <span className="text-[10px] font-black text-violet-500 uppercase tracking-widest">Old Regime Net Tax</span>
                <div className="mt-1">
                  <span className="text-3xl font-black text-violet-700">{fmtIN(taxResults.finalTaxOld)}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[10px] text-slate-500 border-t border-violet-100/50 pt-3">
                  <div><span className="block">Taxable Income</span><span className="font-bold text-slate-700">{fmtK(taxResults.taxableOld)}</span></div>
                  <div><span className="block">Effective Rate</span><span className="font-bold text-violet-700">{taxResults.effectiveRateOld.toFixed(1)}%</span></div>
                  <div><span className="block">Cess (4%)</span><span className="font-bold text-slate-700">{fmtIN(taxResults.cessOld)}</span></div>
                  <div><span className="block">Total Deductions</span><span className="font-bold text-emerald-600">{fmtK(taxResults.totalDeductionsOld)}</span></div>
                </div>
              </div>
            </div>

            {/* Recommendation */}
            <div className={`rounded-2xl border p-5 flex items-center justify-between ${taxResults.finalTaxNew <= taxResults.finalTaxOld ? 'border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50' : 'border-violet-100 bg-gradient-to-br from-violet-50 to-fuchsia-50'}`}>
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-800">
                  {taxResults.finalTaxNew < taxResults.finalTaxOld
                    ? `✅ New Regime saves ${fmtIN(taxResults.finalTaxOld - taxResults.finalTaxNew)} annually!`
                    : taxResults.finalTaxOld < taxResults.finalTaxNew
                      ? `✅ Old Regime saves ${fmtIN(taxResults.finalTaxNew - taxResults.finalTaxOld)} annually!`
                      : '⚖️ Both regimes result in equal tax.'}
                </div>
                <p className="text-xs text-slate-500">Review deduction eligibility in the Deductions Planner tab for a refined estimate.</p>
              </div>
              <CopyBtn value={copyResultsText} />
            </div>

            {/* Slab breakdown */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h5 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-2">New Regime Slab Breakdown</h5>
                <div className="space-y-1.5 font-mono text-[10px] text-slate-500">
                  {taxResults.slabsNew.map((s, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{s.slab} ({s.rate}%)</span>
                      <span className={`font-semibold ${s.taxAmt > 0 ? 'text-slate-700' : 'text-slate-400'}`}>{fmtIN(s.taxAmt)}</span>
                    </div>
                  ))}
                  {taxResults.rebateNew > 0 && <div className="flex justify-between text-emerald-600"><span>87A Rebate</span><span>−{fmtIN(taxResults.rebateNew)}</span></div>}
                  {taxResults.capitalGainsTax > 0 && (
                    <>
                      <div className="flex justify-between text-orange-600"><span>STCG (20%)</span><span>{fmtIN(taxResults.stcgTax)}</span></div>
                      <div className="flex justify-between text-orange-600"><span>LTCG (12.5%)</span><span>{fmtIN(taxResults.ltcgTax)}</span></div>
                    </>
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h5 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-2">Old Regime Slab Breakdown</h5>
                <div className="space-y-1.5 font-mono text-[10px] text-slate-500">
                  {taxResults.slabsOld.map((s, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{s.slab} ({s.rate}%)</span>
                      <span className={`font-semibold ${s.taxAmt > 0 ? 'text-slate-700' : 'text-slate-400'}`}>{fmtIN(s.taxAmt)}</span>
                    </div>
                  ))}
                  {taxResults.rebateOld > 0 && <div className="flex justify-between text-emerald-600"><span>87A Rebate</span><span>−{fmtIN(taxResults.rebateOld)}</span></div>}
                  {taxResults.capitalGainsTax > 0 && (
                    <>
                      <div className="flex justify-between text-orange-600"><span>STCG (20%)</span><span>{fmtIN(taxResults.stcgTax)}</span></div>
                      <div className="flex justify-between text-orange-600"><span>LTCG (12.5%)</span><span>{fmtIN(taxResults.ltcgTax)}</span></div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── DEDUCTIONS PLANNER TAB ── */}
      {activeTab === 'deductions-planner' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Deduction Portfolio (Old Regime)</h4>

            {[
              { label: 'Section 80C — PPF, ELSS, EPF, LIC', value: ded80C, onChange: setDed80C, max: 150000, note: 'Max ₹1.5L' },
              { label: 'Section 80D — Health Insurance Premiums', value: ded80D, onChange: setDed80D, max: 100000, note: 'Max ₹1L (self + parents)' },
              { label: 'Section 80CCD(1B) — NPS Contribution', value: dedNps, onChange: setDedNps, max: 50000, note: 'Max ₹50k' },
              { label: 'Section 24(b) — Home Loan Interest', value: homeLoanInterest, onChange: setHomeLoanInterest, max: 200000, note: 'Max ₹2L (self-occupied)' },
              { label: 'HRA Exemption', value: hraExemption, onChange: setHraExemption, max: 300000, note: 'Actual exempt portion' },
              { label: 'LTA Exemption', value: ltaExemption, onChange: setLtaExemption, max: 100000, note: 'Actual exempt portion' },
              { label: 'Section 80TTA — Savings Account Interest', value: ded80TTA, onChange: setDed80TTA, max: 10000, note: 'Max ₹10k' },
              { label: 'Section 80E — Education Loan Interest', value: ded80E, onChange: setDed80E, max: 500000, note: 'No upper limit (actual interest)' },
              { label: 'Section 80G — Donations', value: ded80G, onChange: setDed80G, max: 200000, note: '50% or 100% deductible' },
            ].map(({ label, value, onChange, max, note }) => (
              <div key={label}>
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span className="leading-tight">{label}</span>
                  <span className="text-indigo-600 whitespace-nowrap ml-2">{fmtIN(Math.min(value, max))}</span>
                </div>
                <input type="range" min="0" max={max} step={max >= 100000 ? 5000 : 1000} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full accent-indigo-600" />
                <input type="number" value={value === 0 ? '' : value} onChange={e => onChange(Number(e.target.value))} className="tv-input mt-1" placeholder={`Enter amount (${note})`} />
                <p className="text-[10px] text-slate-400 mt-0.5">{note}</p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h4 className="text-sm font-bold text-slate-800">Deductions Summary</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                      <th className="pb-2 text-left">Deduction</th>
                      <th className="pb-2 text-right">New Regime</th>
                      <th className="pb-2 text-right">Old Regime</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-[11px] text-slate-600">
                    {deductionRows.filter(r => r.oldVal > 0 || r.newVal > 0).map((row, i) => (
                      <tr key={i}>
                        <td className="py-2 font-sans">{row.label}</td>
                        <td className="py-2 text-right text-slate-400">{row.newVal > 0 ? fmtIN(row.newVal) : '—'}</td>
                        <td className="py-2 text-right font-bold text-emerald-600">{row.oldVal > 0 ? fmtIN(row.oldVal) : '—'}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-bold">
                      <td className="py-2.5 font-sans text-slate-800">Total Deductions</td>
                      <td className="py-2.5 text-right text-indigo-700">{fmtIN(taxResults.totalDeductionsNew)}</td>
                      <td className="py-2.5 text-right text-emerald-700">{fmtIN(taxResults.totalDeductionsOld)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h4 className="text-sm font-bold text-slate-800">Tax After Deductions</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center rounded-xl bg-indigo-50 border border-indigo-100 p-4">
                  <div className="text-[10px] font-bold text-indigo-500 uppercase">New Regime</div>
                  <div className="text-2xl font-black text-indigo-700 mt-1">{fmtK(taxResults.finalTaxNew)}</div>
                  <div className="text-[10px] text-slate-500 mt-1">{taxResults.effectiveRateNew.toFixed(1)}% effective</div>
                </div>
                <div className="text-center rounded-xl bg-violet-50 border border-violet-100 p-4">
                  <div className="text-[10px] font-bold text-violet-500 uppercase">Old Regime</div>
                  <div className="text-2xl font-black text-violet-700 mt-1">{fmtK(taxResults.finalTaxOld)}</div>
                  <div className="text-[10px] text-slate-500 mt-1">{taxResults.effectiveRateOld.toFixed(1)}% effective</div>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 text-[11px] text-slate-600 leading-relaxed">
                💡 <strong>Regime Insight:</strong> The Old Regime is beneficial when total deductions exceed the New Regime standard deduction gap. For most salaried employees with significant 80C investments and home loan interest, the crossover point typically falls around ₹4–5L in total deductions.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ADVANCE TAX TAB ── */}
      {activeTab === 'advance-tax' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">TDS & Taxes Paid</h4>
            <div>
              <label className="tv-label" htmlFor="tds-paid">TDS Deducted (by Employer / Banks / Clients)</label>
              <input id="tds-paid" type="number" value={tdsPaid === 0 ? '' : tdsPaid} onChange={e => setTdsPaid(Number(e.target.value))} className="tv-input mt-1" placeholder="Total TDS for the year" />
              <p className="text-[10px] text-slate-400 mt-1">Check your Form 26AS or AIS on the Income Tax portal</p>
            </div>
            <div>
              <label className="tv-label" htmlFor="adv-tax-paid">Advance Tax Already Deposited</label>
              <input id="adv-tax-paid" type="number" value={advanceTaxPaid === 0 ? '' : advanceTaxPaid} onChange={e => setAdvanceTaxPaid(Number(e.target.value))} className="tv-input mt-1" placeholder="Total advance tax paid so far" />
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-[11px] text-slate-600 leading-relaxed">
              ℹ️ Advance tax is required if net tax liability (Tax − TDS) exceeds <strong>₹10,000</strong>. Missing installments attract interest under <strong>Sec 234B (1% p.m.)</strong> and <strong>Sec 234C (1% p.m.)</strong>.
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <h4 className="text-xs font-bold text-indigo-500 uppercase tracking-widest">Self-Assessment / Refund Status</h4>
              <div className="mt-2 text-2xl font-black text-indigo-700">
                {taxResults.saTaxOwed > 0
                  ? `${fmtIN(taxResults.saTaxOwed)} Tax Owed`
                  : taxResults.refundOwed > 0
                    ? `${fmtIN(taxResults.refundOwed)} Refundable!`
                    : 'Nil Outstanding'}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-indigo-100 pt-4 text-[11px] text-slate-500">
                <div><span className="block font-sans">Total Tax (New)</span><span className="font-bold text-slate-800">{fmtIN(taxResults.finalTaxNew)}</span></div>
                <div><span className="block font-sans">TDS Paid</span><span className="font-bold text-slate-800">{fmtIN(tdsPaid)}</span></div>
                <div><span className="block font-sans">Adv Tax Paid</span><span className="font-bold text-slate-800">{fmtIN(advanceTaxPaid)}</span></div>
              </div>
            </div>

            {taxResults.isAdvanceTaxApplicable && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Advance Tax Installment Schedule (FY {fiscalYear})</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                        <th className="pb-2">Due Date</th>
                        <th className="pb-2 text-right">% of Liability</th>
                        <th className="pb-2 text-right">Cumulative Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                      {taxResults.installments.map((inst, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 font-sans text-slate-700">{inst.date}</td>
                          <td className="py-2.5 text-right">{inst.pct * 100}%</td>
                          <td className="py-2.5 text-right font-bold text-indigo-700">{fmtIN(inst.amt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="text-[10px] text-slate-400 mt-3 leading-relaxed">
                  💡 The amounts shown are cumulative (e.g., September installment should bring total deposited to 45% of net liability). Shortfalls attract 1% monthly interest under Sec 234C.
                </div>
              </div>
            )}

            {!taxResults.isAdvanceTaxApplicable && (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-center text-sm text-emerald-700">
                ✅ Advance tax not required. Net tax liability after TDS is below ₹10,000.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Collapsible FAQ */}
      <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm">
        <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none">
          <span>📖 Tax Concepts, HRA Calculation & FAQs</span>
          <ChevronDown className="h-5 w-5 text-slate-500 transition-transform duration-300 group-open:rotate-180" />
        </summary>
        <div className="mt-6 border-t border-slate-100 pt-6 space-y-5 text-sm text-slate-600 leading-relaxed">
          {[
            { q: 'How is HRA exemption calculated?', a: 'HRA exemption = Minimum of: (a) Actual HRA received, (b) Rent paid − 10% of basic salary, (c) 50% of basic salary (metro cities) or 40% (non-metro). Enter the exempt portion in the Deductions Planner.' },
            { q: 'What is Sec 87A rebate for FY 2025-26?', a: 'Under the New Regime, if total taxable income does not exceed ₹12 Lakhs, the full income tax liability is rebated (effectively nil tax). The standard deduction of ₹75,000 means salaried employees earning up to ₹12.75L/yr pay zero tax.' },
            { q: 'When is the Old Regime better?', a: 'The Old Regime beats the New Regime when your total deductions (80C + 80D + HRA + home loan interest + NPS etc.) exceed approximately ₹4.25–5L for a ₹15L income. Always verify with actual numbers.' },
            { q: 'How are capital gains taxed?', a: 'STCG on equity mutual funds/stocks (held < 1 year): 20% flat (w.e.f. Budget 2024). LTCG on equity (held > 1 year): 12.5% on gains exceeding ₹1.25L per year (exemption limit raised from ₹1L in Budget 2024).' },
            { q: 'What is advance tax and when is it required?', a: 'If estimated income tax (minus TDS) exceeds ₹10,000 in a year, you must pay advance tax in installments: 15% by June 15, 45% by Sep 15, 75% by Dec 15, 100% by Mar 15. Failure attracts 1% monthly interest.' },
          ].map((f, i) => (
            <div key={i}>
              <h5 className="font-semibold text-slate-700 text-xs">{f.q}</h5>
              <p className="text-xs text-slate-500 mt-1">{f.a}</p>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
