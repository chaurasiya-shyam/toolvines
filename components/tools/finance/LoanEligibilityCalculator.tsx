'use client';

import { parseRate, parseYears } from '@/lib/finance/limits';
import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

export default function LoanEligibilityCalculator() {
  const [monthlyIncome, setMonthlyIncome] = useState<number>(100000); // 1 Lakh
  const [existingEmi, setExistingEmi] = useState<number>(15000); // 15k existing EMIs
  const [eligRate, setEligRate] = useState<number>(8.5); // 8.5%
  const [eligTenure, setEligTenure] = useState<number>(20); // 20 Years
  const [foirLimit, setFoirLimit] = useState<number>(50); // 50% FOIR

  // Calculate Eligibility
  const eligibilityResults = useMemo(() => {
    const income = monthlyIncome;
    const obligations = existingEmi;
    const r = eligRate / 12 / 100;
    const n = eligTenure * 12;

    // Maximum EMI the bank will approve (FOIR limit - existing EMI)
    const maxAllowedEmi = (income * (foirLimit / 100)) - obligations;

    if (maxAllowedEmi <= 0 || r <= 0 || n <= 0) {
      return { maxEmi: 0, loanLimit: 0 };
    }

    // PV of annuity formula: PV = PMT * [1 - (1+r)^-n] / r
    const loanLimit = maxAllowedEmi * ((1 - Math.pow(1 + r, -n)) / r);

    return {
      maxEmi: Math.round(maxAllowedEmi),
      loanLimit: Math.round(loanLimit),
    };
  }, [monthlyIncome, existingEmi, eligRate, eligTenure, foirLimit]);

  const eligCopyText = `Loan Eligibility\nMonthly Income: ${monthlyIncome.toLocaleString('en-IN')}\nExisting EMIs: ${existingEmi.toLocaleString('en-IN')}\nEstimated Interest Rate: ${eligRate}%\nTenure: ${eligTenure} Years\nMax Allowed Monthly EMI: ${eligibilityResults.maxEmi.toLocaleString('en-IN')}\nEligible Loan Limit: ${eligibilityResults.loanLimit.toLocaleString('en-IN')}`;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Eligibility Inputs */}
      <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your income and loans</h3>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Monthly Net Income</span>
            <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {monthlyIncome.toLocaleString('en-IN')}</span>
          </div>
          <input aria-label="Monthly Net Income"
            type="range"
            min="10000"
            max="500000"
            step="5000"
            value={monthlyIncome}
            onChange={(e) => setMonthlyIncome(Number(e.target.value))}
            className="w-full mt-2 accent-indigo-600"
          />
          <input aria-label="Monthly income"
            type="number"
            value={monthlyIncome === 0 ? '' : monthlyIncome}
            onChange={(e) => setMonthlyIncome(Number(e.target.value))}
            className="tv-input mt-2"
            placeholder="Enter Monthly Income"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Existing Monthly EMIs</span>
            <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {existingEmi.toLocaleString('en-IN')}</span>
          </div>
          <input aria-label="Existing Monthly EMIs"
            type="range"
            min="0"
            max="200000"
            step="2000"
            value={existingEmi}
            onChange={(e) => setExistingEmi(Number(e.target.value))}
            className="w-full mt-2 accent-indigo-600"
          />
          <input aria-label="Existing monthly EMIs"
            type="number"
            value={existingEmi === 0 ? '' : existingEmi}
            onChange={(e) => setExistingEmi(Number(e.target.value))}
            className="tv-input mt-2"
            placeholder="Enter Existing EMIs"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="tv-label" htmlFor="elig-rate">Expected Rate (%)</label>
            <input
              id="elig-rate"
              type="number" placeholder="0"
              value={eligRate === 0 ? '' : eligRate}
              onChange={(e) => setEligRate(parseRate(e.target.value))}
              className="tv-input"
              step="0.05"
            />
          </div>
          <div>
            <label className="tv-label" htmlFor="elig-tenure">Tenure (Years)</label>
            <input
              id="elig-tenure"
              type="number" placeholder="0"
              value={eligTenure === 0 ? '' : eligTenure}
              onChange={(e) => setEligTenure(parseYears(e.target.value))}
              className="tv-input"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Share of salary the bank allows for EMIs</span>
            <span className="text-indigo-600 font-bold dark:text-indigo-400">{foirLimit} %</span>
          </div>
          <select aria-label="FOIR Ratio Limits (Max Salary % for EMIs)"
            value={foirLimit}
            onChange={(e) => setFoirLimit(Number(e.target.value))}
            className="tv-input mt-2"
          >
            <option value="40">Conservative (40% FOIR)</option>
            <option value="50">Standard (50% FOIR)</option>
            <option value="60">Aggressive (60% FOIR)</option>
          </select>
        </div>
      </div>

      {/* Eligibility Outputs */}
      <div className="lg:col-span-6 space-y-6">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
          <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Loan you can get</span>
          <div className="mt-1">
            <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {eligibilityResults.loanLimit.toLocaleString('en-IN')}</span>
          </div>

          <div className="mt-6 border-t border-indigo-150 pt-5 space-y-4 dark:border-indigo-900">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-500 font-sans dark:text-slate-400">Largest EMI you can pay:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {eligibilityResults.maxEmi <= 0 ? '₹ 0 (Obligations exceed limit)' : `₹ ${eligibilityResults.maxEmi.toLocaleString('en-IN')}`}
              </span>
            </div>
            <div className="rounded-xl bg-white p-3.5 border border-indigo-100/50 text-[11px] text-slate-500 leading-relaxed dark:bg-slate-900 dark:border-indigo-900 dark:text-slate-400">
              <strong>How it is computed</strong>: Lenders usually restrict total monthly loan EMIs to {foirLimit}% of net income. Deducting your existing EMIs (₹ {existingEmi.toLocaleString('en-IN')}) leaves ₹ {Math.max(0, eligibilityResults.maxEmi).toLocaleString('en-IN')} available for the new loan.
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <CopyBtn value={eligCopyText} />
          </div>
        </div>
      </div>
    </div>
  );
}
