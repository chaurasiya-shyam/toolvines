'use client';

import { numberLocale } from '@/lib/currency-detection';
import { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid, ReferenceDot } from 'recharts';
import { Zap } from 'lucide-react';
import { useCurrency } from '@/lib/contexts/CurrencyContext';
import { ResultsCard } from '@/components/tools/shared/ResultsCard';
import { ShareCard } from '@/components/tools/shared/ShareCard';
import { trackCalculate, trackToolView } from '@/lib/analytics';

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function EvVsPetrolSimulator({ tool }: ToolRendererProps) {
  const { currencySymbol, currencyCode } = useCurrency();
  const [isMounted, setIsMounted] = useState(false);

  // Set India-relevant defaults if INR is active
  const isIndia = currencyCode === 'INR';

  // Vehicle Prices
  const [petrolPrice, setPetrolPrice] = useState<number>(isIndia ? 1000000 : 25000); // 10 Lakhs or $25k
  const [evPrice, setEvPrice] = useState<number>(isIndia ? 1300000 : 32000);     // 13 Lakhs or $32k

  // Fuel / Charging rates
  const [fuelPricePerLiter, setFuelPricePerLiter] = useState<number>(isIndia ? 104 : 3.5); // 104 Rs/L or $3.5/gal
  const [elecRatePerKwh, setElecRatePerKwh] = useState<number>(isIndia ? 8 : 0.16);       // 8 Rs/unit or $0.16/kWh

  // Efficiencies
  const [petrolMileage, setPetrolMileage] = useState<number>(isIndia ? 15 : 28);       // 15 km/L or 28 MPG
  const [evBatterySize, setEvBatterySize] = useState<number>(40); // 40 kWh
  const [evRange, setEvRange] = useState<number>(300);           // 300 km or miles

  // Usage
  const [annualDistance, setAnnualDistance] = useState<number>(isIndia ? 15000 : 12000); // 15,000 km or 12,000 miles

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      trackToolView('ev-savings-calculator', 'EV vs Petrol Simulator');
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Calculation Logic
  const results = useMemo(() => {
    const distance = annualDistance;

    // Running cost per unit distance (km or mile)
    // Petrol cost per km/mile
    const petrolRunningCostPerUnit = petrolMileage > 0 ? (fuelPricePerLiter / petrolMileage) : 0;
    
    // EV cost per km/mile = (Battery Size * Elec Rate) / Range
    const evRunningCostPerUnit = evRange > 0 ? ((evBatterySize * elecRatePerKwh) / evRange) : 0;

    const annualPetrolRunningCost = distance * petrolRunningCostPerUnit;
    const annualEvRunningCost = distance * evRunningCostPerUnit;
    const annualSavings = annualPetrolRunningCost - annualEvRunningCost;

    // Upfront premium of EV
    const evPremium = evPrice - petrolPrice;

    // Breakeven distance/years calculation
    let breakevenYears = 0;
    let breakevenDistance = 0;
    if (annualSavings > 0) {
      breakevenYears = evPremium / annualSavings;
      breakevenDistance = breakevenYears * distance;
    }

    // Generate cumulative costs over 5 years
    const chartData = [];
    let breakevenChartPoint: { year: number; cost: number } | null = null;

    for (let y = 0; y <= 5; y++) {
      const petrolCumulative = petrolPrice + (annualPetrolRunningCost * y);
      const evCumulative = evPrice + (annualEvRunningCost * y);

      chartData.push({
        year: y,
        petrolCost: Math.round(petrolCumulative),
        evCost: Math.round(evCumulative),
      });

      // Simple interpolation/check for visual breakeven dot on chart
      if (y > 0 && !breakevenChartPoint) {
        const prevP = petrolPrice + (annualPetrolRunningCost * (y - 1));
        const prevE = evPrice + (annualEvRunningCost * (y - 1));
        
        // Check if crossover happened in this year interval
        if ((prevE > prevP && evCumulative <= petrolCumulative)) {
          // Approximate the exact crossover year fraction
          const slopeP = annualPetrolRunningCost;
          const slopeE = annualEvRunningCost;
          const crossYearFraction = (petrolPrice - evPrice) / (slopeE - slopeP);
          const crossCost = petrolPrice + (slopeP * crossYearFraction);

          if (crossYearFraction >= 0 && crossYearFraction <= 5) {
            breakevenChartPoint = {
              year: parseFloat(crossYearFraction.toFixed(1)),
              cost: Math.round(crossCost),
            };
          }
        }
      }
    }

    return {
      chartData,
      petrolCostPerUnit: petrolRunningCostPerUnit,
      evCostPerUnit: evRunningCostPerUnit,
      annualPetrolRunningCost,
      annualEvRunningCost,
      annualSavings,
      evPremium,
      breakevenYears: parseFloat(breakevenYears.toFixed(1)),
      breakevenDistance: Math.round(breakevenDistance),
      breakevenPoint: breakevenChartPoint,
    };
  }, [
    petrolPrice,
    evPrice,
    fuelPricePerLiter,
    elecRatePerKwh,
    petrolMileage,
    evBatterySize,
    evRange,
    annualDistance,
  ]);

  const handleCalculate = () => {
    trackCalculate('ev-savings-calculator', {
      petrolPrice,
      evPrice,
      fuelPrice: fuelPricePerLiter,
      elecRate: elecRatePerKwh,
      annualDistance,
      breakevenYears: results?.breakevenYears,
    });
  };

  const copyText = useMemo(() => {
    if (!results) return '';
    return `EV vs Petrol Simulator Results\n` +
      `Petrol Vehicle Price: ${currencySymbol}${petrolPrice.toLocaleString(numberLocale(currencySymbol))}\n` +
      `EV Price: ${currencySymbol}${evPrice.toLocaleString(numberLocale(currencySymbol))}\n` +
      `EV Premium: ${currencySymbol}${results.evPremium.toLocaleString(numberLocale(currencySymbol))}\n` +
      `Annual Savings: ${currencySymbol}${results.annualSavings.toLocaleString(numberLocale(currencySymbol))}\n` +
      `Breakeven Point: ${results.breakevenYears} years (${results.breakevenDistance.toLocaleString(numberLocale(currencySymbol))} ${isIndia ? 'km' : 'miles'})`;
  }, [results, petrolPrice, evPrice, currencySymbol, isIndia]);

  const queryParams = useMemo(() => {
    return {
      tool: 'ev-savings-calculator',
      pPrice: petrolPrice,
      ePrice: evPrice,
      fPrice: fuelPricePerLiter,
      eRate: elecRatePerKwh,
      dist: annualDistance,
    };
  }, [petrolPrice, evPrice, fuelPricePerLiter, elecRatePerKwh, annualDistance]);

  const ogParams = useMemo(() => {
    return {
      title: 'EV vs Petrol Simulator',
      val1: 'Breakeven Timeline',
      num1: results ? `${results.breakevenYears} Years` : '',
      val2: 'Net Annual Savings',
      num2: results ? `${currencySymbol}${results.annualSavings.toLocaleString(numberLocale(currencySymbol))}` : '',
      val3: 'EV Price Premium',
      num3: results ? `${currencySymbol}${results.evPremium.toLocaleString(numberLocale(currencySymbol))}` : '',
    };
  }, [results, currencySymbol]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3">
            Your details
          </h3>

          {/* Upfront Prices */}
          <div className="grid gap-4 grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="petrol-price-in">
                Petrol Vehicle Cost ({currencySymbol})
              </label>
              <input
                id="petrol-price-in"
                type="number" placeholder="0"
                value={petrolPrice === 0 ? '' : petrolPrice}
                onChange={(e) => {
                  setPetrolPrice(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="ev-price-in">
                EV Upfront Cost ({currencySymbol})
              </label>
              <input
                id="ev-price-in"
                type="number" placeholder="0"
                value={evPrice === 0 ? '' : evPrice}
                onChange={(e) => {
                  setEvPrice(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {/* Running settings */}
          <div className="grid gap-4 grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="fuel-price-in">
                Petrol Price ({currencySymbol}/{isIndia ? 'L' : 'gal'})
              </label>
              <input
                id="fuel-price-in"
                type="number" placeholder="0"
                step="0.1"
                value={fuelPricePerLiter === 0 ? '' : fuelPricePerLiter}
                onChange={(e) => {
                  setFuelPricePerLiter(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="elec-price-in">
                Electricity Price ({currencySymbol}/unit)
              </label>
              <input
                id="elec-price-in"
                type="number" placeholder="0"
                step="0.1"
                value={elecRatePerKwh === 0 ? '' : elecRatePerKwh}
                onChange={(e) => {
                  setElecRatePerKwh(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {/* Efficiencies */}
          <div className="grid gap-4 grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="petrol-mileage-in">
                Petrol Mileage ({isIndia ? 'km/L' : 'MPG'})
              </label>
              <input
                id="petrol-mileage-in"
                type="number" placeholder="0"
                value={petrolMileage === 0 ? '' : petrolMileage}
                onChange={(e) => {
                  setPetrolMileage(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="ev-range-in">
                EV Range ({isIndia ? 'km' : 'miles'})
              </label>
              <input
                id="ev-range-in"
                type="number" placeholder="0"
                value={evRange === 0 ? '' : evRange}
                onChange={(e) => {
                  setEvRange(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {/* EV Battery size */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5 dark:text-slate-400">
              <label htmlFor="ev-battery">EV Battery Capacity (kWh)</label>
              <span className="text-slate-800 dark:text-slate-200">{evBatterySize} kWh</span>
            </div>
            <input
              id="ev-battery"
              type="range"
              min="10"
              max="120"
              step="1"
              value={evBatterySize}
              onChange={(e) => {
                setEvBatterySize(Number(e.target.value));
                handleCalculate();
              }}
              className="w-full accent-indigo-600"
            />
          </div>

          {/* Annual Running */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5 dark:text-slate-400">
              <label htmlFor="annual-dist">Annual Running Distance ({isIndia ? 'km' : 'miles'})</label>
              <span className="text-slate-800 dark:text-slate-200">{annualDistance.toLocaleString(numberLocale(currencySymbol))} {isIndia ? 'km' : 'mi'}</span>
            </div>
            <input
              id="annual-dist"
              type="range"
              min="2000"
              max="50000"
              step="1000"
              value={annualDistance}
              onChange={(e) => {
                setAnnualDistance(Number(e.target.value));
                handleCalculate();
              }}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        {/* Right Outputs Panel */}
        <div className="lg:col-span-7 space-y-6">
          {results && (
            <>
              <ResultsCard
                title="EV Cost Recovery Projection"
                subtitle={`Based on driving ${annualDistance.toLocaleString(numberLocale(currencySymbol))} ${isIndia ? 'km' : 'miles'} annually`}
                metrics={[
                  {
                    label: 'EV Recovery Timeline',
                    value: results.annualSavings > 0 
                      ? `${results.breakevenYears} Years (${results.breakevenDistance.toLocaleString(numberLocale(currencySymbol))} ${isIndia ? 'km' : 'mi'})`
                      : 'Never (EV running costs higher or no price gap)',
                    isPrimary: true,
                  },
                  {
                    label: 'Net Annual Savings',
                    value: `${currencySymbol}${results.annualSavings.toLocaleString(numberLocale(currencySymbol))}`,
                    isProfit: results.annualSavings > 0,
                  },
                  {
                    label: `EV Price Premium`,
                    value: `${currencySymbol}${results.evPremium.toLocaleString(numberLocale(currencySymbol))}`,
                  },
                ]}
                chart={
                  isMounted ? (
                    <div className="space-y-4">
                      {results.annualSavings > 0 ? (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
                          <Zap className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Breakeven reaches at {results.breakevenYears} years</span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold text-red-800 dark:bg-red-950/30 dark:text-red-400 border border-red-100 dark:border-red-900/30">
                          <span>With these numbers, the extra cost is not recovered</span>
                        </div>
                      )}
                      <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={results.chartData}
                            margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                              dataKey="year"
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 10, fill: '#64748b' }}
                              label={{ value: 'Years', position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 10 }}
                            />
                            <YAxis
                              tickLine={false}
                              axisLine={false}
                              tickFormatter={(v: number) => `${currencySymbol}${v >= 10000000 ? `${(v/10000000).toFixed(0)}Cr` : v >= 100000 ? `${(v/100000).toFixed(0)}L` : `${(v/1000).toFixed(0)}k`}`}
                              tick={{ fontSize: 10, fill: '#64748b' }}
                            />
                            <Tooltip
                              formatter={(value: any) => [`${currencySymbol}${Number(value).toLocaleString(numberLocale(currencySymbol))}`]}
                              labelFormatter={(label: string | number) => `Year ${label}`}
                              contentStyle={{
                                backgroundColor: '#1e293b',
                                border: 'none',
                                borderRadius: '12px',
                                color: '#fff',
                                fontSize: '11px',
                              }}
                            />
                            <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px' }} />
                            <Line
                              name="Petrol Vehicle Total Cumulative Cost"
                              type="monotone"
                              dataKey="petrolCost"
                              stroke="#ef4444"
                              strokeWidth={2.5}
                              dot={{ r: 3 }}
                              activeDot={{ r: 5 }}
                            />
                            <Line
                              name="EV Total Cumulative Cost"
                              type="monotone"
                              dataKey="evCost"
                              stroke="#10b981"
                              strokeWidth={2.5}
                              dot={{ r: 3 }}
                              activeDot={{ r: 5 }}
                            />
                            {results.breakevenPoint && (
                              <ReferenceDot
                                x={results.breakevenPoint.year}
                                y={results.breakevenPoint.cost}
                                r={6}
                                fill="#0ea5e9"
                                stroke="#fff"
                                strokeWidth={2}
                                label={{
                                  value: `Breakeven: ${results.breakevenPoint.year} Yrs`,
                                  position: 'top',
                                  fill: '#0ea5e9',
                                  fontSize: 10,
                                  fontWeight: 'bold',
                                }}
                              />
                            )}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : (
                    <div className="h-[250px] w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 rounded-xl animate-pulse text-xs text-slate-400">
                      Loading interactive comparison chart...
                    </div>
                  )
                }
                copyValue={copyText}
              />

              <ShareCard
                toolId="ev-savings-calculator"
                title="EV vs Petrol Simulator"
                queryParams={queryParams}
                ogParams={ogParams}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
