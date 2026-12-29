/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { parseRate, parseYears } from '@/lib/finance/limits';
import { useMemo, useState, useEffect, useRef } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { FileDown, ChevronDown, BookOpen, Calculator, Landmark, TrendingDown, ArrowLeftRight, Shield, BarChart3 } from 'lucide-react';
import type { ToolRendererProps } from '@/components/tools/registry-types';

// ─── Currency Configuration ─────────────────────────────────────────────────
const CURRENCIES = {
  INR: { symbol: '₹', name: 'Indian Rupee', locale: 'en-IN' },
  USD: { symbol: '$', name: 'US Dollar', locale: 'en-US' },
  EUR: { symbol: '€', name: 'Euro', locale: 'de-DE' },
  GBP: { symbol: '£', name: 'British Pound', locale: 'en-GB' },
  AED: { symbol: 'AED', name: 'UAE Dirham', locale: 'en-AE' },
} as const;
type CurrencyKey = keyof typeof CURRENCIES;

function useCurrencyFormatter(currency: CurrencyKey) {
  const cfg = CURRENCIES[currency];
  const fmt = (n: number) => {
    if (currency === 'INR') return `₹ ${Math.round(n).toLocaleString('en-IN')}`;
    return `${cfg.symbol} ${Math.round(n).toLocaleString(cfg.locale)}`;
  };
  const fmtW = (n: number) => {
    if (currency === 'INR') {
      if (n >= 10000000) return `₹ ${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
      if (n >= 100000) return `₹ ${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
      return `₹ ${Math.round(n).toLocaleString('en-IN')}`;
    }
    if (n >= 1000000) return `${cfg.symbol} ${(n / 1000000).toFixed(2)}M`;
    if (n >= 1000) return `${cfg.symbol} ${(n / 1000).toFixed(1)}K`;
    return `${cfg.symbol} ${Math.round(n).toLocaleString(cfg.locale)}`;
  };
  return { fmt, fmtW };
}

// ─── Loan Presets ────────────────────────────────────────────────────────────
const LOAN_PRESETS = [
  { label: 'Home Loan', rate: 8.5, tenure: 20 },
  { label: 'Car Loan', rate: 9.5, tenure: 5 },
  { label: 'Personal', rate: 13.0, tenure: 3 },
  { label: 'Education', rate: 11.0, tenure: 7 },
] as const;

// ─── Types ───────────────────────────────────────────────────────────────────
type CalcTab = 'emi' | 'prepay' | 'transfer';

interface ScheduleRow {
  year: number;
  balance: number;
  principalPaid: number;
  interestPaid: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
}

// ─── Build amortization schedule ─────────────────────────────────────────────
function buildSchedule(P: number, r: number, n: number, emi: number): ScheduleRow[] {
  const schedule: ScheduleRow[] = [];
  let balance = P;
  let cumP = 0;
  let cumI = 0;
  const years = Math.ceil(n / 12);
  for (let y = 1; y <= years; y++) {
    let yI = 0;
    let yP = 0;
    const months = y === years ? n - (years - 1) * 12 : 12;
    for (let m = 0; m < months; m++) {
      if (balance <= 0) break;
      const interest = balance * r;
      const principal = Math.min(emi - interest, balance);
      yI += interest;
      yP += principal;
      balance = Math.max(0, balance - principal);
    }
    cumP += yP;
    cumI += yI;
    schedule.push({
      year: y,
      balance: Math.max(0, balance),
      principalPaid: yP,
      interestPaid: yI,
      cumulativePrincipal: cumP,
      cumulativeInterest: cumI,
    });
  }
  return schedule;
}

// ─── SVG Amortization Chart ───────────────────────────────────────────────────
function AmortizationChart({
  schedule,
  fmtW,
}: {
  schedule: ScheduleRow[];
  fmtW: (n: number) => string;
}) {
  if (schedule.length < 2) return null;

  const W = 560;
  const H = 200;
  const PAD = { top: 24, right: 16, bottom: 32, left: 68 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const n = schedule.length;

  const balances = schedule.map((r) => r.balance);
  const cumInterest = schedule.map((r) => r.cumulativeInterest);
  const maxY = Math.max(...balances, ...cumInterest, 1);

  const xS = (i: number) => PAD.left + (i / (n - 1)) * cW;
  const yS = (v: number) => PAD.top + cH - Math.min((v / maxY) * cH, cH);

  const balancePath = balances.map((b, i) => `${i === 0 ? 'M' : 'L'}${xS(i).toFixed(1)},${yS(b).toFixed(1)}`).join(' ');
  const balanceArea = `${balancePath} L${xS(n - 1).toFixed(1)},${(PAD.top + cH).toFixed(1)} L${xS(0).toFixed(1)},${(PAD.top + cH).toFixed(1)} Z`;
  const interestPath = cumInterest.map((v, i) => `${i === 0 ? 'M' : 'L'}${xS(i).toFixed(1)},${yS(v).toFixed(1)}`).join(' ');

  const yTickVals = [0, 0.25, 0.5, 0.75, 1].map((f) => maxY * f);
  const xStep = Math.max(1, Math.floor(n / 5));
  const xTickIdxs = [...new Set([0, ...schedule.map((_, i) => i).filter((i) => i % xStep === 0), n - 1])];

  const abbr = (v: number) => {
    if (v >= 10000000) return `${(v / 10000000).toFixed(1)}Cr`;
    if (v >= 100000) return `${(v / 100000).toFixed(1)}L`;
    if (v >= 1000) return `${(v / 1000).toFixed(0)}K`;
    return String(Math.round(v));
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 dark:text-slate-300">
        <BarChart3 className="h-4 w-4 text-indigo-500" />
        Amortization Chart
      </h3>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Amortization chart showing loan balance decline and cumulative interest paid over years"
      >
        {/* Grid + Y-axis labels */}
        {yTickVals.map((v) => {
          const y = yS(v);
          return (
            <g key={v}>
              <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x={PAD.left - 5} y={y + 4} textAnchor="end" fontSize="9" fill="#94a3b8" fontFamily="sans-serif">
                {abbr(v)}
              </text>
            </g>
          );
        })}

        {/* Balance area fill */}
        <path d={balanceArea} fill="rgba(27, 138, 104,0.08)" />
        {/* Balance line */}
        <path d={balancePath} fill="none" stroke="#0ea5e9" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Cumulative interest dashed line */}
        <path d={interestPath} fill="none" stroke="#f43f5e" strokeWidth="2" strokeDasharray="5,3" strokeLinejoin="round" />

        {/* X-axis labels */}
        {xTickIdxs.map((i) => (
          <text key={i} x={xS(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="sans-serif">
            Yr{schedule[i].year}
          </text>
        ))}

        {/* Legend */}
        <rect x={PAD.left} y={6} width="8" height="8" fill="#0ea5e9" rx="2" />
        <text x={PAD.left + 12} y={14} fontSize="9" fill="#64748b" fontFamily="sans-serif">
          Remaining Balance
        </text>
        <rect x={PAD.left + 130} y={6} width="8" height="8" fill="#f43f5e" rx="2" />
        <text x={PAD.left + 142} y={14} fontSize="9" fill="#64748b" fontFamily="sans-serif">
          Cumulative Interest
        </text>
      </svg>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function EmiCalculator({ tool }: ToolRendererProps) {
  const preset = useToolPreset();
  const [tab, setTab] = useState<CalcTab>('emi');
  const [currency, setCurrency] = useState<CurrencyKey>('INR');
  const { fmt, fmtW } = useCurrencyFormatter(currency);

  // EMI inputs
  const [loanAmount, setLoanAmount] = useState<number>(5000000);
  const [interestRate, setInterestRate] = useState<number>(8.5);
  const [tenureYears, setTenureYears] = useState<number>(20);

  // Affordability
  const [monthlyIncome, setMonthlyIncome] = useState<number>(100000);
  const [showAffordability, setShowAffordability] = useState(false);

  // Tax
  const [showTax, setShowTax] = useState(false);
  const [taxSlab, setTaxSlab] = useState<number>(30);

  // Prepayment
  const [prepayAmount, setPrepayAmount] = useState<number>(100000);
  const [prepayFrequency, setPrepayFrequency] = useState<'annual' | 'one-time'>('annual');
  const [prepayYear, setPrepayYear] = useState<number>(1);

  // Balance transfer
  const [btCurrentRate, setBtCurrentRate] = useState<number>(9.5);
  const [btNewRate, setBtNewRate] = useState<number>(8.0);
  const [btRemainingTenure, setBtRemainingTenure] = useState<number>(15);
  const [btProcessingFee, setBtProcessingFee] = useState<number>(1);

  const isInitialMount = useRef(true);

  // URL sync — read
  useEffect(() => {
    const params = readToolQuery(preset);
    const qAmount = params.get('amount');
    const qRate = params.get('rate');
    const qTenure = params.get('tenure');
    const qCurrency = params.get('currency');
    if (qAmount && !isNaN(Number(qAmount))) setLoanAmount(Number(qAmount));
    if (qRate && !isNaN(Number(qRate))) setInterestRate(Number(qRate));
    if (qTenure && !isNaN(Number(qTenure))) setTenureYears(parseYears(qTenure));
    if (qCurrency && qCurrency in CURRENCIES) setCurrency(qCurrency as CurrencyKey);
  }, [preset]);

  // URL sync — write (only after user interacts to avoid spurious analytics bounces)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const params = new URLSearchParams(window.location.search);
    params.set('amount', loanAmount.toString());
    params.set('rate', interestRate.toString());
    params.set('tenure', tenureYears.toString());
    params.set('currency', currency);
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, [loanAmount, interestRate, tenureYears, currency]);

  // ─── EMI Calculations ───────────────────────────────────────────────────────
  const emiResults = useMemo(() => {
    const P = loanAmount;
    const r = interestRate / 12 / 100;
    const n = tenureYears * 12;
    if (P <= 0 || r < 0 || n <= 0) {
      return { emi: 0, totalPayment: 0, totalInterest: 0, principalPct: 50, interestPct: 50, schedule: [] as ScheduleRow[], effectiveRate: 0 };
    }
    // A 0% loan (for example a no-cost EMI) is the principal split evenly over the months.
    const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = emi * n;
    const totalInterest = totalPayment - P;
    const principalPct = Math.round((P / totalPayment) * 100);
    const schedule = buildSchedule(P, r, n, emi);
    return {
      emi: Math.round(emi),
      totalPayment: Math.round(totalPayment),
      totalInterest: Math.round(totalInterest),
      principalPct,
      interestPct: 100 - principalPct,
      schedule,
      effectiveRate: (totalInterest / P) * 100,
    };
  }, [loanAmount, interestRate, tenureYears]);

  // ─── Affordability ──────────────────────────────────────────────────────────
  const affordability = useMemo(() => {
    const safeEmi = monthlyIncome * 0.4;
    const r = interestRate / 12 / 100;
    const n = tenureYears * 12;
    const maxLoan = r > 0 ? (safeEmi * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n)) : safeEmi * n;
    const currentEmiPct = monthlyIncome > 0 ? Math.round((emiResults.emi / monthlyIncome) * 100) : 0;
    return { safeEmi: Math.round(safeEmi), maxLoan: Math.round(maxLoan), currentEmiPct };
  }, [monthlyIncome, interestRate, tenureYears, emiResults.emi]);

  // ─── Rate comparison ────────────────────────────────────────────────────────
  const rateComparison = useMemo(() => {
    return [-1, 0, 0.5, 1].map((delta) => {
      const rate = interestRate + delta;
      const r = rate / 12 / 100;
      const n = tenureYears * 12;
      const P = loanAmount;
      if (P <= 0 || r < 0 || n <= 0) return { rate, emi: 0, totalInterest: 0 };
      const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
      return { rate, emi: Math.round(emi), totalInterest: Math.round(emi * n - P) };
    });
  }, [loanAmount, interestRate, tenureYears]);

  // ─── Tax benefit ────────────────────────────────────────────────────────────
  const taxBenefit = useMemo(() => {
    if (emiResults.schedule.length === 0) return null;
    const yr1 = emiResults.schedule[0];
    const annualInterest = yr1?.interestPaid ?? 0;
    const annualPrincipal = yr1?.principalPaid ?? 0;
    const sec24B = Math.min(annualInterest, 200000);
    const sec80C = Math.min(annualPrincipal, 150000);
    const taxSaved = (sec24B + sec80C) * (taxSlab / 100);
    return {
      sec24B: Math.round(sec24B),
      sec80C: Math.round(sec80C),
      taxSaved: Math.round(taxSaved),
      annualInterest: Math.round(annualInterest),
      annualPrincipal: Math.round(annualPrincipal),
    };
  }, [emiResults.schedule, taxSlab]);

  // ─── Prepayment ─────────────────────────────────────────────────────────────
  const prepayResults = useMemo(() => {
    const P = loanAmount;
    const r = interestRate / 12 / 100;
    const n = tenureYears * 12;
    if (P <= 0 || r <= 0 || n <= 0 || emiResults.emi === 0) return null;
    const emi = emiResults.emi;
    let balance = P;
    let totalMonths = 0;
    let totalInterestPaid = 0;
    for (let m = 1; m <= n; m++) {
      if (balance <= 0) break;
      const interest = balance * r;
      const principal = Math.min(emi - interest, balance);
      totalInterestPaid += interest;
      balance -= principal;
      totalMonths = m;
      if (prepayFrequency === 'annual' && m % 12 === 0 && balance > 0) {
        balance = Math.max(0, balance - prepayAmount);
      } else if (prepayFrequency === 'one-time' && m === prepayYear * 12 && balance > 0) {
        balance = Math.max(0, balance - prepayAmount);
      }
    }
    const savedInterest = emiResults.totalInterest - Math.round(totalInterestPaid);
    const savedMonths = n - totalMonths;
    return {
      totalInterestPaid: Math.round(totalInterestPaid),
      savedInterest: Math.max(0, savedInterest),
      totalMonths,
      savedMonths: Math.max(0, savedMonths),
      savedYears: Math.floor(Math.max(0, savedMonths) / 12),
      savedRemainingMonths: Math.max(0, savedMonths) % 12,
      newTenureYears: Math.floor(totalMonths / 12),
      newTenureMonths: totalMonths % 12,
    };
  }, [loanAmount, interestRate, tenureYears, emiResults, prepayAmount, prepayFrequency, prepayYear]);

  // ─── Balance Transfer ───────────────────────────────────────────────────────
  const btResults = useMemo(() => {
    const P = loanAmount;
    const n = btRemainingTenure * 12;
    const rC = btCurrentRate / 12 / 100;
    const rN = btNewRate / 12 / 100;
    if (P <= 0 || n <= 0 || rC <= 0 || rN <= 0) return null;
    const emiC = (P * rC * Math.pow(1 + rC, n)) / (Math.pow(1 + rC, n) - 1);
    const emiN = (P * rN * Math.pow(1 + rN, n)) / (Math.pow(1 + rN, n) - 1);
    const totalC = emiC * n;
    const totalN = emiN * n;
    const grossSaving = totalC - totalN;
    const processingFeeAmt = P * btProcessingFee / 100;
    const netSaving = grossSaving - processingFeeAmt;
    const emiDiff = emiC - emiN;
    const breakEvenMonths = emiDiff > 0 ? Math.ceil(processingFeeAmt / emiDiff) : 0;
    return {
      emiC: Math.round(emiC),
      emiN: Math.round(emiN),
      totalC: Math.round(totalC),
      totalN: Math.round(totalN),
      grossSaving: Math.round(grossSaving),
      processingFeeAmt: Math.round(processingFeeAmt),
      netSaving: Math.round(netSaving),
      breakEvenMonths,
      worthIt: netSaving > 0,
    };
  }, [loanAmount, btCurrentRate, btNewRate, btRemainingTenure, btProcessingFee]);

  const emiCopy = `EMI Loan Repayment Summary\nLoan Amount: ${fmtW(loanAmount)}\nInterest Rate: ${interestRate}%\nTenure: ${tenureYears} Years\nMonthly EMI: ${fmt(emiResults.emi)}\nTotal Interest: ${fmtW(emiResults.totalInterest)}\nTotal Payment: ${fmtW(emiResults.totalPayment)}\nEffective Interest Burden: ${emiResults.effectiveRate.toFixed(1)}% of principal`;

  const exportToCsv = () => {
    const sym = CURRENCIES[currency].symbol;
    const headers = ['Year', `Principal Paid (${sym})`, `Interest Paid (${sym})`, `Cumul. Principal (${sym})`, `Cumul. Interest (${sym})`, `Remaining Balance (${sym})`];
    const rows = emiResults.schedule.map((row) => [
      `Year ${row.year}`,
      Math.round(row.principalPaid).toString(),
      Math.round(row.interestPaid).toString(),
      Math.round(row.cumulativePrincipal).toString(),
      Math.round(row.cumulativeInterest).toString(),
      Math.round(row.balance).toString(),
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `emi_schedule_${loanAmount}_${tenureYears}yrs.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">

      {/* ── Header row: Tabs + Currency ─────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex rounded-xl bg-slate-100 p-1 gap-1 flex-wrap dark:bg-slate-800">
          {(['emi', 'prepay', 'transfer'] as const).map((t) => {
            const labels: Record<CalcTab, string> = { emi: 'EMI Calculator', prepay: 'Prepayment', transfer: 'Balance Transfer' };
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg py-2 px-4 text-center text-xs font-bold transition-all ${tab === t ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'}`}
              >
                {labels[t]}
              </button>
            );
          })}
        </div>
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value as CurrencyKey)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 bg-white focus:outline-indigo-500 dark:border-slate-800 dark:text-slate-400 dark:bg-slate-900"
          aria-label="Select currency"
        >
          {(Object.entries(CURRENCIES) as [CurrencyKey, { symbol: string; name: string; locale: string }][]).map(([k, v]) => (
            <option key={k} value={k}>{v.symbol} — {v.name}</option>
          ))}
        </select>
      </div>

      {/* ── Loan type presets ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        <span className="text-xs font-semibold text-slate-400 self-center">Quick presets:</span>
        {LOAN_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => { setInterestRate(preset.rate); setTenureYears(preset.tenure); }}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-700 transition-all shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-indigo-300"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/*  TAB: EMI Calculator                                                  */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {tab === 'emi' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Inputs */}
            <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <Landmark className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your loan</h3>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <label htmlFor="emi-loan-amt" className="tv-label font-bold">Loan Amount</label>
                  <span className="text-indigo-600 font-bold dark:text-indigo-400">{fmtW(loanAmount)}</span>
                </div>
                <input id="emi-loan-slider" type="range" min="100000" max="100000000" step="50000" value={loanAmount} onChange={(e) => setLoanAmount(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800" aria-label="Loan amount slider" />
                <input id="emi-loan-amt" type="number" value={loanAmount === 0 ? '' : loanAmount} onChange={(e) => setLoanAmount(Number(e.target.value))} className="tv-input" min="0" placeholder="e.g. 5000000" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <label htmlFor="emi-rate" className="tv-label font-bold">Interest Rate (%)</label>
                    <span className="text-indigo-600 font-bold dark:text-indigo-400">{interestRate}%</span>
                  </div>
                  <input id="emi-rate-slider" type="range" min="1" max="25" step="0.05" value={interestRate} onChange={(e) => setInterestRate(parseRate(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800" aria-label="Interest rate slider" />
                  <input id="emi-rate" type="number" value={interestRate === 0 ? '' : interestRate} onChange={(e) => setInterestRate(parseRate(e.target.value))} className="tv-input" step="0.05" min="0" placeholder="e.g. 8.5" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <label htmlFor="emi-tenure" className="tv-label font-bold">Tenure (Years)</label>
                    <span className="text-indigo-600 font-bold dark:text-indigo-400">{tenureYears} Yrs</span>
                  </div>
                  <input id="emi-tenure-slider" type="range" min="1" max="40" step="1" value={tenureYears} onChange={(e) => setTenureYears(parseYears(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800" aria-label="Tenure slider" />
                  <input id="emi-tenure" type="number" value={tenureYears === 0 ? '' : tenureYears} onChange={(e) => setTenureYears(parseYears(e.target.value))} className="tv-input" min="1" placeholder="e.g. 20" />
                </div>
              </div>

              {/* Affordability checker */}
              <div className="border-t border-slate-100 pt-3 space-y-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAffordability((v) => !v)}
                  className="flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  <Shield className="h-3.5 w-3.5" />
                  {showAffordability ? 'Hide' : 'Check'} Affordability (FOIR)
                </button>
                {showAffordability && (
                  <div className="space-y-3 p-4 bg-indigo-50 border border-indigo-100 rounded-xl dark:bg-indigo-950/40 dark:border-indigo-900">
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                        <label htmlFor="monthly-income" className="font-bold">Monthly Net Income</label>
                        <span className="text-indigo-700 font-bold dark:text-indigo-300">{fmtW(monthlyIncome)}</span>
                      </div>
                      <input
                        id="monthly-income"
                        type="number"
                        value={monthlyIncome === 0 ? '' : monthlyIncome}
                        onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                        className="tv-input bg-white dark:bg-slate-900"
                        min="0"
                        placeholder="Enter monthly take-home"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white rounded-lg p-2.5 border border-indigo-100 dark:bg-slate-900 dark:border-indigo-900">
                        <span className="block text-slate-400">Safe EMI (40%)</span>
                        <span className="font-bold text-indigo-700 dark:text-indigo-300">{fmt(affordability.safeEmi)}</span>
                      </div>
                      <div className="bg-white rounded-lg p-2.5 border border-indigo-100 dark:bg-slate-900 dark:border-indigo-900">
                        <span className="block text-slate-400">Max Eligible Loan</span>
                        <span className="font-bold text-indigo-700 dark:text-indigo-300">{fmtW(affordability.maxLoan)}</span>
                      </div>
                    </div>
                    <div className={`text-xs font-semibold px-3 py-2 rounded-lg ${affordability.currentEmiPct <= 40 ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900' : 'bg-red-50 text-red-700 border border-red-100 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900'}`}>
                      {affordability.currentEmiPct <= 40
                        ? `✅ EMI is ${affordability.currentEmiPct}% of income — within safe FOIR limits.`
                        : `EMI is ${affordability.currentEmiPct}% of income — exceeds 40% FOIR safety limit.`}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Outputs */}
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">You pay every month (EMI)</span>
                <div className="mt-1">
                  <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{fmt(emiResults.emi)}</span>
                  <span className="text-xs text-slate-500 font-medium ml-1 dark:text-slate-400">/ month</span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-indigo-100 pt-4 dark:border-indigo-900">
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">Total Interest</span>
                    <span className="text-sm font-bold text-red-600 dark:text-red-400">{fmtW(emiResults.totalInterest)}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">Total Payable</span>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{fmtW(emiResults.totalPayment)}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">Interest share</span>
                    <span className="text-sm font-bold text-orange-600 dark:text-orange-400">{emiResults.effectiveRate.toFixed(1)}%</span>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5">
                  <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                    <div style={{ width: `${emiResults.principalPct}%` }} className="bg-indigo-600 transition-all duration-500" />
                    <div style={{ width: `${emiResults.interestPct}%` }} className="bg-rose-400 transition-all duration-500" />
                  </div>
                  <div className="flex justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-indigo-600 inline-block" /> Principal: {emiResults.principalPct}%</span>
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-400 inline-block" /> Interest: {emiResults.interestPct}%</span>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <CopyBtn value={emiCopy} />
                </div>
              </div>

              {/* Key stats */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Loan Principal', value: fmtW(loanAmount) },
                  { label: 'Annual Interest', value: fmtW(tenureYears > 0 ? emiResults.totalInterest / tenureYears : 0) },
                  { label: 'Total Payments', value: String(tenureYears * 12) },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase">{s.label}</div>
                    <div className="text-sm font-bold text-slate-800 mt-0.5 dark:text-slate-200">{s.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SVG Amortization Chart */}
          <AmortizationChart schedule={emiResults.schedule} fmtW={fmtW} />

          {/* Rate comparison */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 dark:text-slate-300">
              <BarChart3 className="h-4 w-4 text-indigo-500" /> Rate Sensitivity Comparison
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] dark:border-slate-800">
                    <th className="pb-2 text-left">Rate</th>
                    <th className="pb-2 text-right">Monthly EMI</th>
                    <th className="pb-2 text-right">Total Interest</th>
                    <th className="pb-2 text-right">vs Current</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono text-[11px]">
                  {rateComparison.map((row, i) => {
                    const isCurrent = i === 1;
                    const diff = isCurrent ? 0 : row.totalInterest - emiResults.totalInterest;
                    return (
                      <tr key={i} className={isCurrent ? 'bg-indigo-50/60 dark:bg-indigo-950/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}>
                        <td className="py-2 font-sans font-semibold text-slate-700 dark:text-slate-300">{row.rate.toFixed(2)}%{isCurrent ? ' ← current' : ''}</td>
                        <td className="py-2 text-right text-slate-600 dark:text-slate-400">{fmt(row.emi)}</td>
                        <td className={`py-2 text-right ${i === 0 ? 'text-emerald-600 dark:text-emerald-400' : i > 1 ? 'text-red-500' : 'text-slate-600 dark:text-slate-400'}`}>{fmtW(row.totalInterest)}</td>
                        <td className={`py-2 text-right font-bold ${diff < 0 ? 'text-emerald-600 dark:text-emerald-400' : diff > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                          {isCurrent ? '—' : diff < 0 ? `−${fmtW(-diff)}` : `+${fmtW(diff)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tax benefit — India-only */}
          {currency === 'INR' && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm space-y-3 dark:border-amber-900 dark:bg-amber-950/40">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider dark:text-amber-200">Tax you save on a home loan</h3>
                <button
                  type="button"
                  onClick={() => setShowTax((v) => !v)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition dark:text-indigo-400 dark:hover:text-indigo-300"
                >
                  {showTax ? 'Hide' : 'Show'} details
                </button>
              </div>
              {showTax && taxBenefit && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="tax-slab">Your Income Tax Slab</label>
                      <select
                        id="tax-slab"
                        value={taxSlab}
                        onChange={(e) => setTaxSlab(Number(e.target.value))}
                        className="tv-input mt-1 text-xs"
                      >
                        <option value={5}>5% Slab</option>
                        <option value={20}>20% Slab</option>
                        <option value={30}>30% Slab</option>
                      </select>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-amber-200 text-center flex flex-col justify-center dark:bg-slate-900 dark:border-amber-900">
                      <span className="block text-[10px] text-slate-500 dark:text-slate-400">Annual Tax Saved</span>
                      <span className="text-xl font-bold text-amber-700 dark:text-amber-300">{fmt(taxBenefit.taxSaved)}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-white rounded-lg p-2.5 border border-amber-100 dark:bg-slate-900 dark:border-amber-900">
                      <span className="block text-slate-500 dark:text-slate-400">Sec 24B (Interest up to ₹2L)</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">{fmt(taxBenefit.sec24B)} / yr</span>
                      <span className="block text-[10px] text-slate-400">Year 1 interest: {fmt(taxBenefit.annualInterest)}</span>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-amber-100 dark:bg-slate-900 dark:border-amber-900">
                      <span className="block text-slate-500 dark:text-slate-400">Sec 80C (Principal up to ₹1.5L)</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">{fmt(taxBenefit.sec80C)} / yr</span>
                      <span className="block text-[10px] text-slate-400">Year 1 principal: {fmt(taxBenefit.annualPrincipal)}</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-amber-700 leading-normal dark:text-amber-300">
                    *Applicable on self-occupied home loans. Sec 24B allows interest deduction up to ₹2L p.a. Sec 80C allows principal repayment up to ₹1.5L p.a. Consult a CA for actual tax filing.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Amortization schedule table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Year by year</h3>
              <button
                onClick={exportToCsv}
                type="button"
                disabled={emiResults.schedule.length === 0}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all disabled:opacity-40 dark:text-indigo-400 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60"
                aria-label="Export amortization schedule to CSV"
              >
                <FileDown className="h-3.5 w-3.5" />Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px] dark:border-slate-800">
                    <th className="pb-2 pr-3">Year</th>
                    <th className="pb-2 text-right pr-3">Principal Paid</th>
                    <th className="pb-2 text-right pr-3">Interest Paid</th>
                    <th className="pb-2 text-right pr-3">Cumul. Principal</th>
                    <th className="pb-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  {emiResults.schedule.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50 transition-colors dark:hover:bg-slate-800">
                      <td className="py-2 pr-3 font-semibold text-slate-700 dark:text-slate-300">Year {row.year}</td>
                      <td className="py-2 pr-3 text-right text-indigo-600 dark:text-indigo-400">{fmt(row.principalPaid)}</td>
                      <td className="py-2 pr-3 text-right text-rose-500 font-bold">{fmt(row.interestPaid)}</td>
                      <td className="py-2 pr-3 text-right text-slate-500 dark:text-slate-400">{fmt(row.cumulativePrincipal)}</td>
                      <td className="py-2 text-right text-emerald-600 font-bold dark:text-emerald-400">{fmt(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/*  TAB: Prepayment Planner                                              */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {tab === 'prepay' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <TrendingDown className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Pay extra</h3>
              </div>
              <div className="rounded-lg bg-indigo-50 border border-indigo-100 p-3 text-[11px] text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-900 dark:text-indigo-300">
                Based on: <strong>{fmtW(loanAmount)}</strong> @ <strong>{interestRate}%</strong> for <strong>{tenureYears} yrs</strong>. Change in EMI tab.
              </div>
              <div className="space-y-2">
                <label className="tv-label font-bold">Prepayment Frequency</label>
                <div className="flex rounded-lg bg-slate-100 p-1 mt-1 dark:bg-slate-800">
                  <button type="button" onClick={() => setPrepayFrequency('annual')} className={`flex-1 rounded-md py-1.5 text-xs font-bold transition-all ${prepayFrequency === 'annual' ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-400'}`}>Annual Extra Payment</button>
                  <button type="button" onClick={() => setPrepayFrequency('one-time')} className={`flex-1 rounded-md py-1.5 text-xs font-bold transition-all ${prepayFrequency === 'one-time' ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-400'}`}>One-Time Lump Sum</button>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <label className="tv-label font-bold">Extra Payment Amount</label>
                  <span className="text-emerald-600 font-bold dark:text-emerald-400">{fmtW(prepayAmount)}</span>
                </div>
                <input type="range" min="10000" max="2000000" step="10000" value={prepayAmount} onChange={(e) => setPrepayAmount(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-emerald-600 cursor-pointer dark:bg-slate-800" aria-label="Prepayment amount slider" />
                <input aria-label="Prepayment amount" type="number" value={prepayAmount === 0 ? '' : prepayAmount} onChange={(e) => setPrepayAmount(Number(e.target.value))} className="tv-input" placeholder="Extra payment amount" />
              </div>
              {prepayFrequency === 'one-time' && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <label className="tv-label font-bold">Prepay at End of Year</label>
                    <span className="text-emerald-600 font-bold dark:text-emerald-400">Year {prepayYear}</span>
                  </div>
                  <input type="range" min="1" max={tenureYears} step="1" value={prepayYear || 1} onChange={(e) => setPrepayYear(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-emerald-600 cursor-pointer dark:bg-slate-800" aria-label="Year to prepay slider" />
                  <input aria-label="Prepayment year"
                    type="number"
                    value={prepayYear === 0 ? '' : prepayYear}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setPrepayYear(raw === '' ? 0 : Math.min(tenureYears, Math.max(0, Number(raw))));
                    }}
                    onBlur={() => {
                      if (!prepayYear || prepayYear < 1) {
                        setPrepayYear(1);
                      }
                    }}
                    className="tv-input"
                    min={1}
                    max={tenureYears}
                    placeholder="1"
                  />
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-5">
              {prepayResults ? (
                <>
                  <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-6 shadow-sm dark:border-emerald-900 dark:from-emerald-950/40 dark:to-teal-950/40">
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest dark:text-emerald-400">Total Interest Saved</span>
                    <div className="mt-1"><span className="text-4xl font-bold text-emerald-700 dark:text-emerald-300">{fmtW(prepayResults.savedInterest)}</span></div>
                    <div className="mt-5 grid grid-cols-2 gap-4 border-t border-emerald-100 pt-4 dark:border-emerald-900">
                      <div>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400">New Loan Tenure</span>
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{prepayResults.newTenureYears} yrs {prepayResults.newTenureMonths} mos</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400">Time Saved</span>
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {prepayResults.savedYears > 0 ? `${prepayResults.savedYears} yr${prepayResults.savedYears > 1 ? 's' : ''} ` : ''}
                          {prepayResults.savedRemainingMonths > 0 ? `${prepayResults.savedRemainingMonths} mos` : ''}
                          {prepayResults.savedYears === 0 && prepayResults.savedRemainingMonths === 0 ? '0 months' : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-4 dark:text-slate-300">Before vs After Prepayment</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] dark:border-slate-800">
                            <th className="pb-2 text-left">Metric</th>
                            <th className="pb-2 text-right">Without Prepay</th>
                            <th className="pb-2 text-right text-emerald-600 dark:text-emerald-400">With Prepay</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          <tr><td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Loan Tenure</td><td className="py-2.5 text-right">{tenureYears} years</td><td className="py-2.5 text-right text-emerald-600 font-bold dark:text-emerald-400">{prepayResults.newTenureYears} yrs {prepayResults.newTenureMonths} mos</td></tr>
                          <tr><td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Total Interest</td><td className="py-2.5 text-right text-red-500">{fmtW(emiResults.totalInterest)}</td><td className="py-2.5 text-right text-emerald-600 font-bold dark:text-emerald-400">{fmtW(prepayResults.totalInterestPaid)}</td></tr>
                          <tr><td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Total Payment</td><td className="py-2.5 text-right">{fmtW(emiResults.totalPayment)}</td><td className="py-2.5 text-right text-emerald-600 font-bold dark:text-emerald-400">{fmtW(loanAmount + prepayResults.totalInterestPaid)}</td></tr>
                          <tr className="bg-emerald-50/50 dark:bg-emerald-950/40"><td className="py-2.5 font-sans font-bold text-emerald-800 dark:text-emerald-300">Net Savings</td><td className="py-2.5 text-right text-slate-400">—</td><td className="py-2.5 text-right font-bold text-emerald-700 dark:text-emerald-300">{fmtW(prepayResults.savedInterest)}</td></tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 rounded-lg bg-amber-50 border border-amber-100 p-3 text-[11px] text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900">
                      <strong>Tip:</strong> Making prepayments in the early years saves the most interest since interest is front-loaded. Confirm prepayment charges with your lender (usually 0–2% of prepaid amount).
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-400 text-sm dark:border-slate-800 dark:bg-slate-900">Add an extra payment to see how much you save.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/*  TAB: Balance Transfer Calculator                                     */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {tab === 'transfer' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <ArrowLeftRight className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Balance Transfer Details</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Enter your outstanding loan and new lender&apos;s offer to see if switching banks makes financial sense.</p>

              <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span className="font-bold">Outstanding Loan Amount</span>
                  <span className="text-violet-600 font-bold dark:text-violet-400">{fmtW(loanAmount)}</span>
                </div>
                <p className="text-[10px] text-slate-400">Uses loan amount from EMI tab. Change it there.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <label htmlFor="bt-current-rate" className="tv-label font-bold">Current Bank Rate (%)</label>
                    <span className="text-red-500 font-bold">{btCurrentRate}%</span>
                  </div>
                  <input id="bt-current-rate-slider" type="range" min="5" max="25" step="0.1" value={btCurrentRate} onChange={(e) => setBtCurrentRate(parseRate(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-red-500 cursor-pointer dark:bg-slate-800" aria-label="Current bank rate slider" />
                  <input id="bt-current-rate" type="number" placeholder="0" value={btCurrentRate === 0 ? '' : btCurrentRate} onChange={(e) => setBtCurrentRate(parseRate(e.target.value))} className="tv-input" step="0.1" min="0" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <label htmlFor="bt-new-rate" className="tv-label font-bold">New Bank Rate (%)</label>
                    <span className="text-emerald-600 font-bold dark:text-emerald-400">{btNewRate}%</span>
                  </div>
                  <input id="bt-new-rate-slider" type="range" min="5" max="25" step="0.1" value={btNewRate} onChange={(e) => setBtNewRate(parseRate(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-emerald-500 cursor-pointer dark:bg-slate-800" aria-label="New bank rate slider" />
                  <input id="bt-new-rate" type="number" placeholder="0" value={btNewRate === 0 ? '' : btNewRate} onChange={(e) => setBtNewRate(parseRate(e.target.value))} className="tv-input" step="0.1" min="0" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <label htmlFor="bt-remaining" className="tv-label font-bold">Remaining Tenure (Yrs)</label>
                    <span className="text-violet-600 font-bold dark:text-violet-400">{btRemainingTenure} Yrs</span>
                  </div>
                  <input id="bt-remaining-slider" type="range" min="1" max="40" step="1" value={btRemainingTenure} onChange={(e) => setBtRemainingTenure(parseYears(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-violet-500 cursor-pointer dark:bg-slate-800" aria-label="Remaining tenure slider" />
                  <input id="bt-remaining" type="number" placeholder="0" value={btRemainingTenure === 0 ? '' : btRemainingTenure} onChange={(e) => setBtRemainingTenure(parseYears(e.target.value))} className="tv-input" min="1" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <label htmlFor="bt-fee" className="tv-label font-bold">Processing Fee (%)</label>
                    <span className="text-violet-600 font-bold dark:text-violet-400">{btProcessingFee}%</span>
                  </div>
                  <input id="bt-fee-slider" type="range" min="0" max="3" step="0.1" value={btProcessingFee} onChange={(e) => setBtProcessingFee(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-violet-500 cursor-pointer dark:bg-slate-800" aria-label="Processing fee percentage slider" />
                  <input id="bt-fee" type="number" placeholder="0" value={btProcessingFee === 0 ? '' : btProcessingFee} onChange={(e) => setBtProcessingFee(Number(e.target.value))} className="tv-input" step="0.1" min="0" />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              {btResults ? (
                <>
                  <div className={`rounded-2xl border p-6 shadow-sm ${btResults.worthIt ? 'border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-900 dark:from-emerald-950/40 dark:to-teal-950/40' : 'border-red-100 bg-gradient-to-br from-red-50 to-rose-50 dark:border-red-900 dark:from-red-950/40 dark:to-rose-950/40'}`}>
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${btResults.worthIt ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {btResults.worthIt ? '✅ Balance Transfer is Worth It!' : '❌ Transfer Not Recommended'}
                    </span>
                    <div className="mt-1">
                      <span className={`text-4xl font-bold ${btResults.worthIt ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>{fmtW(Math.abs(btResults.netSaving))}</span>
                      <span className="text-xs text-slate-500 ml-1 font-medium dark:text-slate-400">{btResults.worthIt ? 'net savings' : 'net loss after fees'}</span>
                    </div>
                    <div className={`mt-5 grid grid-cols-2 gap-4 border-t pt-4 ${btResults.worthIt ? 'border-emerald-100 dark:border-emerald-900' : 'border-red-100 dark:border-red-900'}`}>
                      <div>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400">Monthly EMI Saving</span>
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{fmt(btResults.emiC - btResults.emiN)} / mo</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400">Break-even Period</span>
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{btResults.breakEvenMonths > 0 ? `${btResults.breakEvenMonths} months` : 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-4 dark:text-slate-300">Current Bank vs New Bank</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] dark:border-slate-800">
                            <th className="pb-2 text-left">Metric</th>
                            <th className="pb-2 text-right text-red-500">Current Bank</th>
                            <th className="pb-2 text-right text-emerald-600 dark:text-emerald-400">New Bank</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          <tr><td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Interest Rate</td><td className="py-2.5 text-right text-red-500">{btCurrentRate}%</td><td className="py-2.5 text-right text-emerald-600 font-bold dark:text-emerald-400">{btNewRate}%</td></tr>
                          <tr><td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Monthly EMI</td><td className="py-2.5 text-right">{fmt(btResults.emiC)}</td><td className="py-2.5 text-right text-emerald-600 font-bold dark:text-emerald-400">{fmt(btResults.emiN)}</td></tr>
                          <tr><td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Total Outflow</td><td className="py-2.5 text-right text-red-500">{fmtW(btResults.totalC)}</td><td className="py-2.5 text-right text-emerald-600 font-bold dark:text-emerald-400">{fmtW(btResults.totalN)}</td></tr>
                          <tr><td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Gross Saving</td><td className="py-2.5 text-right text-slate-400">—</td><td className="py-2.5 text-right text-emerald-600 font-bold dark:text-emerald-400">{fmtW(btResults.grossSaving)}</td></tr>
                          <tr><td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Processing Fee</td><td className="py-2.5 text-right text-slate-400">—</td><td className="py-2.5 text-right text-amber-600 dark:text-amber-400">−{fmt(btResults.processingFeeAmt)}</td></tr>
                          <tr className={btResults.worthIt ? 'bg-emerald-50/60 dark:bg-emerald-950/40' : 'bg-red-50/60 dark:bg-red-950/40'}>
                            <td className={`py-2.5 font-sans font-bold ${btResults.worthIt ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-800 dark:text-red-300'}`}>Net Saving / Loss</td>
                            <td className="py-2.5 text-right text-slate-400">—</td>
                            <td className={`py-2.5 text-right font-bold ${btResults.worthIt ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                              {btResults.worthIt ? '+' : '−'}{fmtW(Math.abs(btResults.netSaving))}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-3 leading-normal">*Assumes the same remaining tenure at the new bank. Actual savings depend on the specific transfer terms. Always factor in legal/valuation fees.</p>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-400 text-sm dark:border-slate-800 dark:bg-slate-900">Add the new loan details to compare.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── FAQ / Education ────────────────────────────────────────────────── */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all dark:border-slate-800 dark:bg-slate-900">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none dark:text-slate-200">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>EMI Formula, Examples &amp; FAQs</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            </span>
          </summary>
          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed dark:border-slate-800 dark:text-slate-400">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2 dark:text-slate-200">
                <Calculator className="h-4 w-4 text-indigo-500" /> EMI Formula
              </h4>
              <div className="bg-slate-50 rounded-xl p-4 flex justify-center font-mono text-indigo-700 text-base border border-slate-100 dark:bg-slate-950/40 dark:text-indigo-300 dark:border-slate-800">
                EMI = [P × r × (1 + r)ⁿ] / [(1 + r)ⁿ − 1]
              </div>
              <ul className="list-disc pl-5 mt-3 text-xs space-y-1 text-slate-500 dark:text-slate-400">
                <li><strong>P</strong> = Principal Loan Amount</li>
                <li><strong>r</strong> = Monthly Interest Rate = Annual Rate / 12 / 100</li>
                <li><strong>n</strong> = Tenure in Months = Years × 12</li>
              </ul>
            </div>
            <hr className="border-slate-100 dark:border-slate-800" />
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-sm dark:text-slate-200">Frequently Asked Questions</h4>
              {[
                { q: 'What is the difference between Flat Rate and Reducing Balance EMI?', a: 'Flat rate interest is calculated on the original principal throughout the tenure. Reducing balance (this calculator) computes interest only on the outstanding balance each month, making it significantly cheaper.' },
                { q: 'How does loan tenure affect total interest paid?', a: 'Longer tenure = lower EMI but much higher total interest. Shorter tenure = higher EMI but substantial interest savings. Use the prepayment planner to find the optimal middle ground.' },
                { q: 'When should I prepay vs invest?', a: 'Prepay when loan interest rate > expected investment return (after tax). For home loans at 8-9%, prepaying often beats fixed deposits at 7%, but may lose to equity which historically returns 12%+.' },
                { q: 'What is FOIR and how do banks use it?', a: 'Fixed Obligation to Income Ratio (FOIR) limits total EMI obligations to 40–60% of net monthly income. Banks compute your loan eligibility using this rule to ensure repayment capacity.' },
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
