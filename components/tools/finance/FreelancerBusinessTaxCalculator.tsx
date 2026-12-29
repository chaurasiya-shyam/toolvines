'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { computeIncomeTax, CURRENT_FISCAL_YEAR } from '@/lib/finance/income-tax';

type FreelancerTab = 'presumptive' | 'gst-invoice' | 'tds-tcs';

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function FreelancerBusinessTaxCalculator({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<FreelancerTab>('presumptive');

  // Tab 1: Presumptive Taxation State
  const [taxScheme, setTaxScheme] = useState<'44ADA' | '44AD'>('44ADA');
  const [grossReceipts, setGrossReceipts] = useState<number>(3000000); // 30 Lakhs
  const [actualExpenses, setActualExpenses] = useState<number>(1000000); // 10 Lakhs actual
  const [digitalTurnoverPct, setDigitalTurnoverPct] = useState<number>(90); // 90% digital for 44AD

  // Tab 2: GST Invoice State
  const [gstAmount, setGstAmount] = useState<number>(50000);
  const [gstRate, setGstRate] = useState<number>(18); // 18% standard GST
  const [gstAction, setGstAction] = useState<'add' | 'remove'>('add');
  const [gstType, setGstType] = useState<'intra' | 'inter'>('intra'); // intra-state (CGST+SGST) vs inter-state (IGST)

  // Tab 3: TDS/TCS State
  const [invoiceAmount, setInvoiceAmount] = useState<number>(100000);
  const [tdsRate, setTdsRate] = useState<number>(10); // 10% default (Sec 194J professional)
  const [includeTcs, setIncludeTcs] = useState<boolean>(false);
  const [tcsRate, setTcsRate] = useState<number>(0.1); // 0.1% default TCS

  // Computation for Presumptive Taxation (Sec 44ADA vs Actuals)
  const presumptiveResults = useMemo(() => {
    let presumptiveIncome = 0;
    if (taxScheme === '44ADA') {
      // 50% of gross receipts is presumed to be profit
      presumptiveIncome = grossReceipts * 0.50;
    } else {
      // Sec 44AD: 6% of digital turnover + 8% of non-digital turnover
      const digitalAmount = grossReceipts * (digitalTurnoverPct / 100);
      const cashAmount = grossReceipts - digitalAmount;
      presumptiveIncome = (digitalAmount * 0.06) + (cashAmount * 0.08);
    }

    const actualIncome = Math.max(0, grossReceipts - actualExpenses);

    // Compute tax on both schemes under the New Regime for the current year
    // No standard deduction for non-salaried business income (unless salaried)
    const taxOnPresumptive = computeIncomeTax(presumptiveIncome, 'new', CURRENT_FISCAL_YEAR).total;
    const taxOnActuals = computeIncomeTax(actualIncome, 'new', CURRENT_FISCAL_YEAR).total;

    // The money actually earned is the same either way; only the tax differs.
    const netIncomePresumptive = actualIncome - taxOnPresumptive;
    const netIncomeActuals = actualIncome - taxOnActuals;

    return {
      presumptiveIncome: Math.round(presumptiveIncome),
      actualIncome: Math.round(actualIncome),
      taxOnPresumptive: Math.round(taxOnPresumptive),
      taxOnActuals: Math.round(taxOnActuals),
      netIncomePresumptive: Math.round(netIncomePresumptive),
      netIncomeActuals: Math.round(netIncomeActuals),
      betterScheme: taxOnPresumptive <= taxOnActuals ? 'Presumptive Scheme' : 'Actual Book Profit Scheme',
      savings: Math.abs(netIncomePresumptive - netIncomeActuals),
    };
  }, [taxScheme, grossReceipts, actualExpenses, digitalTurnoverPct]);

  // Computation for GST Invoice
  const gstResults = useMemo(() => {
    const amt = gstAmount;
    const ratePct = gstRate / 100;

    let net = 0;
    let taxVal = 0;
    let gross = 0;

    if (gstAction === 'add') {
      net = amt;
      taxVal = amt * ratePct;
      gross = amt + taxVal;
    } else {
      // reverse GST
      gross = amt;
      net = amt / (1 + ratePct);
      taxVal = amt - net;
    }

    const cgst = gstType === 'intra' ? taxVal / 2 : 0;
    const sgst = gstType === 'intra' ? taxVal / 2 : 0;
    const igst = gstType === 'inter' ? taxVal : 0;

    return {
      net: Math.round(net),
      tax: Math.round(taxVal),
      gross: Math.round(gross),
      cgst: Math.round(cgst),
      sgst: Math.round(sgst),
      igst: Math.round(igst),
    };
  }, [gstAmount, gstRate, gstAction, gstType]);

  // Computation for TDS / TCS splits
  const tdsTcsResults = useMemo(() => {
    const tds = invoiceAmount * (tdsRate / 100);
    const tcs = includeTcs ? invoiceAmount * (tcsRate / 100) : 0;
    const netReceived = invoiceAmount - tds + tcs;

    return {
      tds: Math.round(tds),
      tcs: Math.round(tcs),
      netReceived: Math.round(netReceived),
    };
  }, [invoiceAmount, tdsRate, includeTcs, tcsRate]);

  const presumptiveCopyText = `Presumptive Taxation Estimate\nGross Receipts: ₹${grossReceipts.toLocaleString('en-IN')}\nScheme: Section ${taxScheme}\nPresumptive Taxable Profit: ₹${presumptiveResults.presumptiveIncome.toLocaleString('en-IN')}\nPresumptive Income Tax: ₹${presumptiveResults.taxOnPresumptive.toLocaleString('en-IN')}\nActual Net Profit (Books): ₹${presumptiveResults.actualIncome.toLocaleString('en-IN')}\nActual Profit Income Tax: ₹${presumptiveResults.taxOnActuals.toLocaleString('en-IN')}\nRecommended approach: ${presumptiveResults.betterScheme}`;
  const gstCopyText = `GST Invoice breakdown\nInvoice Base (Net): ₹${gstResults.net.toLocaleString('en-IN')}\nGST Rate: ${gstRate}%\nTotal Tax Amount: ₹${gstResults.tax.toLocaleString('en-IN')}\nCGST: ₹${gstResults.cgst.toLocaleString('en-IN')} | SGST: ₹${gstResults.sgst.toLocaleString('en-IN')} | IGST: ₹${gstResults.igst.toLocaleString('en-IN')}\nTotal Invoice Value (Gross): ₹${gstResults.gross.toLocaleString('en-IN')}`;
  const tdsCopyText = `TDS / TCS payout invoice details\nGross Invoice Amount: ₹${invoiceAmount.toLocaleString('en-IN')}\nTDS withheld (${tdsRate}%): ₹${tdsTcsResults.tds.toLocaleString('en-IN')}\nTCS collected (${includeTcs ? tcsRate : 0}%): ₹${tdsTcsResults.tcs.toLocaleString('en-IN')}\nNet Payout Amount: ₹${tdsTcsResults.netReceived.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        <button
          onClick={() => setActiveTab('presumptive')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'presumptive' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Presumptive Tax (ADA/AD)
        </button>
        <button
          onClick={() => setActiveTab('gst-invoice')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'gst-invoice' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          GST Invoice & Reverse GST
        </button>
        <button
          onClick={() => setActiveTab('tds-tcs')}
          className={`flex-1 min-w-[120px] rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'tds-tcs' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          TDS & TCS Payout splits
        </button>
      </div>

      {/* Presumptive Tab */}
      {activeTab === 'presumptive' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your business</h3>
            <div>
              <label className="tv-label">Tax scheme</label>
              <select aria-label="Taxation Clause Scheme"
                value={taxScheme}
                onChange={(e) => setTaxScheme(e.target.value as '44ADA' | '44AD')}
                className="tv-input mt-2"
              >
                <option value="44ADA">Section 44ADA (Professionals - Capped ₹75L)</option>
                <option value="44AD">Section 44AD (Businesses - Capped ₹3Cr)</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span>Annual Turnover / Gross Receipts</span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">₹ {grossReceipts.toLocaleString('en-IN')}</span>
              </div>
              <input aria-label="Annual Turnover / Gross Receipts"
                type="range"
                min="100000"
                max="7500000"
                step="50000"
                value={grossReceipts}
                onChange={(e) => setGrossReceipts(Number(e.target.value))}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>

            {taxScheme === '44AD' && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Digital Transactions (% of Turnover)</span>
                  <span className="text-indigo-600 font-bold dark:text-indigo-400">{digitalTurnoverPct} %</span>
                </div>
                <input aria-label="Digital Transactions (% of Turnover)"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={digitalTurnoverPct}
                  onChange={(e) => setDigitalTurnoverPct(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>
            )}

            <div>
              <label className="tv-label" htmlFor="act-exp">Your real expenses</label>
              <input
                id="act-exp"
                type="number"
                value={actualExpenses === 0 ? '' : actualExpenses}
                onChange={(e) => setActualExpenses(Number(e.target.value))}
                className="tv-input mt-1"
                placeholder="Enter Actual expenses"
              />
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Best scheme for you</span>
              <div className="mt-2 text-lg font-bold text-slate-800 dark:text-slate-200">
                We recommend using the <span className="text-indigo-700 dark:text-indigo-300">{presumptiveResults.betterScheme}</span>.
              </div>
              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                This yields a tax saving of <span className="font-bold text-emerald-600 dark:text-emerald-400">₹ {presumptiveResults.savings.toLocaleString('en-IN')}</span> compared to the alternative.
              </div>
            </div>

            {/* Matrix comparison */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Compare</h4>
                <CopyBtn value={presumptiveCopyText} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono border-b border-slate-100 pb-2 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span>Metric</span>
                <span className="text-right">Presumptive (Sec {taxScheme})</span>
                <span className="text-right">Actual books</span>
              </div>
              <div className="space-y-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-sans text-slate-700 dark:text-slate-300">Taxable Net Profit</span>
                  <span className="text-right font-bold text-indigo-700 dark:text-indigo-300">₹ {presumptiveResults.presumptiveIncome.toLocaleString('en-IN')}</span>
                  <span className="text-right">₹ {presumptiveResults.actualIncome.toLocaleString('en-IN')}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-sans text-slate-700 dark:text-slate-300">Estimated Income Tax</span>
                  <span className="text-right font-bold text-indigo-700 dark:text-indigo-300">₹ {presumptiveResults.taxOnPresumptive.toLocaleString('en-IN')}</span>
                  <span className="text-right">₹ {presumptiveResults.taxOnActuals.toLocaleString('en-IN')}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <span className="font-sans text-slate-700 dark:text-slate-300">Net Profit (Post-Tax)</span>
                  <span className="text-right font-bold text-indigo-700 dark:text-indigo-300">₹ {presumptiveResults.netIncomePresumptive.toLocaleString('en-IN')}</span>
                  <span className="text-right">₹ {presumptiveResults.netIncomeActuals.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GST Tab */}
      {activeTab === 'gst-invoice' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">GST</h3>
            <div>
              <label className="tv-label">Add or remove GST</label>
              <div className="flex rounded-lg bg-slate-100 p-1 mt-2 dark:bg-slate-800">
                <button
                  onClick={() => setGstAction('add')}
                  className={`flex-1 rounded-md py-1.5 text-xs font-bold transition-all ${
                    gstAction === 'add' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Add GST to Base Price
                </button>
                <button
                  onClick={() => setGstAction('remove')}
                  className={`flex-1 rounded-md py-1.5 text-xs font-bold transition-all ${
                    gstAction === 'remove' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Reverse GST (Extract)
                </button>
              </div>
            </div>

            <div>
              <label className="tv-label" htmlFor="gst-val">Invoice amount</label>
              <input
                id="gst-val"
                type="number" placeholder="0"
                value={gstAmount === 0 ? '' : gstAmount}
                onChange={(e) => setGstAmount(Number(e.target.value))}
                className="tv-input mt-1"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="gst-slabs">GST Rate (%)</label>
                <select
                  id="gst-slabs"
                  value={gstRate}
                  onChange={(e) => setGstRate(Number(e.target.value))}
                  className="tv-input mt-1"
                >
                  <option value="5">5% (Essential items)</option>
                  <option value="18">18% (Standard services)</option>
                  <option value="40">40% (Luxury/Demerit)</option>
                  <option value="12">12% (invoices before 22 Sep 2025)</option>
                  <option value="28">28% (invoices before 22 Sep 2025)</option>
                </select>
              </div>
              <div>
                <label className="tv-label">Transaction type</label>
                <select aria-label="Transaction type"
                  value={gstType}
                  onChange={(e) => setGstType(e.target.value as 'intra' | 'inter')}
                  className="tv-input mt-1"
                >
                  <option value="intra">Intra-State (CGST + SGST)</option>
                  <option value="inter">Inter-State (IGST)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Total Invoice Value (Gross)</span>
              <div className="mt-1">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {gstResults.gross.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-6 border-t border-indigo-150 pt-5 space-y-3 text-xs font-mono dark:border-indigo-900">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">Base Taxable amount (Net):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {gstResults.net.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">Total GST Tax ({gstRate}%):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {gstResults.tax.toLocaleString('en-IN')}</span>
                </div>
                {gstType === 'intra' ? (
                  <>
                    <div className="flex justify-between pl-4 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Central GST (CGST - {gstRate/2}%):</span>
                      <span>₹ {gstResults.cgst.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between pl-4 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>State GST (SGST - {gstRate/2}%):</span>
                      <span>₹ {gstResults.sgst.toLocaleString('en-IN')}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between pl-4 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Integrated GST (IGST - {gstRate}%):</span>
                    <span>₹ {gstResults.igst.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={gstCopyText} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TDS/TCS Tab */}
      {activeTab === 'tds-tcs' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">TDS</h3>
            <div>
              <label className="tv-label" htmlFor="gross-inv">Gross Invoice amount (Bill amount)</label>
              <input
                id="gross-inv"
                type="number" placeholder="0"
                value={invoiceAmount === 0 ? '' : invoiceAmount}
                onChange={(e) => setInvoiceAmount(Number(e.target.value))}
                className="tv-input mt-1"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="tds-cats">TDS Rate Category</label>
                <select
                  id="tds-cats"
                  value={tdsRate}
                  onChange={(e) => setTdsRate(Number(e.target.value))}
                  className="tv-input mt-1"
                >
                  <option value="10">Sec 194J - Tech/Prof (10%)</option>
                  <option value="2">Sec 194J - Support (2%)</option>
                  <option value="1">Sec 194C - Individual (1%)</option>
                  <option value="2">Sec 194C - Corporate (2%)</option>
                  <option value="5">Sec 194H - Commission (5%)</option>
                  <option value="0">No TDS (0%)</option>
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 select-none h-9 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={includeTcs}
                    onChange={(e) => setIncludeTcs(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 dark:text-indigo-400"
                  />
                  Collect TCS?
                </label>
              </div>
            </div>

            {includeTcs && (
              <div>
                <label className="tv-label" htmlFor="tcs-slabs">TCS rate (%)</label>
                <select
                  id="tcs-slabs"
                  value={tcsRate}
                  onChange={(e) => setTcsRate(Number(e.target.value))}
                  className="tv-input mt-1"
                >
                  <option value="0.1">Sec 206C(1H) - Sales (0.1%)</option>
                  <option value="1">Sec 206C - General (1%)</option>
                  <option value="5">Sec 206C - LRS (5%)</option>
                </select>
              </div>
            )}
          </div>

          {/* Outputs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">You receive in the bank</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {tdsTcsResults.netReceived.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-6 border-t border-indigo-150 pt-5 space-y-3 text-xs font-mono dark:border-indigo-900">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">TDS Withheld (Claimable in ITR):</span>
                  <span className="font-bold text-red-600 dark:text-red-400">₹ -{tdsTcsResults.tds.toLocaleString('en-IN')}</span>
                </div>
                {includeTcs && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-sans dark:text-slate-400">TCS Collected:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">₹ +{tdsTcsResults.tcs.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500 font-sans text-[11px] pt-1 dark:text-slate-400">
                  Deductions split according to standard Indian Income Tax provisions. Withheld TDS can be offset from self-assessment liabilities.
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={tdsCopyText} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
