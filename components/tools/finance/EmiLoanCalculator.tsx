'use client';

import { parseRate, parseYears } from '@/lib/finance/limits';
import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import Link from 'next/link';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type TabType = 'emi' | 'eligibility';

const TAB_ROUTES: Record<TabType, string> = {
  emi: '/tools/emi-calculator',
  eligibility: '/tools/loan-eligibility-calculator',
};

export default function EmiLoanCalculator({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (!tool?.id) return 'eligibility';
    if (tool.id === 'loan-eligibility-calculator') return 'eligibility';
    return 'eligibility';
  });

  // EMI Calculator State
  const [loanAmount, setLoanAmount] = useState<number>(5000000); // 50 Lakhs
  const [interestRate, setInterestRate] = useState<number>(8.5); // 8.5%
  const [tenureYears, setTenureYears] = useState<number>(20); // 20 Years

  // Eligibility State
  const [monthlyIncome, setMonthlyIncome] = useState<number>(100000); // 1 Lakh
  const [existingEmi, setExistingEmi] = useState<number>(15000); // 15k existing EMIs
  const [eligRate, setEligRate] = useState<number>(8.5); // 8.5%
  const [eligTenure, setEligTenure] = useState<number>(20); // 20 Years
  const [foirLimit, setFoirLimit] = useState<number>(50); // 50% FOIR

  // Hook query parameters if custom intents are parsed
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qType = query.get('type');
    const qTool = query.get('tool');
    if (qType === 'car' || qTool === 'car-loan-emi-calculator') {
      setLoanAmount(1000000); // 10 Lakhs
      setInterestRate(9.5);
      setTenureYears(7);
      setActiveTab('emi');
    } else if (qType === 'personal' || qTool === 'personal-loan-emi-calculator') {
      setLoanAmount(500000); // 5 Lakhs
      setInterestRate(12.5);
      setTenureYears(5);
      setActiveTab('emi');
    } else if (qTool === 'loan-eligibility-calculator') {
      setActiveTab('eligibility');
    }
  });

  // Calculate EMI
  const emiResults = useMemo(() => {
    const P = loanAmount;
    const r = interestRate / 12 / 100;
    const n = tenureYears * 12;

    if (P <= 0 || r <= 0 || n <= 0) {
      return { emi: 0, totalPayment: 0, totalInterest: 0, principalPct: 50, interestPct: 50, schedule: [] };
    }

    const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const totalPayment = emi * n;
    const totalInterest = totalPayment - P;

    const principalPct = Math.round((P / totalPayment) * 100);
    const interestPct = 100 - principalPct;

    // Generate quick yearly schedule (to keep it light in render)
    const schedule: Array<{ year: number; balance: number; principalPaid: number; interestPaid: number }> = [];
    let balance = P;
    for (let y = 1; y <= tenureYears; y++) {
      let yearlyInterest = 0;
      let yearlyPrincipal = 0;
      for (let m = 1; m <= 12; m++) {
        const interest = balance * r;
        const principal = emi - interest;
        yearlyInterest += interest;
        yearlyPrincipal += principal;
        balance -= principal;
      }
      schedule.push({
        year: y,
        balance: Math.max(0, balance),
        principalPaid: yearlyPrincipal,
        interestPaid: yearlyInterest,
      });
    }

    return {
      emi: Math.round(emi),
      totalPayment: Math.round(totalPayment),
      totalInterest: Math.round(totalInterest),
      principalPct,
      interestPct,
      schedule,
    };
  }, [loanAmount, interestRate, tenureYears]);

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

  const emiCopyText = `EMI Calculation\nLoan Principal: ${loanAmount.toLocaleString('en-IN')}\nInterest Rate: ${interestRate}%\nTenure: ${tenureYears} Years\nMonthly EMI: ${emiResults.emi.toLocaleString('en-IN')}\nTotal Interest: ${emiResults.totalInterest.toLocaleString('en-IN')}\nTotal Payable: ${emiResults.totalPayment.toLocaleString('en-IN')}`;
  const eligCopyText = `Loan Eligibility\nMonthly Income: ${monthlyIncome.toLocaleString('en-IN')}\nExisting EMIs: ${existingEmi.toLocaleString('en-IN')}\nEstimated Interest Rate: ${eligRate}%\nTenure: ${eligTenure} Years\nMax Allowed Monthly EMI: ${eligibilityResults.maxEmi.toLocaleString('en-IN')}\nEligible Loan Limit: ${eligibilityResults.loanLimit.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      {/* Tab Controls */}
      <div className="flex rounded-xl bg-slate-100 p-1">
        <Link
          href={TAB_ROUTES['emi']}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'emi' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          📊 Loan EMI Calculator
        </Link>
        <Link
          href={TAB_ROUTES['eligibility']}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'eligibility' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🏦 Loan Eligibility Calculator
        </Link>
      </div>

      {activeTab === 'emi' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs Panel */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Loan Details</h3>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Loan Principal</span>
                <span className="text-indigo-600 font-bold">₹ {loanAmount.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Loan Principal"
                type="range"
                min="100000"
                max="20000000"
                step="50000"
                value={loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input aria-label="Loan amount"
                type="number"
                value={loanAmount === 0 ? '' : loanAmount}
                onChange={(e) => setLoanAmount(Number(e.target.value))}
                className="tv-input mt-2"
                placeholder="Enter Principal Amount"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Annual Interest Rate</span>
                <span className="text-indigo-600 font-bold">{interestRate} %</span>
              </div>
              <input aria-label="Annual Interest Rate"
                type="range"
                min="5"
                max="25"
                step="0.1"
                value={interestRate}
                onChange={(e) => setInterestRate(parseRate(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input aria-label="Interest rate"
                type="number"
                value={interestRate === 0 ? '' : interestRate}
                onChange={(e) => setInterestRate(parseRate(e.target.value))}
                className="tv-input mt-2"
                placeholder="Enter Rate (e.g. 8.5)"
                step="0.01"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Loan Tenure (Years)</span>
                <span className="text-indigo-600 font-bold">{tenureYears} Years</span>
              </div>
              <input aria-label="Loan Tenure (Years)"
                type="range"
                min="1"
                max="30"
                step="1"
                value={tenureYears}
                onChange={(e) => setTenureYears(parseYears(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input aria-label="Tenure in years"
                type="number"
                value={tenureYears === 0 ? '' : tenureYears}
                onChange={(e) => setTenureYears(parseYears(e.target.value))}
                className="tv-input mt-2"
                placeholder="Enter Tenure (Years)"
              />
            </div>
          </div>

          {/* Outputs Panel */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Monthly EMI Payment</span>
              <div className="mt-1">
                <span className="text-5xl font-black text-indigo-700">₹ {emiResults.emi.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-slate-500 font-sans">Total Interest Payable</span>
                  <span className="text-sm font-bold text-slate-800">₹ {emiResults.totalInterest.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Total Principal + Interest</span>
                  <span className="text-sm font-bold text-slate-800">₹ {emiResults.totalPayment.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Progress visual */}
              <div className="mt-5 space-y-2">
                <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                  <div style={{ width: `${emiResults.principalPct}%` }} className="bg-indigo-600" title="Principal" />
                  <div style={{ width: `${emiResults.interestPct}%` }} className="bg-emerald-500" title="Interest" />
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-indigo-600" />
                    Principal: {emiResults.principalPct}%
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Interest: {emiResults.interestPct}%
                  </span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={emiCopyText} />
              </div>
            </div>

            {/* Compact Schedule */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Amortization Schedule (Yearly)</h3>
              <div className="max-h-[220px] overflow-y-auto pr-1">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="pb-2">Year</th>
                      <th className="pb-2 text-right">Principal Paid</th>
                      <th className="pb-2 text-right">Interest Paid</th>
                      <th className="pb-2 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                    {emiResults.schedule.map((row) => (
                      <tr key={row.year} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2 font-semibold text-slate-700">Year {row.year}</td>
                        <td className="py-2 text-right text-indigo-600">₹ {Math.round(row.principalPaid).toLocaleString('en-IN')}</td>
                        <td className="py-2 text-right text-emerald-600">₹ {Math.round(row.interestPaid).toLocaleString('en-IN')}</td>
                        <td className="py-2 text-right">₹ {Math.round(row.balance).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Eligibility Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Income & Obligations</h3>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Monthly Net Income</span>
                <span className="text-indigo-600 font-bold">₹ {monthlyIncome.toLocaleString('en-IN')}</span>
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
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Existing Monthly EMIs</span>
                <span className="text-indigo-600 font-bold">₹ {existingEmi.toLocaleString('en-IN')}</span>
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
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>FOIR Ratio Limits (Max Salary % for EMIs)</span>
                <span className="text-indigo-600 font-bold">{foirLimit} %</span>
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
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Eligible Loan Principal Limit</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {eligibilityResults.loanLimit.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-6 border-t border-indigo-150 pt-5 space-y-4">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-500 font-sans">Max Allowed Monthly Loan EMI Payout:</span>
                  <span className="font-bold text-slate-800">
                    {eligibilityResults.maxEmi <= 0 ? '₹ 0 (Obligations exceed limit)' : `₹ ${eligibilityResults.maxEmi.toLocaleString('en-IN')}`}
                  </span>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-indigo-100/50 text-[11px] text-slate-500 leading-relaxed">
                  💡 <strong>How it is computed</strong>: Lenders usually restrict total monthly loan EMIs to {foirLimit}% of net income. Deducting your existing EMIs (₹ {existingEmi.toLocaleString('en-IN')}) leaves ₹ {Math.max(0, eligibilityResults.maxEmi).toLocaleString('en-IN')} available for the new loan.
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={eligCopyText} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
