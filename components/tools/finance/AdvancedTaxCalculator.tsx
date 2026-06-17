/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type TaxTab = 'estimator' | 'advance-tax' | 'deductions-planner';
type FiscalYear = '2024-25' | '2023-24';

export default function AdvancedTaxCalculator() {
  const [activeTab, setActiveTab] = useState<TaxTab>('estimator');
  const [fiscalYear, setFiscalYear] = useState<FiscalYear>('2024-25');

  // Core Income States
  const [grossIncome, setGrossIncome] = useState<number>(1500000); // 15 Lakhs
  const [isSalaried, setIsSalaried] = useState<boolean>(true);
  const [otherIncome, setOtherIncome] = useState<number>(0);
  const [interestIncome, setInterestIncome] = useState<number>(10000);

  // Deduction States (Applicable to Old Regime, standard deduction automatically added)
  const [ded80C, setDed80C] = useState<number>(150000); // Max 1.5L
  const [ded80D, setDed80D] = useState<number>(25000);  // Health insurance (Max 25k/50k/75k/1L)
  const [dedNps, setDedNps] = useState<number>(50000);  // 80CCD(1B) Max 50k
  const [homeLoanInterest, setHomeLoanInterest] = useState<number>(0); // Sec 24b Max 2L
  const [ded80E, setDed80E] = useState<number>(0);      // Education loan interest (actuals)
  const [ded80G, setDed80G] = useState<number>(0);      // Donations

  // Advance Tax / Self Assessment States
  const [tdsPaid, setTdsPaid] = useState<number>(80000);
  const [advanceTaxPaid, setAdvanceTaxPaid] = useState<number>(0);

  // Hook query parameters if custom intents are parsed
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qMonthly = query.get('monthly');
    const qTool = query.get('tool');

    if (qMonthly) {
      const monthlyVal = parseInt(qMonthly, 10);
      if (!isNaN(monthlyVal) && monthlyVal > 0) {
        setGrossIncome(monthlyVal * 12);
        setActiveTab('estimator');
      }
    } else if (qTool) {
      if (qTool === 'advance-tax-calculator') {
        setActiveTab('advance-tax');
      } else if (qTool === 'tax-deductions-planner') {
        setActiveTab('deductions-planner');
      }
    }
  }, []);

  // Compute Indian Tax for FY 24-25 vs FY 23-24
  const taxResults = useMemo(() => {
    const totalGross = grossIncome + otherIncome + interestIncome;

    // Standard Deductions
    // FY 2024-25: Salaried Std Deduction is ₹75,000 (New regime) / ₹50,000 (Old regime)
    // FY 2023-24: Salaried Std Deduction is ₹50,000 (New regime) / ₹50,000 (Old regime)
    const stdNew = isSalaried ? (fiscalYear === '2024-25' ? 75000 : 50000) : 0;
    const stdOld = isSalaried ? 50000 : 0;

    // Deductions Sum (Old Regime)
    // 80C capped at 1.5L
    const capped80C = Math.min(Math.max(0, ded80C), 150000);
    // 80D standard caps: usually Max 25k (Self) + 25/50k (Parents) -> let's cap at 1L total
    const capped80D = Math.min(Math.max(0, ded80D), 100000);
    // 80CCD(1B) (NPS) capped at 50k
    const cappedNps = Math.min(Math.max(0, dedNps), 50000);
    // Sec 24b (Home Loan Interest) capped at 2L
    const cappedHomeLoan = Math.min(Math.max(0, homeLoanInterest), 200000);
    // 80E, 80G
    const clean80E = Math.max(0, ded80E);
    const clean80G = Math.max(0, ded80G);

    const totalDeductionsOld = stdOld + capped80C + capped80D + cappedNps + cappedHomeLoan + clean80E + clean80G;
    const totalDeductionsNew = stdNew; // Under new regime, only standard deduction and NPS employer contribution (not employee 80CCD(1B)) apply.

    const taxableNew = Math.max(0, totalGross - totalDeductionsNew);
    const taxableOld = Math.max(0, totalGross - totalDeductionsOld);

    // Compute base tax
    const computeBaseTax = (taxable: number, regime: 'new' | 'old'): { tax: number; rebate: number; slabs: Array<{ slab: string; rate: number; taxAmt: number }> } => {
      let tax = 0;
      const slabs: Array<{ slab: string; rate: number; taxAmt: number }> = [];

      if (regime === 'new') {
        if (fiscalYear === '2024-25') {
          // Revised slabs:
          // Up to 3L: Nil
          // 3L - 7L: 5%
          // 7L - 10L: 10%
          // 10L - 12L: 15%
          // 12L - 15L: 20%
          // Above 15L: 30%
          const boundaries = [300000, 700000, 1000000, 1200000, 1500000];
          const rates = [0.05, 0.10, 0.15, 0.20, 0.30];
          let remaining = taxable;

          // Slab 1: Up to 3L
          const slab1 = Math.min(300000, remaining);
          slabs.push({ slab: 'Up to ₹3L', rate: 0, taxAmt: 0 });
          remaining -= slab1;

          for (let i = 0; i < boundaries.length - 1; i++) {
            const slabSize = boundaries[i + 1] - boundaries[i];
            const allocated = Math.min(slabSize, Math.max(0, remaining));
            const taxAmt = allocated * rates[i];
            slabs.push({
              slab: `₹${(boundaries[i]/100000).toFixed(0)}L - ₹${(boundaries[i+1]/100000).toFixed(0)}L`,
              rate: rates[i] * 100,
              taxAmt,
            });
            tax += taxAmt;
            remaining -= allocated;
          }

          if (remaining > 0) {
            const taxAmt = remaining * 0.30;
            slabs.push({ slab: 'Above ₹15L', rate: 30, taxAmt });
            tax += taxAmt;
          }
        } else {
          // FY 2023-24 New regime slabs:
          // Up to 3L: Nil
          // 3L - 6L: 5%
          // 6L - 9L: 10%
          // 9L - 12L: 15%
          // 12L - 15L: 20%
          // Above 15L: 30%
          const boundaries = [300000, 600000, 900000, 1200000, 1500000];
          const rates = [0.05, 0.10, 0.15, 0.20, 0.30];
          let remaining = taxable;

          slabs.push({ slab: 'Up to ₹3L', rate: 0, taxAmt: 0 });
          remaining -= Math.min(300000, remaining);

          for (let i = 0; i < boundaries.length - 1; i++) {
            const slabSize = boundaries[i + 1] - boundaries[i];
            const allocated = Math.min(slabSize, Math.max(0, remaining));
            const taxAmt = allocated * rates[i];
            slabs.push({
              slab: `₹${(boundaries[i]/100000).toFixed(0)}L - ₹${(boundaries[i+1]/100000).toFixed(0)}L`,
              rate: rates[i] * 100,
              taxAmt,
            });
            tax += taxAmt;
            remaining -= allocated;
          }

          if (remaining > 0) {
            const taxAmt = remaining * 0.30;
            slabs.push({ slab: 'Above ₹15L', rate: 30, taxAmt });
            tax += taxAmt;
          }
        }

        // Rebate Sec 87A:
        // FY 24-25: Rebate up to ₹7,00,000 taxable income (max rebate ₹20,000)
        // FY 23-24: Rebate up to ₹7,00,000 taxable income (max rebate ₹25,000)
        let rebate = 0;
        if (taxable <= 700000) {
          rebate = tax; // Full tax waived
        }
        return { tax, rebate, slabs };
      } else {
        // Old regime slabs:
        // Up to 2.5L: Nil
        // 2.5L - 5L: 5%
        // 5L - 10L: 20%
        // Above 10L: 30%
        let remaining = taxable;
        slabs.push({ slab: 'Up to ₹2.5L', rate: 0, taxAmt: 0 });
        remaining -= Math.min(250000, remaining);

        const allocated2 = Math.min(250000, Math.max(0, remaining));
        const tax2 = allocated2 * 0.05;
        slabs.push({ slab: '₹2.5L - ₹5L', rate: 5, taxAmt: tax2 });
        tax += tax2;
        remaining -= allocated2;

        const allocated3 = Math.min(500000, Math.max(0, remaining));
        const tax3 = allocated3 * 0.20;
        slabs.push({ slab: '₹5L - ₹10L', rate: 20, taxAmt: tax3 });
        tax += tax3;
        remaining -= allocated3;

        if (remaining > 0) {
          const tax4 = remaining * 0.30;
          slabs.push({ slab: 'Above ₹10L', rate: 30, taxAmt: tax4 });
          tax += tax4;
        }

        // Rebate Sec 87A: up to ₹5,00,000 taxable income (max rebate ₹12,500)
        let rebate = 0;
        if (taxable <= 500000) {
          rebate = tax;
        }
        return { tax, rebate, slabs };
      }
    };

    const resNew = computeBaseTax(taxableNew, 'new');
    const resOld = computeBaseTax(taxableOld, 'old');

    // Surcharge
    const getSurcharge = (taxable: number, baseTax: number, regime: 'new' | 'old'): number => {
      if (baseTax <= 0) return 0;
      if (regime === 'new') {
        if (taxable > 20000000) return baseTax * 0.25; // Capped at 25% for New Regime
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

    const surchargeNew = getSurcharge(taxableNew, Math.max(0, resNew.tax - resNew.rebate), 'new');
    const surchargeOld = getSurcharge(taxableOld, Math.max(0, resOld.tax - resOld.rebate), 'old');

    const netBaseTaxNew = Math.max(0, resNew.tax - resNew.rebate) + surchargeNew;
    const netBaseTaxOld = Math.max(0, resOld.tax - resOld.rebate) + surchargeOld;

    const cessNew = netBaseTaxNew * 0.04;
    const cessOld = netBaseTaxOld * 0.04;

    const finalTaxNew = Math.round(netBaseTaxNew + cessNew);
    const finalTaxOld = Math.round(netBaseTaxOld + cessOld);

    // Advance Tax Installment Calculations
    // Advance tax is required if net tax liability after TDS/TCS >= ₹10,000
    const netLiabilityNew = Math.max(0, finalTaxNew - tdsPaid);
    const netLiabilityOld = Math.max(0, finalTaxOld - tdsPaid);
    const isAdvanceTaxApplicable = netLiabilityNew >= 10000;

    const installments = [
      { date: '15th June', pct: 0.15, amt: Math.round(netLiabilityNew * 0.15) },
      { date: '15th September', pct: 0.45, amt: Math.round(netLiabilityNew * 0.45) },
      { date: '15th December', pct: 0.75, amt: Math.round(netLiabilityNew * 0.75) },
      { date: '15th March', pct: 1.00, amt: Math.round(netLiabilityNew * 1.00) },
    ];

    // Self Assessment / Refund
    const saTaxOwed = Math.max(0, finalTaxNew - tdsPaid - advanceTaxPaid);
    const refundOwed = Math.max(0, tdsPaid + advanceTaxPaid - finalTaxNew);

    return {
      taxableNew,
      taxableOld,
      baseTaxNew: resNew.tax,
      baseTaxOld: resOld.tax,
      rebateNew: resNew.rebate,
      rebateOld: resOld.rebate,
      surchargeNew,
      surchargeOld,
      cessNew,
      cessOld,
      finalTaxNew,
      finalTaxOld,
      slabsNew: resNew.slabs,
      slabsOld: resOld.slabs,
      netLiabilityNew,
      netLiabilityOld,
      isAdvanceTaxApplicable,
      installments,
      saTaxOwed,
      refundOwed,
      deductionsSumOld: totalDeductionsOld - stdOld,
    };
  }, [grossIncome, otherIncome, interestIncome, isSalaried, fiscalYear, ded80C, ded80D, dedNps, homeLoanInterest, ded80E, ded80G, tdsPaid, advanceTaxPaid]);

  const copyResultsText = useMemo(() => {
    return `Income Tax Estimate (FY ${fiscalYear})\n` +
      `Gross Annual Income: ₹${(grossIncome + otherIncome + interestIncome).toLocaleString()}\n` +
      `Taxable Income (New Regime): ₹${taxResults.taxableNew.toLocaleString()}\n` +
      `Taxable Income (Old Regime): ₹${taxResults.taxableOld.toLocaleString()}\n` +
      `Final Tax (New Regime): ₹${taxResults.finalTaxNew.toLocaleString()}\n` +
      `Final Tax (Old Regime): ₹${taxResults.finalTaxOld.toLocaleString()}\n` +
      `Regime Savings: ₹${Math.abs(taxResults.finalTaxNew - taxResults.finalTaxOld).toLocaleString()} (${taxResults.finalTaxNew < taxResults.finalTaxOld ? 'New' : 'Old'} is better)`;
  }, [fiscalYear, grossIncome, otherIncome, interestIncome, taxResults]);

  return (
    <div className="space-y-6">
      {/* Settings Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-800">Tax Regime Comparison & Planner</h3>
          <p className="text-xs text-slate-500">Compare New vs. Old Regimes for FY 2024-25 and FY 2023-24</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg bg-slate-100 p-1">
            <button
              onClick={() => setFiscalYear('2024-25')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                fiscalYear === '2024-25' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              FY 2024-25 (Revised)
            </button>
            <button
              onClick={() => setFiscalYear('2023-24')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                fiscalYear === '2023-24' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              FY 2023-24
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1">
        <button
          onClick={() => setActiveTab('estimator')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'estimator' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          ⚖️ Regime Estimator
        </button>
        <button
          onClick={() => setActiveTab('deductions-planner')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'deductions-planner' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          📝 Deductions Planner
        </button>
        <button
          onClick={() => setActiveTab('advance-tax')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'advance-tax' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🏦 Advance Tax & SA
        </button>
      </div>

      {/* Estimator Tab */}
      {activeTab === 'estimator' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs Panel */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Gross Income Details</h4>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Annual Base Salary</span>
                <span className="text-indigo-600 font-bold">₹ {grossIncome.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="100000"
                max="5000000"
                step="50000"
                value={grossIncome}
                onChange={(e) => setGrossIncome(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input
                type="number"
                value={grossIncome}
                onChange={(e) => setGrossIncome(Number(e.target.value))}
                className="tv-input mt-2"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700" htmlFor="salaried-toggle">Salaried Employee?</label>
              <input
                id="salaried-toggle"
                type="checkbox"
                checked={isSalaried}
                onChange={(e) => setIsSalaried(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="other-income">Other Income (Rent, etc.)</label>
                <input
                  id="other-income"
                  type="number"
                  value={otherIncome}
                  onChange={(e) => setOtherIncome(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="interest-income">FD/Savings Interest</label>
                <input
                  id="interest-income"
                  type="number"
                  value={interestIncome}
                  onChange={(e) => setInterestIncome(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 shadow-sm">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">New Regime Net Tax</span>
                <div className="mt-1">
                  <span className="text-3xl font-black text-indigo-700">₹ {taxResults.finalTaxNew.toLocaleString()}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 leading-normal font-mono">
                  Base: ₹{taxResults.baseTaxNew.toLocaleString()} | Cess: ₹{Math.round(taxResults.cessNew).toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-fuchsia-50 p-5 shadow-sm">
                <span className="text-[10px] font-black text-violet-500 uppercase tracking-widest">Old Regime Net Tax</span>
                <div className="mt-1">
                  <span className="text-3xl font-black text-violet-700">₹ {taxResults.finalTaxOld.toLocaleString()}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 leading-normal font-mono">
                  Base: ₹{taxResults.baseTaxOld.toLocaleString()} | Cess: ₹{Math.round(taxResults.cessOld).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Savings Notice Card */}
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 flex items-center justify-between">
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-800">
                  {taxResults.finalTaxNew < taxResults.finalTaxOld
                    ? `Save ₹${(taxResults.finalTaxOld - taxResults.finalTaxNew).toLocaleString()} annually under the New Tax Regime!`
                    : taxResults.finalTaxOld < taxResults.finalTaxNew
                    ? `Save ₹${(taxResults.finalTaxNew - taxResults.finalTaxOld).toLocaleString()} annually under the Old Tax Regime!`
                    : 'Tax is equal under both regimes.'}
                </div>
                <p className="text-xs text-slate-500">Consider regime slab rules and deductions targets before final declaration.</p>
              </div>
              <CopyBtn value={copyResultsText} />
            </div>

            {/* Slab breakdowns comparison */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h5 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-2">New Regime Slab breakdown</h5>
                <div className="space-y-1.5 font-mono text-[10px] text-slate-500">
                  {taxResults.slabsNew.map((s, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{s.slab} ({s.rate}%)</span>
                      <span className="font-semibold text-slate-700">₹ {Math.round(s.taxAmt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <h5 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-2">Old Regime Slab breakdown</h5>
                <div className="space-y-1.5 font-mono text-[10px] text-slate-500">
                  {taxResults.slabsOld.map((s, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{s.slab} ({s.rate}%)</span>
                      <span className="font-semibold text-slate-700">₹ {Math.round(s.taxAmt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Deductions Planner Tab */}
      {activeTab === 'deductions-planner' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Deductions Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Deductions Portfolio (Old Regime)</h4>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Section 80C (PPF, ELSS, EPF)</span>
                <span className="text-indigo-600 font-bold">₹ {ded80C.toLocaleString()} / Max 1.5L</span>
              </div>
              <input
                type="range"
                min="0"
                max="150000"
                step="5000"
                value={ded80C}
                onChange={(e) => setDed80C(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Section 80D (Health Premium)</span>
                <span className="text-indigo-600 font-bold">₹ {ded80D.toLocaleString()} / Max 1L</span>
              </div>
              <input
                type="range"
                min="0"
                max="100000"
                step="5000"
                value={ded80D}
                onChange={(e) => setDed80D(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Section 80CCD(1B) (NPS)</span>
                <span className="text-indigo-600 font-bold">₹ {dedNps.toLocaleString()} / Max 50k</span>
              </div>
              <input
                type="range"
                min="0"
                max="50000"
                step="5000"
                value={dedNps}
                onChange={(e) => setDedNps(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Section 24(b) (Home Loan Interest)</span>
                <span className="text-indigo-600 font-bold">₹ {homeLoanInterest.toLocaleString()} / Max 2L</span>
              </div>
              <input
                type="range"
                min="0"
                max="200000"
                step="10000"
                value={homeLoanInterest}
                onChange={(e) => setHomeLoanInterest(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>
          </div>

          {/* Impact summary */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <h4 className="text-sm font-bold text-slate-800">Deductions Summary</h4>
              <div className="flex justify-between text-xs border-b border-slate-100 pb-2">
                <span className="text-slate-500">Total Declared Deductions:</span>
                <span className="font-bold text-slate-850">₹ {taxResults.deductionsSumOld.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs border-b border-slate-100 pb-2">
                <span className="text-slate-500">Taxable income (Old Regime):</span>
                <span className="font-bold text-slate-850">₹ {taxResults.taxableOld.toLocaleString()}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                💡 <strong>Regime Comparison</strong>: Under the New regime, all deductions (except standard deduction) are bypassed to provide lower baseline rates. Check if your Old regime investments save more tax than the New regime standard discounts.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Advance Tax Tab */}
      {activeTab === 'advance-tax' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Settings / TDS Input */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">TDS & Taxes Paid</h4>
            <div>
              <label className="tv-label" htmlFor="tds-paid">Total TDS Subtracted (by Employer / Clients)</label>
              <input
                id="tds-paid"
                type="number"
                value={tdsPaid}
                onChange={(e) => setTdsPaid(Number(e.target.value))}
                className="tv-input mt-1"
                placeholder="Enter TDS amount"
              />
            </div>
            <div>
              <label className="tv-label" htmlFor="adv-tax-paid">Advance Tax Already Deposited</label>
              <input
                id="adv-tax-paid"
                type="number"
                value={advanceTaxPaid}
                onChange={(e) => setAdvanceTaxPaid(Number(e.target.value))}
                className="tv-input mt-1"
                placeholder="Enter Advance Tax paid"
              />
            </div>
          </div>

          {/* Payouts Table */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 shadow-sm">
              <h4 className="text-xs font-bold text-indigo-500 uppercase tracking-widest">Self-Assessment Liability</h4>
              <div className="mt-2 text-2xl font-black text-indigo-700">
                {taxResults.saTaxOwed > 0
                  ? `₹ ${taxResults.saTaxOwed.toLocaleString()} Owed`
                  : taxResults.refundOwed > 0
                  ? `₹ ${taxResults.refundOwed.toLocaleString()} Refundable!`
                  : 'Nil Outstanding'}
              </div>
              <p className="text-[11px] text-slate-500 mt-2 font-semibold">
                * Based on New Regime total tax of ₹{taxResults.finalTaxNew.toLocaleString()}
              </p>
            </div>

            {taxResults.isAdvanceTaxApplicable && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Advance Tax Installment Schedule</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase">
                        <th className="pb-2">Due Date</th>
                        <th className="pb-2 text-right">Cumulative %</th>
                        <th className="pb-2 text-right">Required Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-650">
                      {taxResults.installments.map((inst, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 font-sans text-slate-700">{inst.date}</td>
                          <td className="py-2.5 text-right">{inst.pct * 100}%</td>
                          <td className="py-2.5 text-right font-bold text-indigo-700">₹ {inst.amt.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="text-[10px] text-slate-400 mt-3 leading-relaxed">
                  💡 Advance tax applies if net liability (Total Tax - TDS) exceeds ₹10,000. Interest under Sec 234B/C will accrue at 1% per month for missed targets.
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
