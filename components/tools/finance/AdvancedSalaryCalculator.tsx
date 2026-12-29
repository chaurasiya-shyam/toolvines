/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useMemo, useState, useEffect } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { ChevronDown } from 'lucide-react';
import { computeIncomeTax, CURRENT_FISCAL_YEAR, getStandardDeduction } from '@/lib/finance/income-tax';

type SalaryTab = 'ctc-to-inhand' | 'inhand-to-ctc' | 'hike-promo' | 'comparison';

const fmtIN = (n: number) => `₹ ${Math.round(n).toLocaleString('en-IN')}`;
const fmtK = (n: number) => {
  if (n >= 10000000) return `₹ ${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (n >= 100000) return `₹ ${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return fmtIN(n);
};

interface SalaryConfig {
  ctc: number;
  basicPct: number;
  hraCity: 'metro' | 'non-metro';
  monthlyRentPaid: number;
  mealAllowance: number;    // annual
  ltaAnnual: number;
  specialAllowance: number; // additional
  bonusAnnual: number;
  epfOptOut: boolean;
  epfCapped: boolean;       // cap EPF contribution at ₹1,800/month
  includeGratuity: boolean;
  ded80C: number;
  ded80D: number;
  dedNps: number;
  regime: 'new' | 'old';
}

interface SalaryBreakdown {
  // CTC components
  ctc: number;
  basic: number;
  hra: number;
  lta: number;
  mealAllowance: number;
  specialAllowance: number;
  bonus: number;
  employerPF: number;
  gratuity: number;
  grossSalary: number; // excl. employer PF & gratuity
  // Deductions from gross
  employeePF: number;
  profTax: number;
  hraExemption: number;
  ltaExemption: number;
  mealExemption: number;  // ₹50/meal × 2 × 22 working days = ₹2,200/month
  stdDeduction: number;
  totalDeductions80C: number;
  totalDeductions80D: number;
  totalDeductionsNps: number;
  totalDeductions: number;
  taxableIncome: number;
  incomeTax: number;
  // Take-home
  inHandAnnual: number;
  inHandMonthly: number;
  // Effective rates
  effectiveTaxRate: number;
  deductionFromCtcPct: number;
}

function computeBreakdown(cfg: SalaryConfig): SalaryBreakdown {
  const {
    ctc, basicPct, hraCity, monthlyRentPaid, mealAllowance, ltaAnnual,
    specialAllowance, bonusAnnual, epfOptOut, epfCapped, includeGratuity,
    ded80C, ded80D, dedNps, regime,
  } = cfg;

  // ── CTC COMPONENTS ──────────────────────────────────────────
  const basic = ctc * (basicPct / 100);

  // Employer PF: 12% of basic (or capped at ₹21,600/yr = ₹1,800/month)
  let employerPF = 0;
  if (!epfOptOut) {
    employerPF = epfCapped ? Math.min(basic * 0.12, 21600) : basic * 0.12;
  }

  // Gratuity: 4.81% of basic (accrued liability, part of CTC)
  const gratuity = includeGratuity ? basic * 0.0481 : 0;

  // HRA: typically 50% of basic (metro) or 40% of basic (non-metro)
  const hraProvided = basic * (hraCity === 'metro' ? 0.50 : 0.40);

  // Other allowances (from what's left after basic, EPF, gratuity, HRA)
  const allocated = basic + hraProvided + employerPF + gratuity;
  const remainder = Math.max(0, ctc - allocated - mealAllowance - ltaAnnual - bonusAnnual - specialAllowance);
  // We use user-provided allowances; grossSalary is reconciled below
  const hra = hraProvided;
  const lta = ltaAnnual;
  const meal = mealAllowance;
  const special = specialAllowance;
  const bonus = bonusAnnual;

  // Gross salary (what hits your bank before deductions)
  const grossSalary = Math.max(0, ctc - employerPF - gratuity);

  // ── EMPLOYEE DEDUCTIONS ─────────────────────────────────────
  // Employee PF = same as employer PF (12% of basic)
  const employeePF = employerPF;

  // Professional Tax: ₹2,400/yr (₹200/mo) if CTC > ₹1.5L
  const profTax = ctc > 150000 ? 2400 : 0;

  // HRA Exemption (Sec 10(13A)):
  // Minimum of:
  //  (a) Actual HRA received
  //  (b) Rent paid − 10% of basic
  //  (c) 50% of basic (metro) / 40% of basic (non-metro)
  const annualRentPaid = monthlyRentPaid * 12;
  const hraExemptA = hra;
  const hraExemptB = Math.max(0, annualRentPaid - basic * 0.10);
  const hraExemptC = basic * (hraCity === 'metro' ? 0.50 : 0.40);
  const hraExemption = monthlyRentPaid > 0 ? Math.min(hraExemptA, hraExemptB, hraExemptC) : 0;

  // LTA Exemption: actual travel cost, capped at LTA provided (every 2 years)
  const ltaExemption = lta; // Simplified: full LTA treated as exempt

  // Meal card exemption: ₹50/meal × 2 meals/day × 22 working days × 12 months = ₹26,400/yr
  const mealExemptionLimit = 26400;
  const mealExemption = Math.min(meal, mealExemptionLimit);

  const stdDeduction = getStandardDeduction(CURRENT_FISCAL_YEAR, regime, true);

  // Total Chapter VI-A deductions (only relevant for Old Regime)
  // The employee's own PF counts towards the ₹1.5L Section 80C limit, not on top of it.
  const capped80C = Math.min(Math.max(0, ded80C) + employeePF, 150000);
  const capped80D = Math.min(Math.max(0, ded80D), 100000);
  const cappedNps = Math.min(Math.max(0, dedNps), 50000);

  // Taxable income calculation differs by regime
  let taxableIncome: number;
  let totalDeductions: number;

  if (regime === 'new') {
    // New Regime: only the standard deduction. Employee PF and professional tax are not deductible.
    totalDeductions = stdDeduction;
    taxableIncome = Math.max(0, grossSalary - totalDeductions);
  } else {
    // Old Regime: std deduction + HRA + LTA + meal + 80C (including employee PF) + 80D + NPS + profTax
    totalDeductions = stdDeduction + hraExemption + ltaExemption + mealExemption +
      capped80C + capped80D + cappedNps + profTax;
    taxableIncome = Math.max(0, grossSalary - totalDeductions);
  }

  const incomeTax = computeIncomeTax(taxableIncome, regime, CURRENT_FISCAL_YEAR).total;

  // Take-home = Gross − employee PF − prof tax − income tax
  const inHandAnnual = Math.max(0, grossSalary - employeePF - profTax - incomeTax);
  const inHandMonthly = Math.round(inHandAnnual / 12);

  const effectiveTaxRate = grossSalary > 0 ? (incomeTax / grossSalary) * 100 : 0;
  const totalDeductionsFromGross = employeePF + profTax + incomeTax;
  const deductionFromCtcPct = grossSalary > 0 ? (totalDeductionsFromGross / grossSalary) * 100 : 0;

  return {
    ctc, basic, hra, lta, mealAllowance: meal, specialAllowance: special, bonus, employerPF, gratuity, grossSalary,
    employeePF, profTax, hraExemption, ltaExemption, mealExemption, stdDeduction,
    totalDeductions80C: capped80C, totalDeductions80D: capped80D, totalDeductionsNps: cappedNps,
    totalDeductions, taxableIncome, incomeTax,
    inHandAnnual, inHandMonthly, effectiveTaxRate, deductionFromCtcPct,
  };
}

// Binary-search reverse CTC from target in-hand
function reverseCtcLookup(targetMonthly: number, cfg: Omit<SalaryConfig, 'ctc'>): { ctc: number; breakdown: SalaryBreakdown } {
  const targetAnnual = targetMonthly * 12;
  let lo = targetAnnual;
  let hi = targetAnnual * 3;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const bd = computeBreakdown({ ...cfg, ctc: mid });
    if (bd.inHandAnnual < targetAnnual) lo = mid; else hi = mid;
  }
  const ctc = Math.round((lo + hi) / 2);
  return { ctc, breakdown: computeBreakdown({ ...cfg, ctc }) };
}

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function AdvancedSalaryCalculator({ tool }: ToolRendererProps) {
  const preset = useToolPreset();
  const [activeTab, setActiveTab] = useState<SalaryTab>('ctc-to-inhand');

  // ── Global Params ───────────────────────────────────────────
  const [basicPct, setBasicPct] = useState<number>(40);
  const [hraCity, setHraCity] = useState<'metro' | 'non-metro'>('metro');
  const [monthlyRentPaid, setMonthlyRentPaid] = useState<number>(20000);
  const [mealAllowance, setMealAllowance] = useState<number>(26400);   // ₹2,200/month
  const [ltaAnnual, setLtaAnnual] = useState<number>(0);
  const [specialAllowance, setSpecialAllowance] = useState<number>(0);
  const [bonusAnnual, setBonusAnnual] = useState<number>(0);
  const [epfOptOut, setEpfOptOut] = useState<boolean>(false);
  const [epfCapped, setEpfCapped] = useState<boolean>(true);
  const [includeGratuity, setIncludeGratuity] = useState<boolean>(true);
  const [ded80C, setDed80C] = useState<number>(150000);
  const [ded80D, setDed80D] = useState<number>(25000);
  const [dedNps, setDedNps] = useState<number>(0);
  const [regime, setRegime] = useState<'new' | 'old'>('new');

  // ── Tab-specific inputs ─────────────────────────────────────
  const [ctc, setCtc] = useState<number>(1200000);
  const [targetInHand, setTargetInHand] = useState<number>(80000);
  const [hikeCtc, setHikeCtc] = useState<number>(1000000);
  const [hikePct, setHikePct] = useState<number>(15);
  const [ctcA, setCtcA] = useState<number>(1000000);
  const [ctcB, setCtcB] = useState<number>(1200000);

  // URL query param init
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const q = readToolQuery(preset);
    const qCtc = q.get('ctc');
    const qTool = q.get('tool');
    if (qCtc) {
      const parsed = parseInt(qCtc, 10);
      if (!isNaN(parsed) && parsed > 0) { setCtc(parsed); setActiveTab('ctc-to-inhand'); }
    } else if (qTool) {
      const map: Record<string, SalaryTab> = {
        'ctc-to-in-hand': 'ctc-to-inhand', 'salary-calculator': 'ctc-to-inhand',
        'in-hand-to-ctc': 'inhand-to-ctc', 'salary-hike': 'hike-promo', 'salary-comparison': 'comparison',
      };
      if (map[qTool]) setActiveTab(map[qTool]);
    }
  }, [preset]);

  const baseConfig = useMemo<Omit<SalaryConfig, 'ctc'>>(() => ({
    basicPct, hraCity, monthlyRentPaid, mealAllowance, ltaAnnual, specialAllowance, bonusAnnual,
    epfOptOut, epfCapped, includeGratuity, ded80C, ded80D, dedNps, regime,
  }), [basicPct, hraCity, monthlyRentPaid, mealAllowance, ltaAnnual, specialAllowance, bonusAnnual,
    epfOptOut, epfCapped, includeGratuity, ded80C, ded80D, dedNps, regime]);

  const breakdown = useMemo(() => computeBreakdown({ ...baseConfig, ctc }), [baseConfig, ctc]);
  const reverseResult = useMemo(() => reverseCtcLookup(targetInHand, baseConfig), [targetInHand, baseConfig]);
  const hikeResults = useMemo(() => {
    const current = computeBreakdown({ ...baseConfig, ctc: hikeCtc });
    const newCtc = hikeCtc * (1 + hikePct / 100);
    const next = computeBreakdown({ ...baseConfig, ctc: newCtc });
    return { current, next, newCtc, hikeAmount: newCtc - hikeCtc, monthlyIncrease: next.inHandMonthly - current.inHandMonthly };
  }, [baseConfig, hikeCtc, hikePct]);
  const comparisonResults = useMemo(() => {
    const bA = computeBreakdown({ ...baseConfig, ctc: ctcA });
    const bB = computeBreakdown({ ...baseConfig, ctc: ctcB });
    return { bA, bB, diff: Math.abs(bB.inHandMonthly - bA.inHandMonthly), winner: bB.inHandMonthly >= bA.inHandMonthly ? 'Offer B' : 'Offer A' };
  }, [baseConfig, ctcA, ctcB]);

  const ctcCopyText = `Salary Breakdown (FY ${CURRENT_FISCAL_YEAR}, ${regime === 'new' ? 'New' : 'Old'} Regime)\n` +
    `Annual CTC: ${fmtK(breakdown.ctc)}\nBasic Salary: ${fmtIN(breakdown.basic)}\n` +
    `HRA Provided: ${fmtIN(breakdown.hra)} | HRA Exemption: ${fmtIN(breakdown.hraExemption)}\n` +
    `Gross Salary: ${fmtIN(breakdown.grossSalary)}\nEmployee PF: ${fmtIN(breakdown.employeePF)}\n` +
    `Income Tax (annual): ${fmtIN(breakdown.incomeTax)} (${breakdown.effectiveTaxRate.toFixed(1)}% eff.)\n` +
    `Monthly In-Hand: ${fmtIN(breakdown.inHandMonthly)}\nAnnual Take-Home: ${fmtIN(breakdown.inHandAnnual)}`;

  return (
    <div className="space-y-5">
      {/* ── GLOBAL CONFIG PANEL ───────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Salary parts and tax savings</h3>
          <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button onClick={() => setRegime('new')} className={`rounded-md px-3 py-1 text-xs font-bold transition-all ${regime === 'new' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'}`}>New Regime</button>
            <button onClick={() => setRegime('old')} className={`rounded-md px-3 py-1 text-xs font-bold transition-all ${regime === 'old' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'}`}>Old Regime</button>
          </div>
        </div>

        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {/* Basic % */}
          <div>
            <label className="tv-label">Basic Salary (% of CTC)</label>
            <div className="flex items-center gap-2 mt-1">
              <input aria-label="Basic Salary (% of CTC)" type="range" min="30" max="60" step="5" value={basicPct} onChange={e => setBasicPct(Number(e.target.value))} className="w-full accent-indigo-600" />
              <span className="text-xs font-mono font-bold text-indigo-700 w-10 text-right dark:text-indigo-300">{basicPct}%</span>
            </div>
          </div>

          {/* HRA City */}
          <div>
            <label className="tv-label">HRA City Type</label>
            <div className="flex rounded-lg bg-slate-100 p-1 mt-1 dark:bg-slate-800">
              <button onClick={() => setHraCity('metro')} className={`flex-1 rounded-md py-1 text-xs font-bold transition-all ${hraCity === 'metro' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'}`}>Metro (50%)</button>
              <button onClick={() => setHraCity('non-metro')} className={`flex-1 rounded-md py-1 text-xs font-bold transition-all ${hraCity === 'non-metro' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'}`}>Non-Metro (40%)</button>
            </div>
          </div>

          {/* Monthly Rent */}
          <div>
            <label className="tv-label">Monthly Rent Paid (₹)</label>
            <input aria-label="Monthly Rent Paid (₹)" type="number" value={monthlyRentPaid === 0 ? '' : monthlyRentPaid} onChange={e => setMonthlyRentPaid(Number(e.target.value))} className="tv-input mt-1" placeholder="e.g. 20000" />
            <p className="text-[10px] text-slate-400 mt-0.5">For HRA exemption calc</p>
          </div>

          {/* Meal */}
          <div>
            <label className="tv-label">Meal Allowance (Annual ₹)</label>
            <input aria-label="Meal Allowance (Annual ₹)" type="number" value={mealAllowance === 0 ? '' : mealAllowance} onChange={e => setMealAllowance(Number(e.target.value))} className="tv-input mt-1" placeholder="e.g. 26400" />
            <p className="text-[10px] text-slate-400 mt-0.5">Exempt up to ₹26,400/yr</p>
          </div>

          {/* LTA */}
          <div>
            <label className="tv-label">LTA (Annual ₹)</label>
            <input aria-label="LTA (Annual ₹)" type="number" value={ltaAnnual === 0 ? '' : ltaAnnual} onChange={e => setLtaAnnual(Number(e.target.value))} className="tv-input mt-1" placeholder="e.g. 50000" />
          </div>

          {/* Special allowance */}
          <div>
            <label className="tv-label">Special Allowance (Annual ₹)</label>
            <input aria-label="Special Allowance (Annual ₹)" type="number" value={specialAllowance === 0 ? '' : specialAllowance} onChange={e => setSpecialAllowance(Number(e.target.value))} className="tv-input mt-1" placeholder="Fully taxable" />
          </div>

          {/* Bonus */}
          <div>
            <label className="tv-label">Annual Bonus / ESOP Value (₹)</label>
            <input aria-label="Annual Bonus / ESOP Value (₹)" type="number" value={bonusAnnual === 0 ? '' : bonusAnnual} onChange={e => setBonusAnnual(Number(e.target.value))} className="tv-input mt-1" placeholder="Performance bonus" />
          </div>

          {/* Deductions for old regime */}
          {regime === 'old' && (
            <>
              <div>
                <label className="tv-label">80C Investments (₹)</label>
                <input aria-label="Section 80C deduction" type="number" value={ded80C === 0 ? '' : ded80C} onChange={e => setDed80C(Number(e.target.value))} className="tv-input mt-1" placeholder="Max ₹1.5L" />
              </div>
              <div>
                <label className="tv-label">80D Health Premium (₹)</label>
                <input aria-label="Section 80D deduction" type="number" value={ded80D === 0 ? '' : ded80D} onChange={e => setDed80D(Number(e.target.value))} className="tv-input mt-1" placeholder="Max ₹1L" />
              </div>
              <div>
                <label className="tv-label">NPS 80CCD(1B) (₹)</label>
                <input aria-label="NPS 80CCD(1B) deduction" type="number" value={dedNps === 0 ? '' : dedNps} onChange={e => setDedNps(Number(e.target.value))} className="tv-input mt-1" placeholder="Max ₹50k" />
              </div>
            </>
          )}
        </div>

        {/* Checkboxes row */}
        <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          {[
            { label: 'Opt-out of EPF', value: epfOptOut, onChange: setEpfOptOut },
            { label: 'Cap EPF at ₹1,800/month', value: epfCapped, onChange: setEpfCapped, disabled: epfOptOut },
            { label: 'Include Gratuity in CTC (4.81%)', value: includeGratuity, onChange: setIncludeGratuity },
          ].map(({ label, value, onChange, disabled }) => (
            <label key={label} className={`flex items-center gap-2 text-xs font-semibold select-none ${disabled ? 'text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>
              <input type="checkbox" checked={value} disabled={disabled} onChange={e => onChange(e.target.checked)} className="rounded text-indigo-600 h-4 w-4 dark:text-indigo-400" />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* ── TABS ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {[
          { key: 'ctc-to-inhand', label: 'CTC to In-Hand' },
          { key: 'inhand-to-ctc', label: 'In-Hand to CTC' },
          { key: 'hike-promo', label: 'Salary Hike' },
          { key: 'comparison', label: 'Compare Offers' },
        ].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key as SalaryTab)}
            className={`flex-1 min-w-[110px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${activeTab === t.key ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── CTC TO IN-HAND ────────────────────────────────────── */}
      {activeTab === 'ctc-to-inhand' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Yearly CTC</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1 dark:text-slate-400">
                <span>Annual Cost to Company (CTC)</span>
                <span className="text-indigo-600 dark:text-indigo-400">{fmtK(ctc)}</span>
              </div>
              <input aria-label="Annual Cost to Company (CTC)" type="range" min="100000" max="10000000" step="50000" value={ctc} onChange={e => setCtc(Number(e.target.value))} className="w-full accent-indigo-600" />
              <input aria-label="Annual CTC" type="number" value={ctc === 0 ? '' : ctc} onChange={e => setCtc(Number(e.target.value))} className="tv-input mt-2" placeholder="e.g. 1200000 (12 LPA)" />
            </div>
            <p className="text-[10px] text-slate-400">Calculations use FY {CURRENT_FISCAL_YEAR} progressive tax slabs. Standard deduction ₹75,000 (New) / ₹50,000 (Old) applied automatically.</p>
          </div>

          <div className="lg:col-span-8 space-y-5">
            {/* Hero cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Monthly In-Hand (Take-Home)</span>
                <div className="mt-1">
                  <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{fmtIN(breakdown.inHandMonthly)}</span>
                  <span className="text-xs text-slate-500 ml-1 dark:text-slate-400">/ month</span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-indigo-100 pt-3 text-[10px] text-slate-500 dark:border-indigo-900 dark:text-slate-400">
                  <div><span className="block">Annual Take-Home</span><span className="font-bold text-slate-800 dark:text-slate-200">{fmtK(breakdown.inHandAnnual)}</span></div>
                  <div><span className="block">Gross Salary</span><span className="font-bold text-slate-800 dark:text-slate-200">{fmtK(breakdown.grossSalary)}</span></div>
                  <div><span className="block">Effective Tax Rate</span><span className="font-bold text-orange-700 dark:text-orange-300">{breakdown.effectiveTaxRate.toFixed(1)}%</span></div>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase dark:text-slate-400">Annual Income Tax</div>
                  <div className="text-2xl font-bold text-red-500 mt-1">{fmtK(breakdown.incomeTax)}</div>
                  <div className="text-[10px] text-slate-400 mt-1">{fmtIN(Math.round(breakdown.incomeTax / 12))} / month</div>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-slate-100 overflow-hidden dark:bg-slate-800">
                  <div className="h-full bg-gradient-to-r from-red-400 to-orange-400 rounded-full" style={{ width: `${Math.min(100, breakdown.deductionFromCtcPct)}%` }} />
                </div>
                <div className="text-[10px] text-slate-400 mt-1">{breakdown.deductionFromCtcPct.toFixed(1)}% of gross deducted</div>
              </div>
            </div>

            {/* Full Payslip Breakdown */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Monthly Payslip Breakdown</h4>
                <CopyBtn value={ctcCopyText} />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {/* Earnings */}
                <div>
                  <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-2 dark:text-emerald-400">Earnings</div>
                  <div className="space-y-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    {[
                      { label: 'Basic Salary', annual: breakdown.basic, color: 'text-slate-700 font-semibold dark:text-slate-300' },
                      { label: `HRA (${hraCity === 'metro' ? '50' : '40'}% of basic)`, annual: breakdown.hra },
                      ...(mealAllowance > 0 ? [{ label: 'Meal / Food Allowance', annual: breakdown.mealAllowance }] : []),
                      ...(ltaAnnual > 0 ? [{ label: 'Leave Travel Allowance (LTA)', annual: breakdown.lta }] : []),
                      ...(specialAllowance > 0 ? [{ label: 'Special Allowance', annual: breakdown.specialAllowance }] : []),
                      ...(bonusAnnual > 0 ? [{ label: 'Bonus / Variable Pay', annual: breakdown.bonus }] : []),
                    ].map(({ label, annual, color }) => (
                      <div key={label} className="flex justify-between">
                        <span className={`font-sans ${color ?? 'text-slate-600 dark:text-slate-400'}`}>{label}</span>
                        <div className="text-right">
                          <span>{fmtIN(Math.round(annual / 12))}</span>
                          <span className="text-slate-400 ml-1">/ mo</span>
                        </div>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-800 dark:border-slate-800 dark:text-slate-200">
                      <span className="font-sans">Gross Salary</span>
                      <span>{fmtIN(Math.round(breakdown.grossSalary / 12))} / mo</span>
                    </div>
                  </div>
                </div>

                {/* Deductions */}
                <div>
                  <div className="text-[10px] font-bold text-red-500 uppercase tracking-wider mb-2">Deductions</div>
                  <div className="space-y-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    {[
                      ...(!epfOptOut ? [{ label: `Employee PF (12% basic${epfCapped ? ', capped' : ''})`, annual: breakdown.employeePF }] : []),
                      { label: 'Professional Tax', annual: breakdown.profTax },
                      ...(breakdown.hraExemption > 0 && regime === 'old' ? [{ label: 'HRA Exemption (−)', annual: -breakdown.hraExemption, color: 'text-emerald-600 dark:text-emerald-400' }] : []),
                      ...(breakdown.mealExemption > 0 && regime === 'old' ? [{ label: 'Meal Exemption (−)', annual: -breakdown.mealExemption, color: 'text-emerald-600 dark:text-emerald-400' }] : []),
                      ...(breakdown.ltaExemption > 0 && regime === 'old' ? [{ label: 'LTA Exemption (−)', annual: -breakdown.ltaExemption, color: 'text-emerald-600 dark:text-emerald-400' }] : []),
                      { label: `Std Deduction (${regime === 'new' ? '₹75k new' : '₹50k old'}) (−)`, annual: -breakdown.stdDeduction, color: 'text-emerald-600 dark:text-emerald-400' },
                      ...(regime === 'old' && breakdown.totalDeductions80C > 0 ? [{ label: '80C Investments (−)', annual: -breakdown.totalDeductions80C, color: 'text-emerald-600 dark:text-emerald-400' }] : []),
                      ...(regime === 'old' && breakdown.totalDeductions80D > 0 ? [{ label: '80D Health Premium (−)', annual: -breakdown.totalDeductions80D, color: 'text-emerald-600 dark:text-emerald-400' }] : []),
                      ...(regime === 'old' && breakdown.totalDeductionsNps > 0 ? [{ label: '80CCD(1B) NPS (−)', annual: -breakdown.totalDeductionsNps, color: 'text-emerald-600 dark:text-emerald-400' }] : []),
                      { label: 'Taxable Income', annual: breakdown.taxableIncome, color: 'text-orange-700 font-semibold font-sans dark:text-orange-300' },
                      { label: 'Income Tax (incl. cess)', annual: breakdown.incomeTax, color: 'text-red-600 font-bold font-sans dark:text-red-400' },
                    ].map(({ label, annual, color }) => (
                      <div key={label} className="flex justify-between">
                        <span className={`font-sans ${color ?? 'text-slate-600 dark:text-slate-400'}`}>{label}</span>
                        <div className="text-right">
                          <span className={color ?? ''}>{fmtIN(Math.abs(Math.round(annual / 12)))}</span>
                          <span className="text-slate-400 ml-1">/ mo</span>
                        </div>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-indigo-700 dark:border-slate-800 dark:text-indigo-300">
                      <span className="font-sans">Monthly In-Hand</span>
                      <span>{fmtIN(breakdown.inHandMonthly)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

              {/* Salary Split Donut Chart */}
              {(() => {
                const takeHome = breakdown.inHandAnnual;
                const epf = breakdown.employeePF;
                const tax = breakdown.incomeTax;
                const profTaxAmt = breakdown.profTax;
                const gross = breakdown.grossSalary;
                if (gross <= 0) return null;
                const segments = [
                  { label: 'Take-Home', value: takeHome, color: '#0ea5e9' },
                  { label: 'Income Tax', value: tax, color: '#f97316' },
                  { label: 'PF (Employee)', value: epf, color: '#10b981' },
                  { label: 'Prof. Tax', value: profTaxAmt, color: '#94a3b8' },
                ].filter(s => s.value > 0);
                const total = segments.reduce((s, x) => s + x.value, 0);
                const R = 60; const cx = 80; const cy = 80; const stroke = 28;
                let cumPct = 0;
                const polarToXY = (pct: number, r: number) => {
                  const angle = (pct * 360 - 90) * (Math.PI / 180);
                  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
                };
                return (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-4 dark:text-slate-300">Salary Split</h4>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                      <svg viewBox="0 0 160 160" className="w-36 h-36 shrink-0" role="img" aria-label="Salary split chart">
                        {segments.map((seg, i) => {
                          const pct = seg.value / total;
                          const startPct = cumPct;
                          cumPct += pct;
                          const s = polarToXY(startPct, R);
                          const e = polarToXY(cumPct - 0.001, R);
                          const large = pct > 0.5 ? 1 : 0;
                          const path = `M ${cx} ${cy} L ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${R} ${R} 0 ${large} 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)} Z`;
                          return <path key={i} d={path} fill={seg.color} opacity="0.88" />;
                        })}
                        <circle cx={cx} cy={cy} r={R - stroke} fill="white" />
                        <text x={cx} y={cy - 5} textAnchor="middle" fontSize="9" fill="#64748b" fontWeight="700">Take-Home</text>
                        <text x={cx} y={cy + 9} textAnchor="middle" fontSize="10" fill="#0ea5e9" fontWeight="900">
                          {((takeHome / total) * 100).toFixed(0)}%
                        </text>
                      </svg>
                      <div className="flex flex-col gap-2 text-[11px] w-full">
                        {segments.map((seg, i) => (
                          <div key={i} className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                              <span className="text-slate-600 dark:text-slate-400">{seg.label}</span>
                            </div>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{fmtK(seg.value)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

            {/* EPF + Gratuity note */}
            {(!epfOptOut || includeGratuity) && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-[11px] text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900">
                <strong>Employer contributions (not in take-home but part of CTC):</strong>
                {!epfOptOut && ` Employer PF: ${fmtIN(Math.round(breakdown.employerPF / 12))}/mo`}
                {includeGratuity && ` · Gratuity accrual: ${fmtIN(Math.round(breakdown.gratuity / 12))}/mo (receivable after 5 years of service)`}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── IN-HAND TO CTC ────────────────────────────────────── */}
      {activeTab === 'inhand-to-ctc' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Target Monthly Salary</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1 dark:text-slate-400">
                <span>Desired Monthly In-Hand</span>
                <span className="text-indigo-600 dark:text-indigo-400">{fmtIN(targetInHand)}</span>
              </div>
              <input aria-label="Desired Monthly In-Hand" type="range" min="20000" max="500000" step="2000" value={targetInHand} onChange={e => setTargetInHand(Number(e.target.value))} className="w-full accent-indigo-600" />
              <input aria-label="Desired monthly in-hand" type="number" value={targetInHand === 0 ? '' : targetInHand} onChange={e => setTargetInHand(Number(e.target.value))} className="tv-input mt-2" placeholder="e.g. 80000 (₹80k / month)" />
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-[11px] text-slate-500 dark:bg-slate-950/40 dark:border-slate-800 dark:text-slate-400">
              Uses binary search to compute the exact annual CTC package required to deliver your target take-home under the selected tax regime and salary structure.
            </div>
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Required Annual CTC ({regime === 'new' ? 'New' : 'Old'} Regime)</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{fmtIN(reverseResult.ctc)}</span>
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">({(reverseResult.ctc / 100000).toFixed(2)} LPA)</span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-indigo-100/50 pt-4 text-[10px] text-slate-500 dark:border-indigo-900 dark:text-slate-400">
                <div><span className="block">Monthly Gross</span><span className="font-bold text-slate-800 dark:text-slate-200">{fmtIN(Math.round(reverseResult.breakdown.grossSalary / 12))}</span></div>
                <div><span className="block">Monthly Tax</span><span className="font-bold text-red-500">{fmtIN(Math.round(reverseResult.breakdown.incomeTax / 12))}</span></div>
                <div><span className="block">Monthly EPF</span><span className="font-bold text-slate-800 dark:text-slate-200">{fmtIN(Math.round(reverseResult.breakdown.employeePF / 12))}</span></div>
                <div><span className="block">HRA Exemption</span><span className="font-bold text-emerald-600 dark:text-emerald-400">{fmtIN(reverseResult.breakdown.hraExemption)}/yr</span></div>
                <div><span className="block">Taxable Income</span><span className="font-bold text-slate-800 dark:text-slate-200">{fmtK(reverseResult.breakdown.taxableIncome)}</span></div>
                <div><span className="block">Effective Tax Rate</span><span className="font-bold text-orange-700 dark:text-orange-300">{reverseResult.breakdown.effectiveTaxRate.toFixed(1)}%</span></div>
              </div>
              <div className="mt-4 flex justify-end">
                <CopyBtn value={`Required CTC for ₹${targetInHand.toLocaleString('en-IN')}/month in-hand: ${fmtIN(reverseResult.ctc)} (${regime} regime)`} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── HIKE & PROMOTION ──────────────────────────────────── */}
      {activeTab === 'hike-promo' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Salary Hike Details</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1 dark:text-slate-400">
                <span>Current Annual CTC</span>
                <span className="text-indigo-600 dark:text-indigo-400">{fmtK(hikeCtc)}</span>
              </div>
              <input aria-label="Current Annual CTC" type="range" min="100000" max="10000000" step="50000" value={hikeCtc} onChange={e => setHikeCtc(Number(e.target.value))} className="w-full accent-indigo-600" />
              <input aria-label="Current annual CTC" type="number" value={hikeCtc === 0 ? '' : hikeCtc} onChange={e => setHikeCtc(Number(e.target.value))} className="tv-input mt-2" placeholder="Current CTC (annual)" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1 dark:text-slate-400">
                <span>Hike Percentage</span>
                <span className="text-indigo-600 dark:text-indigo-400">{hikePct}%</span>
              </div>
              <input aria-label="Hike Percentage" type="range" min="0" max="100" step="1" value={hikePct} onChange={e => setHikePct(Number(e.target.value))} className="w-full accent-indigo-600" />
              <input aria-label="Hike percentage" type="number" value={hikePct === 0 ? '' : hikePct} onChange={e => setHikePct(Number(e.target.value))} className="tv-input mt-2" placeholder="e.g. 15 for 15%" />
            </div>
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 shadow-sm dark:border-emerald-900 dark:from-emerald-950/40 dark:to-teal-950/40">
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest dark:text-emerald-400">New Annual CTC</span>
                <div className="mt-1 text-3xl font-bold text-emerald-700 dark:text-emerald-300">{fmtK(hikeResults.newCtc)}</div>
                <div className="text-[11px] text-slate-500 mt-2 dark:text-slate-400">Increment: +{fmtK(hikeResults.hikeAmount)}</div>
              </div>
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest dark:text-indigo-400">Monthly In-Hand Increase</span>
                <div className="mt-1 text-3xl font-bold text-indigo-700 dark:text-indigo-300">+{fmtIN(hikeResults.monthlyIncrease)}</div>
                <div className="text-[11px] text-slate-500 mt-2 dark:text-slate-400">New take-home: {fmtIN(hikeResults.next.inHandMonthly)} / mo</div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Before vs After Hike</h4>
                <CopyBtn value={`Hike Analysis: Current CTC ${fmtK(hikeCtc)} → New CTC ${fmtK(hikeResults.newCtc)} (+${hikePct}%)\nCurrent In-Hand: ${fmtIN(hikeResults.current.inHandMonthly)}/mo → New: ${fmtIN(hikeResults.next.inHandMonthly)}/mo (+${fmtIN(hikeResults.monthlyIncrease)})`} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] dark:border-slate-800">
                      <th className="pb-2 text-left">Metric</th>
                      <th className="pb-2 text-right">Current</th>
                      <th className="pb-2 text-right text-indigo-600 dark:text-indigo-400">After {hikePct}% Hike</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {[
                      { label: 'Annual CTC', cur: hikeResults.current.ctc, next: hikeResults.next.ctc },
                      { label: 'Gross Monthly Salary', cur: hikeResults.current.grossSalary / 12, next: hikeResults.next.grossSalary / 12 },
                      { label: 'Monthly Employee PF', cur: hikeResults.current.employeePF / 12, next: hikeResults.next.employeePF / 12 },
                      { label: 'Annual Income Tax', cur: hikeResults.current.incomeTax, next: hikeResults.next.incomeTax },
                      { label: 'Monthly In-Hand', cur: hikeResults.current.inHandMonthly, next: hikeResults.next.inHandMonthly },
                      { label: 'Effective Tax Rate', cur: hikeResults.current.effectiveTaxRate, next: hikeResults.next.effectiveTaxRate, isRate: true },
                    ].map(({ label, cur, next, isRate }) => (
                      <tr key={label} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                        <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">{label}</td>
                        <td className="py-2.5 text-right">{isRate ? `${cur.toFixed(1)}%` : fmtIN(Math.round(cur))}</td>
                        <td className="py-2.5 text-right font-bold text-indigo-700 dark:text-indigo-300">{isRate ? `${next.toFixed(1)}%` : fmtIN(Math.round(next))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── COMPARE OFFERS ────────────────────────────────────── */}
      {activeTab === 'comparison' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Salary Offer Details</h3>
            <div>
              <label className="tv-label">Offer A — Annual CTC</label>
              <input aria-label="Offer A — Annual CTC" type="number" value={ctcA === 0 ? '' : ctcA} onChange={e => setCtcA(Number(e.target.value))} className="tv-input mt-1" placeholder="e.g. 1000000 (10 LPA)" />
            </div>
            <div>
              <label className="tv-label">Offer B — Annual CTC</label>
              <input aria-label="Offer B — Annual CTC" type="number" value={ctcB === 0 ? '' : ctcB} onChange={e => setCtcB(Number(e.target.value))} className="tv-input mt-1" placeholder="e.g. 1200000 (12 LPA)" />
            </div>
            <p className="text-[10px] text-slate-400">Both offers use the same salary structure settings configured above.</p>
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Winner</span>
              <div className="mt-2 text-xl font-bold text-slate-800 dark:text-slate-200">
                <span className="text-indigo-700 dark:text-indigo-300">{comparisonResults.winner}</span> gives higher take-home by{' '}
                <span className="text-emerald-600 dark:text-emerald-400">{fmtIN(comparisonResults.diff)} / month</span>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-6 border-t border-indigo-100/50 pt-5 dark:border-indigo-900">
                {[
                  { label: 'Offer A', bd: comparisonResults.bA },
                  { label: 'Offer B', bd: comparisonResults.bB },
                ].map(({ label, bd }) => (
                  <div key={label}>
                    <div className="text-[10px] uppercase font-bold text-slate-400 mb-2">{label}</div>
                    <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                      <div className="flex justify-between"><span>Annual CTC</span><span className="font-bold">{fmtK(bd.ctc)}</span></div>
                      <div className="flex justify-between"><span>Gross Monthly</span><span className="font-bold">{fmtIN(Math.round(bd.grossSalary / 12))}</span></div>
                      <div className="flex justify-between"><span>Annual Tax</span><span className="font-bold text-red-500">{fmtK(bd.incomeTax)}</span></div>
                      <div className="flex justify-between"><span>Effective Rate</span><span className="font-bold text-orange-700 dark:text-orange-300">{bd.effectiveTaxRate.toFixed(1)}%</span></div>
                      <div className="flex justify-between border-t border-indigo-100 pt-1.5 dark:border-indigo-900"><span className="font-semibold">Monthly In-Hand</span><span className="font-bold text-indigo-700 text-sm dark:text-indigo-300">{fmtIN(bd.inHandMonthly)}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── FAQ ───────────────────────────────────────────────── */}
      <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none dark:text-slate-200">
          <span>Salary Structure, HRA & Tax FAQs</span>
          <ChevronDown className="h-5 w-5 text-slate-500 transition-transform duration-300 group-open:rotate-180 dark:text-slate-400" />
        </summary>
        <div className="mt-6 border-t border-slate-100 pt-6 space-y-4 text-sm text-slate-600 leading-relaxed dark:border-slate-800 dark:text-slate-400">
          {[
            { q: 'How is HRA exemption calculated?', a: 'HRA exemption = Minimum of: (a) Actual HRA received from employer, (b) Rent paid − 10% of basic salary, (c) 50% of basic (metro cities like Mumbai, Delhi, Chennai, Kolkata) or 40% (all other cities). If you don\'t pay rent, HRA is fully taxable.' },
            { q: 'What is the meal card / food allowance exemption?', a: 'Meal vouchers (sodexo, meal cards) are exempt from tax up to ₹50 per meal × 2 meals per working day × ~22 days = ₹2,200/month (₹26,400/year). Amounts above this limit are fully taxable.' },
            { q: 'Should I opt for New or Old Tax Regime?', a: 'The New Regime generally benefits those with fewer deductions. If your total exemptions and deductions (80C + 80D + HRA + home loan) exceed roughly ₹4–5L, the Old Regime typically saves more. For most first-time employees, the New Regime is simpler and often beneficial.' },
            { q: 'What is EPF and why is it deducted?', a: 'EPF (Employee Provident Fund) requires both you and your employer to contribute 12% of basic salary each month. Your contribution (employee PF) is deducted from your salary. Employer PF is paid separately over and above. The combined corpus earns ~8.25% p.a. and is accessible on retirement or resignation after 5 years.' },
            { q: 'What is the difference between CTC, Gross, and In-Hand salary?', a: 'CTC (Cost to Company) is total employer expenditure = your salary + employer PF + gratuity. Gross Salary = CTC − employer PF − gratuity = what you see on your payslip total. In-Hand (Net) = Gross − employee PF − professional tax − income tax = what you actually receive in your bank account.' },
          ].map((f, i) => (
            <div key={i}>
              <h5 className="font-semibold text-slate-700 text-xs dark:text-slate-300">{f.q}</h5>
              <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">{f.a}</p>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
