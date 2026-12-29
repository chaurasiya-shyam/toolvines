/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { parseRate, parseYears } from '@/lib/finance/limits';
import { useMemo, useState, useEffect, useRef } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { FileDown, ChevronDown, BookOpen, Calculator, Coins, TrendingUp, Target, Info } from 'lucide-react';
import type { ToolRendererProps } from '@/components/tools/registry-types';

// ─── Formatters ───────────────────────────────────────────────────────────────
const fmtINR = (num: number) => {
  if (num >= 10000000) return `₹ ${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Crore`;
  if (num >= 100000) return `₹ ${(num / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
  return `₹ ${Math.round(num).toLocaleString('en-IN')}`;
};
const fmtINRShort = (num: number) => {
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(0)}K`;
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
};

// ─── Types ────────────────────────────────────────────────────────────────────
type InvestType = 'sip' | 'lumpsum' | 'stepup';

// ─── SVG Growth Chart ─────────────────────────────────────────────────────────
function GrowthChart({ invested: investedArr, wealth: wealthArr }: { invested: number[]; wealth: number[] }) {
  if (wealthArr.length < 2) return null;

  const W = 560;
  const H = 200;
  const PAD = { top: 24, right: 16, bottom: 32, left: 68 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const n = wealthArr.length;
  const maxY = Math.max(...wealthArr, 1);

  const xS = (i: number) => PAD.left + (i / (n - 1)) * cW;
  const yS = (v: number) => PAD.top + cH - Math.min((v / maxY) * cH, cH);

  // Wealth area
  const wealthPath = wealthArr.map((v, i) => `${i === 0 ? 'M' : 'L'}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(' ');
  const wealthArea = `${wealthPath} L${xS(n - 1).toFixed(1)},${(PAD.top + cH).toFixed(1)} L${xS(0).toFixed(1)},${(PAD.top + cH).toFixed(1)} Z`;

  // Invested area
  const investedPath = investedArr.map((v, i) => `${i === 0 ? 'M' : 'L'}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(' ');
  const investedArea = `${investedPath} L${xS(n - 1).toFixed(1)},${(PAD.top + cH).toFixed(1)} L${xS(0).toFixed(1)},${(PAD.top + cH).toFixed(1)} Z`;

  const yTickVals = [0, 0.25, 0.5, 0.75, 1].map((f) => maxY * f);
  const xStep = Math.max(1, Math.floor(n / 5));
  const xTickIdxs = [...new Set([0, ...Array.from({ length: n }, (_, i) => i).filter((i) => i % xStep === 0), n - 1])];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 dark:text-slate-300">
        <TrendingUp className="h-4 w-4 text-indigo-500" />
        Wealth Growth Chart
      </h3>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Wealth growth chart showing invested amount and estimated maturity value over years"
      >
        {yTickVals.map((v) => {
          const y = yS(v);
          return (
            <g key={v}>
              <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x={PAD.left - 5} y={y + 4} textAnchor="end" fontSize="9" fill="#94a3b8" fontFamily="sans-serif">
                {fmtINRShort(v)}
              </text>
            </g>
          );
        })}

        {/* Wealth area (green) */}
        <path d={wealthArea} fill="rgba(16,185,129,0.12)" />
        <path d={wealthPath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinejoin="round" />

        {/* Invested area (blue) */}
        <path d={investedArea} fill="rgba(27, 138, 104,0.15)" />
        <path d={investedPath} fill="none" stroke="#0ea5e9" strokeWidth="2" strokeLinejoin="round" strokeDasharray="5,3" />

        {xTickIdxs.map((i) => (
          <text key={i} x={xS(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="sans-serif">
            Yr{i + 1}
          </text>
        ))}

        {/* Legend */}
        <rect x={PAD.left} y={6} width="8" height="8" fill="#10b981" rx="2" />
        <text x={PAD.left + 12} y={14} fontSize="9" fill="#64748b" fontFamily="sans-serif">Maturity Value</text>
        <rect x={PAD.left + 110} y={6} width="8" height="8" fill="#0ea5e9" rx="2" />
        <text x={PAD.left + 122} y={14} fontSize="9" fill="#64748b" fontFamily="sans-serif">Amount Invested</text>
      </svg>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function SipCalculator({ tool }: ToolRendererProps) {
  const preset = useToolPreset();
  const [investType, setInvestType] = useState<InvestType>('sip');

  // SIP / Lumpsum inputs
  const [monthlyInvest, setMonthlyInvest] = useState<number>(10000);
  const [returnRate, setReturnRate] = useState<number>(12);
  const [tenureYears, setTenureYears] = useState<number>(15);

  // Step-up SIP
  const [stepUpPct, setStepUpPct] = useState<number>(10);

  // Goal-based
  const [goalAmount, setGoalAmount] = useState<number>(10000000); // 1 Crore

  // Inflation
  const [inflationRate, setInflationRate] = useState<number>(6);
  const [showInflation, setShowInflation] = useState(false);

  // LTCG
  const [showLtcg, setShowLtcg] = useState(false);

  const isInitialMount = useRef(true);

  // URL sync — read
  useEffect(() => {
    const params = readToolQuery(preset);
    const qInvest = params.get('invest');
    const qRate = params.get('rate');
    const qTenure = params.get('tenure');
    const qType = params.get('type');
    if (qInvest && !isNaN(Number(qInvest))) setMonthlyInvest(Number(qInvest));
    if (qRate && !isNaN(Number(qRate))) setReturnRate(Number(qRate));
    if (qTenure && !isNaN(Number(qTenure))) setTenureYears(parseYears(qTenure));
    if (qType === 'sip' || qType === 'lumpsum' || qType === 'stepup') setInvestType(qType);
  }, [preset]);

  // URL sync — write (only after user interacts)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const params = new URLSearchParams(window.location.search);
    params.set('invest', monthlyInvest.toString());
    params.set('rate', returnRate.toString());
    params.set('tenure', tenureYears.toString());
    params.set('type', investType);
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, [monthlyInvest, returnRate, tenureYears, investType]);

  // Input config based on type
  const inputConfig = useMemo(() => {
    if (investType === 'lumpsum') {
      return { label: 'Total Lumpsum Investment', min: 1000, max: 5000000, step: 1000, placeholder: 'One-time lumpsum amount' };
    }
    return { label: investType === 'stepup' ? 'Starting Monthly SIP' : 'Monthly Investment', min: 500, max: 250000, step: 500, placeholder: 'Monthly investment amount' };
  }, [investType]);

  // ─── Core SIP/Lumpsum/StepUp calculation ────────────────────────────────
  const sipResults = useMemo(() => {
    const P = monthlyInvest;
    const r = returnRate / 100;
    const n = tenureYears;

    if (P <= 0 || r < 0 || n <= 0) {
      return { wealth: 0, invested: 0, gains: 0, investedPct: 50, gainsPct: 50, schedule: [] as { year: number; invested: number; gains: number; balance: number }[] };
    }

    let wealth = 0;
    let invested = 0;
    const schedule: { year: number; invested: number; gains: number; balance: number }[] = [];

    if (investType === 'sip') {
      const monthlyRate = returnRate / 12 / 100;
      const totalMonths = n * 12;
      wealth = monthlyRate === 0
        ? P * totalMonths
        : P * ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate) * (1 + monthlyRate);
      invested = P * totalMonths;
      for (let y = 1; y <= n; y++) {
        const months = y * 12;
        const yrWealth = monthlyRate === 0 ? P * months : P * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
        const yrInvested = P * months;
        schedule.push({ year: y, invested: yrInvested, gains: Math.max(0, yrWealth - yrInvested), balance: yrWealth });
      }
    } else if (investType === 'lumpsum') {
      wealth = P * Math.pow(1 + r, n);
      invested = P;
      for (let y = 1; y <= n; y++) {
        const yrWealth = P * Math.pow(1 + r, y);
        schedule.push({ year: y, invested: P, gains: Math.max(0, yrWealth - P), balance: yrWealth });
      }
    } else {
      // Step-up SIP
      const monthlyRate = returnRate / 12 / 100;
      const stepFactor = stepUpPct / 100;
      let totalWealth = 0;
      let totalInvested = 0;
      let currentSIP = P;
      for (let y = 1; y <= n; y++) {
        // Wealth from this year's SIP for remaining years
        const remainingMonths = (n - y + 1) * 12;
        const yrContribWealth = monthlyRate === 0
          ? currentSIP * 12 * (n - y + 1)
          : currentSIP * ((Math.pow(1 + monthlyRate, remainingMonths) - 1) / monthlyRate) * (1 + monthlyRate);
        totalInvested += currentSIP * 12;
        const yrTotalWealth = y === n ? totalWealth + yrContribWealth : 0; // approximate at end
        schedule.push({ year: y, invested: Math.round(totalInvested), gains: 0, balance: 0 });
        currentSIP = Math.round(currentSIP * (1 + stepFactor));
      }
      // Recalculate properly
      currentSIP = P;
      let balance = 0;
      let invSum = 0;
      const monthlyRate2 = returnRate / 12 / 100;
      for (let y = 1; y <= n; y++) {
        for (let m = 0; m < 12; m++) {
          balance = balance * (1 + monthlyRate2) + currentSIP;
          invSum += currentSIP;
        }
        schedule[y - 1] = { year: y, invested: Math.round(invSum), gains: Math.max(0, Math.round(balance - invSum)), balance: Math.round(balance) };
        currentSIP = Math.round(currentSIP * (1 + stepFactor));
      }
      wealth = balance;
      invested = invSum;
    }

    const gains = Math.max(0, wealth - invested);
    const investedPct = wealth > 0 ? Math.round((invested / wealth) * 100) : 100;
    return { wealth: Math.round(wealth), invested: Math.round(invested), gains: Math.round(gains), investedPct, gainsPct: 100 - investedPct, schedule };
  }, [monthlyInvest, returnRate, tenureYears, investType, stepUpPct]);

  // ─── Goal-based reverse SIP ──────────────────────────────────────────────
  const goalSIP = useMemo(() => {
    const r = returnRate / 12 / 100;
    const n = tenureYears * 12;
    if (goalAmount <= 0 || r < 0 || n <= 0) return { sip: 0, lumpsum: 0 };
    // SIP needed (at 0% the goal is simply split over the months)
    const sip = r === 0 ? goalAmount / n : (goalAmount * r) / (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
    // Lumpsum needed
    const lumpsum = goalAmount / Math.pow(1 + returnRate / 100, tenureYears);
    return { sip: Math.ceil(sip), lumpsum: Math.ceil(lumpsum) };
  }, [goalAmount, returnRate, tenureYears]);

  // ─── Inflation-adjusted value ────────────────────────────────────────────
  const inflationAdjusted = useMemo(() => {
    const realValue = sipResults.wealth / Math.pow(1 + inflationRate / 100, tenureYears);
    return Math.round(realValue);
  }, [sipResults.wealth, inflationRate, tenureYears]);

  // ─── Benchmark comparison ────────────────────────────────────────────────
  const benchmarks = useMemo(() => {
    const P = monthlyInvest;
    const n = tenureYears;
    if (P <= 0 || n <= 0) return [];
    const calcSIP = (rate: number) => {
      const monthlyRate = rate / 12 / 100;
      const totalMonths = n * 12;
      return monthlyRate === 0 ? P * totalMonths : P * ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate) * (1 + monthlyRate);
    };
    return [
      { name: 'Fixed Deposit (FD)', rate: 7, wealth: Math.round(calcSIP(7)), color: 'text-slate-600 dark:text-slate-400' },
      { name: 'PPF', rate: 7.1, wealth: Math.round(calcSIP(7.1)), color: 'text-blue-600 dark:text-blue-400' },
      { name: 'NPS (Tier I)', rate: 10, wealth: Math.round(calcSIP(10)), color: 'text-violet-600 dark:text-violet-400' },
      { name: `Your Rate (${returnRate}%)`, rate: returnRate, wealth: sipResults.wealth, color: 'text-emerald-600 dark:text-emerald-400' },
    ].sort((a, b) => a.wealth - b.wealth);
  }, [monthlyInvest, tenureYears, returnRate, sipResults.wealth]);

  // ─── LTCG Tax ────────────────────────────────────────────────────────────
  const ltcgTax = useMemo(() => {
    const totalGains = sipResults.gains;
    const exemption = 125000; // one yearly exemption: all units sold together
    const taxableGains = Math.max(0, totalGains - exemption);
    const ltcgAmount = Math.round(taxableGains * 0.125);
    const postTaxWealth = sipResults.wealth - ltcgAmount;
    return { taxableGains: Math.round(taxableGains), ltcgAmount, postTaxWealth: Math.round(postTaxWealth) };
  }, [sipResults.gains, sipResults.wealth]);

  const sipCopy = investType === 'sip'
    ? `SIP Investment Projections\nMonthly Investment: ₹ ${monthlyInvest.toLocaleString('en-IN')}\nExpected Return: ${returnRate}%\nTenure: ${tenureYears} Years\nTotal Invested: ${fmtINR(sipResults.invested)}\nEst. Wealth: ${fmtINR(sipResults.wealth)}\nEst. Gains: ${fmtINR(sipResults.gains)}`
    : investType === 'stepup'
    ? `Step-Up SIP Projections\nStarting SIP: ₹ ${monthlyInvest.toLocaleString('en-IN')}\nAnnual Step-Up: ${stepUpPct}%\nExpected Return: ${returnRate}%\nTenure: ${tenureYears} Years\nEst. Wealth: ${fmtINR(sipResults.wealth)}`
    : `Lumpsum Investment Projections\nOne-Time Investment: ₹ ${monthlyInvest.toLocaleString('en-IN')}\nExpected Return: ${returnRate}%\nTenure: ${tenureYears} Years\nEst. Wealth: ${fmtINR(sipResults.wealth)}`;

  const exportToCsv = () => {
    const headers = ['Year', 'Total Invested (INR)', 'Estimated Maturity Value (INR)', 'Estimated Capital Gains (INR)'];
    const rows = sipResults.schedule.map((row) => [
      `Year ${row.year}`,
      Math.round(row.invested).toString(),
      Math.round(row.balance).toString(),
      Math.round(row.gains).toString(),
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${investType}_growth_projection_${monthlyInvest}_${tenureYears}yrs.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── Inputs ──────────────────────────────────────────────────────── */}
        <div className="lg:col-span-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your investment</h3>
            </div>
          </div>

          {/* Investment type selector */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1.5 rounded-2xl dark:bg-slate-800">
            {([
              { key: 'sip', label: 'Monthly SIP' },
              { key: 'lumpsum', label: 'Lumpsum' },
              { key: 'stepup', label: 'Step-Up SIP' },
            ] as const).map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setInvestType(key);
                  if (key === 'lumpsum' && monthlyInvest < 1000) setMonthlyInvest(100000);
                  if (key !== 'lumpsum' && monthlyInvest > 250000) setMonthlyInvest(25000);
                }}
                className={`py-2 px-2 text-center text-xs font-bold rounded-xl transition cursor-pointer select-none ${investType === key ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Investment amount */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
              <span className="font-bold text-slate-700 dark:text-slate-300">{inputConfig.label}</span>
              <span className="text-indigo-600 font-bold dark:text-indigo-400">{fmtINR(monthlyInvest)}</span>
            </div>
            <input
              type="range"
              min={inputConfig.min}
              max={inputConfig.max}
              step={inputConfig.step}
              value={monthlyInvest}
              onChange={(e) => setMonthlyInvest(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
              aria-label="Investment amount slider"
            />
            <input aria-label="Monthly investment"
              type="number"
              value={monthlyInvest === 0 ? '' : monthlyInvest}
              onChange={(e) => setMonthlyInvest(Number(e.target.value))}
              className="tv-input"
              min="0"
              placeholder={inputConfig.placeholder}
            />
          </div>

          {/* Step-up % (step-up mode only) */}
          {investType === 'stepup' && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span className="font-bold text-slate-700 dark:text-slate-300">Increase every year by (%)</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">{stepUpPct}% / yr</span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                step={1}
                value={stepUpPct}
                onChange={(e) => setStepUpPct(Number(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
                aria-label="Annual step-up increment percentage slider"
              />
              <input aria-label="Yearly step-up percentage"
                type="number"
                value={stepUpPct === 0 ? '' : stepUpPct}
                onChange={(e) => setStepUpPct(Number(e.target.value))}
                className="tv-input"
                step="1"
                min="1"
                placeholder="Step-up percentage"
              />
            </div>
          )}

          {/* Expected return rate */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
              <span className="font-bold text-slate-700 dark:text-slate-300">Expected Return Rate (p.a.)</span>
              <span className="text-indigo-600 font-bold dark:text-indigo-400">{returnRate}%</span>
            </div>
            <input
              type="range"
              min="1"
              max="35"
              step="0.5"
              value={returnRate}
              onChange={(e) => setReturnRate(parseRate(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
              aria-label="Expected return rate slider"
            />
            <input aria-label="Return rate"
              type="number"
              value={returnRate === 0 ? '' : returnRate}
              onChange={(e) => setReturnRate(parseRate(e.target.value))}
              className="tv-input"
              step="0.1"
              min="0"
              placeholder="Expected returns %"
            />
          </div>

          {/* Tenure */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
              <span className="font-bold text-slate-700 dark:text-slate-300">Years</span>
              <span className="text-indigo-600 font-bold dark:text-indigo-400">{tenureYears} Years</span>
            </div>
            <input
              type="range"
              min="1"
              max="40"
              step="1"
              value={tenureYears}
              onChange={(e) => setTenureYears(parseYears(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
              aria-label="Investment tenure slider"
            />
            <input aria-label="Tenure in years"
              type="number"
              value={tenureYears === 0 ? '' : tenureYears}
              onChange={(e) => setTenureYears(parseYears(e.target.value))}
              className="tv-input"
              min="1"
              placeholder="Tenure in years"
            />
          </div>
        </div>

        {/* ── Outputs ──────────────────────────────────────────────────────── */}
        <div className="lg:col-span-6 space-y-6">
          {/* Main result */}
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">You could have</span>
            <div className="mt-1">
              <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{fmtINR(sipResults.wealth)}</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs dark:border-indigo-900">
              <div>
                <span className="block text-slate-500 font-sans dark:text-slate-400">Total Invested</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{fmtINR(sipResults.invested)}</span>
              </div>
              <div>
                <span className="block text-slate-500 font-sans dark:text-slate-400">Estimated Gains</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{fmtINR(sipResults.gains)}</span>
              </div>
            </div>
            {/* Progress bar */}
            <div className="mt-5 space-y-2">
              <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                <div style={{ width: `${sipResults.investedPct}%` }} className="bg-indigo-600 transition-all duration-500" />
                <div style={{ width: `${sipResults.gainsPct}%` }} className="bg-emerald-500 transition-all duration-500" />
              </div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                <span>Invested: {sipResults.investedPct}%</span>
                <span>Gains: {sipResults.gainsPct}%</span>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <CopyBtn value={sipCopy} />
            </div>
          </div>

          {/* Inflation-adjusted section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 dark:text-slate-300">
                <Info className="h-3.5 w-3.5 text-amber-500" /> Inflation-Adjusted Value
              </h3>
              <button type="button" onClick={() => setShowInflation((v) => !v)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition dark:text-indigo-400 dark:hover:text-indigo-300">
                {showInflation ? 'Hide' : 'Configure'}
              </button>
            </div>
            {showInflation && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <label htmlFor="inflation-rate" className="font-bold">Prices rise each year by (%)</label>
                  <span className="text-amber-600 font-bold dark:text-amber-400">{inflationRate}%</span>
                </div>
                <input id="inflation-rate" type="range" min="1" max="15" step="0.5" value={inflationRate} onChange={(e) => setInflationRate(parseRate(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-amber-500 cursor-pointer dark:bg-slate-800" aria-label="Inflation rate slider" />
                <input aria-label="Inflation rate" type="number" placeholder="0" value={inflationRate === 0 ? '' : inflationRate} onChange={(e) => setInflationRate(parseRate(e.target.value))} className="tv-input" step="0.5" min="0" />
              </div>
            )}
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-700 dark:text-amber-300">{fmtINR(inflationAdjusted)}</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">in today&apos;s money</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-normal">
              At {inflationRate}% inflation, your {fmtINR(sipResults.wealth)} corpus after {tenureYears} years is worth ~{fmtINR(inflationAdjusted)} in today&apos;s money.
            </p>
          </div>

          {/* LTCG Tax indicator */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Tax when you sell</h3>
              <button type="button" onClick={() => setShowLtcg((v) => !v)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition dark:text-indigo-400 dark:hover:text-indigo-300">
                {showLtcg ? 'Hide' : 'Show'}
              </button>
            </div>
            {showLtcg && (
              <div className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                    <span className="block text-slate-400">Taxable Gains</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{fmtINR(ltcgTax.taxableGains)}</span>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                    <span className="block text-slate-400">Tax (LTCG) at 12.5%</span>
                    <span className="font-bold text-red-600 dark:text-red-400">{fmtINR(ltcgTax.ltcgAmount)}</span>
                  </div>
                </div>
                <div className="bg-emerald-50 rounded-lg p-2.5 border border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-900">
                  <span className="block text-slate-400">Post-Tax Wealth</span>
                  <span className="font-bold text-emerald-700 text-sm dark:text-emerald-300">{fmtINR(ltcgTax.postTaxWealth)}</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-normal">*Equity funds held over 1 year: 12.5% on gains above ₹1.25 lakh a year. This assumes you sell everything in one year. Units held under 1 year: 20%. Consult a CA for actual tax filing.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── SVG Growth Chart ────────────────────────────────────────────────── */}
      <GrowthChart
        invested={sipResults.schedule.map((r) => r.invested)}
        wealth={sipResults.schedule.map((r) => r.balance)}
      />

      {/* ── Goal-based Reverse Calculator ───────────────────────────────────── */}
      <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm space-y-4 dark:border-violet-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
        <div className="flex items-center gap-2.5">
          <Target className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          <h3 className="text-sm font-bold text-violet-800 uppercase tracking-wider dark:text-violet-300">I have a goal amount</h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">Enter your goal to see how much to invest.</p>
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <label htmlFor="goal-amount" className="font-bold text-slate-700 dark:text-slate-300">Goal amount (₹)</label>
            <span className="text-violet-700 font-bold dark:text-violet-300">{fmtINR(goalAmount)}</span>
          </div>
          <input id="goal-slider" type="range" min="100000" max="100000000" step="100000" value={goalAmount} onChange={(e) => setGoalAmount(Number(e.target.value))} className="w-full h-2 rounded-lg bg-violet-100 accent-violet-600 cursor-pointer dark:bg-violet-950/40" aria-label="Goal corpus slider" />
          <input id="goal-amount" type="number" value={goalAmount === 0 ? '' : goalAmount} onChange={(e) => setGoalAmount(Number(e.target.value))} className="tv-input" min="0" placeholder="Target corpus amount" />
        </div>
        <p className="text-[10px] text-slate-400">At {returnRate}% return over {tenureYears} years to reach {fmtINR(goalAmount)}:</p>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl p-4 border border-violet-100 text-center shadow-sm dark:bg-slate-900 dark:border-violet-900">
            <span className="block text-[10px] text-slate-400 font-semibold uppercase">Monthly SIP Required</span>
            <span className="text-2xl font-bold text-violet-700 mt-1 block dark:text-violet-300">{fmtINR(goalSIP.sip)}</span>
            <span className="text-[10px] text-slate-400">/ month</span>
          </div>
          <div className="bg-white rounded-xl p-4 border border-violet-100 text-center shadow-sm dark:bg-slate-900 dark:border-violet-900">
            <span className="block text-[10px] text-slate-400 font-semibold uppercase">One-Time Lumpsum</span>
            <span className="text-2xl font-bold text-violet-700 mt-1 block dark:text-violet-300">{fmtINR(goalSIP.lumpsum)}</span>
            <span className="text-[10px] text-slate-400">today</span>
          </div>
        </div>
      </div>

      {/* ── Benchmark Comparison ───────────────────────────────────────────── */}
      {investType !== 'lumpsum' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 dark:text-slate-300">
            <TrendingUp className="h-4 w-4 text-indigo-500" /> Benchmark Comparison
            <span className="text-[10px] font-normal text-slate-400 normal-case">(monthly SIP of {fmtINR(monthlyInvest)} over {tenureYears} yrs)</span>
          </h3>
          <div className="space-y-2">
            {benchmarks.map((b) => {
              const pct = sipResults.wealth > 0 ? Math.min((b.wealth / sipResults.wealth) * 100, 100) : 0;
              return (
                <div key={b.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{b.name}</span>
                    <span className={`font-bold ${b.color}`}>{fmtINR(b.wealth)}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden dark:bg-slate-800">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: b.rate === returnRate ? '#10b981' : '#0ea5e9', opacity: b.rate === returnRate ? 1 : 0.5 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Yearly Schedule Table ──────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Yearly Growth Projections</h3>
          <button
            onClick={exportToCsv}
            type="button"
            disabled={sipResults.schedule.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all disabled:opacity-40 dark:text-indigo-400 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60"
            aria-label="Export yearly growth projections to CSV"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
        <div tabIndex={0} role="region" aria-label="Year by year growth" className="max-h-[220px] overflow-y-auto pr-1">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider sticky top-0 bg-white z-10 text-[10px] dark:bg-slate-900 dark:border-slate-800">
                <th className="pb-2">Year</th>
                <th className="pb-2 text-right">Invested</th>
                <th className="pb-2 text-right">Capital Gains</th>
                <th className="pb-2 text-right">Maturity Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600 dark:text-slate-400">
              {sipResults.schedule.map((row) => (
                <tr key={row.year} className="hover:bg-slate-50 transition-colors dark:hover:bg-slate-800">
                  <td className="py-2 font-semibold text-slate-700 dark:text-slate-300">Year {row.year}</td>
                  <td className="py-2 text-right">₹ {row.invested.toLocaleString('en-IN')}</td>
                  <td className="py-2 text-right text-emerald-600 dark:text-emerald-400">₹ {row.gains.toLocaleString('en-IN')}</td>
                  <td className="py-2 text-right text-indigo-600 font-bold dark:text-indigo-400">₹ {Math.round(row.balance).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Educational Section ────────────────────────────────────────────── */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all duration-350 dark:border-slate-800 dark:bg-slate-900">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none dark:text-slate-200">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>How {investType === 'sip' ? 'SIP' : investType === 'stepup' ? 'Step-Up SIP' : 'Lumpsum'} Works: Formulas &amp; Examples</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            </span>
          </summary>
          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed dark:border-slate-800 dark:text-slate-400">
            {investType === 'sip' || investType === 'stepup' ? (
              <div>
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2 dark:text-slate-200">
                  <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                  The SIP Compound Interest Formula
                </h4>
                <p className="mb-4">A Systematic Investment Plan (SIP) allows regular investing with monthly compounding using the future value annuity formula:</p>
                <div className="bg-slate-50 rounded-xl p-4 flex justify-center items-center my-3 font-mono text-indigo-700 text-base md:text-lg border border-slate-100 dark:bg-slate-950/40 dark:text-indigo-300 dark:border-slate-800">
                  M = P × [((1 + i)^n - 1) / i] × (1 + i)
                </div>
                {investType === 'stepup' && (
                  <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 text-xs text-indigo-800 mt-3 dark:bg-indigo-950/40 dark:border-indigo-900 dark:text-indigo-300">
                    <strong>Step-Up SIP:</strong> Each year, your monthly SIP increases by the step-up percentage. For example, starting at ₹10,000/mo with a 10% annual step-up: Year 1 = ₹10,000, Year 2 = ₹11,000, Year 3 = ₹12,100, and so on. This mirrors salary growth and dramatically increases corpus compared to a flat SIP.
                  </div>
                )}
              </div>
            ) : (
              <div>
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2 dark:text-slate-200">
                  <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                  The Lumpsum Compound Interest Formula
                </h4>
                <div className="bg-slate-50 rounded-xl p-4 flex justify-center items-center my-3 font-mono text-indigo-700 text-base border border-slate-100 dark:bg-slate-950/40 dark:text-indigo-300 dark:border-slate-800">
                  M = P × (1 + r)^n
                </div>
              </div>
            )}
            <hr className="border-slate-100 dark:border-slate-800" />
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-sm dark:text-slate-200">Frequently Asked Questions</h4>
              {[
                { q: 'Are SIP returns guaranteed?', a: 'No, SIP returns depend on market performance. The return % you select is a projection based on historical averages.' },
                { q: 'What is rupee cost averaging?', a: 'Investing a fixed amount monthly means you buy more units when prices are low and fewer when high, smoothing your average purchase cost over time.' },
                { q: 'Can I increase my SIP amount?', a: 'Yes — use the Step-Up SIP mode to model annual increments. You can also top up with a lumpsum at any time.' },
              ].map((faq, i) => (
                <div key={i}>
                  <h5 className="font-semibold text-slate-700 text-xs dark:text-slate-300">{faq.q}</h5>
                  <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
