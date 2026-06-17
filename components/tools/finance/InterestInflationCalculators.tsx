'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type TabType = 'cagr' | 'inflation' | 'compound';

export default function InterestInflationCalculators() {
  const [activeTab, setActiveTab] = useState<TabType>('cagr');

  // CAGR State
  const [cagrInitial, setCagrInitial] = useState<number>(100000); // 1 Lakh
  const [cagrFinal, setCagrFinal] = useState<number>(250000); // 2.5 Lakhs
  const [cagrYears, setCagrYears] = useState<number>(5); // 5 years

  // Inflation State
  const [inflationAmount, setInflationAmount] = useState<number>(10000); // 10k
  const [inflationRate, setInflationRate] = useState<number>(6.5); // 6.5% inflation
  const [inflationYears, setInflationYears] = useState<number>(10); // 10 years
  const [inflationType, setInflationType] = useState<'future' | 'past'>('future');

  // Compound Interest State
  const [compPrincipal, setCompPrincipal] = useState<number>(50000); // 50k
  const [compRate, setCompRate] = useState<number>(8); // 8% returns
  const [compYears, setCompYears] = useState<number>(10); // 10 years
  const [compInterval, setCompInterval] = useState<number>(4); // Quarterly compound
  const [compMonthlyAdd, setCompMonthlyAdd] = useState<number>(2000); // 2k monthly top-up

  // Hook query parameters if custom intents are parsed
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qTool = query.get('tool');
    const qComp = query.get('compounding');
    if (qTool === 'cagr-calculator') {
      setActiveTab('cagr');
    } else if (qTool === 'inflation-calculator') {
      setActiveTab('inflation');
    } else if (qTool === 'compound-interest-calculator' || qComp) {
      setActiveTab('compound');
    }
  });

  // Calculate CAGR
  const cagrResults = useMemo(() => {
    const init = cagrInitial;
    const fin = cagrFinal;
    const t = cagrYears;

    if (init <= 0 || fin <= 0 || t <= 0) {
      return { cagr: 0, absoluteReturn: 0 };
    }

    // Formula: CAGR = (Final / Initial)^(1/t) - 1
    const cagr = Math.pow(fin / init, 1 / t) - 1;
    const absReturn = (fin - init) / init;

    return {
      cagr: (cagr * 100).toFixed(2),
      absoluteReturn: (absReturn * 100).toFixed(2),
    };
  }, [cagrInitial, cagrFinal, cagrYears]);

  // Calculate Inflation
  const inflationResults = useMemo(() => {
    const amount = inflationAmount;
    const rate = inflationRate / 100;
    const t = inflationYears;

    if (amount <= 0 || t <= 0) {
      return { resultAmount: 0, diff: 0 };
    }

    let result = 0;
    if (inflationType === 'future') {
      // Future cost of same items (compounds up)
      result = amount * Math.pow(1 + rate, t);
    } else {
      // Historical purchasing power (discounts down)
      result = amount / Math.pow(1 + rate, t);
    }

    return {
      resultAmount: Math.round(result),
      diff: Math.round(Math.abs(result - amount)),
    };
  }, [inflationAmount, inflationRate, inflationYears, inflationType]);

  // Calculate Compound Interest
  const compoundResults = useMemo(() => {
    const P = compPrincipal;
    const r = compRate / 100;
    const t = compYears;
    const n = compInterval; // 12=monthly, 4=quarterly, 1=yearly
    const add = compMonthlyAdd;

    if (P < 0 || r < 0 || t <= 0) {
      return { wealth: 0, invested: 0, interest: 0, investedPct: 50, interestPct: 50 };
    }

    // Compound Interest with regular additions
    // Let's do month-by-month calculation to support any compounding intervals cleanly
    let balance = P;
    let totalInvested = P;

    const totalMonths = t * 12;
    for (let m = 1; m <= totalMonths; m++) {
      // Add monthly top-up at the beginning of the month
      balance += add;
      totalInvested += add;

      // Compound checking: check if this month matches compounding interval
      // compounding cycle duration in months: 12 / n
      const cycleMonths = 12 / n;
      if (m % cycleMonths === 0) {
        // Compound interest earned on current balance
        const interest = balance * (r / n);
        balance += interest;
      }
    }

    const interestEarned = Math.max(0, balance - totalInvested);
    const investedPct = balance > 0 ? Math.round((totalInvested / balance) * 100) : 50;
    const interestPct = 100 - investedPct;

    return {
      wealth: Math.round(balance),
      invested: Math.round(totalInvested),
      interest: Math.round(interestEarned),
      investedPct,
      interestPct,
    };
  }, [compPrincipal, compRate, compYears, compInterval, compMonthlyAdd]);

  // Copy helpers
  const cagrCopy = `CAGR Calculation\nInitial Balance: ₹ ${cagrInitial.toLocaleString()}\nFinal Balance: ₹ ${cagrFinal.toLocaleString()}\nDuration: ${cagrYears} Years\nCompound Annual Growth Rate: ${cagrResults.cagr}%\nAbsolute Returns: ${cagrResults.absoluteReturn}%`;
  const inflationCopy = `Inflation Adjustment\nBaseline Amount: ₹ ${inflationAmount.toLocaleString()}\nRate: ${inflationRate}%\nTenure: ${inflationYears} Years\nMode: ${inflationType === 'future' ? 'Future Pricing' : 'Purchasing Power'}\nResult Value: ₹ ${inflationResults.resultAmount.toLocaleString()}\nDifference: ₹ ${inflationResults.diff.toLocaleString()}`;
  const compoundCopy = `Compound Interest returns\nPrincipal: ₹ ${compPrincipal.toLocaleString()}\nInterest Rate: ${compRate}%\nTenure: ${compYears} Years\nMonthly Top-up: ₹ ${compMonthlyAdd.toLocaleString()}\nTotal Invested: ₹ ${compoundResults.invested.toLocaleString()}\nEst. Wealth: ₹ ${compoundResults.wealth.toLocaleString()}\nInterest Earned: ₹ ${compoundResults.interest.toLocaleString()}`;

  return (
    <div className="space-y-6">
      {/* Tab Controls */}
      <div className="flex rounded-xl bg-slate-100 p-1">
        <button
          onClick={() => setActiveTab('cagr')}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'cagr' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🔗 CAGR Calculator
        </button>
        <button
          onClick={() => setActiveTab('inflation')}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'inflation' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          💸 Inflation Calculator
        </button>
        <button
          onClick={() => setActiveTab('compound')}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'compound' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🌀 Compound Interest
        </button>
      </div>

      {activeTab === 'cagr' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* CAGR Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure CAGR details</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-i">Initial Investment Value</label>
              <input
                id="cagr-i"
                type="number"
                value={cagrInitial}
                onChange={(e) => setCagrInitial(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-f">Final Investment Value</label>
              <input
                id="cagr-f"
                type="number"
                value={cagrFinal}
                onChange={(e) => setCagrFinal(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-y">Duration in Years</label>
              <input
                id="cagr-y"
                type="number"
                value={cagrYears}
                onChange={(e) => setCagrYears(Number(e.target.value))}
                className="tv-input"
              />
            </div>
          </div>

          {/* CAGR Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Compound Annual Growth Rate</span>
              <div className="mt-1">
                <span className="text-5xl font-black text-indigo-700">{cagrResults.cagr} %</span>
              </div>

              <div className="mt-5 border-t border-indigo-100 pt-4 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Absolute Capital Gain Return:</span>
                  <span className="font-bold text-slate-800">{cagrResults.absoluteReturn} %</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={cagrCopy} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'inflation' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inflation Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Inflation Details</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="inf-val">Baseline Amount</label>
              <input
                id="inf-val"
                type="number"
                value={inflationAmount}
                onChange={(e) => setInflationAmount(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="inf-rate">Avg Annual Rate (%)</label>
                <input
                  id="inf-rate"
                  type="number"
                  value={inflationRate}
                  onChange={(e) => setInflationRate(Number(e.target.value))}
                  className="tv-input"
                  step="0.1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="inf-y">Tenure (Years)</label>
                <input
                  id="inf-y"
                  type="number"
                  value={inflationYears}
                  onChange={(e) => setInflationYears(Number(e.target.value))}
                  className="tv-input"
                />
              </div>
            </div>

            <div>
              <label className="tv-label">Inflation Calculation Direction</label>
              <div className="flex rounded-lg border border-slate-200 p-1 bg-white mt-1">
                <button
                  onClick={() => setInflationType('future')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    inflationType === 'future' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  🔮 Future Cost
                </button>
                <button
                  onClick={() => setInflationType('past')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    inflationType === 'past' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  📉 Purchasing Power
                </button>
              </div>
            </div>
          </div>

          {/* Inflation Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">
                {inflationType === 'future' ? 'Adjusted Value (Future Cost)' : 'Adjusted Value (Purchasing Power)'}
              </span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {inflationResults.resultAmount.toLocaleString()}</span>
              </div>

              <div className="mt-5 border-t border-indigo-100 pt-4 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">
                    {inflationType === 'future' ? 'Required Additional Cost:' : 'Lost Purchasing Value:'}
                  </span>
                  <span className="font-bold text-slate-800">₹ {inflationResults.diff.toLocaleString()}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={inflationCopy} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'compound' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Compound Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Compound Savings</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="comp-p">Principal Deposit</label>
              <input
                id="comp-p"
                type="number"
                value={compPrincipal}
                onChange={(e) => setCompPrincipal(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="comp-add">Monthly Regular Addition</label>
              <input
                id="comp-add"
                type="number"
                value={compMonthlyAdd}
                onChange={(e) => setCompMonthlyAdd(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="comp-rate">Interest Rate (%)</label>
                <input
                  id="comp-rate"
                  type="number"
                  value={compRate}
                  onChange={(e) => setCompRate(Number(e.target.value))}
                  className="tv-input"
                  step="0.1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="comp-t">Tenure (Years)</label>
                <input
                  id="comp-t"
                  type="number"
                  value={compYears}
                  onChange={(e) => setCompYears(Number(e.target.value))}
                  className="tv-input"
                />
              </div>
            </div>

            <div>
              <label className="tv-label" htmlFor="comp-cyc">Compounding Interval Cycle</label>
              <select
                id="comp-cyc"
                value={compInterval}
                onChange={(e) => setCompInterval(Number(e.target.value))}
                className="tv-input"
              >
                <option value="12">Monthly</option>
                <option value="4">Quarterly</option>
                <option value="2">Half-Yearly</option>
                <option value="1">Yearly</option>
              </select>
            </div>
          </div>

          {/* Compound Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Future Compounded Value</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {compoundResults.wealth.toLocaleString()}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-slate-500 font-sans">Total Sum Invested</span>
                  <span className="text-sm font-bold text-slate-800">₹ {compoundResults.invested.toLocaleString()}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Interest Earned</span>
                  <span className="text-sm font-bold text-emerald-600">₹ {compoundResults.interest.toLocaleString()}</span>
                </div>
              </div>

              {/* Progress visual */}
              <div className="mt-5 space-y-2">
                <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                  <div style={{ width: `${compoundResults.investedPct}%` }} className="bg-indigo-600" />
                  <div style={{ width: `${compoundResults.interestPct}%` }} className="bg-emerald-500" />
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                  <span>Invested: {compoundResults.investedPct}%</span>
                  <span>Interest Gains: {compoundResults.interestPct}%</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={compoundCopy} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
