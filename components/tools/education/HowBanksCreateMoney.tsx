'use client';

import React, { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Landmark, Sliders, TrendingUp, DollarSign, ArrowRight } from 'lucide-react';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

export default function HowBanksCreateMoney() {
  const [initialDeposit, setInitialDeposit] = useState<number>(10000);
  const [reserveRatio, setReserveRatio] = useState<number>(10); // 10% reserve requirement

  // Compounding Lending Cycles Logic
  const results = useMemo(() => {
    const r = reserveRatio / 100;
    const multiplier = r > 0 ? (1 / r) : 0;
    const maxMoneySupply = initialDeposit * multiplier;

    const data = [];
    let currentDeposit = initialDeposit;
    let totalDeposits = 0;
    let totalLoans = 0;

    for (let cycle = 1; cycle <= 10; cycle++) {
      const reserves = currentDeposit * r;
      const loan = currentDeposit - reserves;
      
      totalDeposits += currentDeposit;
      totalLoans += loan;

      data.push({
        round: `Bank ${cycle}`,
        deposit: Math.round(currentDeposit),
        reserves: Math.round(reserves),
        loan: Math.round(loan),
        moneySupply: Math.round(totalDeposits),
      });

      // Next round deposit is previous round's loan
      currentDeposit = loan;
    }

    return {
      chartData: data,
      multiplier: multiplier.toFixed(1),
      maxMoneySupply: Math.round(maxMoneySupply),
      totalCreatedLoans: Math.round(totalLoans),
    };
  }, [initialDeposit, reserveRatio]);

  const steps: FlowStep[] = [
    {
      title: 'Initial Deposit (Base Money)',
      description: 'The process begins when physical cash is deposited into a commercial bank. For example, depositing ₹10,000 cash places legal base money into the bank\'s vault.',
      icon: <Landmark className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-sm">
          {/* Sliders in visual area */}
          <div className="w-full bg-slate-50 dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-4">
            <h4 className="text-xs font-bold text-slate-850 dark:text-slate-200 uppercase tracking-wider">Set Initial parameters</h4>
            
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                <label htmlFor="initial-dep">Initial Deposit</label>
                <span className="text-slate-800 dark:text-slate-200">₹{initialDeposit.toLocaleString()}</span>
              </div>
              <input
                id="initial-dep"
                type="range"
                min="1000"
                max="50000"
                step="1000"
                value={initialDeposit}
                onChange={(e) => setInitialDeposit(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Fractional Reserve Allocation',
      description: 'Banks are not required to keep all deposits in vaults. They hold a fraction (the Reserve Ratio) and classify the rest as Excess Reserves, which are legally eligible to be lent out.',
      icon: <Sliders className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-sm">
          <div className="w-full bg-slate-50 dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                <label htmlFor="res-ratio">Reserve Ratio</label>
                <span className="text-indigo-600 dark:text-indigo-400 font-bold">{reserveRatio}%</span>
              </div>
              <input
                id="res-ratio"
                type="range"
                min="5"
                max="50"
                step="1"
                value={reserveRatio}
                onChange={(e) => setReserveRatio(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800 font-medium">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Cash Reserves ({reserveRatio}%)</span>
                <span className="text-rose-600 dark:text-rose-450 font-bold">₹{Math.round(initialDeposit * reserveRatio / 100).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Excess Reserves (Lendable)</span>
                <span className="text-emerald-600 dark:text-emerald-450 font-bold">₹{Math.round(initialDeposit * (100 - reserveRatio) / 100).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Lending & Re-deposit Cycles',
      description: 'The bank lends out its Excess Reserves. The borrower spends the loan, and the seller deposits the funds into Bank 2. Bank 2 reserves a fraction and lends the rest. This creates a compounding lending chain.',
      icon: <TrendingUp className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center w-full max-w-md">
          {/* Timeline of rounds */}
          <div className="w-full space-y-2 text-xs font-mono bg-slate-950 p-4 border border-slate-800 rounded-xl">
            <div className="flex justify-between text-indigo-400 border-b border-slate-900 pb-1.5 text-[10px] font-bold">
              <span>Institution</span>
              <span>Deposit Received</span>
              <span>Reserved</span>
              <span>Lent Out</span>
            </div>
            {results.chartData.slice(0, 4).map((d, i) => (
              <div key={i} className="flex justify-between text-slate-300 py-0.5">
                <span>{d.round}</span>
                <span>₹{d.deposit.toLocaleString()}</span>
                <span className="text-rose-500">₹{d.reserves.toLocaleString()}</span>
                <span className="text-emerald-500">₹{d.loan.toLocaleString()}</span>
              </div>
            ))}
            <div className="text-center text-[10px] text-slate-500 pt-1.5 border-t border-slate-900 italic">
              Compounding cycles continue...
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Money Supply Expansion',
      description: 'As these deposit-loan-deposit rounds repeat, the broad money supply expands significantly. The final expanded deposits amount to a multiple of the initial physical cash base.',
      icon: <DollarSign className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-lg">
          <div className="grid grid-cols-2 gap-4 w-full text-xs font-bold font-sans">
            <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-200 dark:border-slate-850">
              <span className="text-[10px] text-slate-400 uppercase">Money Multiplier</span>
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 block">{results.multiplier}x</span>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-200 dark:border-slate-850">
              <span className="text-[10px] text-slate-400 uppercase">Expanded Money Supply</span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-450 block">₹{results.maxMoneySupply.toLocaleString()}</span>
            </div>
          </div>

          {/* Recharts chart showing compounding money supply */}
          <div className="h-[180px] w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={results.chartData} margin={{ top: 5, right: 5, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155/10" />
                <XAxis dataKey="round" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${v/1000}k`} />
                <Tooltip formatter={(value: number | string | (number | string)[]) => [`₹${Number(value).toLocaleString()}`]} labelFormatter={(l: string | number) => `${l} Status`} />
                <Area type="monotone" dataKey="moneySupply" name="Broad Money Supply" stroke="#6366f1" strokeWidth={2} fill="#6366f1" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          How Banks Create Money Explainer
        </h1>
        <p className="text-sm text-slate-650 dark:text-slate-405">
          Learn how commercial banks expand broad money supply through fractional reserve lending cycles.
        </p>
      </div>

      <FlowAnimator toolId="how-banks-create-money" steps={steps} />

      {/* Crawl index support */}
      <div className="sr-only">
        <h2>Banks Money Creation Summary</h2>
        <ol>
          {steps.map((s, idx) => (
            <li key={idx}>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
