'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { FileDown, HelpCircle, ChevronDown, BookOpen, Calculator, Coins, TrendingUp } from 'lucide-react';

export default function SipCalculator() {
  const [monthlyInvest, setMonthlyInvest] = useState<number>(10000); // 10k monthly
  const [returnRate, setReturnRate] = useState<number>(12); // 12% returns
  const [tenureYears, setTenureYears] = useState<number>(15); // 15 years

  // Sync URL search parameters to state on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qInvest = params.get('invest');
    const qRate = params.get('rate');
    const qTenure = params.get('tenure');

    setTimeout(() => {
      if (qInvest) setMonthlyInvest(Number(qInvest));
      if (qRate) setReturnRate(Number(qRate));
      if (qTenure) setTenureYears(Number(qTenure));
    }, 0);
  }, []);

  // Sync state to URL search parameters on change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('invest', monthlyInvest.toString());
    params.set('rate', returnRate.toString());
    params.set('tenure', tenureYears.toString());
    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [monthlyInvest, returnRate, tenureYears]);

  // Calculate SIP Returns
  const sipResults = useMemo(() => {
    const P = monthlyInvest;
    const r = returnRate / 12 / 100;
    const n = tenureYears * 12;

    if (P <= 0 || r < 0 || n <= 0) {
      return { invested: 0, gains: 0, wealth: 0, investedPct: 50, gainsPct: 50, schedule: [] };
    }

    let wealth = 0;
    if (r === 0) {
      wealth = P * n;
    } else {
      wealth = P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    }
    const invested = P * n;
    const gains = Math.max(0, wealth - invested);

    const investedPct = wealth > 0 ? Math.round((invested / wealth) * 100) : 100;
    const gainsPct = 100 - investedPct;

    // Yearly schedule
    const schedule: Array<{ year: number; invested: number; gains: number; balance: number }> = [];
    for (let y = 1; y <= tenureYears; y++) {
      const months = y * 12;
      let yrWealth = 0;
      if (r === 0) {
        yrWealth = P * months;
      } else {
        yrWealth = P * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
      }
      const yrInvested = P * months;
      schedule.push({
        year: y,
        invested: yrInvested,
        gains: Math.max(0, yrWealth - yrInvested),
        balance: yrWealth,
      });
    }

    return {
      wealth: Math.round(wealth),
      invested: Math.round(invested),
      gains: Math.round(gains),
      investedPct,
      gainsPct,
      schedule,
    };
  }, [monthlyInvest, returnRate, tenureYears]);

  const sipCopy = `SIP Investment Projections\nMonthly Investment: ₹ ${monthlyInvest.toLocaleString('en-IN')}\nExpected Return Rate: ${returnRate}%\nTenure: ${tenureYears} Years\nTotal Invested: ₹ ${sipResults.invested.toLocaleString('en-IN')}\nEst. Wealth: ₹ ${sipResults.wealth.toLocaleString('en-IN')}\nEst. Gains: ₹ ${sipResults.gains.toLocaleString('en-IN')}`;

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
    const headers = ['Year', 'Total Invested (INR)', 'Estimated Maturity Value (INR)', 'Estimated Capital Gains (INR)'];
    const rows = sipResults.schedule.map((row) => [
      `Year ${row.year}`,
      Math.round(row.invested).toString(),
      Math.round(row.balance).toString(),
      Math.round(row.gains).toString(),
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sip_growth_projection_${monthlyInvest}_${tenureYears}yrs.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* SIP Inputs */}
        <div className="lg:col-span-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Coins className="h-5 w-5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure SIP Plan</h3>
          </div>

          {/* Monthly Investment */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <span className="font-bold text-slate-700">Monthly Investment</span>
              <span className="text-indigo-600 font-bold">{formatIndianCurrencyWords(monthlyInvest)}</span>
            </div>
            <input
              type="range"
              min="500"
              max="250000"
              step="500"
              value={monthlyInvest}
              onChange={(e) => setMonthlyInvest(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
            />
            <input
              type="number"
              value={monthlyInvest}
              onChange={(e) => setMonthlyInvest(Number(e.target.value))}
              className="tv-input"
              min="0"
              placeholder="Enter Monthly Investment Amount"
            />
          </div>

          {/* Expected Return Rate */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <span className="font-bold text-slate-700">Expected Return Rate (p.a.)</span>
              <span className="text-indigo-600 font-bold">{returnRate} %</span>
            </div>
            <input
              type="range"
              min="1"
              max="35"
              step="0.5"
              value={returnRate}
              onChange={(e) => setReturnRate(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
            />
            <input
              type="number"
              value={returnRate}
              onChange={(e) => setReturnRate(Number(e.target.value))}
              className="tv-input"
              step="0.1"
              min="0"
              placeholder="Expected returns %"
            />
          </div>

          {/* Investment Duration */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <span className="font-bold text-slate-700">Investment Duration (Years)</span>
              <span className="text-indigo-600 font-bold">{tenureYears} Years</span>
            </div>
            <input
              type="range"
              min="1"
              max="40"
              step="1"
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
            />
            <input
              type="number"
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="tv-input"
              min="1"
              placeholder="Tenure Years"
            />
          </div>
        </div>

        {/* SIP Outputs */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
            <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Estimated Maturity Value</span>
            <div className="mt-1">
              <span className="text-4xl font-black text-indigo-700">₹ {sipResults.wealth.toLocaleString('en-IN')}</span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
              <div>
                <span className="block text-slate-500 font-sans">Total Invested Amount</span>
                <span className="text-sm font-bold text-slate-800">₹ {sipResults.invested.toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="block text-slate-500 font-sans">Estimated Capital Gain</span>
                <span className="text-sm font-bold text-emerald-600">₹ {sipResults.gains.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Progress visual */}
            <div className="mt-5 space-y-2">
              <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                <div style={{ width: `${sipResults.investedPct}%` }} className="bg-indigo-600" />
                <div style={{ width: `${sipResults.gainsPct}%` }} className="bg-emerald-500" />
              </div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                <span>Invested: {sipResults.investedPct}%</span>
                <span>Gains: {sipResults.gainsPct}%</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <CopyBtn value={sipCopy} />
            </div>
          </div>

          {/* SIP Schedule */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Yearly Growth Projections</h3>
              <button
                onClick={exportToCsv}
                disabled={sipResults.schedule.length === 0}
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
                    <th className="pb-2 text-right">Invested</th>
                    <th className="pb-2 text-right">Maturity Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                  {sipResults.schedule.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2 font-semibold text-slate-700">Year {row.year}</td>
                      <td className="py-2 text-right">₹ {row.invested.toLocaleString('en-IN')}</td>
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
              <span>How SIP Works: Formulas & Growth Examples</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2">
                <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                The SIP Compound Interest Formula
              </h4>
              <p className="mb-4">
                A Systematic Investment Plan (SIP) allows you to invest a fixed amount regularly. Since interest is compounded monthly on recurring installments, the maturity value is computed using the future value of an ordinary annuity formula:
              </p>
              <div className="bg-slate-50 rounded-xl p-4 flex justify-center items-center my-3 font-mono text-indigo-700 text-base md:text-lg border border-slate-100">
                M = P x [((1 + i)^n - 1) / i] x (1 + i)
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Where:
              </p>
              <ul className="list-disc pl-5 mt-1 text-xs space-y-1 text-slate-500">
                <li><strong>M</strong> = Future Maturity Value</li>
                <li><strong>P</strong> = Monthly SIP Contribution Amount</li>
                <li><strong>i</strong> = Monthly Interest Rate, which is: <code>(Expected Annual Return Rate / 12) / 100</code></li>
                <li><strong>n</strong> = Total Number of Installments (Months), which is: <code>Investment Duration in Years x 12</code></li>
              </ul>
            </div>

            <hr className="border-slate-100" />

            <div>
              <h4 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-2">
                <span className="flex items-center justify-center h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">1</span>
                Step-by-Step SIP Example
              </h4>
              <p className="mb-3">
                Let&apos;s say you invest <strong>₹10,000 monthly</strong> at an expected annual return of <strong>12%</strong> for a duration of <strong>1 year (12 months)</strong>:
              </p>
              
              <div className="bg-slate-50 rounded-xl p-4 space-y-2.5 font-mono text-xs border border-slate-100">
                <div>
                  <span className="text-slate-400"># Input Variables</span>
                  <br />P = 10,000
                  <br />Expected Return = 12% p.a.
                  <br />i = (12 / 12) / 100 = 0.01 per month
                  <br />n = 1 x 12 = 12 months
                </div>
                <div>
                  <span className="text-slate-400"># Compound Formula</span>
                  <br />M = 10,000 x [((1 + 0.01)^12 - 1) / 0.01] x (1 + 0.01)
                  <br />M = 10,000 x [((1.01)^12 - 1) / 0.01] x 1.01
                </div>
                <div>
                  <span className="text-slate-400"># Compounding Factor (1.01)^12</span>
                  <br />(1.01)^12 ≈ 1.126825
                </div>
                <div>
                  <span className="text-slate-400"># Final Maturity Calculation</span>
                  <br />M = 10,000 x [(1.126825 - 1) / 0.01] x 1.01
                  <br />M = 10,000 x [0.126825 / 0.01] x 1.01
                  <br />M = 10,000 x 12.6825 x 1.01
                  <br />M ≈ ₹1,28,093
                </div>
              </div>
              
              <p className="mt-3">
                After 12 months, your total out-of-pocket investment is <strong>₹1,20,000</strong>. The final maturity value is approximately <strong>₹1,28,093</strong>, netting you an estimated capital gain of <strong>₹8,093</strong>.
              </p>
            </div>

            <hr className="border-slate-100" />

            <div className="space-y-4">
              <h4 className="font-bold text-slate-800 text-sm">Frequently Asked Questions (FAQ)</h4>
              
              <div className="space-y-3">
                <div>
                  <h5 className="font-semibold text-slate-700 text-xs">Are SIP returns guaranteed?</h5>
                  <p className="text-xs text-slate-500 mt-1">
                    No, SIP returns are linked to the performance of the underlying mutual fund or financial asset. The returns percentage you select in this calculator is an estimated projection based on historical averages (e.g., equity mutual funds typically average 12-15% p.a. over long terms, but can fluctuate year-over-year).
                  </p>
                </div>
                <div>
                  <h5 className="font-semibold text-slate-700 text-xs">What is rupee cost averaging?</h5>
                  <p className="text-xs text-slate-500 mt-1">
                    Rupee cost averaging is a key benefit of SIPs. Since you invest a fixed amount regularly, you automatically buy more units of a mutual fund when prices are low and fewer units when prices are high. Over time, this smooths out the purchase price and reduces market-timing risks.
                  </p>
                </div>
                <div>
                  <h5 className="font-semibold text-slate-700 text-xs">Can I increase or decrease my SIP amount?</h5>
                  <p className="text-xs text-slate-500 mt-1">
                    Yes, most investment platforms allow you to pause, stop, or step-up (increase) your monthly SIP contributions according to your financial situation. A step-up SIP (e.g., increasing contributions by 10% every year) drastically boosts your final retirement corpus.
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
