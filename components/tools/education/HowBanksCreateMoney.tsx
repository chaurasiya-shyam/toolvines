'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Landmark, Sliders, TrendingUp, DollarSign, AlertTriangle, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

// Dark-themed custom Recharts tooltip
const DarkTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 shadow-xl text-xs font-mono">
      <p className="text-indigo-400 font-bold mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="text-slate-300">
          <span className="text-slate-500">{p.name}: </span>
          <span className="font-bold">₹{Number(p.value).toLocaleString('en-IN')}</span>
        </p>
      ))}
    </div>
  );
};

export default function HowBanksCreateMoney() {
  const [initialDeposit, setInitialDeposit] = useState<number>(10000);
  const [reserveRatio, setReserveRatio] = useState<number>(10);
  const [bankRunActive, setBankRunActive] = useState<boolean>(false);
  const [reservesDepleted, setReservesDepleted] = useState<number>(100);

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

      currentDeposit = loan;
    }

    return {
      chartData: data,
      multiplier: multiplier.toFixed(1),
      maxMoneySupply: Math.round(maxMoneySupply),
      totalCreatedLoans: Math.round(totalLoans),
    };
  }, [initialDeposit, reserveRatio]);

  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  // Bank Run animation — rapidly depletes reserves to 0
  const triggerBankRun = useCallback(() => {
    setBankRunActive(true);
    setReservesDepleted(100);
    let frame = 100;
    
    if (timerRef.current) clearTimeout(timerRef.current);
    
    const decrement = () => {
      frame -= 3;
      setReservesDepleted(Math.max(0, frame));
      if (frame > 0) {
        timerRef.current = setTimeout(decrement, 60);
      }
    };
    timerRef.current = setTimeout(decrement, 60);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);


  const resetBankRun = () => {
    setBankRunActive(false);
    setReservesDepleted(100);
  };

  const reservesAmount = Math.round(initialDeposit * reserveRatio / 100);
  const lendableAmount = Math.round(initialDeposit * (100 - reserveRatio) / 100);
  const reservesActual = Math.round(reservesAmount * (reservesDepleted / 100));

  const steps: FlowStep[] = [
    {
      title: 'Initial Deposit (Base Money)',
      description: 'The process begins when physical cash is deposited into a commercial bank. For example, depositing ₹10,000 cash places legal base money into the bank\'s vault.',
      icon: <Landmark className="h-5 w-5" />,
      visual: (
        <div className="flex flex-col items-center justify-center space-y-4 w-full max-w-sm">
          {/* Sliders in visual area */}
          <div className="w-full bg-slate-50 dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-850 space-y-4">
            <h4 className="text-xs font-bold text-slate-850 dark:text-slate-200 uppercase tracking-wider">Set Initial Parameters</h4>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                <label htmlFor="initial-dep">Initial Deposit</label>
                <span className="text-slate-800 dark:text-slate-200">₹{initialDeposit.toLocaleString('en-IN')}</span>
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

            {/* Vault split bar */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Vault Allocation</span>
              <div className="h-4 w-full rounded-full overflow-hidden flex border border-slate-200 dark:border-slate-800">
                <motion.div
                  animate={{ width: `${reserveRatio}%` }}
                  transition={{ duration: 0.4 }}
                  className="h-full bg-rose-500/80 flex items-center justify-center"
                >
                  <span className="text-[8px] font-black text-white whitespace-nowrap px-1">Reserves</span>
                </motion.div>
                <motion.div
                  animate={{ width: `${100 - reserveRatio}%` }}
                  transition={{ duration: 0.4 }}
                  className="h-full bg-emerald-700 flex items-center justify-center"
                >
                  <span className="text-[8px] font-black text-white whitespace-nowrap px-1">Lent Out</span>
                </motion.div>
              </div>
              <div className="flex justify-between text-[9px] font-mono text-slate-400">
                <span className="text-rose-500">₹{reservesAmount.toLocaleString('en-IN')} held</span>
                <span className="text-emerald-500">₹{lendableAmount.toLocaleString('en-IN')} lendable</span>
              </div>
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

            {/* Animated vault split bar */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Deposit Allocation</span>
              <div className="h-5 w-full rounded-full overflow-hidden flex border border-slate-200 dark:border-slate-800">
                <motion.div
                  animate={{ width: `${reserveRatio}%` }}
                  transition={{ duration: 0.4 }}
                  className="h-full bg-rose-500 flex items-center justify-center"
                >
                  <span className="text-[8px] font-black text-white px-1 whitespace-nowrap">{reserveRatio}% Kept</span>
                </motion.div>
                <motion.div
                  animate={{ width: `${100 - reserveRatio}%` }}
                  transition={{ duration: 0.4 }}
                  className="h-full bg-emerald-500 flex items-center justify-center"
                >
                  <span className="text-[8px] font-black text-white px-1 whitespace-nowrap">{100 - reserveRatio}% Lent</span>
                </motion.div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800 font-medium">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Cash Reserves ({reserveRatio}%)</span>
                <span className="text-rose-600 dark:text-rose-450 font-bold">₹{reservesAmount.toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase">Excess Reserves (Lendable)</span>
                <span className="text-emerald-600 dark:text-emerald-450 font-bold">₹{lendableAmount.toLocaleString('en-IN')}</span>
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
                <span>₹{d.deposit.toLocaleString('en-IN')}</span>
                <span className="text-rose-500">₹{d.reserves.toLocaleString('en-IN')}</span>
                <span className="text-emerald-500">₹{d.loan.toLocaleString('en-IN')}</span>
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
      title: 'Money Supply Expansion & Bank Run Risk',
      description: 'As deposit-loan-deposit rounds repeat, the broad money supply expands significantly. However, if depositors simultaneously demand withdrawals (a bank run), the bank may not have enough reserves to cover all withdrawals.',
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
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-450 block">₹{results.maxMoneySupply.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Bank Run Simulator */}
          <div className="w-full bg-slate-950/40 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Reserve Tank</span>
              <span className="text-xs font-mono text-slate-300">₹{reservesActual.toLocaleString('en-IN')} / ₹{reservesAmount.toLocaleString('en-IN')}</span>
            </div>

            {/* Animated reserve gauge */}
            <div className="h-4 w-full rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <motion.div
                animate={{ width: `${reservesDepleted}%` }}
                transition={{ duration: 0.1 }}
                className={`h-full ${reservesDepleted < 20 ? 'bg-rose-500' : reservesDepleted < 50 ? 'bg-amber-500' : 'bg-emerald-500'}`}
              />
            </div>

            <AnimatePresence>
              {reservesDepleted === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 bg-rose-950/20 border border-rose-500/20 rounded-xl p-2.5 text-[10px] text-rose-400 font-mono"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Bank insolvent! Central bank (RBI) emergency injection required. All withdrawals halted.</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-2">
              {!bankRunActive || reservesDepleted === 0 ? (
                <button
                  onClick={() => { resetBankRun(); setTimeout(triggerBankRun, 50); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold transition-all active:scale-95"
                >
                  <AlertTriangle className="h-3 w-3" />
                  <span>Trigger Bank Run!</span>
                </button>
              ) : null}
              {bankRunActive && (
                <button
                  onClick={resetBankRun}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-400 text-[10px] font-bold hover:bg-slate-800 transition-all"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restore Reserves</span>
                </button>
              )}
            </div>
          </div>

          {/* Chart with dark themed tooltip */}
          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={results.chartData} margin={{ top: 5, right: 5, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="round" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${v/1000}k`} />
                <Tooltip content={<DarkTooltip />} />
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
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          How Banks Create Money Explainer
        </h2>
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
