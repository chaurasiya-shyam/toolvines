'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { FileDown, HelpCircle, ChevronDown, BookOpen, Calculator, Coins, TrendingUp } from 'lucide-react';

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function SipCalculator({ tool }: ToolRendererProps) {
  const [monthlyInvest, setMonthlyInvest] = useState<number>(10000); // 10k monthly
  const [returnRate, setReturnRate] = useState<number>(12); // 12% returns
  const [tenureYears, setTenureYears] = useState<number>(15); // 15 years
  const [investType, setInvestType] = useState<'sip' | 'lumpsum'>('sip');

  // Sync URL search parameters to state on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qInvest = params.get('invest');
    const qRate = params.get('rate');
    const qTenure = params.get('tenure');
    const qType = params.get('type');

    setTimeout(() => {
      if (qInvest) setMonthlyInvest(Number(qInvest));
      if (qRate) setReturnRate(Number(qRate));
      if (qTenure) setTenureYears(Number(qTenure));
      if (qType === 'sip' || qType === 'lumpsum') setInvestType(qType);
    }, 0);
  }, []);

  // Sync state to URL search parameters on change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('invest', monthlyInvest.toString());
    params.set('rate', returnRate.toString());
    params.set('tenure', tenureYears.toString());
    params.set('type', investType);
    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [monthlyInvest, returnRate, tenureYears, investType]);

  // Dynamic input configuration based on investment type
  const inputConfig = useMemo(() => {
    if (investType === 'sip') {
      return {
        label: 'Monthly Investment',
        min: 500,
        max: 250000,
        step: 500,
        placeholder: 'Enter Monthly Investment Amount',
      };
    } else {
      return {
        label: 'Total Lumpsum Investment',
        min: 1000,
        max: 5000000,
        step: 1000,
        placeholder: 'Enter One-time Lumpsum Amount',
      };
    }
  }, [investType]);

  // Calculate SIP or Lumpsum Returns
  const sipResults = useMemo(() => {
    const P = monthlyInvest;
    const r = returnRate / 100;
    const n = tenureYears;

    if (P <= 0 || r < 0 || n <= 0) {
      return { invested: 0, gains: 0, wealth: 0, investedPct: 50, gainsPct: 50, schedule: [] };
    }

    let wealth = 0;
    let invested = 0;
    const schedule: Array<{ year: number; invested: number; gains: number; balance: number }> = [];

    if (investType === 'sip') {
      const monthlyRate = returnRate / 12 / 100;
      const totalMonths = tenureYears * 12;
      
      if (monthlyRate === 0) {
        wealth = P * totalMonths;
      } else {
        wealth = P * ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate) * (1 + monthlyRate);
      }
      invested = P * totalMonths;
      
      for (let y = 1; y <= tenureYears; y++) {
        const months = y * 12;
        let yrWealth = 0;
        if (monthlyRate === 0) {
          yrWealth = P * months;
        } else {
          yrWealth = P * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
        }
        const yrInvested = P * months;
        schedule.push({
          year: y,
          invested: yrInvested,
          gains: Math.max(0, yrWealth - yrInvested),
          balance: yrWealth,
        });
      }
    } else {
      // Lumpsum Formula: M = P * (1 + r)^n
      wealth = P * Math.pow(1 + r, n);
      invested = P;
      
      for (let y = 1; y <= tenureYears; y++) {
        const yrWealth = P * Math.pow(1 + r, y);
        schedule.push({
          year: y,
          invested: P,
          gains: Math.max(0, yrWealth - P),
          balance: yrWealth,
        });
      }
    }

    const gains = Math.max(0, wealth - invested);
    const investedPct = wealth > 0 ? Math.round((invested / wealth) * 100) : 100;
    const gainsPct = 100 - investedPct;

    return {
      wealth: Math.round(wealth),
      invested: Math.round(invested),
      gains: Math.round(gains),
      investedPct,
      gainsPct,
      schedule,
    };
  }, [monthlyInvest, returnRate, tenureYears, investType]);

  const sipCopy = investType === 'sip'
    ? `SIP Investment Projections\nMonthly Investment: ₹ ${monthlyInvest.toLocaleString('en-IN')}\nExpected Return Rate: ${returnRate}%\nTenure: ${tenureYears} Years\nTotal Invested: ₹ ${sipResults.invested.toLocaleString('en-IN')}\nEst. Wealth: ₹ ${sipResults.wealth.toLocaleString('en-IN')}\nEst. Gains: ₹ ${sipResults.gains.toLocaleString('en-IN')}`
    : `Lumpsum Investment Projections\nOne-time Investment: ₹ ${monthlyInvest.toLocaleString('en-IN')}\nExpected Return Rate: ${returnRate}%\nTenure: ${tenureYears} Years\nTotal Invested: ₹ ${sipResults.invested.toLocaleString('en-IN')}\nEst. Wealth: ₹ ${sipResults.wealth.toLocaleString('en-IN')}\nEst. Gains: ₹ ${sipResults.gains.toLocaleString('en-IN')}`;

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
    link.setAttribute('download', `${investType}_growth_projection_${monthlyInvest}_${tenureYears}yrs.csv`);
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
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Investment</h3>
            </div>
          </div>

          {/* Investment Type Selector */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setInvestType('sip');
                // Adjust default amount for SIP if it exceeds SIP max
                if (monthlyInvest > 250000) setMonthlyInvest(25000);
              }}
              className={`py-2 px-3 text-center text-xs font-bold rounded-xl transition cursor-pointer select-none ${
                investType === 'sip' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-650 hover:text-slate-900'
              }`}
            >
              Monthly SIP
            </button>
            <button
              type="button"
              onClick={() => {
                setInvestType('lumpsum');
                // Adjust default amount for lumpsum if it's too small
                if (monthlyInvest < 1000) setMonthlyInvest(100000);
              }}
              className={`py-2 px-3 text-center text-xs font-bold rounded-xl transition cursor-pointer select-none ${
                investType === 'lumpsum' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-650 hover:text-slate-900'
              }`}
            >
              Lumpsum One-Time
            </button>
          </div>

          {/* Investment Amount */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <span className="font-bold text-slate-700">{inputConfig.label}</span>
              <span className="text-indigo-600 font-bold">{formatIndianCurrencyWords(monthlyInvest)}</span>
            </div>
            <input
              type="range"
              min={inputConfig.min}
              max={inputConfig.max}
              step={inputConfig.step}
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
              placeholder={inputConfig.placeholder}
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
              <span>How {investType === 'sip' ? 'SIP' : 'Lumpsum'} Works: Formulas & Growth Examples</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed">
            {investType === 'sip' ? (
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
            ) : (
              <div>
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2">
                  <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                  The Lumpsum Compound Interest Formula
                </h4>
                <p className="mb-4">
                  A Lumpsum investment represents a one-time principal commitment compounded annually over the selected tenure. The maturity value is computed using the standard compound interest formula:
                </p>
                <div className="bg-slate-50 rounded-xl p-4 flex justify-center items-center my-3 font-mono text-indigo-700 text-base md:text-lg border border-slate-100">
                  M = P x (1 + r)^n
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Where:
                </p>
                <ul className="list-disc pl-5 mt-1 text-xs space-y-1 text-slate-500">
                  <li><strong>M</strong> = Estimated Future Maturity Value</li>
                  <li><strong>P</strong> = One-time Principal Lumpsum Investment</li>
                  <li><strong>r</strong> = Expected Annual Interest/Return Rate (percentage / 100)</li>
                  <li><strong>n</strong> = Investment Tenure Duration in Years</li>
                </ul>
              </div>
            )}

            <hr className="border-slate-100" />

            {investType === 'sip' ? (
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
            ) : (
              <div>
                <h4 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-2">
                  <span className="flex items-center justify-center h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">1</span>
                  Step-by-Step Lumpsum Example
                </h4>
                <p className="mb-3">
                  Let&apos;s say you invest a one-time lumpsum of <strong>₹1,00,000</strong> at an expected annual return rate of <strong>12%</strong> for a duration of <strong>5 years</strong>:
                </p>
                
                <div className="bg-slate-50 rounded-xl p-4 space-y-2.5 font-mono text-xs border border-slate-100">
                  <div>
                    <span className="text-slate-400"># Input Variables</span>
                    <br />P = 1,00,000
                    <br />Expected Return = 12% p.a.
                    <br />r = 12 / 100 = 0.12
                    <br />n = 5 years
                  </div>
                  <div>
                    <span className="text-slate-400"># Compound Formula</span>
                    <br />M = 1,00,000 x (1 + 0.12)^5
                    <br />M = 1,00,000 x (1.12)^5
                  </div>
                  <div>
                    <span className="text-slate-400"># Compounding Factor (1.12)^5</span>
                    <br />(1.12)^5 ≈ 1.762341
                  </div>
                  <div>
                    <span className="text-slate-400"># Final Maturity Calculation</span>
                    <br />M = 1,00,000 x 1.762341
                    <br />M ≈ ₹1,76,234
                  </div>
                </div>
                
                <p className="mt-3">
                  Your one-time investment of <strong>₹1,00,000</strong> grows to approximately <strong>₹1,76,234</strong> after 5 years, yielding an estimated capital gain of <strong>₹76,234</strong>.
                </p>
              </div>
            )}

            <hr className="border-slate-100" />

            <div className="space-y-4">
              <h4 className="font-bold text-slate-800 text-sm">Frequently Asked Questions (FAQ)</h4>
              
              <div className="space-y-3">
                {investType === 'sip' ? (
                  <>
                    <div>
                      <h5 className="font-semibold text-slate-700 text-xs">Are SIP returns guaranteed?</h5>
                      <p className="text-xs text-slate-500 mt-1">
                        No, SIP returns are linked to financial asset market performance. The returns percentage you select is a projection based on historical averages.
                      </p>
                    </div>
                    <div>
                      <h5 className="font-semibold text-slate-700 text-xs">What is rupee cost averaging?</h5>
                      <p className="text-xs text-slate-500 mt-1">
                        Rupee cost averaging means you buy more fund units when prices are low and fewer units when prices are high, smoothing out the average purchase cost over time.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <h5 className="font-semibold text-slate-700 text-xs">Is a lumpsum investment better than an SIP?</h5>
                      <p className="text-xs text-slate-500 mt-1">
                        A lumpsum investment benefits more from compounding when markets grow steadily over long horizons. However, SIPs are lower-risk because they don&apos;t require timing the market.
                      </p>
                    </div>
                    <div>
                      <h5 className="font-semibold text-slate-700 text-xs">How does compounding frequency impact a lumpsum?</h5>
                      <p className="text-xs text-slate-500 mt-1">
                        Compounding frequency dictates how often interest is calculated and added to the principal. Annual compounding is standard for equity mutual funds, while banks compound fixed deposits (FD) quarterly.
                      </p>
                    </div>
                  </>
                )}
                <div>
                  <h5 className="font-semibold text-slate-700 text-xs">Can I increase or decrease my investment amount?</h5>
                  <p className="text-xs text-slate-500 mt-1">
                    Yes, you can adjust future contribution sizes or add lumpsum top-ups to your mutual fund holdings at any time according to your investment plan.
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
