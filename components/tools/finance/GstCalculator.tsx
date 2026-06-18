'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

export default function GstCalculator() {
  const [gstAmount, setGstAmount] = useState<number>(10000); // 10k
  const [gstRate, setGstRate] = useState<number>(18); // 18% GST standard
  const [gstAction, setGstAction] = useState<'add' | 'remove'>('add');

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

  const gstCopy = `GST Tax Breakdown\nAction: ${gstAction === 'add' ? 'Added Tax' : 'Extracted Tax'}\nBase amount: ₹ ${gstAmount.toLocaleString()}\nRate: ${gstRate}%\nNet price: ₹ ${gstResults.net.toLocaleString()}\nTax sum: ₹ ${gstResults.tax.toLocaleString()}\nTotal gross: ₹ ${gstResults.gross.toLocaleString()}`;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* GST Inputs */}
      <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">GST Tax Configurator</h3>

        <div>
          <label className="tv-label font-bold" htmlFor="gst-val">Base Price Amount</label>
          <input
            id="gst-val"
            type="number"
            value={gstAmount}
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
            <option value="12">12% GST (Standard)</option>
            <option value="18">18% GST (Standard Services)</option>
            <option value="28">28% GST (Luxury Items)</option>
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
            {gstAction === 'add' ? 'Total Gross Price (Incl. Tax)' : 'Net Base Price (Excl. Tax)'}
          </span>
          <div className="mt-1">
            <span className="text-4xl font-black text-indigo-700">₹ {gstResults.gross.toLocaleString()}</span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
            <div>
              <span className="block text-slate-500 font-sans">Pre-Tax Base Amount</span>
              <span className="text-sm font-bold text-slate-800">₹ {gstResults.net.toLocaleString()}</span>
            </div>
            <div>
              <span className="block text-slate-500 font-sans">Tax Sum ({gstRate}%)</span>
              <span className="text-sm font-bold text-emerald-600">₹ {gstResults.tax.toLocaleString()}</span>
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <CopyBtn value={gstCopy} />
          </div>
        </div>
      </div>
    </div>
  );
}
