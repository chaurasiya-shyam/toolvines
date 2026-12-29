'use client';

import { parseRate, parseYears, recurringDepositMaturity } from '@/lib/finance/limits';
import { fixedDepositGrowth, recurringDepositGrowth, withdrawalAnswer, withdrawalGrowth } from '@/lib/finance/growth';
import { useMemo, useState } from 'react';
import { YearGraph } from './YearGraph';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type TabType = 'swp' | 'fd' | 'rd';

function formatMonths(total: number) {
  const years = Math.floor(total / 12);
  const months = total % 12;
  const parts = [years ? `${years} ${years === 1 ? 'year' : 'years'}` : '', months ? `${months} ${months === 1 ? 'month' : 'months'}` : ''];
  return parts.filter(Boolean).join(' and ');
}

const depositSeries = (growth: { value: number[]; invested: number[] }) => [
  { label: 'Total value', values: growth.value, line: 'stroke-indigo-600 dark:stroke-indigo-400', area: 'fill-indigo-600/10', dot: 'bg-indigo-600 dark:bg-indigo-400' },
  { label: 'Money you put in', values: growth.invested, line: 'stroke-amber-600', dot: 'bg-amber-600', dashed: true },
];

export default function InvestmentCalculators({ tool }: ToolRendererProps) {
  const activeTab: TabType = tool.id === 'fd-calculator' ? 'fd' : tool.id === 'rd-calculator' ? 'rd' : 'swp';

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
  const fdGrowth = useMemo(() => fixedDepositGrowth(fdPrincipal, fdRate, fdYears, fdCompounding), [fdPrincipal, fdRate, fdYears, fdCompounding]);
  const rdGrowth = useMemo(() => recurringDepositGrowth(rdMonthly, rdRate, rdYears), [rdMonthly, rdRate, rdYears]);
  const swpGrowth = useMemo(() => withdrawalGrowth(initialInvestment, monthlyWithdrawal, swpReturnRate, swpTenureYears), [initialInvestment, monthlyWithdrawal, swpReturnRate, swpTenureYears]);
  const swpAnswer = withdrawalAnswer(initialInvestment, monthlyWithdrawal, swpReturnRate);

  const swpCopy = `SWP Payout Projections\nInitial Balance: ₹ ${initialInvestment.toLocaleString('en-IN')}\nMonthly Withdrawal: ₹ ${monthlyWithdrawal.toLocaleString('en-IN')}\nEstimated Return: ${swpReturnRate}%\nSWP Tenure: ${swpTenureYears} Years\nTotal Payout: ₹ ${swpResults.totalWithdrawn.toLocaleString('en-IN')}\nRemaining Balance: ₹ ${swpResults.finalBalance.toLocaleString('en-IN')}`;
  const fdCopy = `Fixed Deposit returns\nPrincipal: ₹ ${fdPrincipal.toLocaleString('en-IN')}\nInterest Rate: ${fdRate}%\nTenure: ${fdYears} Years\nMaturity Value: ₹ ${fdResults.wealth.toLocaleString('en-IN')}\nInterest Earned: ₹ ${fdResults.interest.toLocaleString('en-IN')}`;
  const rdCopy = `Recurring Deposit returns\nMonthly Deposit: ₹ ${rdMonthly.toLocaleString('en-IN')}\nInterest Rate: ${rdRate}%\nTenure: ${rdYears} Years\nTotal Invested: ₹ ${rdResults.invested.toLocaleString('en-IN')}\nMaturity Value: ₹ ${rdResults.wealth.toLocaleString('en-IN')}\nInterest Earned: ₹ ${rdResults.interest.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">


      {activeTab === 'swp' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* SWP Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your withdrawal plan</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="swp-init">Money you start with</label>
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
              <label className="tv-label font-bold" htmlFor="swp-with">Take out every month</label>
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
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Money left at the end</span>
              <div className="mt-1">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {swpResults.finalBalance.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 border-t border-indigo-100 pt-4 space-y-2 text-xs font-mono dark:border-indigo-900">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">Total you take out:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {swpResults.totalWithdrawn.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={swpCopy} />
              </div>
            </div>

            {initialInvestment > 0 && monthlyWithdrawal > 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {swpAnswer.monthsUntilEmpty === null
                    ? 'At this return, your money never runs out.'
                    : `Your money lasts about ${formatMonths(swpAnswer.monthsUntilEmpty)}.`}
                </p>
                <p className="mt-1">
                  You can take up to ₹ {swpAnswer.safeMonthly.toLocaleString('en-IN')} a month without touching the starting amount, if the return stays at {swpReturnRate}% every year. Real returns go up and down.
                </p>
              </div>
            ) : null}
            <YearGraph
              title="Balance and withdrawals by year"
              years={swpGrowth.years}
              series={[
                { label: 'Balance left', values: swpGrowth.balance, line: 'stroke-indigo-600 dark:stroke-indigo-400', area: 'fill-indigo-600/10', dot: 'bg-indigo-600 dark:bg-indigo-400' },
                { label: 'Taken out so far', values: swpGrowth.withdrawn, line: 'stroke-amber-600', dot: 'bg-amber-600', dashed: true },
              ]}
            />

            {/* SWP Yearly Schedule */}
            {swpResults.schedule.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 dark:text-slate-300">Balance year by year</h3>
                <div tabIndex={0} role="region" aria-label="Year by year balance" className="max-h-[160px] overflow-y-auto pr-1">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider dark:border-slate-800">
                        <th className="pb-2">Year</th>
                        <th className="pb-2 text-right">Withdrawn (Cumulative)</th>
                        <th className="pb-2 text-right">Portfolio Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {swpResults.schedule.map((row) => (
                        <tr key={row.year} className="hover:bg-slate-50 transition-colors dark:hover:bg-slate-800">
                          <td className="py-2 font-semibold text-slate-700 dark:text-slate-300">Year {row.year}</td>
                          <td className="py-2 text-right">₹ {row.withdrawn.toLocaleString('en-IN')}</td>
                          <td className="py-2 text-right text-indigo-600 font-bold dark:text-indigo-400">₹ {Math.round(row.balance).toLocaleString('en-IN')}</td>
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
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your fixed deposit</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="fd-p">Amount you deposit</label>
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
              <label className="tv-label" htmlFor="fd-c">Interest added</label>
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
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">You get back</span>
              <div className="mt-1">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {fdResults.wealth.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs dark:border-indigo-900">
                <div>
                  <span className="block text-slate-500 font-sans dark:text-slate-400">You put in</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">₹ {fdPrincipal.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans dark:text-slate-400">Interest Earned</span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">₹ {fdResults.interest.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Progress */}
              <div className="mt-5 space-y-2">
                <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                  <div style={{ width: `${fdResults.investedPct}%` }} className="bg-indigo-600" />
                  <div style={{ width: `${fdResults.gainsPct}%` }} className="bg-emerald-500" />
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Principal: {fdResults.investedPct}%</span>
                  <span>Interest: {fdResults.gainsPct}%</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={fdCopy} />
              </div>
            </div>
            <div className="mt-6">
              <YearGraph title="How your money grows" years={fdGrowth.years} series={depositSeries(fdGrowth)} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'rd' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* RD Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your recurring deposit</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="rd-m">Deposit every month</label>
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
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">You get back</span>
              <div className="mt-1">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {rdResults.wealth.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs dark:border-indigo-900">
                <div>
                  <span className="block text-slate-500 font-sans dark:text-slate-400">You put in</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">₹ {rdResults.invested.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans dark:text-slate-400">Interest Earned</span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">₹ {rdResults.interest.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Progress */}
              <div className="mt-5 space-y-2">
                <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                  <div style={{ width: `${rdResults.investedPct}%` }} className="bg-indigo-600" />
                  <div style={{ width: `${rdResults.gainsPct}%` }} className="bg-emerald-500" />
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Principal: {rdResults.investedPct}%</span>
                  <span>Interest: {rdResults.gainsPct}%</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={rdCopy} />
              </div>
            </div>
            <div className="mt-6">
              <YearGraph title="How your money grows" years={rdGrowth.years} series={depositSeries(rdGrowth)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
