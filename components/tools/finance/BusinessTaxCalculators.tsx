'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import Link from 'next/link';
import { computeIncomeTax, CURRENT_FISCAL_YEAR, getStandardDeduction } from '@/lib/finance/income-tax';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type TabType = 'gst' | 'tax' | 'salary' | 'margin' | 'profit';

const TAB_ROUTES: Record<TabType, string> = {
  gst: '/tools/gst-calculator',
  tax: '/tools/tax-calculator',
  salary: '/tools/salary-calculator',
  margin: '/tools/margin-calculator',
  profit: '/tools/profit-calculator',
};

export default function BusinessTaxCalculators({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (!tool?.id) return 'tax';
    if (tool.id === 'salary-calculator') return 'salary';
    if (tool.id === 'tax-calculator') return 'tax';
    if (tool.id === 'margin-calculator') return 'margin';
    if (tool.id === 'profit-calculator') return 'profit';
    return 'tax';
  });

  const [prevToolId, setPrevToolId] = useState(tool?.id);

  useEffect(() => {
    if (tool?.id && tool.id !== prevToolId) {
      setPrevToolId(tool.id);
      if (tool.id === 'salary-calculator') setActiveTab('salary');
      else if (tool.id === 'tax-calculator') setActiveTab('tax');
      else if (tool.id === 'margin-calculator') setActiveTab('margin');
      else if (tool.id === 'profit-calculator') setActiveTab('profit');
      else if (tool.id === 'gst-calculator') setActiveTab('gst');
    }
  }, [tool?.id, prevToolId]);

  // GST State
  const [gstAmount, setGstAmount] = useState<number>(10000); // 10k
  const [gstRate, setGstRate] = useState<number>(18); // 18% GST standard
  const [gstAction, setGstAction] = useState<'add' | 'remove'>('add');

  // Income Tax State
  const [taxIncome, setTaxIncome] = useState<number>(1200000); // 12 Lakhs annual
  const [taxDeductions, setTaxDeductions] = useState<number>(150000); // 1.5 Lakhs deductions
  const [taxRegime, setTaxRegime] = useState<'new' | 'old'>('new');
  const [isSalaried, setIsSalaried] = useState<boolean>(true);

  // Salary Converter State
  const [salaryValue, setSalaryValue] = useState<number>(600000); // 6 Lakhs
  const [salaryPeriod, setSalaryPeriod] = useState<'yearly' | 'monthly' | 'weekly' | 'hourly'>('yearly');
  const [workHoursWeek, setWorkHoursWeek] = useState<number>(40); // 40 hours standard week

  // Margin State
  const [marginCost, setMarginCost] = useState<number>(100);
  const [marginRevenue, setMarginRevenue] = useState<number>(150);

  // Profit State
  const [profitCost, setProfitCost] = useState<number>(500);
  const [profitSelling, setProfitSelling] = useState<number>(750);
  const [profitOverheads, setProfitOverheads] = useState<number>(50);

  // Hook query parameters if custom intents are parsed
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qTool = query.get('tool');
    const qCountry = query.get('country');
    if (qTool === 'gst-calculator' || qTool === 'vat-calculator' || qCountry) {
      setActiveTab('gst');
      if (qTool === 'vat-calculator') setGstRate(20); // standard VAT standard
    } else if (qTool === 'salary-calculator') {
      setActiveTab('salary');
    } else if (qTool === 'income-tax-calculator') {
      setActiveTab('tax');
    } else if (qTool === 'margin-calculator') {
      setActiveTab('margin');
    } else if (qTool === 'profit-calculator') {
      setActiveTab('profit');
    }
  });

  // Calculate GST
  const gstResults = useMemo(() => {
    const amt = gstAmount;
    const pct = gstRate / 100;

    if (amt <= 0) {
      return { net: 0, tax: 0, gross: 0 };
    }

    let net = 0;
    let tax = 0;
    let gross = 0;

    if (gstAction === 'add') {
      net = amt;
      tax = amt * pct;
      gross = amt + tax;
    } else {
      // Amount includes GST, extract it
      gross = amt;
      net = amt / (1 + pct);
      tax = amt - net;
    }

    return {
      net: Math.round(net),
      tax: Math.round(tax),
      gross: Math.round(gross),
    };
  }, [gstAmount, gstRate, gstAction]);

  // Income tax for the current year, using the shared slab data
  const taxResults = useMemo(() => {
    const standardDeduction = getStandardDeduction(CURRENT_FISCAL_YEAR, taxRegime, isSalaried);
    const deductions = standardDeduction + (taxRegime === 'old' ? taxDeductions : 0);
    const taxableIncome = Math.max(0, taxIncome - deductions);
    const result = computeIncomeTax(taxableIncome, taxRegime, CURRENT_FISCAL_YEAR);

    return {
      taxableIncome,
      totalTax: result.total,
      rebate: Math.round(result.rebate),
      surcharge: Math.round(result.surcharge),
      cess: Math.round(result.cess),
      netPay: Math.round(taxIncome - result.total),
      slabs: result.slabs.map((row) => ({ band: row.slab, rate: `${row.rate}%`, taxPaid: row.taxAmt })),
    };
  }, [taxIncome, taxDeductions, taxRegime, isSalaried]);

  // Salary Conversions
  const salaryResults = useMemo(() => {
    const val = salaryValue;
    const hours = workHoursWeek;

    if (val <= 0 || hours <= 0) {
      return { hourly: 0, daily: 0, weekly: 0, monthly: 0, yearly: 0 };
    }

    // Compute annual salary baseline
    let annualBase = 0;
    if (salaryPeriod === 'yearly') {
      annualBase = val;
    } else if (salaryPeriod === 'monthly') {
      annualBase = val * 12;
    } else if (salaryPeriod === 'weekly') {
      annualBase = val * 52;
    } else {
      // hourly
      annualBase = val * hours * 52;
    }

    const yearly = annualBase;
    const monthly = annualBase / 12;
    const weekly = annualBase / 52;
    const daily = weekly / 5; // assumes 5 working days week
    const hourly = weekly / hours;

    return {
      yearly: Math.round(yearly),
      monthly: Math.round(monthly),
      weekly: Math.round(weekly),
      daily: Math.round(daily),
      hourly: Math.round(hourly * 100) / 100,
    };
  }, [salaryValue, salaryPeriod, workHoursWeek]);

  // Margin Results
  const marginResults = useMemo(() => {
    const cost = marginCost;
    const rev = marginRevenue;

    if (cost <= 0 || rev <= 0 || rev <= cost) {
      return { profit: 0, margin: 0, markup: 0 };
    }

    const profit = rev - cost;
    const margin = (profit / rev) * 100;
    const markup = (profit / cost) * 100;

    return {
      profit: Math.round(profit * 100) / 100,
      margin: Math.round(margin * 100) / 100,
      markup: Math.round(markup * 100) / 100,
    };
  }, [marginCost, marginRevenue]);

  // Profit Results
  const profitResults = useMemo(() => {
    const cost = profitCost;
    const sell = profitSelling;
    const overhead = profitOverheads;

    if (cost <= 0 || sell <= 0) {
      return { grossProfit: 0, netProfit: 0, margin: 0, markup: 0, roi: 0 };
    }

    const grossProfit = sell - cost;
    const netProfit = sell - cost - overhead;
    const margin = (netProfit / sell) * 100;
    const markup = (netProfit / (cost + overhead)) * 100;
    const roi = (netProfit / (cost + overhead)) * 100;

    return {
      grossProfit: Math.round(grossProfit * 100) / 100,
      netProfit: Math.round(netProfit * 100) / 100,
      margin: Math.round(margin * 100) / 100,
      markup: Math.round(markup * 100) / 100,
      roi: Math.round(roi * 100) / 100,
    };
  }, [profitCost, profitSelling, profitOverheads]);

  // Copy strings
  const gstCopy = `GST Tax Breakdown\nAction: ${gstAction === 'add' ? 'Added Tax' : 'Extracted Tax'}\nBase amount: ₹ ${gstAmount.toLocaleString('en-IN')}\nRate: ${gstRate}%\nNet price: ₹ ${gstResults.net.toLocaleString('en-IN')}\nTax sum: ₹ ${gstResults.tax.toLocaleString('en-IN')}\nTotal gross: ₹ ${gstResults.gross.toLocaleString('en-IN')}`;
  const taxCopy = `Income Tax Projection\nAnnual Gross: ₹ ${taxIncome.toLocaleString('en-IN')}\nRegime: ${taxRegime.toUpperCase()}\nTaxable Income: ₹ ${taxResults.taxableIncome.toLocaleString('en-IN')}\nEstimated Income Tax: ₹ ${taxResults.totalTax.toLocaleString('en-IN')}\nSurcharge: ₹ ${taxResults.surcharge}\nCess (4%): ₹ ${taxResults.cess}\nNet Take-home pay: ₹ ${taxResults.netPay.toLocaleString('en-IN')}`;
  const salaryCopy = `Salary Equivalences (${salaryValue} / ${salaryPeriod})\nYearly Rate: ₹ ${salaryResults.yearly.toLocaleString('en-IN')}\nMonthly Rate: ₹ ${salaryResults.monthly.toLocaleString('en-IN')}\nWeekly Rate: ₹ ${salaryResults.weekly.toLocaleString('en-IN')}\nDaily Rate: ₹ ${salaryResults.daily.toLocaleString('en-IN')}\nHourly Equivalent: ₹ ${salaryResults.hourly}`;
  const marginCopy = `Retail Margin Coordinates\nCost: ₹ ${marginCost}\nRevenue: ₹ ${marginRevenue}\nGross Profit: ₹ ${marginResults.profit}\nMargin: ${marginResults.margin}%\nMarkup: ${marginResults.markup}%`;
  const profitCopy = `Business Profit Metrics\nCost price: ₹ ${profitCost}\nSelling price: ₹ ${profitSelling}\nOverheads: ₹ ${profitOverheads}\nGross profit: ₹ ${profitResults.grossProfit}\nNet profit: ₹ ${profitResults.netProfit}\nProfit Margin: ${profitResults.margin}%\nROI: ${profitResults.roi}%`;

  return (
    <div className="space-y-6">
      {/* Tab Controls */}
      <div className="flex flex-wrap rounded-xl bg-slate-100 p-1">
        {(['gst', 'tax', 'salary', 'margin', 'profit'] as TabType[]).map((tab) => (
          <Link
            key={tab}
            href={TAB_ROUTES[tab]}
            className={`flex-1 min-w-[70px] rounded-lg py-2 text-center text-xs font-bold transition-all uppercase tracking-wider ${
              activeTab === tab ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab}
          </Link>
        ))}
      </div>

      {activeTab === 'gst' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* GST Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">GST Tax Configurator</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="gst-val">Base Price Amount</label>
              <input
                id="gst-val"
                type="number" placeholder="0"
                value={gstAmount === 0 ? '' : gstAmount}
                onChange={(e) => setGstAmount(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label" htmlFor="gst-sel">Tax Rate Percentage</label>
              <select
                id="gst-sel"
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value))}
                className="tv-input"
              >
                <option value="5">5% GST (Reduced)</option>
                <option value="12">12% GST (before 22 Sep 2025)</option>
                <option value="18">18% GST (Standard Services)</option>
                <option value="28">28% GST (before 22 Sep 2025)</option>
                <option value="40">40% GST (Luxury Items)</option>
                <option value="20">20% VAT (Standard Europe/UK)</option>
              </select>
            </div>

            <div>
              <label className="tv-label">Tax Action Direction</label>
              <div className="flex rounded-lg border border-slate-200 p-1 bg-white mt-1">
                <button
                  onClick={() => setGstAction('add')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    gstAction === 'add' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  ➕ Add Tax (Net to Gross)
                </button>
                <button
                  onClick={() => setGstAction('remove')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    gstAction === 'remove' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  ➖ Extract Tax (Gross to Net)
                </button>
              </div>
            </div>
          </div>

          {/* GST Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">
                {gstAction === 'add' ? 'Total Gross Price (Incl. Tax)' : 'Price You Entered (Incl. Tax)'}
              </span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {gstResults.gross.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-slate-500 font-sans">Pre-Tax Base Amount</span>
                  <span className="text-sm font-bold text-slate-800">₹ {gstResults.net.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Tax Sum ({gstRate}%)</span>
                  <span className="text-sm font-bold text-emerald-600">₹ {gstResults.tax.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={gstCopy} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tax' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Tax Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Progressive Income Tax</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="tax-inc">Gross Annual Income</label>
              <input
                id="tax-inc"
                type="number" placeholder="0"
                value={taxIncome === 0 ? '' : taxIncome}
                onChange={(e) => setTaxIncome(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            {taxRegime === 'old' && (
              <div>
                <label className="tv-label font-bold" htmlFor="tax-ded">Investment Deductions (80C, etc.)</label>
                <input
                  id="tax-ded"
                  type="number" placeholder="0"
                  value={taxDeductions === 0 ? '' : taxDeductions}
                  onChange={(e) => setTaxDeductions(Number(e.target.value))}
                  className="tv-input"
                />
              </div>
            )}

            <div className="flex items-center gap-2 py-1">
              <input
                id="salaried-check"
                type="checkbox"
                checked={isSalaried}
                onChange={(e) => setIsSalaried(e.target.checked)}
                className="h-4 w-4 rounded border-slate-350 text-indigo-600 focus:ring-indigo-500"
              />
              <label className="text-xs font-semibold text-slate-700 select-none cursor-pointer" htmlFor="salaried-check">
                Salaried Individual (Applies Standard Deduction of ₹75k / ₹50k)
              </label>
            </div>

            <div>
              <label className="tv-label">Tax Regime Scheme</label>
              <div className="flex rounded-lg border border-slate-200 p-1 bg-white mt-1">
                <button
                  onClick={() => setTaxRegime('new')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    taxRegime === 'new' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  🚀 New Regime (FY {CURRENT_FISCAL_YEAR})
                </button>
                <button
                  onClick={() => setTaxRegime('old')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    taxRegime === 'old' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  📜 Old Regime (With Deductions)
                </button>
              </div>
            </div>
          </div>

          {/* Tax Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Estimated Tax Payable</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {taxResults.totalTax.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-slate-500 font-sans">Net Take-Home Pay</span>
                  <span className="text-sm font-bold text-slate-800">₹ {taxResults.netPay.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Compulsory Cess (4%)</span>
                  <span className="text-sm font-bold text-slate-700">₹ {taxResults.cess.toLocaleString('en-IN')}</span>
                </div>
                {taxResults.surcharge > 0 && (
                  <div>
                    <span className="block text-slate-500 font-sans">Surcharge</span>
                    <span className="text-sm font-bold text-red-600">₹ {taxResults.surcharge.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div>
                  <span className="block text-slate-500 font-sans">Taxable Income</span>
                  <span className="text-sm font-bold text-slate-700">₹ {taxResults.taxableIncome.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={taxCopy} />
              </div>
            </div>

            {/* Slabs breakdown */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Tax Slab Repartition</h3>
              <div className="max-h-[160px] overflow-y-auto pr-1">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase tracking-wider">
                      <th className="pb-2">Income Slab</th>
                      <th className="pb-2 text-right">Rate</th>
                      <th className="pb-2 text-right">Tax Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 font-mono text-[11px] text-slate-600">
                    {taxResults.slabs.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2 font-semibold text-slate-700">{row.band}</td>
                        <td className="py-2 text-right">{row.rate}</td>
                        <td className="py-2 text-right font-bold text-slate-700">₹ {Math.round(row.taxPaid).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'salary' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Salary inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Salary Configuration</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="sal-val">Pay Amount</label>
              <input
                id="sal-val"
                type="number" placeholder="0"
                value={salaryValue === 0 ? '' : salaryValue}
                onChange={(e) => setSalaryValue(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label" htmlFor="sal-p">Salary Pay Period</label>
              <select
                id="sal-p"
                value={salaryPeriod}
                onChange={(e) => setSalaryPeriod(e.target.value as any)}
                className="tv-input"
              >
                <option value="yearly">Yearly Rate</option>
                <option value="monthly">Monthly Salary</option>
                <option value="weekly">Weekly Wages</option>
                <option value="hourly">Hourly Rate</option>
              </select>
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="sal-w">Hours Worked Per Week</label>
              <input
                id="sal-w"
                type="number" placeholder="0"
                value={workHoursWeek === 0 ? '' : workHoursWeek}
                onChange={(e) => setWorkHoursWeek(Number(e.target.value))}
                className="tv-input"
              />
            </div>
          </div>

          {/* Salary Outputs */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4">Payout Equivalents</h3>
              <div className="space-y-3 font-mono text-xs text-slate-600">
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-sans">Hourly Equivalent Wage:</span>
                  <span className="font-bold text-slate-800">₹ {salaryResults.hourly} / hr</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-sans">Daily Equivalent Wage:</span>
                  <span className="font-bold text-slate-800">₹ {salaryResults.daily.toLocaleString('en-IN')} / day</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-sans">Weekly Equivalent Wage:</span>
                  <span className="font-bold text-slate-800">₹ {salaryResults.weekly.toLocaleString('en-IN')} / week</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-sans">Monthly Equivalent Wage:</span>
                  <span className="font-bold text-indigo-600 font-bold">₹ {salaryResults.monthly.toLocaleString('en-IN')} / month</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 font-sans">Yearly Equivalent Wage:</span>
                  <span className="font-bold text-indigo-700 font-black text-sm">₹ {salaryResults.yearly.toLocaleString('en-IN')} / year</span>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <CopyBtn value={salaryCopy} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'margin' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Margin inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Margin</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="marg-c">Cost Price</label>
              <input
                id="marg-c"
                type="number" placeholder="0"
                value={marginCost === 0 ? '' : marginCost}
                onChange={(e) => setMarginCost(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="marg-r">Revenue (Selling Price)</label>
              <input
                id="marg-r"
                type="number" placeholder="0"
                value={marginRevenue === 0 ? '' : marginRevenue}
                onChange={(e) => setMarginRevenue(Number(e.target.value))}
                className="tv-input"
              />
            </div>
          </div>

          {/* Margin outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Gross Profit Margin</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">{marginResults.margin} %</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-slate-500 font-sans">Gross Profit Earned</span>
                  <span className="text-sm font-bold text-slate-800">₹ {marginResults.profit.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Markup Percentage</span>
                  <span className="text-sm font-bold text-slate-700">{marginResults.markup} %</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={marginCopy} />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profit' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Profit inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Profit</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="prof-c">Cost Price of Goods</label>
              <input
                id="prof-c"
                type="number" placeholder="0"
                value={profitCost === 0 ? '' : profitCost}
                onChange={(e) => setProfitCost(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="prof-s">Selling Price (Revenue)</label>
              <input
                id="prof-s"
                type="number" placeholder="0"
                value={profitSelling === 0 ? '' : profitSelling}
                onChange={(e) => setProfitSelling(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="prof-o">Business Overheads / Costs</label>
              <input
                id="prof-o"
                type="number" placeholder="0"
                value={profitOverheads === 0 ? '' : profitOverheads}
                onChange={(e) => setProfitOverheads(Number(e.target.value))}
                className="tv-input"
              />
            </div>
          </div>

          {/* Profit outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Net Profit Earned</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {profitResults.netProfit.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-indigo-100 pt-4 font-mono text-[10px]">
                <div>
                  <span className="block text-slate-500 font-sans">Gross Profit</span>
                  <span className="text-xs font-bold text-slate-800">₹ {profitResults.grossProfit.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Net Margin</span>
                  <span className="text-xs font-bold text-indigo-600">{profitResults.margin} %</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Est. ROI</span>
                  <span className="text-xs font-bold text-emerald-600">{profitResults.roi} %</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <CopyBtn value={profitCopy} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
