'use client';

import { parseRate, parseYears } from '@/lib/finance/limits';
import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type WealthTab = 'xirr' | 'lumpsum' | 'goal-planner';

interface CashFlowRow {
  id: string;
  date: string;
  amount: number;
}

// XIRR Newton-Raphson Solver
export function calculateXIRR(cashFlows: CashFlowRow[]): number {
  if (cashFlows.length < 2) return 0;

  // Sort cash flows by date ascending
  const flows = [...cashFlows].map(f => ({
    amount: f.amount,
    date: new Date(f.date)
  })).sort((a, b) => a.date.getTime() - b.date.getTime());

  const d0 = flows[0].date;

  // Helper arrays for performance: times in years from start date
  const times = flows.map(f => (f.date.getTime() - d0.getTime()) / (1000 * 60 * 60 * 24 * 365));
  const amounts = flows.map(f => f.amount);

  // function f(r)
  const f = (r: number) => {
    let sum = 0;
    for (let i = 0; i < amounts.length; i++) {
      sum += amounts[i] / Math.pow(1 + r, times[i]);
    }
    return sum;
  };

  // derivative f'(r)
  const df = (r: number) => {
    let sum = 0;
    for (let i = 0; i < amounts.length; i++) {
      sum -= times[i] * amounts[i] / Math.pow(1 + r, times[i] + 1);
    }
    return sum;
  };

  // Newton-Raphson solver loop
  let r = 0.1; // initial guess: 10%
  const maxIterations = 100;
  const precision = 1e-6;

  for (let iter = 0; iter < maxIterations; iter++) {
    const fr = f(r);
    const dfr = df(r);
    
    if (Math.abs(dfr) < 1e-12) break; // Avoid division by zero
    
    const nextR = r - fr / dfr;
    if (Math.abs(nextR - r) < precision) {
      return nextR * 100; // Return percentage
    }
    r = nextR;
  }

  return r * 100;
}

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function AdvancedWealthCalculator({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<WealthTab>('xirr');

  // Tab 1: XIRR Cash Flows State
  const [cashFlows, setCashFlows] = useState<CashFlowRow[]>([
    { id: '1', date: '2022-01-01', amount: -100000 },  // 1L invested
    { id: '2', date: '2023-01-01', amount: -50000 },   // 50k invested
    { id: '3', date: '2024-01-01', amount: -50000 },   // 50k invested
    { id: '4', date: '2025-01-01', amount: 260000 },   // 2.6L valuation
  ]);
  const [newDate, setNewDate] = useState<string>('2025-06-01');
  const [newAmount, setNewAmount] = useState<number>(-20000);

  // Tab 2: Lumpsum State
  const [lumpsumPrincipal, setLumpsumPrincipal] = useState<number>(500000); // 5 Lakhs
  const [lumpsumRate, setLumpsumRate] = useState<number>(12); // 12%
  const [lumpsumYears, setLumpsumYears] = useState<number>(10);
  const [compoundingFreq, setCompoundingFreq] = useState<number>(12); // monthly compounding

  // Tab 3: Goal Planner State
  const [targetAmount, setTargetAmount] = useState<number>(5000000); // 50 Lakhs target
  const [goalYears, setGoalYears] = useState<number>(15);
  const [goalRate, setGoalRate] = useState<number>(12);
  const [inflationAdjust, setInflationAdjust] = useState<boolean>(true);
  const [goalInflation, setGoalInflation] = useState<number>(6);

  // Computation for XIRR
  const xirrVal = useMemo(() => {
    try {
      const rate = calculateXIRR(cashFlows);
      return Number.isFinite(rate) ? rate : 0;
    } catch (e) {
      return 0;
    }
  }, [cashFlows]);

  // Add Cash Flow Row
  const handleAddFlow = () => {
    if (!newDate || newAmount === 0) return;
    setCashFlows(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        date: newDate,
        amount: newAmount
      }
    ]);
  };

  // Remove Cash Flow Row
  const handleRemoveFlow = (id: string) => {
    if (cashFlows.length <= 2) return; // Need at least two cash flows
    setCashFlows(prev => prev.filter(item => item.id !== id));
  };

  // Computation for Lumpsum
  const lumpsumResults = useMemo(() => {
    const P = lumpsumPrincipal;
    const r = lumpsumRate / 100;
    const n = compoundingFreq;
    const t = lumpsumYears;

    // Compound interest: A = P(1 + r/n)^(n*t)
    const maturityVal = P * Math.pow(1 + r / n, n * t);
    const interestEarned = maturityVal - P;

    return {
      maturityVal: Math.round(maturityVal),
      interestEarned: Math.round(interestEarned),
    };
  }, [lumpsumPrincipal, lumpsumRate, lumpsumYears, compoundingFreq]);

  // Computation for Goal Planner
  const goalResults = useMemo(() => {
    const target = targetAmount;
    const t = goalYears;
    const r = goalRate / 100;

    // Adjust for inflation if active
    const inflationMultiplier = inflationAdjust ? Math.pow(1 + goalInflation / 100, t) : 1;
    const adjustedTarget = target * inflationMultiplier;

    // Monthly SIP formula: SIP = FV * (r/12) / [ (1 + r/12)^(12*t) - 1 ]
    const mRate = r / 12;
    const nMonths = t * 12;
    let requiredSip = 0;
    if (mRate === 0 && nMonths > 0) {
      requiredSip = adjustedTarget / nMonths;
    } else if (mRate > 0 && nMonths > 0) {
      requiredSip = adjustedTarget * mRate / (Math.pow(1 + mRate, nMonths) - 1);
    }

    return {
      adjustedTarget: Math.round(adjustedTarget),
      requiredSip: Math.round(requiredSip),
    };
  }, [targetAmount, goalYears, goalRate, inflationAdjust, goalInflation]);

  const xirrCopyText = `XIRR Return: ${xirrVal.toFixed(2)}%\nTotal cash flows evaluated: ${cashFlows.length} transactions.\nCalculated using Newton-Raphson approximation.`;
  const lumpsumCopyText = `Lumpsum Growth\nPrincipal Invested: ₹${lumpsumPrincipal.toLocaleString('en-IN')}\nExpected Return: ${lumpsumRate}%\nDuration: ${lumpsumYears} Years\nInterest Earned: ₹${lumpsumResults.interestEarned.toLocaleString('en-IN')}\nTotal Maturity Value: ₹${lumpsumResults.maturityVal.toLocaleString('en-IN')}`;
  const goalCopyText = `Goal Plan\nTarget Goal: ₹${targetAmount.toLocaleString('en-IN')}\nAdjusted Target (incl inflation): ₹${goalResults.adjustedTarget.toLocaleString('en-IN')}\nSIP Required: ₹${goalResults.requiredSip.toLocaleString('en-IN')}/month\nDuration: ${goalYears} Years at ${goalRate}% return.`;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <button
          onClick={() => setActiveTab('xirr')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'xirr' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          XIRR Return Solver
        </button>
        <button
          onClick={() => setActiveTab('lumpsum')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'lumpsum' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Lumpsum Builder
        </button>
        <button
          onClick={() => setActiveTab('goal-planner')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'goal-planner' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Target Goal Planner
        </button>
      </div>

      {/* XIRR Tab */}
      {activeTab === 'xirr' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Cashflow Builder */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your investments and withdrawals</h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {cashFlows.map((row) => (
                <div key={row.id} className="flex gap-3 items-center">
                  <input aria-label="Cash flow date"
                    type="date"
                    value={row.date}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCashFlows(prev => prev.map(item => item.id === row.id ? { ...item, date: val } : item));
                    }}
                    className="tv-input max-w-[160px] py-1 text-xs font-mono"
                  />
                  <input aria-label="Cash flow amount"
                    type="number"
                    value={row.amount === 0 ? '' : row.amount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCashFlows(prev => prev.map(item => item.id === row.id ? { ...item, amount: val } : item));
                    }}
                    className="tv-input py-1 text-xs font-mono"
                    placeholder="negative for investment, positive for returns"
                  />
                  <button
                    onClick={() => handleRemoveFlow(row.id)}
                    className="text-xs font-bold text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded transition-colors dark:hover:text-red-300 dark:hover:bg-red-950/60"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            {/* Quick Add Row */}
            <div className="border-t border-slate-100 pt-3 space-y-2 dark:border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">Add an entry</span>
              <div className="flex gap-3 items-center">
                <input aria-label="New transaction date"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="tv-input max-w-[160px] py-1 text-xs font-mono"
                />
                <input aria-label="New transaction amount"
                  type="number"
                  value={newAmount === 0 ? '' : newAmount}
                  onChange={(e) => setNewAmount(Number(e.target.value))}
                  className="tv-input py-1 text-xs font-mono"
                  placeholder="amount"
                />
                <button
                  onClick={handleAddFlow}
                  className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Your yearly return (XIRR)</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-5xl font-bold text-indigo-700 dark:text-indigo-300">{xirrVal.toFixed(2)} %</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed mt-4 dark:text-slate-400">
                <strong>XIRR Explanation</strong>: Extended Internal Rate of Return computes the annual rate of compound returns on cash flows occurring at non-periodic dates (like mutual fund SIPs, lump-sum investments, switch dates, and withdrawals).
              </p>
              <div className="mt-5 flex justify-end">
                <CopyBtn value={xirrCopyText} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lumpsum Tab */}
      {activeTab === 'lumpsum' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Lumpsum Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your deposit</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span>Amount you invest</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {lumpsumPrincipal.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Principal Investment"
                type="range"
                min="10000"
                max="10000000"
                step="50000"
                value={lumpsumPrincipal}
                onChange={(e) => setLumpsumPrincipal(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input aria-label="Lumpsum principal"
                type="number" placeholder="0"
                value={lumpsumPrincipal === 0 ? '' : lumpsumPrincipal}
                onChange={(e) => setLumpsumPrincipal(Number(e.target.value))}
                className="tv-input mt-2"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="lump-rate">Expected Return (%)</label>
                <input
                  id="lump-rate"
                  type="number" placeholder="0"
                  step="0.1"
                  value={lumpsumRate === 0 ? '' : lumpsumRate}
                  onChange={(e) => setLumpsumRate(parseRate(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="lump-yrs">Duration (Years)</label>
                <input
                  id="lump-yrs"
                  type="number" placeholder="0"
                  value={lumpsumYears === 0 ? '' : lumpsumYears}
                  onChange={(e) => setLumpsumYears(parseYears(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>

            <div>
              <label className="tv-label">Interest added</label>
              <select aria-label="Compounding Schedule"
                value={compoundingFreq}
                onChange={(e) => setCompoundingFreq(Number(e.target.value))}
                className="tv-input mt-2"
              >
                <option value="12">Monthly Compounding</option>
                <option value="4">Quarterly Compounding</option>
                <option value="2">Half-Yearly Compounding</option>
                <option value="1">Yearly Compounding</option>
              </select>
            </div>
          </div>

          {/* Lumpsum Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">You get back</span>
                <div className="mt-1">
                  <span className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">₹ {lumpsumResults.maturityVal.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  Initial asset value: ₹{lumpsumPrincipal.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-indigo-50 to-fuchsia-50 p-5 shadow-sm dark:border-violet-900 dark:from-indigo-950/40 dark:to-fuchsia-950/40">
                <span className="text-[10px] font-bold text-violet-500 uppercase tracking-widest">Interest earned</span>
                <div className="mt-1">
                  <span className="text-3xl font-bold text-violet-700 dark:text-violet-300">₹ {lumpsumResults.interestEarned.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  Returns yield rate: {lumpsumRate}%
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <CopyBtn value={lumpsumCopyText} />
            </div>
          </div>
        </div>
      )}

      {/* Goal Planner Tab */}
      {activeTab === 'goal-planner' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Goal Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your goals</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span>How much you want</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {targetAmount.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Target Savings Target"
                type="range"
                min="50000"
                max="50000000"
                step="50000"
                value={targetAmount}
                onChange={(e) => setTargetAmount(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input aria-label="Target amount"
                type="number" placeholder="0"
                value={targetAmount === 0 ? '' : targetAmount}
                onChange={(e) => setTargetAmount(Number(e.target.value))}
                className="tv-input mt-2"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="goal-yrs">In how many years</label>
                <input
                  id="goal-yrs"
                  type="number" placeholder="0"
                  value={goalYears === 0 ? '' : goalYears}
                  onChange={(e) => setGoalYears(parseYears(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="goal-rate">Expected Return (%)</label>
                <input
                  id="goal-rate"
                  type="number" placeholder="0"
                  value={goalRate === 0 ? '' : goalRate}
                  onChange={(e) => setGoalRate(parseRate(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor="adjust-infl-toggle">Include rising prices?</label>
                <input
                  id="adjust-infl-toggle"
                  type="checkbox"
                  checked={inflationAdjust}
                  onChange={(e) => setInflationAdjust(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 dark:text-indigo-400"
                />
              </div>

              {inflationAdjust && (
                <div>
                  <label className="tv-label" htmlFor="infl-pct">Prices rise each year by (%)</label>
                  <input
                    id="infl-pct"
                    type="number" placeholder="0"
                    value={goalInflation === 0 ? '' : goalInflation}
                    onChange={(e) => setGoalInflation(parseRate(e.target.value))}
                    className="tv-input mt-1"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Goal Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Invest every month</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {goalResults.requiredSip.toLocaleString('en-IN')} / mo</span>
              </div>

              <div className="mt-6 border-t border-indigo-150 pt-5 space-y-3 text-xs font-mono dark:border-indigo-900">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">What you will really need:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {goalResults.adjustedTarget.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-500 font-sans text-[11px] leading-relaxed pt-1 dark:text-slate-400">
                  By starting a systematic investment plan (SIP) with monthly contributions earning {goalRate}%, you will build up the target corpus over {goalYears} years.
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={goalCopyText} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
