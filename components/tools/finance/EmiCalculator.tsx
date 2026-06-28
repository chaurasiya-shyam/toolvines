'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { FileDown, HelpCircle, ChevronDown, BookOpen, Calculator, Landmark, TrendingDown, RefreshCw } from 'lucide-react';

const fmt = (n: number) => `₹ ${Math.round(n).toLocaleString('en-IN')}`;
const fmtW = (num: number) => {
  if (num >= 10000000) return `₹ ${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (num >= 100000) return `₹ ${(num / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹ ${Math.round(num).toLocaleString('en-IN')}`;
};

type CalcTab = 'emi' | 'prepay';

interface ScheduleRow {
  year: number;
  balance: number;
  principalPaid: number;
  interestPaid: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
}

function buildSchedule(P: number, r: number, n: number, emi: number): ScheduleRow[] {
  const schedule: ScheduleRow[] = [];
  let balance = P;
  let cumP = 0;
  let cumI = 0;
  const years = Math.ceil(n / 12);
  for (let y = 1; y <= years; y++) {
    let yI = 0, yP = 0;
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
    schedule.push({ year: y, balance: Math.max(0, balance), principalPaid: yP, interestPaid: yI, cumulativePrincipal: cumP, cumulativeInterest: cumI });
  }
  return schedule;
}

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function EmiCalculator({ tool }: ToolRendererProps) {
  const [tab, setTab] = useState<CalcTab>('emi');

  // EMI Inputs
  const [loanAmount, setLoanAmount] = useState<number>(5000000);
  const [interestRate, setInterestRate] = useState<number>(8.5);
  const [tenureYears, setTenureYears] = useState<number>(20);

  // Prepayment Inputs
  const [prepayAmount, setPrepayAmount] = useState<number>(100000);
  const [prepayFrequency, setPrepayFrequency] = useState<'annual' | 'one-time'>('annual');
  const [prepayYear, setPrepayYear] = useState<number>(1);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qAmount = params.get('amount');
    const qRate = params.get('rate');
    const qTenure = params.get('tenure');
    setTimeout(() => {
      if (qAmount) setLoanAmount(Number(qAmount));
      if (qRate) setInterestRate(Number(qRate));
      if (qTenure) setTenureYears(Number(qTenure));
    }, 0);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('amount', loanAmount.toString());
    params.set('rate', interestRate.toString());
    params.set('tenure', tenureYears.toString());
    window.history.replaceState(null, '', window.location.pathname + '?' + params.toString());
  }, [loanAmount, interestRate, tenureYears]);

  const emiResults = useMemo(() => {
    const P = loanAmount;
    const r = interestRate / 12 / 100;
    const n = tenureYears * 12;
    if (P <= 0 || r <= 0 || n <= 0) return { emi: 0, totalPayment: 0, totalInterest: 0, principalPct: 50, interestPct: 50, schedule: [], effectiveRate: 0, monthlySavings: 0 };
    const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = emi * n;
    const totalInterest = totalPayment - P;
    const principalPct = Math.round((P / totalPayment) * 100);
    const schedule = buildSchedule(P, r, n, emi);
    return { emi: Math.round(emi), totalPayment: Math.round(totalPayment), totalInterest: Math.round(totalInterest), principalPct, interestPct: 100 - principalPct, schedule, effectiveRate: (totalInterest / P) * 100, monthlySavings: 0 };
  }, [loanAmount, interestRate, tenureYears]);

  const prepayResults = useMemo(() => {
    const P = loanAmount;
    const r = interestRate / 12 / 100;
    const n = tenureYears * 12;
    if (P <= 0 || r <= 0 || n <= 0 || emiResults.emi === 0) return null;
    const emi = emiResults.emi;

    // Simulate with prepayment
    let balance = P;
    let totalMonths = 0;
    let totalInterestPaid = 0;
    const maxMonths = n;

    for (let m = 1; m <= maxMonths; m++) {
      if (balance <= 0) break;
      const interest = balance * r;
      const principal = Math.min(emi - interest, balance);
      totalInterestPaid += interest;
      balance -= principal;
      totalMonths = m;

      // Apply prepayment
      if (prepayFrequency === 'annual' && m % 12 === 0 && balance > 0) {
        balance = Math.max(0, balance - prepayAmount);
      } else if (prepayFrequency === 'one-time' && m === prepayYear * 12 && balance > 0) {
        balance = Math.max(0, balance - prepayAmount);
      }
    }

    const savedInterest = emiResults.totalInterest - Math.round(totalInterestPaid);
    const savedMonths = n - totalMonths;
    const savedYears = Math.floor(savedMonths / 12);
    const savedRemainingMonths = savedMonths % 12;

    return {
      totalInterestPaid: Math.round(totalInterestPaid),
      savedInterest: Math.max(0, savedInterest),
      totalMonths,
      savedMonths: Math.max(0, savedMonths),
      savedYears,
      savedRemainingMonths,
      newTenureYears: Math.floor(totalMonths / 12),
      newTenureMonths: totalMonths % 12,
    };
  }, [loanAmount, interestRate, tenureYears, emiResults, prepayAmount, prepayFrequency, prepayYear]);

  const emiCopy = `EMI Loan Repayment Summary\nLoan Amount: ${fmtW(loanAmount)}\nInterest Rate: ${interestRate}%\nTenure: ${tenureYears} Years\nMonthly EMI: ${fmt(emiResults.emi)}\nTotal Interest: ${fmtW(emiResults.totalInterest)}\nTotal Payment: ${fmtW(emiResults.totalPayment)}\nEffective Interest Burden: ${emiResults.effectiveRate.toFixed(1)}% of principal`;

  const exportToCsv = () => {
    const headers = ['Year', 'Principal Paid (₹)', 'Interest Paid (₹)', 'Cumulative Principal (₹)', 'Cumulative Interest (₹)', 'Remaining Balance (₹)'];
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
      {/* Tab Bar */}
      <div className="flex rounded-xl bg-slate-100 p-1">
        <button onClick={() => setTab('emi')} className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${tab === 'emi' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          📊 EMI Calculator
        </button>
        <button onClick={() => setTab('prepay')} className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${tab === 'prepay' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          🚀 Prepayment Planner
        </button>
      </div>

      {/* EMI Tab */}
      {tab === 'emi' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Inputs */}
            <div className="lg:col-span-5 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Landmark className="h-5 w-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Loan Details</h3>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="emi-loan-amt" className="tv-label font-bold">Loan Amount</label>
                  <span className="text-indigo-600 font-bold">{fmtW(loanAmount)}</span>
                </div>
                <input id="emi-loan-slider" type="range" min="100000" max="100000000" step="50000" value={loanAmount} onChange={(e) => setLoanAmount(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer" />
                <input id="emi-loan-amt" type="number" value={loanAmount} onChange={(e) => setLoanAmount(Number(e.target.value))} className="tv-input" min="0" placeholder="e.g. 5000000 (50 Lakhs)" />
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <label htmlFor="emi-rate" className="tv-label font-bold">Interest Rate (%)</label>
                    <span className="text-indigo-600 font-bold">{interestRate}%</span>
                  </div>
                  <input id="emi-rate-slider" type="range" min="1" max="25" step="0.05" value={interestRate} onChange={(e) => setInterestRate(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer" />
                  <input id="emi-rate" type="number" value={interestRate} onChange={(e) => setInterestRate(Number(e.target.value))} className="tv-input" step="0.05" min="0" placeholder="e.g. 8.5" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <label htmlFor="emi-tenure" className="tv-label font-bold">Tenure (Years)</label>
                    <span className="text-indigo-600 font-bold">{tenureYears} Yrs</span>
                  </div>
                  <input id="emi-tenure-slider" type="range" min="1" max="40" step="1" value={tenureYears} onChange={(e) => setTenureYears(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer" />
                  <input id="emi-tenure" type="number" value={tenureYears} onChange={(e) => setTenureYears(Number(e.target.value))} className="tv-input" min="1" placeholder="e.g. 20" />
                </div>
              </div>
            </div>

            {/* Outputs */}
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Equated Monthly Installment (EMI)</span>
                <div className="mt-1">
                  <span className="text-4xl font-black text-indigo-700">{fmt(emiResults.emi)}</span>
                  <span className="text-xs text-slate-500 font-medium ml-1">/ month</span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-indigo-100 pt-4">
                  <div>
                    <span className="block text-[10px] text-slate-500">Total Interest</span>
                    <span className="text-sm font-bold text-red-600">{fmtW(emiResults.totalInterest)}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500">Total Payable</span>
                    <span className="text-sm font-bold text-emerald-600">{fmtW(emiResults.totalPayment)}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-500">Interest Burden</span>
                    <span className="text-sm font-bold text-orange-600">{emiResults.effectiveRate.toFixed(1)}%</span>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5">
                  <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                    <div style={{ width: `${emiResults.principalPct}%` }} className="bg-indigo-600 transition-all duration-500" />
                    <div style={{ width: `${emiResults.interestPct}%` }} className="bg-rose-400 transition-all duration-500" />
                  </div>
                  <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-indigo-600 inline-block" /> Principal: {emiResults.principalPct}%</span>
                    <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-400 inline-block" /> Interest: {emiResults.interestPct}%</span>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <CopyBtn value={emiCopy} />
                </div>
              </div>

              {/* Key Stats Row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Loan Principal</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">{fmtW(loanAmount)}</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Annual Interest</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">{fmtW(emiResults.totalInterest / tenureYears)}</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
                  <div className="text-[10px] text-slate-400 font-semibold uppercase">Total Payments</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">{tenureYears * 12}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Amortization Schedule */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Yearly Amortization Schedule</h3>
              <button onClick={exportToCsv} disabled={emiResults.schedule.length === 0} className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all disabled:opacity-40">
                <FileDown className="h-3.5 w-3.5" />Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="pb-2 pr-3">Year</th>
                    <th className="pb-2 text-right pr-3">Principal Paid</th>
                    <th className="pb-2 text-right pr-3">Interest Paid</th>
                    <th className="pb-2 text-right pr-3">Cumul. Principal</th>
                    <th className="pb-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                  {emiResults.schedule.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2 pr-3 font-semibold text-slate-700">Year {row.year}</td>
                      <td className="py-2 pr-3 text-right text-indigo-600">{fmt(row.principalPaid)}</td>
                      <td className="py-2 pr-3 text-right text-rose-500 font-bold">{fmt(row.interestPaid)}</td>
                      <td className="py-2 pr-3 text-right text-slate-500">{fmt(row.cumulativePrincipal)}</td>
                      <td className="py-2 text-right text-emerald-600 font-bold">{fmt(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Prepayment Planner Tab */}
      {tab === 'prepay' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <TrendingDown className="h-5 w-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Prepayment Settings</h3>
              </div>
              <div className="rounded-lg bg-indigo-50 border border-indigo-100 p-3 text-[11px] text-indigo-700">
                Based on your loan: <strong>{fmtW(loanAmount)}</strong> @ <strong>{interestRate}%</strong> for <strong>{tenureYears} yrs</strong>. Change these in the EMI tab.
              </div>
              <div className="space-y-2">
                <label className="tv-label font-bold">Prepayment Frequency</label>
                <div className="flex rounded-lg bg-slate-100 p-1 mt-1">
                  <button onClick={() => setPrepayFrequency('annual')} className={`flex-1 rounded-md py-1.5 text-xs font-bold transition-all ${prepayFrequency === 'annual' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}>Annual Extra Payment</button>
                  <button onClick={() => setPrepayFrequency('one-time')} className={`flex-1 rounded-md py-1.5 text-xs font-bold transition-all ${prepayFrequency === 'one-time' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}>One-Time Lump Sum</button>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label className="tv-label font-bold">Extra Amount Per Year</label>
                  <span className="text-emerald-600 font-bold">{fmtW(prepayAmount)}</span>
                </div>
                <input type="range" min="10000" max="2000000" step="10000" value={prepayAmount} onChange={(e) => setPrepayAmount(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-emerald-600 cursor-pointer" />
                <input type="number" value={prepayAmount} onChange={(e) => setPrepayAmount(Number(e.target.value))} className="tv-input" placeholder="e.g. 100000 (1 Lakh per year)" />
              </div>
              {prepayFrequency === 'one-time' && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <label className="tv-label font-bold">Prepay at End of Year</label>
                    <span className="text-emerald-600 font-bold">Year {prepayYear}</span>
                  </div>
                  <input type="range" min="1" max={tenureYears} step="1" value={prepayYear} onChange={(e) => setPrepayYear(Number(e.target.value))} className="w-full h-2 rounded-lg bg-slate-100 accent-emerald-600 cursor-pointer" />
                  <input type="number" value={prepayYear} onChange={(e) => setPrepayYear(Math.min(tenureYears, Math.max(1, Number(e.target.value))))} className="tv-input" min={1} max={tenureYears} placeholder="Year of prepayment" />
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-5">
              {prepayResults ? (
                <>
                  <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-6 shadow-sm">
                    <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Total Interest Saved</span>
                    <div className="mt-1">
                      <span className="text-4xl font-black text-emerald-700">{fmtW(prepayResults.savedInterest)}</span>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-4 border-t border-emerald-100 pt-4">
                      <div>
                        <span className="block text-[10px] text-slate-500">New Loan Tenure</span>
                        <span className="text-sm font-bold text-slate-800">{prepayResults.newTenureYears} yrs {prepayResults.newTenureMonths} mos</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Time Saved</span>
                        <span className="text-sm font-bold text-emerald-600">
                          {prepayResults.savedYears > 0 ? `${prepayResults.savedYears} yr${prepayResults.savedYears > 1 ? 's' : ''} ` : ''}
                          {prepayResults.savedRemainingMonths > 0 ? `${prepayResults.savedRemainingMonths} mos` : ''}
                          {prepayResults.savedYears === 0 && prepayResults.savedRemainingMonths === 0 ? '0 months' : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-4">Before vs After Prepayment</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                            <th className="pb-2 text-left">Metric</th>
                            <th className="pb-2 text-right">Without Prepay</th>
                            <th className="pb-2 text-right text-emerald-600">With Prepay</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                          <tr>
                            <td className="py-2.5 font-sans text-slate-700">Loan Tenure</td>
                            <td className="py-2.5 text-right">{tenureYears} years</td>
                            <td className="py-2.5 text-right text-emerald-600 font-bold">{prepayResults.newTenureYears} yrs {prepayResults.newTenureMonths} mos</td>
                          </tr>
                          <tr>
                            <td className="py-2.5 font-sans text-slate-700">Total Interest</td>
                            <td className="py-2.5 text-right text-red-500">{fmtW(emiResults.totalInterest)}</td>
                            <td className="py-2.5 text-right text-emerald-600 font-bold">{fmtW(prepayResults.totalInterestPaid)}</td>
                          </tr>
                          <tr>
                            <td className="py-2.5 font-sans text-slate-700">Total Payment</td>
                            <td className="py-2.5 text-right">{fmtW(emiResults.totalPayment)}</td>
                            <td className="py-2.5 text-right text-emerald-600 font-bold">{fmtW(loanAmount + prepayResults.totalInterestPaid)}</td>
                          </tr>
                          <tr className="bg-emerald-50/50">
                            <td className="py-2.5 font-sans font-bold text-emerald-800">Net Savings</td>
                            <td className="py-2.5 text-right text-slate-400">—</td>
                            <td className="py-2.5 text-right font-bold text-emerald-700">{fmtW(prepayResults.savedInterest)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 rounded-lg bg-amber-50 border border-amber-100 p-3 text-[11px] text-amber-700">
                      💡 <strong>Tip:</strong> Making prepayments in the early years of the loan saves the most interest, as interest is front-loaded. Confirm prepayment charges with your lender (usually 0–2% of prepaid amount).
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-400 text-sm">Configure prepayment settings to see savings.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FAQ/Education */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600" />
              <span>EMI Formula, Examples & FAQs</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500" />
            </span>
          </summary>
          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2">
                <Calculator className="h-4 w-4 text-indigo-500" /> EMI Formula
              </h4>
              <div className="bg-slate-50 rounded-xl p-4 flex justify-center font-mono text-indigo-700 text-base border border-slate-100">
                EMI = [P × r × (1 + r)ⁿ] / [(1 + r)ⁿ − 1]
              </div>
              <ul className="list-disc pl-5 mt-3 text-xs space-y-1 text-slate-500">
                <li><strong>P</strong> = Principal Loan Amount</li>
                <li><strong>r</strong> = Monthly Interest Rate = Annual Rate / 12 / 100</li>
                <li><strong>n</strong> = Tenure in Months = Years × 12</li>
              </ul>
            </div>
            <hr className="border-slate-100" />
            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-sm">Frequently Asked Questions</h4>
              {[
                { q: 'What is the difference between Flat Rate and Reducing Balance EMI?', a: 'Flat rate interest is calculated on the original principal throughout the tenure. Reducing balance (this calculator) computes interest only on the outstanding balance each month, making it significantly cheaper.' },
                { q: 'How does loan tenure affect total interest paid?', a: 'Longer tenure = lower EMI but much higher total interest. Shorter tenure = higher EMI but substantial interest savings. Use the prepayment planner to find the optimal middle ground.' },
                { q: 'When should I prepay vs invest?', a: 'Prepay when loan interest rate > expected investment return (after tax). For home loans at 8-9%, prepaying often beats fixed deposits at 7%, but may lose to equity which historically returns 12%+.' },
                { q: 'What is FOIR and how do banks use it?', a: 'Fixed Obligation to Income Ratio (FOIR) limits total EMI obligations to 40–60% of net monthly income. Banks compute your loan eligibility using this rule to ensure repayment capacity.' },
              ].map((faq, i) => (
                <div key={i}>
                  <h5 className="font-semibold text-slate-700 text-xs">{faq.q}</h5>
                  <p className="text-xs text-slate-500 mt-1">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
