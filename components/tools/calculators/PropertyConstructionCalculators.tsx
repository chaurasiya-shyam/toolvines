'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol } from '@/lib/currency-detection';

type PropTab =
  | 'home-loan-emi-calculator' | 'property-tax-calculator' | 'rent-vs-buy-calculator' | 'down-payment-calculator'
  | 'mortgage-calculator' | 'rental-yield-calculator' | 'property-appreciation-calculator' | 'construction-cost-calculator'
  | 'home-renovation-calculator' | 'interior-cost-calculator' | 'concrete-calculator' | 'cement-calculator'
  | 'sand-calculator' | 'brick-calculator' | 'tile-calculator' | 'paint-calculator'
  | 'steel-weight-calculator' | 'excavation-calculator' | 'plaster-calculator' | 'aggregate-calculator';

export default function PropertyConstructionCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<PropTab>(() => {
    if (!tool?.id) return 'home-loan-emi-calculator';
    return tool.id as PropTab;
  });

  const router = useRouter();

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as PropTab);
  }

  const [currencySymbol, setCurrencySymbol] = useState('₹');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Financial inputs
  const [price, setPrice] = useState<number>(300000);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [interestRate, setInterestRate] = useState<number>(6.5);
  const [loanTerm, setLoanTerm] = useState<number>(30); // years
  const [monthlyRent, setMonthlyRent] = useState<number>(1500);

  // Construction inputs
  const [length, setLength] = useState<number>(10); // ft or meters
  const [width, setWidth] = useState<number>(10);
  const [depth, setDepth] = useState<number>(4); // inches or cm
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('imperial');

  // Multi-purpose calculator logic
  const calculationResults = useMemo(() => {
    const p = price * (1 - downPaymentPct / 100);
    const r = interestRate / 12 / 100;
    const n = loanTerm * 12;

    switch (activeTab) {
      case 'home-loan-emi-calculator':
      case 'mortgage-calculator':
        if (r === 0) return { emi: parseFloat((p / n).toFixed(2)), total: p, interest: 0 };
        const emi = (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        const total = emi * n;
        return {
          emi: parseFloat(emi.toFixed(2)),
          total: Math.round(total),
          interest: Math.round(total - p),
        };
      case 'property-tax-calculator':
        const tax = price * 0.012; // average 1.2% tax rate
        return { annualTax: Math.round(tax), monthlyTax: Math.round(tax / 12) };
      case 'rent-vs-buy-calculator':
        const buyCost = price + (price * 0.05); // including buying fees
        const rentCost = monthlyRent * 12 * loanTerm;
        return { buyCost: Math.round(buyCost), rentCost: Math.round(rentCost), decision: buyCost < rentCost ? 'Buy' : 'Rent' };
      case 'down-payment-calculator':
        const downAmt = price * (downPaymentPct / 100);
        const closingCost = price * 0.03;
        return { downAmt: Math.round(downAmt), closingCost: Math.round(closingCost), totalCashNeeded: Math.round(downAmt + closingCost) };
      case 'rental-yield-calculator':
        const annualRent = monthlyRent * 12;
        const grossYield = (annualRent / price) * 100;
        return { grossYield: parseFloat(grossYield.toFixed(2)), annualRent };
      case 'property-appreciation-calculator':
        const futureVal = price * Math.pow(1 + 0.05, loanTerm); // 5% average appreciation
        return { futureVal: Math.round(futureVal), gain: Math.round(futureVal - price) };
      case 'construction-cost-calculator':
        const baseCost = length * width * 150; // $150 per sq ft
        return { totalCost: Math.round(baseCost) };
      case 'home-renovation-calculator':
        const floorCost = length * width * 8; // $8 per sq ft
        const paintCost = (length + width) * 2 * 10 * 3; // $3 per sq ft walls
        return { totalCost: Math.round(floorCost + paintCost) };
      case 'interior-cost-calculator':
        const intCost = length * width * 95; // $95 per sq ft standard interior
        return { totalCost: Math.round(intCost) };

      // Materials section
      case 'concrete-calculator':
        // Calculate concrete volume
        const volCuFt = length * width * (depth / 12);
        const volCuYd = volCuFt / 27;
        const cementBags = Math.ceil(volCuFt * 0.22);
        return { volume: parseFloat(volCuYd.toFixed(2)), cementBags };
      case 'brick-calculator':
        const wallArea = length * width; // length * height
        const bricksCount = Math.ceil(wallArea * 12); // ~12 bricks per sq ft for 4" wall
        const bricksCement = Math.ceil(bricksCount * 0.02);
        return { bricksCount, cementBags: bricksCement };
      case 'paint-calculator':
        const area = length * width; // wall area
        const liters = Math.ceil(area / 100); // 1 liter per 100 sq ft
        return { area, liters };
      case 'tile-calculator':
        const floorArea = length * width;
        const tilesCount = Math.ceil(floorArea * 1.1); // Including 10% wastage
        return { floorArea, tilesCount };
      case 'steel-weight-calculator':
        // length is diameter in mm, width is rod length in meters
        const weight = (Math.pow(length, 2) / 162) * width;
        return { weight: parseFloat(weight.toFixed(2)) };
      case 'excavation-calculator':
        const excVol = length * width * (depth / 3.28); // to cubic meters
        return { volume: parseFloat(excVol.toFixed(2)) };
      case 'plaster-calculator':
        const plasArea = length * width;
        const plasCement = Math.ceil(plasArea * 0.08);
        return { area: plasArea, cementBags: plasCement };
      case 'aggregate-calculator':
        const aggWeight = length * width * (depth / 12) * 0.05; // in tons
        return { weight: parseFloat(aggWeight.toFixed(2)) };
      default:
        return {};
    }
  }, [activeTab, price, downPaymentPct, interestRate, loanTerm, monthlyRent, length, width, depth]);

  const copyText = useMemo(() => {
    return `Tool: ${activeTab}\nResults: ${JSON.stringify(calculationResults, null, 2)}`;
  }, [activeTab, calculationResults]);

  return (
    <div className="space-y-6">
      {/* Tab Switchers */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['home-loan-emi-calculator', '🏠 Loan EMI'],
            ['property-tax-calculator', '🏛️ Prop Tax'],
            ['rent-vs-buy-calculator', '⚖️ Rent vs Buy'],
            ['down-payment-calculator', '💰 Down Pay'],
            ['mortgage-calculator', '🏦 Mortgage'],
            ['rental-yield-calculator', '📈 Rental Yield'],
            ['property-appreciation-calculator', '📈 Growth'],
            ['construction-cost-calculator', '🏗️ Build Cost'],
            ['home-renovation-calculator', '🛠️ Remodel'],
            ['interior-cost-calculator', '🛋️ Interior'],
            ['concrete-calculator', '🧱 Concrete'],
            ['cement-calculator', '🧱 Cement'],
            ['sand-calculator', '🏜️ Sand'],
            ['brick-calculator', '🧱 Bricks'],
            ['tile-calculator', '⏹️ Tiles'],
            ['paint-calculator', '🎨 Paint'],
            ['steel-weight-calculator', '⛓️ Rebar Steel'],
            ['excavation-calculator', '🚜 Excavation'],
            ['plaster-calculator', '🧱 Plaster'],
            ['aggregate-calculator', '💎 Gravel Aggregate'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => {
              router.push('/tools/' + tab);
            }}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Variables Panel
          </h3>

          <div className="space-y-4">
            {/* Display financial sliders for loan/real estate tabs */}
            {!['concrete-calculator', 'cement-calculator', 'sand-calculator', 'brick-calculator', 'tile-calculator', 'paint-calculator', 'steel-weight-calculator', 'excavation-calculator', 'plaster-calculator', 'aggregate-calculator'].includes(activeTab) ? (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Property Value</span>
                    <span>{currencySymbol}{price.toLocaleString()}</span>
                  </div>
                  <input type="range" min="10000" max="2000000" step="5000" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Down Payment (%)</span>
                    <span>{downPaymentPct}%</span>
                  </div>
                  <input type="range" min="0" max="80" value={downPaymentPct} onChange={(e) => setDownPaymentPct(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Interest Rate (%)</span>
                    <span>{interestRate}%</span>
                  </div>
                  <input type="range" min="1" max="15" step="0.1" value={interestRate} onChange={(e) => setInterestRate(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Loan Term (Years)</span>
                    <span>{loanTerm} Years</span>
                  </div>
                  <input type="range" min="5" max="40" value={loanTerm} onChange={(e) => setLoanTerm(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                {activeTab === 'rent-vs-buy-calculator' && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <span>Monthly Rent</span>
                      <span>{currencySymbol}{monthlyRent}</span>
                    </div>
                    <input type="range" min="300" max="10000" step="100" value={monthlyRent} onChange={(e) => setMonthlyRent(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                )}
              </div>
            ) : (
              // Materials input panel
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>{activeTab === 'steel-weight-calculator' ? 'Diameter (mm)' : 'Length (ft)'}</span>
                    <span>{length}</span>
                  </div>
                  <input type="range" min="1" max="100" value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>{activeTab === 'steel-weight-calculator' ? 'Rod Length (m)' : 'Width (ft)'}</span>
                    <span>{width}</span>
                  </div>
                  <input type="range" min="1" max="100" value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                {!['steel-weight-calculator', 'paint-calculator', 'tile-calculator', 'plaster-calculator'].includes(activeTab) && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <span>Thickness / Depth (inches)</span>
                      <span>{depth}</span>
                    </div>
                    <input type="range" min="1" max="24" value={depth} onChange={(e) => setDepth(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs h-full flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Calculated Metrics
              </span>

              {/* Render dynamic outputs */}
              <div className="mt-4 space-y-3 font-sans text-xs">
                {Object.entries(calculationResults).map(([key, val]) => (
                  <div key={key} className="flex justify-between border-b border-indigo-100/50 pb-2">
                    <span className="text-slate-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="font-bold text-slate-800">
                      {typeof val === 'number' ? (key.toLowerCase().includes('pct') || key.toLowerCase().includes('yield') ? `${val}%` : `${currencySymbol}${val.toLocaleString()}`) : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
