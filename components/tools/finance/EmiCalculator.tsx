'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { FileDown, HelpCircle, ChevronDown, BookOpen, Calculator, Landmark } from 'lucide-react';

export default function EmiCalculator() {
  // EMI Calculator State
  const [loanAmount, setLoanAmount] = useState<number>(5000000); // Default: 50 Lakhs
  const [interestRate, setInterestRate] = useState<number>(8.5); // Default: 8.5%
  const [tenureYears, setTenureYears] = useState<number>(20); // Default: 20 Years

  // Sync URL search parameters to state on mount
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

  // Sync state to URL search parameters on change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('amount', loanAmount.toString());
    params.set('rate', interestRate.toString());
    params.set('tenure', tenureYears.toString());
    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [loanAmount, interestRate, tenureYears]);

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

    // Generate yearly schedule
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

  const emiCopy = `EMI Loan Repayment Projections\nLoan Amount: ₹ ${loanAmount.toLocaleString('en-IN')}\nInterest Rate: ${interestRate}%\nTenure: ${tenureYears} Years\nMonthly EMI: ₹ ${emiResults.emi.toLocaleString('en-IN')}\nTotal Interest: ₹ ${emiResults.totalInterest.toLocaleString('en-IN')}\nTotal Payment: ₹ ${emiResults.totalPayment.toLocaleString('en-IN')}`;

  const formatIndianCurrencyWords = (num: number) => {
    if (num >= 10000000) {
      return `₹ ${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Crore`;
    }
    if (num >= 100000) {
      return `₹ ${(num / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
    }
    return `₹ ${num.toLocaleString('en-IN')}`;
  };

  const exportToCsv = () => {
    const headers = ['Year', 'Principal Paid (INR)', 'Interest Paid (INR)', 'Remaining Balance (INR)'];
    const rows = emiResults.schedule.map((row) => [
      `Year ${row.year}`,
      Math.round(row.principalPaid).toString(),
      Math.round(row.interestPaid).toString(),
      Math.round(row.balance).toString(),
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `emi_amortization_schedule_${loanAmount}_${tenureYears}yrs.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* EMI Calculator Inputs */}
        <div className="lg:col-span-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Landmark className="h-5 w-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Loan Details</h3>
          </div>

          {/* Loan Amount */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <label htmlFor="emi-loan-amt" className="tv-label font-bold">Loan Amount</label>
              <span className="text-indigo-600 font-bold">{formatIndianCurrencyWords(loanAmount)}</span>
            </div>
            <input
              id="emi-loan-slider"
              type="range"
              min="100000"
              max="100000000"
              step="50000"
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
            />
            <input
              id="emi-loan-amt"
              type="number"
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              className="tv-input"
              min="0"
              placeholder="Enter Loan Amount"
            />
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {/* Interest Rate */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <label htmlFor="emi-rate" className="tv-label font-bold">Rate of Interest (%)</label>
                <span className="text-indigo-600 font-bold">{interestRate}%</span>
              </div>
              <input
                id="emi-rate-slider"
                type="range"
                min="1"
                max="25"
                step="0.05"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
              />
              <input
                id="emi-rate"
                type="number"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="tv-input"
                step="0.05"
                min="0"
                placeholder="Rate of Interest"
              />
            </div>

            {/* Tenure */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <label htmlFor="emi-tenure" className="tv-label font-bold">Tenure (Years)</label>
                <span className="text-indigo-600 font-bold">{tenureYears} Years</span>
              </div>
              <input
                id="emi-tenure-slider"
                type="range"
                min="1"
                max="40"
                step="1"
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value))}
                className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
              />
              <input
                id="emi-tenure"
                type="number"
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value))}
                className="tv-input"
                min="1"
                placeholder="Tenure Years"
              />
            </div>
          </div>
        </div>

        {/* EMI Outputs */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
            <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Equated Monthly Installment (EMI)</span>
            <div className="mt-1">
              <span className="text-4xl font-black text-indigo-700">₹ {emiResults.emi.toLocaleString('en-IN')}</span>
              <span className="text-xs text-slate-500 font-medium ml-1">/ month</span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
              <div>
                <span className="block text-slate-500 font-sans">Total Interest Payable</span>
                <span className="text-sm font-bold text-slate-800">₹ {emiResults.totalInterest.toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="block text-slate-500 font-sans">Total Principal + Interest</span>
                <span className="text-sm font-bold text-emerald-600">₹ {emiResults.totalPayment.toLocaleString('en-IN')}</span>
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
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Yearly Repayment Schedule</h3>
              <button
                onClick={exportToCsv}
                disabled={emiResults.schedule.length === 0}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-all"
              >
                <FileDown className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
            <div className="max-h-[220px] overflow-y-auto pr-1">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider sticky top-0 bg-white z-10">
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
                      <td className="py-2 text-right">₹ {Math.round(row.principalPaid).toLocaleString('en-IN')}</td>
                      <td className="py-2 text-right text-emerald-600 font-bold">₹ {Math.round(row.interestPaid).toLocaleString('en-IN')}</td>
                      <td className="py-2 text-right text-indigo-600 font-bold">₹ {Math.round(row.balance).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Educational Collapsible Section */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all duration-350">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600" />
              <span>How is EMI Calculated? Formula & Worked Example</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2">
                <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                The Mathematical Formula
              </h4>
              <p className="mb-4">
                The standard mathematical formula used to compute the Equated Monthly Installment (EMI) for a reducing-balance loan is:
              </p>
              <div className="bg-slate-50 rounded-xl p-4 flex justify-center items-center my-3 font-mono text-indigo-700 text-base md:text-lg border border-slate-100">
                EMI = [P x r x (1 + r)^n] / [(1 + r)^n - 1]
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Where:
              </p>
              <ul className="list-disc pl-5 mt-1 text-xs space-y-1 text-slate-500">
                <li><strong>P</strong> = Principal Loan Amount (the initial sum borrowed)</li>
                <li><strong>r</strong> = Monthly Interest Rate, which is calculated as: <code>(Annual Interest Rate / 12) / 100</code></li>
                <li><strong>n</strong> = Loan Tenure in Months, which is calculated as: <code>Tenure in Years x 12</code></li>
              </ul>
            </div>

            <hr className="border-slate-100" />

            <div>
              <h4 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-2">
                <span className="flex items-center justify-center h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">1</span>
                Step-by-Step Worked Example
              </h4>
              <p className="mb-3">
                Let&apos;s calculate the EMI for a loan amount of <strong>₹10 Lakhs (1,000,000)</strong> at an interest rate of <strong>12% per annum</strong> for a tenure of <strong>2 years (24 months)</strong>:
              </p>
              
              <div className="bg-slate-50 rounded-xl p-4 space-y-2.5 font-mono text-xs border border-slate-100">
                <div>
                  <span className="text-slate-400"># Input Variables</span>
                  <br />P = 1,000,000
                  <br />Annual Rate = 12%
                  <br />r = (12 / 12) / 100 = 0.01 per month
                  <br />n = 2 x 12 = 24 months
                </div>
                <div>
                  <span className="text-slate-400"># EMI Calculation Formula</span>
                  <br />EMI = [1,000,000 x 0.01 x (1 + 0.01)^24] / [(1 + 0.01)^24 - 1]
                  <br />EMI = [10,000 x (1.01)^24] / [(1.01)^24 - 1]
                </div>
                <div>
                  <span className="text-slate-400"># Compounding Factor (1.01)^24</span>
                  <br />(1.01)^24 ≈ 1.26973
                </div>
                <div>
                  <span className="text-slate-400"># Final Computation</span>
                  <br />EMI = [10,000 x 1.26973] / [1.26973 - 1]
                  <br />EMI = 12,697.3 / 0.26973
                  <br />EMI ≈ 47,073.47 per month
                </div>
              </div>
              
              <p className="mt-3">
                Based on this formula, the monthly payment will be approximately <strong>₹47,073</strong>. Over 24 months, the borrower pays a total of <strong>₹11,29,763</strong>, consisting of ₹10,000,000 principal and <strong>₹1,29,763</strong> total interest.
              </p>
            </div>

            <hr className="border-slate-100" />

            <div className="space-y-4">
              <h4 className="font-bold text-slate-800 text-sm">Frequently Asked Questions (FAQ)</h4>
              
              <div className="space-y-3">
                <div>
                  <h5 className="font-semibold text-slate-700 text-xs">What is the difference between Flat Rate and Reducing Balance EMI?</h5>
                  <p className="text-xs text-slate-500 mt-1">
                    In a flat-rate loan, interest is calculated on the initial principal throughout the tenure, regardless of how much principal has been repaid. In a reducing balance loan (which is what this calculator uses and is standard for home/car loans), interest is calculated only on the remaining unpaid loan balance, making it significantly cheaper for the borrower.
                  </p>
                </div>
                <div>
                  <h5 className="font-semibold text-slate-700 text-xs">How does loan tenure affect my monthly EMI and total interest?</h5>
                  <p className="text-xs text-slate-500 mt-1">
                    Choosing a longer tenure reduces your monthly EMI amount, making the loan more affordable on a month-to-month basis. However, a longer tenure drastically increases the total interest you pay over the life of the loan. A shorter tenure increases the monthly payment but saves money in total interest costs.
                  </p>
                </div>
                <div>
                  <h5 className="font-semibold text-slate-700 text-xs">Can I pay off my loan early (prepayment)?</h5>
                  <p className="text-xs text-slate-500 mt-1">
                    Yes, most banks allow you to make prepayments, which directly reduce your outstanding principal amount. Doing this recalculates your interest based on the smaller outstanding principal, either lowering your future EMIs or shortening your remaining loan tenure.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
