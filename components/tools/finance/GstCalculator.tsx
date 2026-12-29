'use client';

import { useMemo, useState, useEffect } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { ChevronDown, BookOpen, Calculator, Percent, ShieldCheck, Scale } from 'lucide-react';

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function GstCalculator({ tool }: ToolRendererProps) {
  const preset = useToolPreset();
  const [gstAmount, setGstAmount] = useState<number>(10000); // 10k
  const [gstRate, setGstRate] = useState<number>(18); // 18% GST standard
  const [gstAction, setGstAction] = useState<'add' | 'remove'>('add');

  // Sync URL search parameters to state on mount
  useEffect(() => {
    const params = readToolQuery(preset);
    const qAmount = params.get('amount');
    const qRate = params.get('rate');
    const qAction = params.get('action');

    setTimeout(() => {
      if (qAmount) setGstAmount(Number(qAmount));
      if (qRate) setGstRate(Number(qRate));
      if (qAction && (qAction === 'add' || qAction === 'remove')) {
        setGstAction(qAction as 'add' | 'remove');
      }
    }, 0);
  }, [preset]);

  // Sync state to URL search parameters on change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('amount', gstAmount.toString());
    params.set('rate', gstRate.toString());
    params.set('action', gstAction);
    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [gstAmount, gstRate, gstAction]);

  // Calculate GST
  const gstResults = useMemo(() => {
    const amt = gstAmount;
    const pct = gstRate / 100;

    if (amt <= 0) {
      return { net: 0, tax: 0, gross: 0, cgst: 0, sgst: 0, igst: 0 };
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

    // CGST and SGST are 50/50 splits for intra-state transactions
    const cgst = tax / 2;
    const sgst = tax / 2;
    const igst = tax; // IGST is full amount for inter-state transactions

    return {
      net: Math.round(net),
      tax: Math.round(tax),
      gross: Math.round(gross),
      cgst: Math.round(cgst),
      sgst: Math.round(sgst),
      igst: Math.round(igst),
    };
  }, [gstAmount, gstRate, gstAction]);

  const gstCopy = `GST Tax Breakdown\nAction: ${gstAction === 'add' ? 'Added Tax' : 'Extracted Tax'}\nBase amount: ₹ ${gstAmount.toLocaleString('en-IN')}\nRate: ${gstRate}%\nNet price: ₹ ${gstResults.net.toLocaleString('en-IN')}\nTax sum: ₹ ${gstResults.tax.toLocaleString('en-IN')} (CGST: ₹ ${gstResults.cgst.toLocaleString('en-IN')}, SGST: ₹ ${gstResults.sgst.toLocaleString('en-IN')})\nTotal gross: ₹ ${gstResults.gross.toLocaleString('en-IN')}`;

  const formatIndianCurrencyWords = (num: number) => {
    if (num >= 10000000) {
      return `₹ ${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Crore`;
    }
    if (num >= 100000) {
      return `₹ ${(num / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
    }
    return `₹ ${num.toLocaleString('en-IN')}`;
  };

  const presets = [5, 18, 40];
  // Slabs that ended on 22 September 2025, still needed for older invoices.
  const oldPresets = [12, 28];

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* GST Inputs */}
        <div className="lg:col-span-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Percent className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your amount</h3>
          </div>

          {/* Base Price Amount */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
              <label htmlFor="gst-val" className="tv-label font-bold">Amount</label>
              <span className="text-indigo-600 font-bold dark:text-indigo-400">{formatIndianCurrencyWords(gstAmount)}</span>
            </div>
            <input aria-label="Base Price / Amount"
              id="gst-val-slider"
              type="range"
              min="500"
              max="5000000"
              step="500"
              value={gstAmount}
              onChange={(e) => setGstAmount(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
            />
            <input
              id="gst-val"
              type="number"
              value={gstAmount === 0 ? '' : gstAmount}
              onChange={(e) => setGstAmount(Number(e.target.value))}
              className="tv-input"
              min="0"
              placeholder="Enter base amount"
            />
          </div>

          {/* Tax Rate Percentage */}
          <div className="space-y-3">
            <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
              <label htmlFor="gst-rate" className="tv-label font-bold">GST Rate (%)</label>
              <span className="text-indigo-600 font-bold dark:text-indigo-400">{gstRate}%</span>
            </div>
            
            {/* Quick Presets */}
            <div className="grid grid-cols-5 gap-2">
              {[...presets, ...oldPresets].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setGstRate(rate)}
                  className={`py-2 text-center text-xs font-bold rounded-lg border transition-all ${
                    gstRate === rate
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-800 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {rate}%
                  {oldPresets.includes(rate) && <span className="block text-[10px] font-medium">old rate</span>}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Since 22 September 2025 most goods and services are taxed at 5% or 18%, and luxury and sin goods at 40%. Use 12% or 28% only for invoices dated before then.
            </p>

            <input aria-label="GST rate"
              id="gst-rate-slider"
              type="range"
              min="1"
              max="50"
              step="0.5"
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
            />
            <input
              id="gst-rate"
              type="number"
              value={gstRate === 0 ? '' : gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              className="tv-input"
              step="0.1"
              min="0.1"
              max="100"
              placeholder="Enter Custom GST Rate"
            />
          </div>

          {/* Tax Action Direction */}
          <div className="space-y-2">
            <label className="tv-label font-bold">Add or remove GST</label>
            <div className="flex rounded-lg border border-slate-200 p-1 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
              <button
                onClick={() => setGstAction('add')}
                className={`flex-1 rounded-md py-2 text-center text-xs font-bold transition-all ${
                  gstAction === 'add' ? 'bg-white text-indigo-700 shadow-sm border border-slate-100 dark:bg-slate-900 dark:text-indigo-300 dark:border-slate-800' : 'text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Add GST (Net to Gross)
              </button>
              <button
                onClick={() => setGstAction('remove')}
                className={`flex-1 rounded-md py-2 text-center text-xs font-bold transition-all ${
                  gstAction === 'remove' ? 'bg-white text-indigo-700 shadow-sm border border-slate-100 dark:bg-slate-900 dark:text-indigo-300 dark:border-slate-800' : 'text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Extract GST (Gross to Net)
              </button>
            </div>
          </div>
        </div>

        {/* GST Outputs */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">
              {gstAction === 'add' ? 'Total Gross Price (Incl. GST)' : 'Price You Entered (Incl. GST)'}
            </span>
            <div className="mt-1">
              <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {gstResults.gross.toLocaleString('en-IN')}</span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs dark:border-indigo-900">
              <div>
                <span className="block text-slate-500 font-sans font-medium dark:text-slate-400">Price without GST</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">₹ {gstResults.net.toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="block text-slate-500 font-sans font-medium dark:text-slate-400">GST Tax Sum ({gstRate}%)</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">₹ {gstResults.tax.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <CopyBtn value={gstCopy} />
            </div>
          </div>

          {/* India GST Jurisdiction Splits */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">CGST, SGST and IGST</h3>
              <span className="text-[10px] bg-indigo-50 text-indigo-600 font-bold px-2 py-0.5 rounded-full border border-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900">India GST</span>
            </div>
            
            <div className="space-y-3 font-mono text-xs">
              {/* Intra State */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider mb-2">Same state</span>
                <div className="flex justify-between items-center text-slate-700 py-1 border-b border-slate-100 dark:text-slate-300 dark:border-slate-800">
                  <span className="font-sans font-medium">CGST (Central Tax - {gstRate / 2}%)</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {gstResults.cgst.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center text-slate-700 py-1 mt-1 dark:text-slate-300">
                  <span className="font-sans font-medium">SGST (State Tax - {gstRate / 2}%)</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {gstResults.sgst.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Inter State */}
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider mb-2">Different state</span>
                <div className="flex justify-between items-center text-slate-700 py-1 dark:text-slate-300">
                  <span className="font-sans font-medium">IGST (Integrated Tax - {gstRate}%)</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {gstResults.igst.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Educational Collapsible Section */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all duration-350 dark:border-slate-800 dark:bg-slate-900">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none dark:text-slate-200">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>How GST is Calculated: Formulas & Step-by-Step Examples</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed dark:border-slate-800 dark:text-slate-400">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2 dark:text-slate-200">
                <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                GST Mathematics and Formulas
              </h4>
              <p className="mb-4">
                Goods and Services Tax (GST) is computed differently depending on whether you are adding the tax to a net price, or extracting the tax from a gross (inclusive) price:
              </p>
              
              <div className="space-y-4">
                <div>
                  <span className="font-semibold text-slate-700 text-xs block mb-1 dark:text-slate-300">1. Adding GST (Net Price to Gross Price)</span>
                  <div className="bg-slate-50 rounded-xl p-3.5 font-mono text-indigo-700 text-sm border border-slate-100 dark:bg-slate-950/40 dark:text-indigo-300 dark:border-slate-800">
                    GST Amount = Net Price x (GST Rate / 100)
                    <br />Gross Price = Net Price + GST Amount
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-slate-700 text-xs block mb-1 dark:text-slate-300">2. Extracting/Removing GST (Inclusive Gross Price to Net Price)</span>
                  <div className="bg-slate-50 rounded-xl p-3.5 font-mono text-indigo-700 text-sm border border-slate-100 dark:bg-slate-950/40 dark:text-indigo-300 dark:border-slate-800">
                    Net Price = Gross Price / (1 + (GST Rate / 100))
                    <br />GST Amount = Gross Price - Net Price
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            <div className="grid gap-6 md:grid-cols-2">
              {/* Worked Example 1 */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 dark:text-slate-200">
                  <span className="flex items-center justify-center h-4.5 w-4.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold dark:text-indigo-300 dark:bg-indigo-950/40">A</span>
                  Worked Example: Add 18% GST
                </h4>
                <p className="text-xs">
                  Suppose the base net price of a service is <strong>₹10,000</strong>:
                </p>
                <div className="bg-slate-50 rounded-xl p-3.5 font-mono text-[11px] border border-slate-100 space-y-1 dark:bg-slate-950/40 dark:border-slate-800">
                  <div>GST Rate = 18%</div>
                  <div>GST Amount = 10,000 x 0.18 = ₹1,800</div>
                  <div>Gross Price = 10,000 + 1,800 = ₹11,800</div>
                  <hr className="border-slate-200 my-1 dark:border-slate-800" />
                  <div className="text-[10px] text-slate-400"># India Tax Split:</div>
                  <div>CGST (Central) = ₹900 (9%)</div>
                  <div>SGST (State) = ₹900 (9%)</div>
                </div>
              </div>

              {/* Worked Example 2 */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 dark:text-slate-200">
                  <span className="flex items-center justify-center h-4.5 w-4.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold dark:text-indigo-300 dark:bg-indigo-950/40">B</span>
                  Worked Example: Extract 18% GST
                </h4>
                <p className="text-xs">
                  Suppose a customer paid a total gross bill of <strong>₹11,800</strong> (tax inclusive):
                </p>
                <div className="bg-slate-50 rounded-xl p-3.5 font-mono text-[11px] border border-slate-100 space-y-1 dark:bg-slate-950/40 dark:border-slate-800">
                  <div>GST Rate = 18%</div>
                  <div>Net Price = 11,800 / (1 + 0.18)</div>
                  <div>Net Price = 11,800 / 1.18 = ₹10,000</div>
                  <div>GST Amount = 11,800 - 10,000 = ₹1,800</div>
                  <hr className="border-slate-200 my-1 dark:border-slate-800" />
                  <div className="text-[10px] text-slate-400"># India Tax Split:</div>
                  <div>CGST (Central) = ₹900 (9%)</div>
                  <div>SGST (State) = ₹900 (9%)</div>
                </div>
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            <div className="space-y-4">
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 dark:text-slate-200">
                <ShieldCheck className="h-4.5 w-4.5 text-indigo-500" />
                GST Jurisdiction System in India
              </h4>
              <p className="text-xs">
                Under India&apos;s dual GST framework, transactions are classified depending on the buyer&apos;s and seller&apos;s physical locations:
              </p>
              
              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40">
                  <h5 className="font-bold text-slate-700 mb-1 flex items-center gap-1 dark:text-slate-300">
                    <Scale className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    Intra-State (CGST + SGST)
                  </h5>
                  <p className="text-slate-500 dark:text-slate-400">
                    When the supplier and the place of supply are in the same State or Union Territory. The total tax is split equally between the Central Government (CGST) and the State Government (SGST or UTGST).
                  </p>
                </div>
                <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/40">
                  <h5 className="font-bold text-slate-700 mb-1 flex items-center gap-1 dark:text-slate-300">
                    <Scale className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    Inter-State (IGST)
                  </h5>
                  <p className="text-slate-500 dark:text-slate-400">
                    When the supplier and the place of supply are in different States. The entire GST tax rate is charged as Integrated GST (IGST), which goes to the Central Government before redistribution.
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
