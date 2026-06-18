'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

export default function SipCalculator() {
  const [monthlyInvest, setMonthlyInvest] = useState<number>(10000); // 10k monthly
  const [returnRate, setReturnRate] = useState<number>(12); // 12% returns
  const [tenureYears, setTenureYears] = useState<number>(15); // 15 years

  // Calculate SIP Returns
  const sipResults = useMemo(() => {
    const P = monthlyInvest;
    const r = returnRate / 12 / 100;
    const n = tenureYears * 12;

    if (P <= 0 || r < 0 || n <= 0) {
      return { invested: 0, gains: 0, wealth: 0, investedPct: 50, gainsPct: 50, schedule: [] };
    }

    const wealth = P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    const invested = P * n;
    const gains = Math.max(0, wealth - invested);

    const investedPct = Math.round((invested / wealth) * 100);
    const gainsPct = 100 - investedPct;

    // Yearly schedule
    const schedule: Array<{ year: number; invested: number; gains: number; balance: number }> = [];
    for (let y = 1; y <= tenureYears; y++) {
      const months = y * 12;
      const yrWealth = P * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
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

  const sipCopy = `SIP Investment Projections\nMonthly Investment: ₹ ${monthlyInvest.toLocaleString()}\nExpected Return Rate: ${returnRate}%\nTenure: ${tenureYears} Years\nTotal Invested: ₹ ${sipResults.invested.toLocaleString()}\nEst. Wealth: ₹ ${sipResults.wealth.toLocaleString()}\nEst. Gains: ₹ ${sipResults.gains.toLocaleString()}`;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* SIP Inputs */}
      <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure SIP Plan</h3>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-600">
            <span>Monthly Savings</span>
            <span className="text-indigo-600 font-bold">₹ {monthlyInvest.toLocaleString()}</span>
          </div>
          <input
            type="range"
            min="500"
            max="200000"
            step="500"
            value={monthlyInvest}
            onChange={(e) => setMonthlyInvest(Number(e.target.value))}
            className="w-full mt-2 accent-indigo-600"
          />
          <input
            type="number"
            value={monthlyInvest}
            onChange={(e) => setMonthlyInvest(Number(e.target.value))}
            className="tv-input mt-2"
            placeholder="Enter Monthly Payout"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-600">
            <span>Expected Return Rate (p.a.)</span>
            <span className="text-indigo-600 font-bold">{returnRate} %</span>
          </div>
          <input
            type="range"
            min="5"
            max="30"
            step="0.5"
            value={returnRate}
            onChange={(e) => setReturnRate(Number(e.target.value))}
            className="w-full mt-2 accent-indigo-600"
          />
          <input
            type="number"
            value={returnRate}
            onChange={(e) => setReturnRate(Number(e.target.value))}
            className="tv-input mt-2"
            placeholder="Expected returns %"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-slate-600">
            <span>Investment Duration (Years)</span>
            <span className="text-indigo-600 font-bold">{tenureYears} Years</span>
          </div>
          <input
            type="range"
            min="1"
            max="40"
            step="1"
            value={tenureYears}
            onChange={(e) => setTenureYears(Number(e.target.value))}
            className="w-full mt-2 accent-indigo-600"
          />
          <input
            type="number"
            value={tenureYears}
            onChange={(e) => setTenureYears(Number(e.target.value))}
            className="tv-input mt-2"
            placeholder="Tenure Years"
          />
        </div>
      </div>

      {/* SIP Outputs */}
      <div className="lg:col-span-6 space-y-6">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
          <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Estimated Maturity Value</span>
          <div className="mt-1">
            <span className="text-4xl font-black text-indigo-700">₹ {sipResults.wealth.toLocaleString()}</span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
            <div>
              <span className="block text-slate-500 font-sans">Total Invested Amount</span>
              <span className="text-sm font-bold text-slate-800">₹ {sipResults.invested.toLocaleString()}</span>
            </div>
            <div>
              <span className="block text-slate-500 font-sans">Estimated Capital Gain</span>
              <span className="text-sm font-bold text-emerald-600">₹ {sipResults.gains.toLocaleString()}</span>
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
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Yearly Growth Projections</h3>
          <div className="max-h-[200px] overflow-y-auto pr-1">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="pb-2">Year</th>
                  <th className="pb-2 text-right">Invested</th>
                  <th className="pb-2 text-right">Maturity Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                {sipResults.schedule.map((row) => (
                  <tr key={row.year} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2 font-semibold text-slate-700">Year {row.year}</td>
                    <td className="py-2 text-right">₹ {row.invested.toLocaleString()}</td>
                    <td className="py-2 text-right text-indigo-600 font-bold">₹ {row.balance.toLocaleString()}</td>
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
