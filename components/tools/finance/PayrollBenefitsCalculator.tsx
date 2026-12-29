'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type PayrollTab = 'labor-cost' | 'epf-interest' | 'esi-pf-splits';

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function PayrollBenefitsCalculator({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<PayrollTab>('labor-cost');

  // Tab 1: Labor Costing State
  const [monthlyGross, setMonthlyGross] = useState<number>(50000); // 50k Gross Monthly
  const [capPfStatutory, setCapPfStatutory] = useState<boolean>(true);
  const [includeEdliAdmin, setIncludeEdliAdmin] = useState<boolean>(true);
  const [gratuityPct, setGratuityPct] = useState<number>(4.81); // Gratuity standard: 4.81%
  const [otherPerksMonthly, setOtherPerksMonthly] = useState<number>(2000); // Insurance, transport, etc.

  // Tab 2: EPF Interest State
  const [openingBalance, setOpeningBalance] = useState<number>(100000); // 1 Lakh initial
  const [interestRate, setInterestRate] = useState<number>(8.25); // 8.25% standard for EPF
  const [basicMonthly, setBasicMonthly] = useState<number>(25000);
  const [epfYears, setEpfYears] = useState<number>(5);

  // Computation for Labor Costing (Gross to CTC)
  const laborCostResults = useMemo(() => {
    const gross = monthlyGross;
    const basic = gross * 0.50; // Standard assumption: Basic is 50% of Gross

    // Employer PF (12% of basic)
    let employerPf = 0;
    let epsContribution = 0;
    let epfContribution = 0;

    if (capPfStatutory) {
      const basicForPf = Math.min(basic, 15000);
      employerPf = basicForPf * 0.12;
      epsContribution = basicForPf * 0.0833;
      epfContribution = employerPf - epsContribution;
    } else {
      employerPf = basic * 0.12;
      epsContribution = Math.min(basic * 0.0833, 1250); // EPS is capped at 1250
      epfContribution = employerPf - epsContribution;
    }

    // Employer EDLI & EPF Admin (0.5% each on basic, capped at 15k basic limit)
    let edli = 0;
    let adminCharges = 0;
    if (includeEdliAdmin) {
      const basicForEdli = Math.min(basic, 15000);
      edli = basicForEdli * 0.005;
      adminCharges = basicForEdli * 0.005;
    }

    // Employer ESI (3.25% of Gross - only applicable if Gross <= 21000)
    const employerEsi = gross <= 21000 ? gross * 0.0325 : 0;

    // Gratuity allocation: 4.81% of basic
    const gratuity = basic * (gratuityPct / 100);

    // Total Monthly Cost to Company
    const totalMonthlyCtc = gross + employerPf + edli + adminCharges + employerEsi + gratuity + otherPerksMonthly;
    const totalAnnualCtc = totalMonthlyCtc * 12;

    return {
      basic,
      employerPf,
      epsContribution,
      epfContribution,
      edli,
      adminCharges,
      employerEsi,
      gratuity,
      totalMonthlyCtc: Math.round(totalMonthlyCtc),
      totalAnnualCtc: Math.round(totalAnnualCtc),
    };
  }, [monthlyGross, capPfStatutory, includeEdliAdmin, gratuityPct, otherPerksMonthly]);

  // Computation for EPF Interest Calculator (Ledger style over N years)
  const epfInterestResults = useMemo(() => {
    const monthlyRate = interestRate / 100 / 12;
    let currentBal = openingBalance;
    let totalInterest = 0;
    let totalDeposits = 0;

    // Employee & Employer monthly contributions
    // Employee contribution: 12% of basic
    const empContrib = basicMonthly * 0.12;
    // Employer contribution: 3.67% of basic (excluding 8.33% EPS)
    const employerContrib = basicMonthly * 0.0367;
    const monthlyTotalDeposit = empContrib + employerContrib;

    const yearlyLedger: Array<{ year: number; deposits: number; interest: number; balance: number }> = [];

    for (let y = 1; y <= epfYears; y++) {
      let yearDeposits = 0;
      let runningBalForInterest = currentBal;
      let yearInterestSum = 0;

      // EPF compounding is calculated on monthly running balances, but credited at year-end
      for (let m = 1; m <= 12; m++) {
        // Contributions are added at the end of the month
        runningBalForInterest += monthlyTotalDeposit;
        yearDeposits += monthlyTotalDeposit;
        // Interest accrued for the month
        const mInterest = runningBalForInterest * monthlyRate;
        yearInterestSum += mInterest;
      }

      currentBal += yearDeposits + yearInterestSum;
      totalInterest += yearInterestSum;
      totalDeposits += yearDeposits;

      yearlyLedger.push({
        year: y,
        deposits: Math.round(yearDeposits),
        interest: Math.round(yearInterestSum),
        balance: Math.round(currentBal),
      });
    }

    return {
      totalDeposits: Math.round(totalDeposits),
      totalInterest: Math.round(totalInterest),
      finalBalance: Math.round(currentBal),
      yearlyLedger,
      monthlyTotalDeposit: Math.round(monthlyTotalDeposit),
    };
  }, [openingBalance, interestRate, basicMonthly, epfYears]);

  // Tab 3: ESI & PF Splits for Wages
  const esiPfSplits = useMemo(() => {
    const gross = monthlyGross;
    const basic = gross * 0.50;

    // Employee PF (12% of basic)
    const empPf = capPfStatutory ? Math.min(basic * 0.12, 1800) : basic * 0.12;
    // Employee ESI (0.75% of Gross, only if Gross <= 21000)
    const empEsi = gross <= 21000 ? gross * 0.0075 : 0;
    // Professional Tax
    const pt = gross > 15000 ? 200 : 0;

    const totalEmployeeDeductions = empPf + empEsi + pt;
    const netTakehome = gross - totalEmployeeDeductions;

    return {
      empPf,
      empEsi,
      pt,
      totalEmployeeDeductions,
      netTakehome: Math.round(netTakehome),
    };
  }, [monthlyGross, capPfStatutory]);

  const laborCopyText = `Labor Cost (Employer CTC Breakdown)\nMonthly Gross Salary: ₹${monthlyGross.toLocaleString('en-IN')}\nEmployer PF: ₹${Math.round(laborCostResults.employerPf).toLocaleString('en-IN')} (EPF + EPS)\nEmployer ESI: ₹${Math.round(laborCostResults.employerEsi).toLocaleString('en-IN')}\nGratuity Provision: ₹${Math.round(laborCostResults.gratuity).toLocaleString('en-IN')}\nTotal Monthly CTC: ₹${laborCostResults.totalMonthlyCtc.toLocaleString('en-IN')}\nTotal Annual CTC: ₹${laborCostResults.totalAnnualCtc.toLocaleString('en-IN')}`;
  const epfCopyText = `EPF Interest & Growth\nOpening Balance: ₹${openingBalance.toLocaleString('en-IN')}\nInterest Rate: ${interestRate}%\nYears: ${epfYears}\nTotal Deposits: ₹${epfInterestResults.totalDeposits.toLocaleString('en-IN')}\nTotal Interest: ₹${epfInterestResults.totalInterest.toLocaleString('en-IN')}\nClosing Balance: ₹${epfInterestResults.finalBalance.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <button
          onClick={() => setActiveTab('labor-cost')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'labor-cost' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Labor Costing (CTC)
        </button>
        <button
          onClick={() => setActiveTab('epf-interest')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'epf-interest' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          EPF Interest & Ledger
        </button>
        <button
          onClick={() => setActiveTab('esi-pf-splits')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'esi-pf-splits' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Employee ESI & PF Splits
        </button>
      </div>

      {/* Labor Costing Tab */}
      {activeTab === 'labor-cost' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Salary and benefits</h3>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span>Monthly Gross Salary</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {monthlyGross.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Monthly Gross Salary"
                type="range"
                min="10000"
                max="300000"
                step="2500"
                value={monthlyGross}
                onChange={(e) => setMonthlyGross(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
              <input aria-label="Monthly gross salary"
                type="number" placeholder="0"
                value={monthlyGross === 0 ? '' : monthlyGross}
                onChange={(e) => setMonthlyGross(Number(e.target.value))}
                className="tv-input mt-2"
              />
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={capPfStatutory}
                  onChange={(e) => setCapPfStatutory(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 dark:text-indigo-400"
                />
                Limit PF Wages to Statutory ₹15,000 Cap
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={includeEdliAdmin}
                  onChange={(e) => setIncludeEdliAdmin(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 dark:text-indigo-400"
                />
                Include EDLI & EPF Admin Charges (1%)
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="gratuity-pct">Gratuity Accrual (%)</label>
                <input
                  id="gratuity-pct"
                  type="number" placeholder="0"
                  step="0.01"
                  value={gratuityPct === 0 ? '' : gratuityPct}
                  onChange={(e) => setGratuityPct(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="other-perks">Other Perks / Allowances</label>
                <input
                  id="other-perks"
                  type="number" placeholder="0"
                  value={otherPerksMonthly === 0 ? '' : otherPerksMonthly}
                  onChange={(e) => setOtherPerksMonthly(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Total Monthly CTC Cost</span>
                <div className="mt-1">
                  <span className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">₹ {laborCostResults.totalMonthlyCtc.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  Gross Salary: ₹{monthlyGross.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-indigo-50 to-fuchsia-50 p-5 shadow-sm dark:border-violet-900 dark:from-indigo-950/40 dark:to-fuchsia-950/40">
                <span className="text-[10px] font-bold text-violet-500 uppercase tracking-widest">Total Annual CTC Cost</span>
                <div className="mt-1">
                  <span className="text-3xl font-bold text-violet-700 dark:text-violet-300">₹ {laborCostResults.totalAnnualCtc.toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  Includes retirement provisions & perks
                </div>
              </div>
            </div>

            {/* CTC Component Grid */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">What makes up the CTC</h4>
                <CopyBtn value={laborCopyText} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase dark:border-slate-800">
                      <th className="pb-2">Statutory Expense Item</th>
                      <th className="pb-2 text-right">Employer Contribution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-650 dark:text-slate-400">
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Base Gross Monthly Salary</td>
                      <td className="py-2.5 text-right font-semibold">₹ {monthlyGross.toLocaleString('en-IN')}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Employer EPF (Retirement Savings)</td>
                      <td className="py-2.5 text-right">₹ {Math.round(laborCostResults.epfContribution).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Employer EPS (Pension Scheme contribution)</td>
                      <td className="py-2.5 text-right">₹ {Math.round(laborCostResults.epsContribution).toLocaleString('en-IN')}</td>
                    </tr>
                    {includeEdliAdmin && (
                      <>
                        <tr>
                          <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">EDLI Insurance Charges (0.50%)</td>
                          <td className="py-2.5 text-right">₹ {Math.round(laborCostResults.edli).toLocaleString('en-IN')}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">EPF Admin Charges (0.50%)</td>
                          <td className="py-2.5 text-right">₹ {Math.round(laborCostResults.adminCharges).toLocaleString('en-IN')}</td>
                        </tr>
                      </>
                    )}
                    {laborCostResults.employerEsi > 0 && (
                      <tr>
                        <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Employer ESI (Medical Cover 3.25%)</td>
                        <td className="py-2.5 text-right text-indigo-600 dark:text-indigo-400">₹ {Math.round(laborCostResults.employerEsi).toLocaleString('en-IN')}</td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Accrued Gratuity Reserve ({gratuityPct}%)</td>
                      <td className="py-2.5 text-right">₹ {Math.round(laborCostResults.gratuity).toLocaleString('en-IN')}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Other Perks & Allowances</td>
                      <td className="py-2.5 text-right">₹ {otherPerksMonthly.toLocaleString('en-IN')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'epf-interest' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* EPF Ledger Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your EPF</h3>
            <div>
              <label className="tv-label" htmlFor="op-bal">EPF balance today</label>
              <input
                id="op-bal"
                type="number" placeholder="0"
                value={openingBalance === 0 ? '' : openingBalance}
                onChange={(e) => setOpeningBalance(Number(e.target.value))}
                className="tv-input mt-1"
              />
            </div>
            <div>
              <label className="tv-label" htmlFor="basic-mo">Monthly Basic Salary</label>
              <input
                id="basic-mo"
                type="number" placeholder="0"
                value={basicMonthly === 0 ? '' : basicMonthly}
                onChange={(e) => setBasicMonthly(Number(e.target.value))}
                className="tv-input mt-1"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="pf-rate">EPF Interest Rate (%)</label>
                <input
                  id="pf-rate"
                  type="number" placeholder="0"
                  step="0.05"
                  value={interestRate === 0 ? '' : interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="pf-yrs">Duration (Years)</label>
                <input
                  id="pf-yrs"
                  type="number" placeholder="0"
                  value={epfYears === 0 ? '' : epfYears}
                  onChange={(e) => setEpfYears(Number(e.target.value))}
                  className="tv-input mt-1"
                />
              </div>
            </div>
          </div>

          {/* Ledger Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">EPF balance at the end</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">₹ {epfInterestResults.finalBalance.toLocaleString('en-IN')}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-indigo-100/50 pt-4 text-xs font-mono dark:border-indigo-900">
                <div>
                  <span className="block text-slate-500 font-sans dark:text-slate-400">Total Deposits:</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-200">₹ {epfInterestResults.totalDeposits.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans dark:text-slate-400">Interest Earned:</span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">₹ {epfInterestResults.totalInterest.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <CopyBtn value={epfCopyText} />
              </div>
            </div>

            {/* Yearly Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 dark:text-slate-300">Year-by-Year Growth Table</h4>
              <div className="max-h-[200px] overflow-y-auto pr-1">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase dark:border-slate-800">
                      <th className="pb-2">Year</th>
                      <th className="pb-2 text-right">Deposits</th>
                      <th className="pb-2 text-right">Interest Credited</th>
                      <th className="pb-2 text-right">Closing Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-655 dark:text-slate-400">
                    {epfInterestResults.yearlyLedger.map((row) => (
                      <tr key={row.year}>
                        <td className="py-2">Year {row.year}</td>
                        <td className="py-2 text-right">₹ {row.deposits.toLocaleString('en-IN')}</td>
                        <td className="py-2 text-right text-emerald-600 dark:text-emerald-400">₹ {row.interest.toLocaleString('en-IN')}</td>
                        <td className="py-2 text-right font-bold text-indigo-700 dark:text-indigo-300">₹ {row.balance.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Splits Tab */}
      {activeTab === 'esi-pf-splits' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Info Card */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Deductions</h4>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span>Monthly Gross Salary Base</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {monthlyGross.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Monthly Gross Salary Base"
                type="range"
                min="10000"
                max="100000"
                step="1000"
                value={monthlyGross}
                onChange={(e) => setMonthlyGross(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>
            <div className="text-[11px] text-slate-500 leading-relaxed dark:text-slate-400">
              <strong>ESI Limit Rule</strong>: ESI employee contribution is 0.75% of Gross, applicable only for Gross Monthly Salary up to ₹21,000. Employee EPF is 12% of Basic.
            </div>
          </div>

          {/* Splits Output */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Net Monthly Take-Home (Pre-Tax)</span>
              <div className="mt-1">
                <span className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">₹ {esiPfSplits.netTakehome.toLocaleString('en-IN')}</span>
              </div>
              <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                Total monthly statutory deductions: ₹{Math.round(esiPfSplits.totalEmployeeDeductions).toLocaleString('en-IN')}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 dark:text-slate-300">What is deducted</h4>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase dark:border-slate-800">
                    <th className="pb-2">Component</th>
                    <th className="pb-2 text-right">Deduction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-650 dark:text-slate-400">
                  <tr>
                    <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Employee EPF (12% of Basic)</td>
                    <td className="py-2.5 text-right text-red-600 dark:text-red-400">₹ {Math.round(esiPfSplits.empPf).toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Employee ESI (0.75% of Gross, if eligible)</td>
                    <td className="py-2.5 text-right text-red-600 dark:text-red-400">₹ {Math.round(esiPfSplits.empEsi).toLocaleString('en-IN')}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">Professional Tax (PT)</td>
                    <td className="py-2.5 text-right text-red-600 dark:text-red-400">₹ {Math.round(esiPfSplits.pt).toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
