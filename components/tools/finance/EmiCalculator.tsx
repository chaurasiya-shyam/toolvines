'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

export default function EmiCalculator() {
  // EMI Calculator State
  const [loanAmount, setLoanAmount] = useState<number>(5000000); // 50 Lakhs
  const [interestRate, setInterestRate] = useState<number>(8.5); // 8.5%
  const [tenureYears, setTenureYears] = useState<number>(20); // 20 Years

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

  const emiCopy = `EMI Loan Repayment Projections\nLoan Amount: ₹ ${loanAmount.toLocaleString()}\nInterest Rate: ${interestRate}%\nTenure: ${tenureYears} Years\nMonthly EMI: ₹ ${emiResults.emi.toLocaleString()}\nTotal Interest: ₹ ${emiResults.totalInterest.toLocaleString()}\nTotal Payment: ₹ ${emiResults.totalPayment.toLocaleString()}`;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* EMI Calculator Inputs */}
      <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Loan Details</h3>

        <div>
          <label className="tv-label font-bold" htmlFor="emi-loan-amt">Loan Amount</label>
          <input
            id="emi-loan-amt"
            type="number"
            value={loanAmount}
            onChange={(e) => setLoanAmount(Number(e.target.value))}
            className="tv-input"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="tv-label" htmlFor="emi-rate">Rate of Interest (%)</label>
            <input
              id="emi-rate"
              type="number"
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="tv-input"
              step="0.05"
            />
          </div>
          <div>
            <label className="tv-label" htmlFor="emi-tenure">Tenure (Years)</label>
            <input
              id="emi-tenure"
              type="number"
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="tv-input"
            />
          </div>
        </div>
      </div>

      {/* EMI Outputs */}
      <div className="lg:col-span-6 space-y-6">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
          <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Equated Monthly Installment (EMI)</span>
          <div className="mt-1">
            <span className="text-4xl font-black text-indigo-700">₹ {emiResults.emi.toLocaleString()}</span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
            <div>
              <span className="block text-slate-500 font-sans">Total Interest Payable</span>
              <span className="text-sm font-bold text-slate-800">₹ {emiResults.totalInterest.toLocaleString()}</span>
            </div>
            <div>
              <span className="block text-slate-500 font-sans">Total Principal + Interest</span>
              <span className="text-sm font-bold text-emerald-600">₹ {emiResults.totalPayment.toLocaleString()}</span>
            </div>
          </div>

          {/* Progress visual */}
          <div className="mt-5 space-y-2">
            <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
              <div style={{ width: `${emiResults.principalPct}%` }} className="bg-indigo-600" />
              <div style={{ width: `${emiResults.interestPct}%` }} className="bg-emerald-500" />
            </div>
            <div className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Principal Amount: {emiResults.principalPct}%</span>
              <span>Interest Amount: {emiResults.interestPct}%</span>
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <CopyBtn value={emiCopy} />
          </div>
        </div>

        {/* Repayment Schedule */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Yearly Repayment Schedule</h3>
          <div className="max-h-[200px] overflow-y-auto pr-1">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="pb-2">Year</th>
                  <th className="pb-2 text-right">Principal Paid</th>
                  <th className="pb-2 text-right">Interest Paid</th>
                  <th className="pb-2 text-right">Remaining Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                {emiResults.schedule.map((row) => (
                  <tr key={row.year} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2 font-semibold text-slate-700">Year {row.year}</td>
                    <td className="py-2 text-right">₹ {Math.round(row.principalPaid).toLocaleString()}</td>
                    <td className="py-2 text-right text-emerald-600 font-bold">₹ {Math.round(row.interestPaid).toLocaleString()}</td>
                    <td className="py-2 text-right text-indigo-600 font-bold">₹ {Math.round(row.balance).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
