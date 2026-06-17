/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type SalaryTab = 'ctc-to-inhand' | 'inhand-to-ctc' | 'hike-promo' | 'comparison';

// Indian Tax slabs for FY 2024-25 (Revised July 2024)
export function calculateTaxJuly2024(taxableIncome: number, regime: 'new' | 'old'): number {
  if (taxableIncome <= 0) return 0;

  let tax = 0;
  if (regime === 'new') {
    // Slabs:
    // Up to 3,00,000: Nil
    // 3,00,001 - 7,00,000: 5%
    // 7,00,001 - 10,00,000: 10%
    // 10,00,001 - 12,00,000: 15%
    // 12,00,001 - 15,00,000: 20%
    // Above 15,00,000: 30%
    if (taxableIncome <= 300000) {
      tax = 0;
    } else if (taxableIncome <= 700000) {
      tax = (taxableIncome - 300000) * 0.05;
    } else if (taxableIncome <= 1000000) {
      tax = 20000 + (taxableIncome - 700000) * 0.10;
    } else if (taxableIncome <= 1200000) {
      tax = 50000 + (taxableIncome - 1000000) * 0.15;
    } else if (taxableIncome <= 1500000) {
      tax = 80000 + (taxableIncome - 1200000) * 0.20;
    } else {
      tax = 140000 + (taxableIncome - 1500000) * 0.30;
    }

    // Tax rebate under Section 87A: If taxable income is up to ₹7,00,000, rebate is 100% (tax up to ₹20,000 is free)
    if (taxableIncome <= 700000) {
      tax = 0;
    }
  } else {
    // Old Regime Slabs:
    // Up to 2,50,000: Nil
    // 2,50,001 - 5,00,000: 5%
    // 5,00,001 - 10,00,000: 20%
    // Above 10,00,000: 30%
    if (taxableIncome <= 250000) {
      tax = 0;
    } else if (taxableIncome <= 500000) {
      tax = (taxableIncome - 250000) * 0.05;
    } else if (taxableIncome <= 1000000) {
      tax = 12500 + (taxableIncome - 500000) * 0.20;
    } else {
      tax = 112500 + (taxableIncome - 1000000) * 0.30;
    }

    // Tax rebate under Section 87A: If taxable income is up to ₹5,00,000, rebate is 100% of tax (up to ₹12,500)
    if (taxableIncome <= 500000) {
      tax = 0;
    }
  }

  // Surcharge
  let surcharge = 0;
  if (regime === 'new') {
    if (taxableIncome > 20000000) {
      surcharge = tax * 0.25; // Capped at 25% under New Regime
    } else if (taxableIncome > 10000000) {
      surcharge = tax * 0.15;
    } else if (taxableIncome > 5000000) {
      surcharge = tax * 0.10;
    }
  } else {
    if (taxableIncome > 50000000) {
      surcharge = tax * 0.37;
    } else if (taxableIncome > 20000000) {
      surcharge = tax * 0.25;
    } else if (taxableIncome > 10000000) {
      surcharge = tax * 0.15;
    } else if (taxableIncome > 5000000) {
      surcharge = tax * 0.10;
    }
  }

  const baseTax = tax + surcharge;
  // Cess: 4% of baseTax
  const cess = baseTax * 0.04;

  return Math.round(baseTax + cess);
}

// Interface for salary details calculation output
interface SalaryBreakdown {
  ctc: number;
  basic: number;
  employerPF: number;
  gratuity: number;
  gross: number;
  employeePF: number;
  profTax: number;
  taxNew: number;
  taxOld: number;
  inHandNew: number;
  inHandOld: number;
  monthlyInHandNew: number;
  monthlyInHandOld: number;
}

export function computeSalaryBreakdown(
  ctc: number,
  basicPct: number,
  epfOptOut: boolean,
  epfCapped: boolean,
  includeGratuity: boolean
): SalaryBreakdown {
  // Basic salary is typically basicPct% of CTC
  const basic = ctc * (basicPct / 100);

  // Employer PF
  let employerPF = 0;
  if (!epfOptOut) {
    if (epfCapped) {
      // 12% of 15,000/month = 1800/month = 21,600/year
      employerPF = Math.min(basic * 0.12, 21600);
    } else {
      employerPF = basic * 0.12;
    }
  }

  // Gratuity: 4.81% of basic
  const gratuity = includeGratuity ? basic * 0.0481 : 0;

  // Gross Salary = CTC - Employer PF - Gratuity
  const gross = Math.max(0, ctc - employerPF - gratuity);

  // Employee PF (matches employer PF)
  const employeePF = employerPF;

  // Professional Tax (standard: ₹200 per month = ₹2400 per year)
  const profTax = ctc > 150000 ? 2400 : 0;

  // Standard deductions: New Regime = 75,000, Old Regime = 50,000
  const stdDeductionNew = 75000;
  const stdDeductionOld = 50000;

  // Calculate Taxable Income (assuming standard deductions and EPF for old regime)
  const taxableNew = Math.max(0, gross - stdDeductionNew - profTax);
  // For old regime, let's assume Employee PF is the only Sec 80C deduction for comparison simplicity
  const taxableOld = Math.max(0, gross - stdDeductionOld - profTax - employeePF);

  const taxNew = calculateTaxJuly2024(taxableNew, 'new');
  const taxOld = calculateTaxJuly2024(taxableOld, 'old');

  // Take-home
  const inHandNew = Math.max(0, gross - employeePF - profTax - taxNew);
  const inHandOld = Math.max(0, gross - employeePF - profTax - taxOld);

  return {
    ctc,
    basic,
    employerPF,
    gratuity,
    gross,
    employeePF,
    profTax,
    taxNew,
    taxOld,
    inHandNew,
    inHandOld,
    monthlyInHandNew: Math.round(inHandNew / 12),
    monthlyInHandOld: Math.round(inHandOld / 12),
  };
}

export default function AdvancedSalaryCalculator() {
  const [activeTab, setActiveTab] = useState<SalaryTab>('ctc-to-inhand');

  // Common/Settings State
  const [basicPct, setBasicPct] = useState<number>(50);
  const [epfOptOut, setEpfOptOut] = useState<boolean>(false);
  const [epfCapped, setEpfCapped] = useState<boolean>(true);
  const [includeGratuity, setIncludeGratuity] = useState<boolean>(true);

  // Tab 1: CTC to In-Hand State
  const [ctc, setCtc] = useState<number>(1200000); // 12 Lakhs default

  // Tab 2: In-Hand to CTC State
  const [targetInHand, setTargetInHand] = useState<number>(80000); // 80k/month default

  // Tab 3: Salary Hike State
  const [hikeCtc, setHikeCtc] = useState<number>(1000000); // 10 LPA current
  const [hikePct, setHikePct] = useState<number>(15); // 15% hike

  // Tab 4: Salary Comparison State
  const [ctcA, setCtcA] = useState<number>(1000000); // Offer A: 10 LPA
  const [ctcB, setCtcB] = useState<number>(1200000); // Offer B: 12 LPA

  // URL Query Params Parser
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qCtc = query.get('ctc');
    const qTool = query.get('tool');

    if (qCtc) {
      const parsed = parseInt(qCtc, 10);
      if (!isNaN(parsed) && parsed > 0) {
        setCtc(parsed);
        setActiveTab('ctc-to-inhand');
      }
    } else if (qTool) {
      if (qTool === 'ctc-to-in-hand' || qTool === 'salary-calculator') {
        setActiveTab('ctc-to-inhand');
      } else if (qTool === 'in-hand-to-ctc') {
        setActiveTab('inhand-to-ctc');
      } else if (qTool === 'salary-hike') {
        setActiveTab('hike-promo');
      } else if (qTool === 'salary-comparison') {
        setActiveTab('comparison');
      }
    }
  }, []);

  // Computation for CTC to In-Hand
  const breakdown = useMemo(() => {
    return computeSalaryBreakdown(ctc, basicPct, epfOptOut, epfCapped, includeGratuity);
  }, [ctc, basicPct, epfOptOut, epfCapped, includeGratuity]);

  // Computation for In-Hand to CTC (Binary search to find matching CTC)
  const reverseCtcResults = useMemo(() => {
    // Target is monthly, convert to annual
    const targetAnnual = targetInHand * 12;
    let low = targetAnnual;
    let high = targetAnnual * 3;
    let computedCtc = targetAnnual;
    
    // Binary search for precision up to ₹1
    for (let i = 0; i < 30; i++) {
      const mid = (low + high) / 2;
      const res = computeSalaryBreakdown(mid, basicPct, epfOptOut, epfCapped, includeGratuity);
      // We will match against the New Regime take-home as the primary default
      if (res.inHandNew < targetAnnual) {
        low = mid;
      } else {
        high = mid;
      }
      computedCtc = mid;
    }

    const finalBreakdown = computeSalaryBreakdown(Math.round(computedCtc), basicPct, epfOptOut, epfCapped, includeGratuity);
    return {
      requiredCtc: Math.round(computedCtc),
      breakdown: finalBreakdown,
    };
  }, [targetInHand, basicPct, epfOptOut, epfCapped, includeGratuity]);

  // Computation for Hike & Promotion
  const hikeResults = useMemo(() => {
    const current = computeSalaryBreakdown(hikeCtc, basicPct, epfOptOut, epfCapped, includeGratuity);
    const nextCtc = hikeCtc * (1 + hikePct / 100);
    const next = computeSalaryBreakdown(nextCtc, basicPct, epfOptOut, epfCapped, includeGratuity);

    return {
      currentCtc: hikeCtc,
      newCtc: nextCtc,
      hikeAmount: nextCtc - hikeCtc,
      currentInHand: current.monthlyInHandNew,
      newInHand: next.monthlyInHandNew,
      monthlyIncrease: next.monthlyInHandNew - current.monthlyInHandNew,
      currentBreakdown: current,
      newBreakdown: next,
    };
  }, [hikeCtc, hikePct, basicPct, epfOptOut, epfCapped, includeGratuity]);

  // Computation for Salary Offer Comparison
  const comparisonResults = useMemo(() => {
    const breakdownA = computeSalaryBreakdown(ctcA, basicPct, epfOptOut, epfCapped, includeGratuity);
    const breakdownB = computeSalaryBreakdown(ctcB, basicPct, epfOptOut, epfCapped, includeGratuity);

    return {
      breakdownA,
      breakdownB,
      inHandDifference: Math.abs(breakdownB.monthlyInHandNew - breakdownA.monthlyInHandNew),
      betterOffer: breakdownB.inHandNew > breakdownA.inHandNew ? 'Offer B' : 'Offer A',
    };
  }, [ctcA, ctcB, basicPct, epfOptOut, epfCapped, includeGratuity]);

  // Text for Copying Results
  const ctcCopyText = useMemo(() => {
    return `Salary Breakdown (CTC to In-Hand)\n` +
      `Annual CTC: ₹${breakdown.ctc.toLocaleString()}\n` +
      `Basic Salary: ₹${breakdown.basic.toLocaleString()}\n` +
      `Gross Salary: ₹${breakdown.gross.toLocaleString()}\n` +
      `Employer/Employee PF (each): ₹${breakdown.employeePF.toLocaleString()}\n` +
      `New Regime In-Hand (Monthly): ₹${breakdown.monthlyInHandNew.toLocaleString()}\n` +
      `Old Regime In-Hand (Monthly): ₹${breakdown.monthlyInHandOld.toLocaleString()}\n` +
      `Calculated for FY 2024-25 (Revised Slabs).`;
  }, [breakdown]);

  const reverseCopyText = useMemo(() => {
    return `In-Hand to CTC Estimate\n` +
      `Target Monthly In-Hand: ₹${targetInHand.toLocaleString()}\n` +
      `Required Annual CTC (New Regime): ₹${reverseCtcResults.requiredCtc.toLocaleString()}\n` +
      `Basic Salary: ₹${reverseCtcResults.breakdown.basic.toLocaleString()}\n` +
      `Gross Salary: ₹${reverseCtcResults.breakdown.gross.toLocaleString()}\n` +
      `Annual Tax (New Regime): ₹${reverseCtcResults.breakdown.taxNew.toLocaleString()}\n` +
      `Calculated for FY 2024-25.`;
  }, [targetInHand, reverseCtcResults]);

  const hikeCopyText = useMemo(() => {
    return `Salary Hike Projection\n` +
      `Current CTC: ₹${hikeResults.currentCtc.toLocaleString()}\n` +
      `Hike: ${hikePct}%\n` +
      `New CTC: ₹${hikeResults.newCtc.toLocaleString()}\n` +
      `Additional CTC: ₹${hikeResults.hikeAmount.toLocaleString()}\n` +
      `Current Monthly Take-home: ₹${hikeResults.currentInHand.toLocaleString()}\n` +
      `New Monthly Take-home: ₹${hikeResults.newInHand.toLocaleString()}\n` +
      `Monthly Take-home Increase: ₹${hikeResults.monthlyIncrease.toLocaleString()}`;
  }, [hikeResults, hikePct]);

  return (
    <div className="space-y-6">
      {/* Configuration Hub */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Salary Parameters & Contributions</h3>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <label className="tv-label">Basic Salary (% of CTC)</label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="range"
                min="30"
                max="60"
                step="5"
                value={basicPct}
                onChange={(e) => setBasicPct(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
              <span className="text-xs font-mono font-bold text-indigo-700 w-10 text-right">{basicPct}%</span>
            </div>
          </div>
          <div className="flex flex-col justify-end">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none h-9">
              <input
                type="checkbox"
                checked={epfOptOut}
                onChange={(e) => setEpfOptOut(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              Opt-out of EPF Savings
            </label>
          </div>
          <div className="flex flex-col justify-end">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none h-9">
              <input
                type="checkbox"
                checked={epfCapped}
                disabled={epfOptOut}
                onChange={(e) => setEpfCapped(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              Limit EPF to ₹1,800/month
            </label>
          </div>
          <div className="flex flex-col justify-end">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none h-9">
              <input
                type="checkbox"
                checked={includeGratuity}
                onChange={(e) => setIncludeGratuity(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              Include Gratuity in CTC (4.81%)
            </label>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1">
        <button
          onClick={() => setActiveTab('ctc-to-inhand')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'ctc-to-inhand' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          💵 CTC to In-Hand
        </button>
        <button
          onClick={() => setActiveTab('inhand-to-ctc')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'inhand-to-ctc' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🔄 In-Hand to CTC
        </button>
        <button
          onClick={() => setActiveTab('hike-promo')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'hike-promo' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          📈 Salary Hike & Hike %
        </button>
        <button
          onClick={() => setActiveTab('comparison')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'comparison' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          ⚖️ Compare Offers
        </button>
      </div>

      {/* Main calculation blocks */}
      {activeTab === 'ctc-to-inhand' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure CTC Package</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Annual Cost to Company (CTC)</span>
                <span className="text-indigo-600 font-bold">₹ {ctc.toLocaleString()} ({(ctc/100000).toFixed(1)} LPA)</span>
              </div>
              <input
                type="range"
                min="100000"
                max="5000000"
                step="50000"
                value={ctc}
                onChange={(e) => setCtc(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input
                type="number"
                value={ctc}
                onChange={(e) => setCtc(Number(e.target.value))}
                className="tv-input mt-2"
                placeholder="Enter CTC Amount"
              />
            </div>
            <div className="text-slate-400 text-[11px] leading-relaxed">
              * Calculations are updated according to the latest progressive slab revisions of Union Budget 2024-25. Standard deduction of ₹75,000 is applied for the New regime and ₹50,000 for the Old regime.
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 shadow-sm">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">New Regime Monthly In-Hand</span>
                <div className="mt-1">
                  <span className="text-3xl font-black text-indigo-700">₹ {breakdown.monthlyInHandNew.toLocaleString()}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500">
                  Annual Take-home: ₹ {breakdown.inHandNew.toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-fuchsia-50 p-5 shadow-sm">
                <span className="text-[10px] font-black text-violet-500 uppercase tracking-widest">Old Regime Monthly In-Hand</span>
                <div className="mt-1">
                  <span className="text-3xl font-black text-violet-700">₹ {breakdown.monthlyInHandOld.toLocaleString()}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500">
                  Annual Take-home: ₹ {breakdown.inHandOld.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Breakdowns table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Salary Deductions Breakdown</h4>
                <CopyBtn value={ctcCopyText} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase">
                      <th className="pb-2">Salary Component</th>
                      <th className="pb-2 text-right">Annual Deduction</th>
                      <th className="pb-2 text-right">Monthly Deduction</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700">Basic Salary (Calculated Base)</td>
                      <td className="py-2.5 text-right font-bold">₹ {Math.round(breakdown.basic).toLocaleString()}</td>
                      <td className="py-2.5 text-right">₹ {Math.round(breakdown.basic/12).toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700">Employer PF Contribution</td>
                      <td className="py-2.5 text-right text-red-600">₹ {Math.round(breakdown.employerPF).toLocaleString()}</td>
                      <td className="py-2.5 text-right">₹ {Math.round(breakdown.employerPF/12).toLocaleString()}</td>
                    </tr>
                    {includeGratuity && (
                      <tr>
                        <td className="py-2.5 font-sans text-slate-700">Gratuity Reserve (Accrued benefit)</td>
                        <td className="py-2.5 text-right text-red-600">₹ {Math.round(breakdown.gratuity).toLocaleString()}</td>
                        <td className="py-2.5 text-right">₹ {Math.round(breakdown.gratuity/12).toLocaleString()}</td>
                      </tr>
                    )}
                    <tr className="bg-slate-50/50">
                      <td className="py-2.5 font-sans font-bold text-slate-800">Gross Salary (Base for takehome)</td>
                      <td className="py-2.5 text-right font-bold text-slate-800">₹ {Math.round(breakdown.gross).toLocaleString()}</td>
                      <td className="py-2.5 text-right font-bold text-slate-800">₹ {Math.round(breakdown.gross/12).toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700">Employee PF Contribution</td>
                      <td className="py-2.5 text-right text-red-600">₹ {Math.round(breakdown.employeePF).toLocaleString()}</td>
                      <td className="py-2.5 text-right">₹ {Math.round(breakdown.employeePF/12).toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700">Professional Tax (PT)</td>
                      <td className="py-2.5 text-right text-red-600">₹ {Math.round(breakdown.profTax).toLocaleString()}</td>
                      <td className="py-2.5 text-right">₹ {Math.round(breakdown.profTax/12).toLocaleString()}</td>
                    </tr>
                    <tr className="bg-indigo-50/30">
                      <td className="py-2.5 font-sans text-indigo-700 font-bold">New Regime Income Tax</td>
                      <td className="py-2.5 text-right font-bold text-indigo-700">₹ {Math.round(breakdown.taxNew).toLocaleString()}</td>
                      <td className="py-2.5 text-right text-indigo-600">₹ {Math.round(breakdown.taxNew/12).toLocaleString()}</td>
                    </tr>
                    <tr className="bg-violet-50/30">
                      <td className="py-2.5 font-sans text-violet-700 font-bold">Old Regime Income Tax</td>
                      <td className="py-2.5 text-right font-bold text-violet-700">₹ {Math.round(breakdown.taxOld).toLocaleString()}</td>
                      <td className="py-2.5 text-right text-violet-600">₹ {Math.round(breakdown.taxOld/12).toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'inhand-to-ctc' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Target Monthly Salary</h3>
            <div>
              <label className="tv-label">Desired Monthly In-Hand Cash</label>
              <input
                type="range"
                min="20000"
                max="350000"
                step="2000"
                value={targetInHand}
                onChange={(e) => setTargetInHand(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input
                type="number"
                value={targetInHand}
                onChange={(e) => setTargetInHand(Number(e.target.value))}
                className="tv-input mt-2"
                placeholder="Enter Monthly Take-home Target"
              />
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 text-[11px] text-slate-500 leading-relaxed">
              💡 <strong>Reverse Lookup</strong>: This calculation evaluates the tax brackets in reverse to estimate the minimum annual package required to clear all taxes and deductions and deliver your target amount.
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Required Annual CTC Target (New Regime)</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-black text-indigo-700">₹ {reverseCtcResults.requiredCtc.toLocaleString()}</span>
                <span className="text-xs font-semibold text-slate-500">({(reverseCtcResults.requiredCtc / 100000).toFixed(2)} LPA)</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100/50 pt-4 text-xs font-mono">
                <div>
                  <span className="block text-slate-500 font-sans">Monthly Gross Salary:</span>
                  <span className="text-sm font-bold text-slate-800">₹ {Math.round(reverseCtcResults.breakdown.gross/12).toLocaleString()}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Annual Income Tax:</span>
                  <span className="text-sm font-bold text-slate-800">₹ {reverseCtcResults.breakdown.taxNew.toLocaleString()}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={reverseCopyText} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'hike-promo' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Salary Hike</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Current Annual CTC</span>
                <span className="text-indigo-600 font-bold">₹ {hikeCtc.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="100000"
                max="4000000"
                step="50000"
                value={hikeCtc}
                onChange={(e) => setHikeCtc(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input
                type="number"
                value={hikeCtc}
                onChange={(e) => setHikeCtc(Number(e.target.value))}
                className="tv-input mt-2"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Hike Percentage</span>
                <span className="text-indigo-600 font-bold">{hikePct} %</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={hikePct}
                onChange={(e) => setHikePct(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input
                type="number"
                value={hikePct}
                onChange={(e) => setHikePct(Number(e.target.value))}
                className="tv-input mt-2"
                placeholder="Enter Hike %"
              />
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-150 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 shadow-sm">
                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">New Annual CTC Package</span>
                <div className="mt-1">
                  <span className="text-3xl font-black text-emerald-700">₹ {Math.round(hikeResults.newCtc).toLocaleString()}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 font-semibold">
                  Increment amount: +₹ {Math.round(hikeResults.hikeAmount).toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 shadow-sm">
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Monthly In-Hand Increment</span>
                <div className="mt-1">
                  <span className="text-3xl font-black text-indigo-700">₹ {Math.round(hikeResults.monthlyIncrease).toLocaleString()}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500">
                  New Monthly Net: ₹ {hikeResults.newInHand.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Side by side stats */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Hike Detail Breakdown</h4>
                <CopyBtn value={hikeCopyText} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono border-b border-slate-100 pb-2 text-slate-500">
                <span>Metric</span>
                <span className="text-right">Current</span>
                <span className="text-right text-indigo-600 font-bold">Projected</span>
              </div>
              <div className="space-y-2.5 font-mono text-[11px] text-slate-600">
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-sans text-slate-700">Annual CTC</span>
                  <span className="text-right">₹ {hikeResults.currentCtc.toLocaleString()}</span>
                  <span className="text-right text-indigo-600 font-bold">₹ {Math.round(hikeResults.newCtc).toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-sans text-slate-700">Gross Monthly</span>
                  <span className="text-right">₹ {Math.round(hikeResults.currentBreakdown.gross/12).toLocaleString()}</span>
                  <span className="text-right text-indigo-600 font-bold">₹ {Math.round(hikeResults.newBreakdown.gross/12).toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-sans text-slate-700">Annual EPF Savings</span>
                  <span className="text-right">₹ {Math.round(hikeResults.currentBreakdown.employeePF).toLocaleString()}</span>
                  <span className="text-right text-indigo-600 font-bold">₹ {Math.round(hikeResults.newBreakdown.employeePF).toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-sans text-slate-700">Annual Income Tax</span>
                  <span className="text-right">₹ {Math.round(hikeResults.currentBreakdown.taxNew).toLocaleString()}</span>
                  <span className="text-right text-indigo-600 font-bold">₹ {Math.round(hikeResults.newBreakdown.taxNew).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'comparison' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Salary Offer Details</h3>
            <div>
              <label className="tv-label">Offer A Annual CTC</label>
              <input
                type="number"
                value={ctcA}
                onChange={(e) => setCtcA(Number(e.target.value))}
                className="tv-input mt-1"
                placeholder="Enter CTC A"
              />
            </div>
            <div>
              <label className="tv-label">Offer B Annual CTC</label>
              <input
                type="number"
                value={ctcB}
                onChange={(e) => setCtcB(Number(e.target.value))}
                className="tv-input mt-1"
                placeholder="Enter CTC B"
              />
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Comparison Summary</span>
              <div className="mt-2 text-lg font-bold text-slate-800">
                🎉 <span className="text-indigo-700">{comparisonResults.betterOffer}</span> yields a higher take-home salary by{' '}
                <span className="text-emerald-600">₹ {comparisonResults.inHandDifference.toLocaleString()}/month</span>!
              </div>

              {/* Grid split */}
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-indigo-150 pt-5 font-mono text-xs">
                <div>
                  <span className="block text-[10px] uppercase font-sans text-slate-400 font-bold">Offer A (Monthly In-Hand)</span>
                  <span className="text-xl font-bold text-slate-700">₹ {comparisonResults.breakdownA.monthlyInHandNew.toLocaleString()}</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">Annual Tax: ₹{comparisonResults.breakdownA.taxNew.toLocaleString()}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-sans text-slate-400 font-bold">Offer B (Monthly In-Hand)</span>
                  <span className="text-xl font-bold text-indigo-700">₹ {comparisonResults.breakdownB.monthlyInHandNew.toLocaleString()}</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">Annual Tax: ₹{comparisonResults.breakdownB.taxNew.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
