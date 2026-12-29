'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type SwitchTab = 'retirement-fire' | 'notice-buyout' | 'esop-matrix';

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function RetirementSwitchCalculator({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<SwitchTab>('retirement-fire');

  // Tab 1: Retirement & FIRE State
  const [currentAge, setCurrentAge] = useState<number>(30);
  const [retireAge, setRetireAge] = useState<number>(60);
  const [monthlyExpenses, setMonthlyExpenses] = useState<number>(50000); // 50k current monthly
  const [inflationRate, setInflationRate] = useState<number>(6); // 6% inflation
  const [preRetireReturn, setPreRetireReturn] = useState<number>(12); // 12% equity/mutual fund returns
  const [postRetireReturn, setPostRetireReturn] = useState<number>(8); // 8% conservative returns post-retirement
  const [lifeExpectancy, setLifeExpectancy] = useState<number>(85);
  const [npsMonthly, setNpsMonthly] = useState<number>(10000); // 10k monthly NPS
  const [annuityPurchasePct, setAnnuityPurchasePct] = useState<number>(40); // 40% annuity standard

  // Tab 2: Notice Buyout State
  const [noticeDays, setNoticeDays] = useState<number>(90);
  const [servedDays, setServedDays] = useState<number>(30);
  const [monthlyGross, setMonthlyGross] = useState<number>(100000);
  const [buyoutReimburse, setBuyoutReimburse] = useState<number>(50000);
  const [joiningBonus, setJoiningBonus] = useState<number>(100000);
  const [isNoticeTaxable, setIsNoticeTaxable] = useState<boolean>(true);

  // Tab 3: ESOP Valuation State
  const [esopGranted, setEsopGranted] = useState<number>(1000);
  const [strikePrice, setStrikePrice] = useState<number>(50); // Strike price per share
  const [fmvPrice, setFmvPrice] = useState<number>(150); // Fair Market Value per share
  const [vestingYrs, setVestingYrs] = useState<number>(4);
  const [taxSlabPct, setTaxSlabPct] = useState<number>(30); // tax slab for perquisites

  // Computation for Retirement / FIRE Planner
  const retirementResults = useMemo(() => {
    const yrsToRetire = Math.max(0, retireAge - currentAge);
    const yrsInRetirement = Math.max(0, lifeExpectancy - retireAge);
    const monthlyRatePre = preRetireReturn / 100 / 12;

    // Inflation-adjusted monthly expense at retirement:
    // Future Value = Present Value * (1 + inflation)^yrsToRetire
    const futureMonthlyExpense = monthlyExpenses * Math.pow(1 + inflationRate / 100, yrsToRetire);
    const futureAnnualExpense = futureMonthlyExpense * 12;

    // Annuity compounding for retirement corpus (FIRE target using Capital capitalizing method):
    // Real rate of return post-retirement
    const rReal = (1 + postRetireReturn / 100) / (1 + inflationRate / 100) - 1;
    let requiredCorpus = 0;
    if (rReal > 0 && yrsInRetirement > 0) {
      // PV of inflation-adjusted annuity:
      // Corpus = PMT * [1 - (1+rReal)^-N] / rReal
      requiredCorpus = futureAnnualExpense * ((1 - Math.pow(1 + rReal, -yrsInRetirement)) / rReal);
    } else {
      requiredCorpus = futureAnnualExpense * yrsInRetirement;
    }

    // NPS Corpus projection
    // FV of NPS regular monthly deposit
    let projectedNpsCorpus = 0;
    if (yrsToRetire > 0) {
      const nTotalMonths = yrsToRetire * 12;
      projectedNpsCorpus = monthlyRatePre === 0
        ? npsMonthly * nTotalMonths
        : npsMonthly * ((Math.pow(1 + monthlyRatePre, nTotalMonths) - 1) / monthlyRatePre) * (1 + monthlyRatePre);
    }

    const annuityAmt = projectedNpsCorpus * (annuityPurchasePct / 100);
    const lumpsumLump = projectedNpsCorpus - annuityAmt;

    // Monthly pension from annuity (assuming conservative 6% annuity rate)
    const monthlyPension = (annuityAmt * 0.06) / 12;

    return {
      yrsToRetire,
      yrsInRetirement,
      futureMonthlyExpense: Math.round(futureMonthlyExpense),
      requiredCorpus: Math.round(requiredCorpus),
      projectedNpsCorpus: Math.round(projectedNpsCorpus),
      annuityAmt: Math.round(annuityAmt),
      lumpsumLump: Math.round(lumpsumLump),
      monthlyPension: Math.round(monthlyPension),
    };
  }, [currentAge, retireAge, monthlyExpenses, inflationRate, preRetireReturn, postRetireReturn, lifeExpectancy, npsMonthly, annuityPurchasePct]);

  // Computation for Notice Buyout
  const noticeResults = useMemo(() => {
    const dailySalary = monthlyGross / 30;
    const remainingNoticeDays = Math.max(0, noticeDays - servedDays);
    const rawBuyoutCost = remainingNoticeDays * dailySalary;

    // Notice recovery is taxable as salary in India
    const buyoutTax = isNoticeTaxable ? rawBuyoutCost * (31.2 / 100) : 0; // assuming 30% slab + cess
    const totalBuyoutCost = rawBuyoutCost + buyoutTax;

    const netBenefit = (joiningBonus + buyoutReimburse) - totalBuyoutCost;

    return {
      remainingNoticeDays,
      rawBuyoutCost: Math.round(rawBuyoutCost),
      buyoutTax: Math.round(buyoutTax),
      totalBuyoutCost: Math.round(totalBuyoutCost),
      netBenefit: Math.round(netBenefit),
    };
  }, [noticeDays, servedDays, monthlyGross, buyoutReimburse, joiningBonus, isNoticeTaxable]);

  // Computation for ESOP Matrix
  const esopResults = useMemo(() => {
    const optionSpread = Math.max(0, fmvPrice - strikePrice);
    const totalPaperWealth = esopGranted * fmvPrice;
    const netIntrinsicValue = esopGranted * optionSpread;

    // Tax on exercise (Perquisite tax)
    const exerciseTax = netIntrinsicValue * (taxSlabPct / 100);
    const cashRequiredToExercise = esopGranted * strikePrice;
    const postTaxValue = netIntrinsicValue - exerciseTax;

    // Generate vesting schedules
    const schedule: Array<{ year: number; pct: number; shares: number; intrinsic: number }> = [];
    const uniformPct = 100 / vestingYrs;
    for (let y = 1; y <= vestingYrs; y++) {
      const shares = esopGranted * (uniformPct / 100);
      schedule.push({
        year: y,
        pct: uniformPct,
        shares: Math.round(shares),
        intrinsic: Math.round(shares * optionSpread),
      });
    }

    return {
      totalPaperWealth: Math.round(totalPaperWealth),
      netIntrinsicValue: Math.round(netIntrinsicValue),
      exerciseTax: Math.round(exerciseTax),
      cashRequiredToExercise: Math.round(cashRequiredToExercise),
      postTaxValue: Math.round(postTaxValue),
      schedule,
    };
  }, [esopGranted, strikePrice, fmvPrice, vestingYrs, taxSlabPct]);

  const retirementCopyText = `Retirement & FIRE Plan\nTarget Retirement Age: ${retireAge} Years\nMonthly Expenses (Future Adj): ₹${retirementResults.futureMonthlyExpense.toLocaleString('en-IN')}\nRequired Retirement Corpus: ₹${retirementResults.requiredCorpus.toLocaleString('en-IN')}\nProjected NPS Savings: ₹${retirementResults.projectedNpsCorpus.toLocaleString('en-IN')}\nMonthly Pension from NPS: ₹${retirementResults.monthlyPension.toLocaleString('en-IN')}`;
  const noticeCopyText = `Notice Buyout details\nRemaining Notice Days: ${noticeResults.remainingNoticeDays}\nRaw Buyout Cost: ₹${noticeResults.rawBuyoutCost.toLocaleString('en-IN')}\nTotal Recovery Cost (incl. tax): ₹${noticeResults.totalBuyoutCost.toLocaleString('en-IN')}\nNet Joiner Incentive: ₹${noticeResults.netBenefit.toLocaleString('en-IN')}`;
  const esopCopyText = `ESOP Valuation Portfolio\nGranted shares: ${esopGranted}\nNet Intrinsic Value: ₹${esopResults.netIntrinsicValue.toLocaleString('en-IN')}\nExercise Cash Needed: ₹${esopResults.cashRequiredToExercise.toLocaleString('en-IN')}\nEstimated Perquisite Tax: ₹${esopResults.exerciseTax.toLocaleString('en-IN')}\nPost-Tax Value: ₹${esopResults.postTaxValue.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <button
          onClick={() => setActiveTab('retirement-fire')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'retirement-fire' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Retirement & FIRE Goal
        </button>
        <button
          onClick={() => setActiveTab('notice-buyout')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'notice-buyout' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Notice Buyout & Job Switch
        </button>
        <button
          onClick={() => setActiveTab('esop-matrix')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'esop-matrix' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          ESOP Valuation & Vesting
        </button>
      </div>

      {/* Retirement Tab */}
      {activeTab === 'retirement-fire' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your plan</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="curr-age">Current Age</label>
                <input
                  id="curr-age"
                  type="number" placeholder="0"
                  value={currentAge === 0 ? '' : currentAge}
                  onChange={(e) => setCurrentAge(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="ret-age">Retirement Target</label>
                <input
                  id="ret-age"
                  type="number" placeholder="0"
                  value={retireAge === 0 ? '' : retireAge}
                  onChange={(e) => setRetireAge(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span>Monthly spending today</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {monthlyExpenses.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Monthly Expenditure Needs (Present Value)"
                type="range"
                min="10000"
                max="300000"
                step="5000"
                value={monthlyExpenses}
                onChange={(e) => setMonthlyExpenses(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="tv-label" htmlFor="infl-rate">Inflation (%)</label>
                <input
                  id="infl-rate"
                  type="number" placeholder="0"
                  value={inflationRate === 0 ? '' : inflationRate}
                  onChange={(e) => setInflationRate(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="pre-ret">Return before retirement</label>
                <input
                  id="pre-ret"
                  type="number" placeholder="0"
                  value={preRetireReturn === 0 ? '' : preRetireReturn}
                  onChange={(e) => setPreRetireReturn(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="post-ret">Return after retirement</label>
                <input
                  id="post-ret"
                  type="number" placeholder="0"
                  value={postRetireReturn === 0 ? '' : postRetireReturn}
                  onChange={(e) => setPostRetireReturn(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span>Monthly NPS/PPF Contribution Target</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {npsMonthly.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Monthly NPS/PPF Contribution Target"
                type="range"
                min="0"
                max="50000"
                step="2000"
                value={npsMonthly}
                onChange={(e) => setNpsMonthly(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Savings you need at retirement</span>
                <div className="mt-1">
                  <span className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">₹ {retirementResults.requiredCorpus.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  Accounts for {inflationRate}% inflation to life expectancy of {lifeExpectancy}.
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-indigo-50 to-fuchsia-50 p-5 shadow-sm dark:border-violet-900 dark:from-indigo-950/40 dark:to-fuchsia-950/40">
                <span className="text-[10px] font-bold text-violet-500 uppercase tracking-widest">NPS Corpus Payout (Monthly)</span>
                <div className="mt-1">
                  <span className="text-3xl font-bold text-violet-700 dark:text-violet-300">₹ {retirementResults.monthlyPension.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  From projected pension savings of ₹{retirementResults.projectedNpsCorpus.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {/* FIRE summary detail */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Retire early</h4>
                <CopyBtn value={retirementCopyText} />
              </div>
              <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span>Inflation-Adjusted Monthly Expense (at age {retireAge}):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {retirementResults.futureMonthlyExpense.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span>Tax-free Lump Sum cashout ({100 - annuityPurchasePct}% NPS):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {retirementResults.lumpsumLump.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span>Required Annuity Lock-in Amount ({annuityPurchasePct}% NPS):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {retirementResults.annuityAmt.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Buyout Tab */}
      {activeTab === 'notice-buyout' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your job change</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="notice-days">Total Notice Period (Days)</label>
                <input
                  id="notice-days"
                  type="number" placeholder="0"
                  value={noticeDays === 0 ? '' : noticeDays}
                  onChange={(e) => setNoticeDays(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="served-days">Days Served</label>
                <input
                  id="served-days"
                  type="number" placeholder="0"
                  value={servedDays === 0 ? '' : servedDays}
                  onChange={(e) => setServedDays(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>

            <div>
              <label className="tv-label" htmlFor="gross-switch">Current Monthly Gross Salary</label>
              <input
                id="gross-switch"
                type="number" placeholder="0"
                value={monthlyGross === 0 ? '' : monthlyGross}
                onChange={(e) => setMonthlyGross(Number(e.target.value))}
                className="tv-input mt-1"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="buyout-reimb">Buyout Reimbursement</label>
                <input
                  id="buyout-reimb"
                  type="number"
                  value={buyoutReimburse === 0 ? '' : buyoutReimburse}
                  onChange={(e) => setBuyoutReimburse(Number(e.target.value))}
                  className="tv-input mt-1"
                  placeholder="reimbursed by new co"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="join-bonus">Joining Bonus</label>
                <input
                  id="join-bonus"
                  type="number" placeholder="0"
                  value={joiningBonus === 0 ? '' : joiningBonus}
                  onChange={(e) => setJoiningBonus(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300" htmlFor="notice-tax-toggle">Apply tax to notice recovery?</label>
              <input
                id="notice-tax-toggle"
                type="checkbox"
                checked={isNoticeTaxable}
                onChange={(e) => setIsNoticeTaxable(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 dark:text-indigo-400"
              />
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">What you gain by switching</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className={`text-4xl font-bold ${noticeResults.netBenefit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                  ₹ {noticeResults.netBenefit.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="mt-6 border-t border-indigo-150 pt-5 space-y-3 text-xs font-mono dark:border-indigo-900">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">Buyout recovery cost owed (Old Co):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {noticeResults.rawBuyoutCost.toLocaleString('en-IN')}</span>
                </div>
                {isNoticeTaxable && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans dark:text-slate-400">Estimated Income Tax on Recovery:</span>
                    <span className="font-bold text-red-600 dark:text-red-400">₹ {noticeResults.buyoutTax.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">Total Buyout Cost Burden:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {noticeResults.totalBuyoutCost.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={noticeCopyText} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'esop-matrix' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your ESOPs</h3>
            <div>
              <label className="tv-label" htmlFor="esop-gtd">Options / Shares Granted</label>
              <input
                id="esop-gtd"
                type="number" placeholder="0"
                value={esopGranted === 0 ? '' : esopGranted}
                onChange={(e) => setEsopGranted(Number(e.target.value))}
                className="tv-input mt-1"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="strike-pr">Strike Price (Grant Price)</label>
                <input
                  id="strike-pr"
                  type="number" placeholder="0"
                  value={strikePrice === 0 ? '' : strikePrice}
                  onChange={(e) => setStrikePrice(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="fmv-pr">Current Share Value (FMV)</label>
                <input
                  id="fmv-pr"
                  type="number" placeholder="0"
                  value={fmvPrice === 0 ? '' : fmvPrice}
                  onChange={(e) => setFmvPrice(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="vest-yrs">Vesting Period (Years)</label>
                <input
                  id="vest-yrs"
                  type="number" placeholder="0"
                  value={vestingYrs === 0 ? '' : vestingYrs}
                  onChange={(e) => setVestingYrs(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="tax-slab">Expected Tax Slab (%)</label>
                <input
                  id="tax-slab"
                  type="number" placeholder="0"
                  value={taxSlabPct === 0 ? '' : taxSlabPct}
                  onChange={(e) => setTaxSlabPct(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Net Intrinsic Paper Value</span>
                <div className="mt-1">
                  <span className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">₹ {esopResults.netIntrinsicValue.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 font-medium dark:text-slate-400">
                  Total Equity worth: ₹{esopResults.totalPaperWealth.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-indigo-50 to-fuchsia-50 p-5 shadow-sm dark:border-violet-900 dark:from-indigo-950/40 dark:to-fuchsia-950/40">
                <span className="text-[10px] font-bold text-violet-500 uppercase tracking-widest">Post-Tax Value (At Exercise)</span>
                <div className="mt-1">
                  <span className="text-3xl font-bold text-violet-700 dark:text-violet-300">₹ {esopResults.postTaxValue.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 font-mono dark:text-slate-400">
                  Perk tax liability: ₹{esopResults.exerciseTax.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {/* Vesting Schedule */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">When your shares become yours</h4>
                <CopyBtn value={esopCopyText} />
              </div>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase dark:border-slate-800">
                    <th className="pb-2">Year</th>
                    <th className="pb-2 text-right">Shares Vested</th>
                    <th className="pb-2 text-right">Paper value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-655 dark:text-slate-400">
                  {esopResults.schedule.map((row) => (
                    <tr key={row.year}>
                      <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Year {row.year} ({row.pct.toFixed(0)}%)</td>
                      <td className="py-2.5 text-right font-semibold">{row.shares.toLocaleString('en-IN')} shares</td>
                      <td className="py-2.5 text-right text-indigo-700 dark:text-indigo-300">₹ {row.intrinsic.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
