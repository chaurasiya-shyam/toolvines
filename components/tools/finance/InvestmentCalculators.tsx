'use client';

import { parseRate, parseYears, recurringDepositMaturity } from '@/lib/finance/limits';
import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import Link from 'next/link';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type TabType = 'sip' | 'swp' | 'fd' | 'rd';

const TAB_ROUTES: Record<TabType, string> = {
  sip: '/tools/sip-calculator',
  swp: '/tools/swp-calculator',
  fd: '/tools/fd-calculator',
  rd: '/tools/rd-calculator',
};

export default function InvestmentCalculators({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (!tool?.id) return 'swp';
    if (tool.id === 'swp-calculator') return 'swp';
    if (tool.id === 'fd-calculator') return 'fd';
    if (tool.id === 'rd-calculator') return 'rd';
    return 'swp';
  });

  // SIP / SWP States
  const [monthlyInvest, setMonthlyInvest] = useState<number>(10000); // 10k monthly
  const [returnRate, setReturnRate] = useState<number>(12); // 12% returns
  const [tenureYears, setTenureYears] = useState<number>(15); // 15 years

  // SWP States
  const [initialInvestment, setInitialInvestment] = useState<number>(5000000); // 50 Lakhs
  const [monthlyWithdrawal, setMonthlyWithdrawal] = useState<number>(30000); // 30k withdrawal
  const [swpReturnRate, setSwpReturnRate] = useState<number>(8.5); // 8.5% returns
  const [swpTenureYears, setSwpTenureYears] = useState<number>(15); // 15 years

  // FD States
  const [fdPrincipal, setFdPrincipal] = useState<number>(100000); // 1 Lakh
  const [fdRate, setFdRate] = useState<number>(7.1); // 7.1% returns
  const [fdYears, setFdYears] = useState<number>(5); // 5 years
  const [fdCompounding, setFdCompounding] = useState<number>(4); // Quarterly default

  // RD States
  const [rdMonthly, setRdMonthly] = useState<number>(5000); // 5k monthly
  const [rdRate, setRdRate] = useState<number>(6.8); // 6.8% returns
  const [rdYears, setRdYears] = useState<number>(5); // 5 years

  // Hook query parameters if custom intents are parsed
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qTool = query.get('tool');
    if (qTool === 'sip-calculator' || qTool === 'mutual-fund-sip-calculator') {
      setActiveTab('sip');
    } else if (qTool === 'lump-sum-calculator') {
      // Simulate lumpsum in SIP tab by checking options
      setActiveTab('sip');
    } else if (qTool === 'swp-calculator') {
      setActiveTab('swp');
    } else if (qTool === 'fd-calculator') {
      setActiveTab('fd');
    } else if (qTool === 'rd-calculator') {
      setActiveTab('rd');
    }
  });

  // Calculate SIP Returns
  const sipResults = useMemo(() => {
    const P = monthlyInvest;
    const r = returnRate / 12 / 100;
    const n = tenureYears * 12;

    if (P <= 0 || r < 0 || n <= 0) {
      return { invested: 0, gains: 0, wealth: 0, investedPct: 50, gainsPct: 50, schedule: [] };
    }

    // SIP Formula: M = P * [ ( (1 + i)^n - 1 ) / i ] * (1 + i)
    // Note: in standard Indian calculators, it compiles as: P * [ ( (1 + i)^n - 1 ) / i ] * (1 + i) if paid in advance. 
    // Usually, the base formula matches: P * [ ( (1 + i)^n - 1 ) / i ] * (1 + i) or simply ending index compounding.
    // Let's use standard compound annuity due: M = P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r)
    const wealth = r === 0 ? P * n : P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    const invested = P * n;
    const gains = Math.max(0, wealth - invested);

    const investedPct = Math.round((invested / wealth) * 100);
    const gainsPct = 100 - investedPct;

    // Yearly schedule
    const schedule: Array<{ year: number; invested: number; gains: number; balance: number }> = [];
    let currentWealth = 0;
    for (let y = 1; y <= tenureYears; y++) {
      const months = y * 12;
      const yrWealth = r === 0 ? P * months : P * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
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

  // Calculate SWP Returns
  const swpResults = useMemo(() => {
    const P = initialInvestment;
    const PMT = monthlyWithdrawal;
    const r = swpReturnRate / 12 / 100;
    const n = swpTenureYears * 12;

    if (P <= 0 || n <= 0) {
      return { finalBalance: 0, totalWithdrawn: 0, finalWealth: 0, schedule: [] };
    }

    const schedule: Array<{ month: number; year: number; interestEarned: number; withdrawn: number; balance: number }> = [];
    let balance = P;
    let totalWithdrawn = 0;

    for (let m = 1; m <= n; m++) {
      const interest = balance * r;
      balance = balance + interest;
      const actualWithdrawal = Math.min(balance, PMT);
      balance = balance - actualWithdrawal;
      totalWithdrawn += actualWithdrawal;

      // Log once per year to avoid long lists
      if (m % 12 === 0 || m === n) {
        schedule.push({
          month: m,
          year: Math.ceil(m / 12),
          interestEarned: interest,
          withdrawn: totalWithdrawn,
          balance: Math.max(0, balance),
        });
      }
      if (balance <= 0) break;
    }

    return {
      finalBalance: Math.round(balance),
      totalWithdrawn: Math.round(totalWithdrawn),
      schedule,
    };
  }, [initialInvestment, monthlyWithdrawal, swpReturnRate, swpTenureYears]);

  // Calculate FD Returns
  const fdResults = useMemo(() => {
    const P = fdPrincipal;
    const r = fdRate / 100;
    const t = fdYears;
    const n = fdCompounding; // quarterly=4, monthly=12, yearly=1

    if (P <= 0 || r < 0 || t <= 0) {
      return { wealth: 0, interest: 0, investedPct: 50, gainsPct: 50 };
    }

    // Formula: A = P * (1 + r/n)^(n*t)
    const wealth = P * Math.pow(1 + r / n, n * t);
    const interest = wealth - P;
    const investedPct = Math.round((P / wealth) * 100);
    const gainsPct = 100 - investedPct;

    return {
      wealth: Math.round(wealth),
      interest: Math.round(interest),
      investedPct,
      gainsPct,
    };
  }, [fdPrincipal, fdRate, fdYears, fdCompounding]);

  // Calculate RD Returns
  const rdResults = useMemo(() => {
    const P = rdMonthly;
    const r = rdRate / 100;
    const t = rdYears;

    if (P <= 0 || r < 0 || t <= 0) {
      return { wealth: 0, invested: 0, interest: 0, investedPct: 50, gainsPct: 50 };
    }

    const balance = recurringDepositMaturity(P, rdRate, t);
    const totalInvested = P * Math.round(t * 12);

    const interestEarned = Math.max(0, balance - totalInvested);
    const investedPct = Math.round((totalInvested / balance) * 100);
    const gainsPct = 100 - investedPct;

    return {
      wealth: Math.round(balance),
      invested: Math.round(totalInvested),
      interest: Math.round(interestEarned),
      investedPct,
      gainsPct,
    };
  }, [rdMonthly, rdRate, rdYears]);

  // Copy helpers
  const sipCopy = `SIP Investment Projections\nMonthly Investment: ₹ ${monthlyInvest.toLocaleString('en-IN')}\nExpected Return Rate: ${returnRate}%\nTenure: ${tenureYears} Years\nTotal Invested: ₹ ${sipResults.invested.toLocaleString('en-IN')}\nEst. Wealth: ₹ ${sipResults.wealth.toLocaleString('en-IN')}\nEst. Gains: ₹ ${sipResults.gains.toLocaleString('en-IN')}`;
  const swpCopy = `SWP Payout Projections\nInitial Balance: ₹ ${initialInvestment.toLocaleString('en-IN')}\nMonthly Withdrawal: ₹ ${monthlyWithdrawal.toLocaleString('en-IN')}\nEstimated Return: ${swpReturnRate}%\nSWP Tenure: ${swpTenureYears} Years\nTotal Payout: ₹ ${swpResults.totalWithdrawn.toLocaleString('en-IN')}\nRemaining Balance: ₹ ${swpResults.finalBalance.toLocaleString('en-IN')}`;
  const fdCopy = `Fixed Deposit returns\nPrincipal: ₹ ${fdPrincipal.toLocaleString('en-IN')}\nInterest Rate: ${fdRate}%\nTenure: ${fdYears} Years\nMaturity Value: ₹ ${fdResults.wealth.toLocaleString('en-IN')}\nInterest Earned: ₹ ${fdResults.interest.toLocaleString('en-IN')}`;
  const rdCopy = `Recurring Deposit returns\nMonthly Deposit: ₹ ${rdMonthly.toLocaleString('en-IN')}\nInterest Rate: ${rdRate}%\nTenure: ${rdYears} Years\nTotal Invested: ₹ ${rdResults.invested.toLocaleString('en-IN')}\nMaturity Value: ₹ ${rdResults.wealth.toLocaleString('en-IN')}\nInterest Earned: ₹ ${rdResults.interest.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      {/* Tab Controls */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1">
        {(['sip', 'swp', 'fd', 'rd'] as TabType[]).map((tab) => (
          <Link
            key={tab}
            href={TAB_ROUTES[tab]}
            className={`flex-1 min-w-[80px] rounded-lg py-2 text-center text-xs font-bold transition-all uppercase tracking-wider ${
              activeTab === tab ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab}
          </Link>
        ))}
      </div>

      {activeTab === 'sip' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* SIP Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure SIP Plan</h3>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Monthly Savings</span>
                <span className="text-indigo-600 font-bold">₹ {monthlyInvest.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Monthly Savings"
                type="range"
                min="500"
                max="200000"
                step="500"
                value={monthlyInvest}
                onChange={(e) => setMonthlyInvest(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input aria-label="Monthly investment"
                type="number"
                value={monthlyInvest === 0 ? '' : monthlyInvest}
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
              <input aria-label="Expected Return Rate (p.a.)"
                type="range"
                min="5"
                max="30"
                step="0.5"
                value={returnRate}
                onChange={(e) => setReturnRate(parseRate(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input aria-label="Return rate"
                type="number"
                value={returnRate === 0 ? '' : returnRate}
                onChange={(e) => setReturnRate(parseRate(e.target.value))}
                className="tv-input mt-2"
                placeholder="Expected returns %"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Investment Duration (Years)</span>
                <span className="text-indigo-600 font-bold">{tenureYears} Years</span>
              </div>
              <input aria-label="Investment Duration (Years)"
                type="range"
                min="1"
                max="40"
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
      )}

      {activeTab === 'swp' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* SWP Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure SWP plan</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="swp-init">Initial Lumpsum Balance</label>
              <input
                id="swp-init"
                type="number"
                value={initialInvestment === 0 ? '' : initialInvestment}
                onChange={(e) => setInitialInvestment(Number(e.target.value))}
                className="tv-input"
                placeholder="e.g. 5,000,000"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="swp-with">Monthly Cash Withdrawal</label>
              <input
                id="swp-with"
                type="number"
                value={monthlyWithdrawal === 0 ? '' : monthlyWithdrawal}
                onChange={(e) => setMonthlyWithdrawal(Number(e.target.value))}
                className="tv-input"
                placeholder="e.g. 30,000"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="swp-rate">Expected Return (%)</label>
                <input
                  id="swp-rate"
                  type="number" placeholder="0"
                  value={swpReturnRate === 0 ? '' : swpReturnRate}
                  onChange={(e) => setSwpReturnRate(parseRate(e.target.value))}
                  className="tv-input"
                  step="0.1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="swp-years">Tenure (Years)</label>
                <input
                  id="swp-years"
                  type="number" placeholder="0"
                  value={swpTenureYears === 0 ? '' : swpTenureYears}
                  onChange={(e) => setSwpTenureYears(parseYears(e.target.value))}
                  className="tv-input"
                />
              </div>
            </div>
          </div>

          {/* SWP Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Final Portfolio Balance</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {swpResults.finalBalance.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 border-t border-indigo-100 pt-4 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Total Wealth Withdrawn:</span>
                  <span className="font-bold text-slate-800">₹ {swpResults.totalWithdrawn.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={swpCopy} />
              </div>
            </div>

            {/* SWP Yearly Schedule */}
            {swpResults.schedule.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">SWP Balance Timeline</h3>
                <div tabIndex={0} role="region" aria-label="Year by year balance" className="max-h-[160px] overflow-y-auto pr-1">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="pb-2">Year</th>
                        <th className="pb-2 text-right">Withdrawn (Cumulative)</th>
                        <th className="pb-2 text-right">Portfolio Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                      {swpResults.schedule.map((row) => (
                        <tr key={row.year} className="hover:bg-slate-50 transition-colors">
                          <td className="py-2 font-semibold text-slate-700">Year {row.year}</td>
                          <td className="py-2 text-right">₹ {row.withdrawn.toLocaleString('en-IN')}</td>
                          <td className="py-2 text-right text-indigo-600 font-bold">₹ {Math.round(row.balance).toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'fd' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* FD Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Bank FD</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="fd-p">FD Principal Amount</label>
              <input
                id="fd-p"
                type="number" placeholder="0"
                value={fdPrincipal === 0 ? '' : fdPrincipal}
                onChange={(e) => setFdPrincipal(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="fd-r">Rate of Interest (%)</label>
                <input
                  id="fd-r"
                  type="number" placeholder="0"
                  value={fdRate === 0 ? '' : fdRate}
                  onChange={(e) => setFdRate(parseRate(e.target.value))}
                  className="tv-input"
                  step="0.05"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="fd-t">Tenure (Years)</label>
                <input
                  id="fd-t"
                  type="number" placeholder="0"
                  value={fdYears === 0 ? '' : fdYears}
                  onChange={(e) => setFdYears(parseYears(e.target.value))}
                  className="tv-input"
                />
              </div>
            </div>

            <div>
              <label className="tv-label" htmlFor="fd-c">Compounding Interval</label>
              <select
                id="fd-c"
                value={fdCompounding}
                onChange={(e) => setFdCompounding(Number(e.target.value))}
                className="tv-input"
              >
                <option value="12">Monthly</option>
                <option value="4">Quarterly (Standard)</option>
                <option value="2">Half-Yearly</option>
                <option value="1">Yearly</option>
              </select>
            </div>
          </div>

          {/* FD Outputs */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Proceeds on Maturity</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {fdResults.wealth.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-slate-500 font-sans">Principal Invested</span>
                  <span className="text-sm font-bold text-slate-800">₹ {fdPrincipal.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Interest Earned</span>
                  <span className="text-sm font-bold text-emerald-600">₹ {fdResults.interest.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Progress */}
              <div className="mt-5 space-y-2">
                <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                  <div style={{ width: `${fdResults.investedPct}%` }} className="bg-indigo-600" />
                  <div style={{ width: `${fdResults.gainsPct}%` }} className="bg-emerald-500" />
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                  <span>Principal: {fdResults.investedPct}%</span>
                  <span>Interest: {fdResults.gainsPct}%</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={fdCopy} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'rd' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* RD Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Bank RD</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="rd-m">Monthly Savings Deposit</label>
              <input
                id="rd-m"
                type="number" placeholder="0"
                value={rdMonthly === 0 ? '' : rdMonthly}
                onChange={(e) => setRdMonthly(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="rd-r">Rate of Interest (%)</label>
                <input
                  id="rd-r"
                  type="number" placeholder="0"
                  value={rdRate === 0 ? '' : rdRate}
                  onChange={(e) => setRdRate(parseRate(e.target.value))}
                  className="tv-input"
                  step="0.05"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="rd-t">Tenure (Years)</label>
                <input
                  id="rd-t"
                  type="number" placeholder="0"
                  value={rdYears === 0 ? '' : rdYears}
                  onChange={(e) => setRdYears(parseYears(e.target.value))}
                  className="tv-input"
                />
              </div>
            </div>
          </div>

          {/* RD Outputs */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Proceeds on Maturity</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {rdResults.wealth.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-slate-500 font-sans">RD Sum Invested</span>
                  <span className="text-sm font-bold text-slate-800">₹ {rdResults.invested.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Interest Earned</span>
                  <span className="text-sm font-bold text-emerald-600">₹ {rdResults.interest.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Progress */}
              <div className="mt-5 space-y-2">
                <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                  <div style={{ width: `${rdResults.investedPct}%` }} className="bg-indigo-600" />
                  <div style={{ width: `${rdResults.gainsPct}%` }} className="bg-emerald-500" />
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                  <span>Principal: {rdResults.investedPct}%</span>
                  <span>Interest: {rdResults.gainsPct}%</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={rdCopy} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
