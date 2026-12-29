'use client';

import { useRupeeDefaults } from '@/lib/hooks/useRupeeDefaults';
import { parseRate, parseYears } from '@/lib/finance/limits';
import { numberLocale } from '@/lib/currency-detection';
import { useState, useEffect, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useCurrency } from '@/lib/contexts/CurrencyContext';
import { ResultsCard } from '@/components/tools/shared/ResultsCard';
import { ShareCard } from '@/components/tools/shared/ShareCard';
import { trackCalculate, trackToolView } from '@/lib/analytics';

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function RentVsBuySimulator({ tool }: ToolRendererProps) {
  const { currencySymbol, currencyCode } = useCurrency();
  const [isMounted, setIsMounted] = useState(false);

  // Financial inputs
  const [homePrice, setHomePrice] = useState<number>(300000);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [mortgageRate, setMortgageRate] = useState<number>(6.5);
  const [loanTerm, setLoanTerm] = useState<number>(30); // years
  
  const [monthlyRent, setMonthlyRent] = useState<number>(1500);
  const [rentInflation, setRentInflation] = useState<number>(3); // 3% annual rent hike
  
  // Advanced parameters
  const [homeAppreciation, setHomeAppreciation] = useState<number>(4); // 4% annual home growth
  const [taxAndMaint, setTaxAndMaint] = useState<number>(2); // 2% annual tax + maintenance
  const [investmentReturn, setInvestmentReturn] = useState<number>(8); // 8% stock returns (for renter's savings/down payment opportunity)

  useRupeeDefaults(() => {
    if (window.location.search) return; // Keep the amounts from a shared link.
    setHomePrice(6000000);
    setMonthlyRent(18000);
    setMortgageRate(8.5);
    setLoanTerm(20);
    setRentInflation(5);
    setHomeAppreciation(5);
    setTaxAndMaint(1);
    setInvestmentReturn(10);
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      trackToolView('rent-vs-buy-calculator', 'Rent vs Buy Simulator');
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Simulator Logic
  const results = useMemo(() => {
    const P = homePrice;
    const dpPct = downPaymentPct / 100;
    const rRate = mortgageRate / 100;
    const term = loanTerm;
    const initialRent = monthlyRent;
    const rentHike = rentInflation / 100;
    const homeHike = homeAppreciation / 100;
    const expPct = taxAndMaint / 100;
    const stockReturn = investmentReturn / 100;

    const downPayment = P * dpPct;
    const loanAmount = P - downPayment;

    // Monthly Mortgage calculation
    const monthlyRate = rRate / 12;
    const totalMonths = term * 12;
    let monthlyMortgage = 0;
    if (loanAmount > 0) {
      if (monthlyRate === 0) {
        monthlyMortgage = loanAmount / totalMonths;
      } else {
        monthlyMortgage = (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) / 
                          (Math.pow(1 + monthlyRate, totalMonths) - 1);
      }
    }

    const yearlyData = [];
    
    // Renter details
    let renterStocks = downPayment; // Renter invests the down payment they saved instead of buying
    let currentRent = initialRent;

    // Buyer details
    let currentHomeValue = P;
    let currentLoanBalance = loanAmount;

    // Year 0 baseline
    yearlyData.push({
      year: 0,
      buyerNetWorth: Math.round(P - loanAmount - (P * 0.04)), // minus 4% buying closing costs
      renterNetWorth: Math.round(downPayment),
    });

    for (let y = 1; y <= term; y++) {
      // Annual changes
      currentHomeValue = currentHomeValue * (1 + homeHike);
      
      // Expenses for Buyer (Annual)
      const annualTaxMaint = currentHomeValue * expPct;
      const annualMortgage = monthlyMortgage * 12;
      const totalBuyerOutgoing = annualMortgage + annualTaxMaint;

      // Amortization tracking for Buyer
      for (let m = 1; m <= 12; m++) {
        const interestForMonth = currentLoanBalance * monthlyRate;
        const principalForMonth = Math.min(currentLoanBalance, monthlyMortgage - interestForMonth);
        currentLoanBalance = Math.max(0, currentLoanBalance - principalForMonth);
      }

      // Buyer Net Worth = Home Value - Remaining Loan Balance
      const buyerNetWorth = currentHomeValue - currentLoanBalance;

      // Expenses for Renter (Annual)
      const annualRentCost = currentRent * 12;
      
      // Renter Opportunity savings:
      // Renter difference = Buyer outgoing (mortgage + tax/maint) - Renter outgoing (rent)
      // If buyer outgoing is higher, renter saves the difference and invests it in stocks.
      // If rent is higher, renter has to draw down or save less.
      const diffSavings = totalBuyerOutgoing - annualRentCost;

      // Renter Stock compounding
      renterStocks = renterStocks * (1 + stockReturn) + diffSavings;
      
      // Rent increases at end of year
      currentRent = currentRent * (1 + rentHike);

      yearlyData.push({
        year: y,
        buyerNetWorth: Math.round(buyerNetWorth),
        renterNetWorth: Math.max(0, Math.round(renterStocks)),
      });
    }

    const finalVal = yearlyData[yearlyData.length - 1];
    const difference = Math.abs(finalVal.buyerNetWorth - finalVal.renterNetWorth);
    const decision = finalVal.buyerNetWorth > finalVal.renterNetWorth ? 'Buying' : 'Renting';
    
    return {
      chartData: yearlyData,
      buyerFinalNW: finalVal.buyerNetWorth,
      renterFinalNW: finalVal.renterNetWorth,
      difference,
      decision,
    };
  }, [
    homePrice,
    downPaymentPct,
    mortgageRate,
    loanTerm,
    monthlyRent,
    rentInflation,
    homeAppreciation,
    taxAndMaint,
    investmentReturn,
  ]);

  const handleCalculate = () => {
    trackCalculate('rent-vs-buy-calculator', {
      homePrice,
      downPaymentPct,
      mortgageRate,
      loanTerm,
      monthlyRent,
      decision: results?.decision,
    });
  };

  const copyText = useMemo(() => {
    if (!results) return '';
    return `Rent vs Buy Simulator Results\n` +
      `Home Purchase Price: ${currencySymbol}${homePrice.toLocaleString(numberLocale(currencySymbol))}\n` +
      `Monthly Rent Cost: ${currencySymbol}${monthlyRent.toLocaleString(numberLocale(currencySymbol))}\n` +
      `Duration: ${loanTerm} Years\n` +
      `Buyer Final Net Worth: ${currencySymbol}${results.buyerFinalNW.toLocaleString(numberLocale(currencySymbol))}\n` +
      `Renter Final Net Worth: ${currencySymbol}${results.renterFinalNW.toLocaleString(numberLocale(currencySymbol))}\n` +
      `Better Option: ${results.decision} (saves ${currencySymbol}${results.difference.toLocaleString(numberLocale(currencySymbol))})`;
  }, [results, homePrice, monthlyRent, loanTerm, currencySymbol]);

  const queryParams = useMemo(() => {
    return {
      tool: 'rent-vs-buy-calculator',
      p: homePrice,
      dp: downPaymentPct,
      r: mortgageRate,
      t: loanTerm,
      rent: monthlyRent,
    };
  }, [homePrice, downPaymentPct, mortgageRate, loanTerm, monthlyRent]);

  const ogParams = useMemo(() => {
    return {
      title: 'Rent vs Buy Simulator',
      val1: 'Verdict',
      num1: results ? `${results.decision} is Better` : '',
      val2: 'Net Savings Difference',
      num2: results ? `${currencySymbol}${results.difference.toLocaleString(numberLocale(currencySymbol))}` : '',
      val3: 'Buyer Final Net Worth',
      num3: results ? `${currencySymbol}${results.buyerFinalNW.toLocaleString(numberLocale(currencySymbol))}` : '',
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

          {/* Quick Scenario Presets */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Try:</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setHomePrice(250000);
                  setDownPaymentPct(20);
                  setMonthlyRent(1300);
                  setMortgageRate(6.5);
                  handleCalculate();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-700 dark:hover:text-indigo-400 text-[11px] font-semibold text-slate-600 dark:text-slate-300 transition"
              >
                Starter Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setHomePrice(450000);
                  setDownPaymentPct(20);
                  setMonthlyRent(2200);
                  setMortgageRate(6.5);
                  handleCalculate();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-700 dark:hover:text-indigo-400 text-[11px] font-semibold text-slate-600 dark:text-slate-300 transition"
              >
                Suburban Family
              </button>
              <button
                type="button"
                onClick={() => {
                  setHomePrice(750000);
                  setDownPaymentPct(20);
                  setMonthlyRent(3400);
                  setMortgageRate(6.5);
                  handleCalculate();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-700 dark:hover:text-indigo-400 text-[11px] font-semibold text-slate-600 dark:text-slate-300 transition"
              >
                Metro Condo
              </button>
            </div>
          </div>

          {/* Property Price */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5 dark:text-slate-400">
              <label htmlFor="home-price">Home Purchase Price</label>
              <span className="text-slate-800 dark:text-slate-200">{currencySymbol}{homePrice.toLocaleString(numberLocale(currencySymbol))}</span>
            </div>
            <input
              id="home-price"
              type="range"
              min="50000"
              max="2000000"
              step="10000"
              value={homePrice}
              onChange={(e) => {
                setHomePrice(Number(e.target.value));
                handleCalculate();
              }}
              className="w-full accent-indigo-600"
            />
          </div>

          {/* Down Payment */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5 dark:text-slate-400">
              <label htmlFor="down-payment">Down Payment (%)</label>
              <span className="text-slate-800 dark:text-slate-200">{downPaymentPct}% ({currencySymbol}{(homePrice * downPaymentPct / 100).toLocaleString(numberLocale(currencySymbol))})</span>
            </div>
            <input
              id="down-payment"
              type="range"
              min="5"
              max="80"
              step="1"
              value={downPaymentPct}
              onChange={(e) => {
                setDownPaymentPct(Number(e.target.value));
                handleCalculate();
              }}
              className="w-full accent-indigo-600"
            />
          </div>

          {/* Monthly Rent */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5 dark:text-slate-400">
              <label htmlFor="monthly-rent">Monthly Rent</label>
              <span className="text-slate-800 dark:text-slate-200">{currencySymbol}{monthlyRent.toLocaleString(numberLocale(currencySymbol))}</span>
            </div>
            <input
              id="monthly-rent"
              type="range"
              min="500"
              max="10000"
              step="100"
              value={monthlyRent}
              onChange={(e) => {
                setMonthlyRent(Number(e.target.value));
                handleCalculate();
              }}
              className="w-full accent-indigo-600"
            />
          </div>

          {/* Interest Rate & Loan Term */}
          <div className="grid gap-4 grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="mortgage-rate">
                Mortgage Rate (%)
              </label>
              <input
                id="mortgage-rate"
                type="number" placeholder="0"
                step="0.1"
                value={mortgageRate === 0 ? '' : mortgageRate}
                onChange={(e) => {
                  setMortgageRate(parseRate(e.target.value));
                  handleCalculate();
                }}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="loan-term">
                Loan Term (Years)
              </label>
              <input
                id="loan-term"
                type="number" placeholder="0"
                value={loanTerm === 0 ? '' : loanTerm}
                onChange={(e) => {
                  setLoanTerm(parseYears(e.target.value));
                  handleCalculate();
                }}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {/* Advanced Section */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              More options
            </h4>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5 dark:text-slate-400">
                <label htmlFor="home-appr">Annual Home Appreciation (%)</label>
                <span className="text-slate-700 dark:text-slate-300">{homeAppreciation}%</span>
              </div>
              <input
                id="home-appr"
                type="range"
                min="0"
                max="12"
                step="0.5"
                value={homeAppreciation}
                onChange={(e) => {
                  setHomeAppreciation(parseRate(e.target.value));
                  handleCalculate();
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5 dark:text-slate-400">
                <label htmlFor="stock-ret">Return if you invest the money instead (%)</label>
                <span className="text-slate-700 dark:text-slate-300">{investmentReturn}%</span>
              </div>
              <input
                id="stock-ret"
                type="range"
                min="2"
                max="15"
                step="0.5"
                value={investmentReturn}
                onChange={(e) => {
                  setInvestmentReturn(parseRate(e.target.value));
                  handleCalculate();
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="grid gap-4 grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="rent-inf">
                  Rent Inflation (%)
                </label>
                <input
                  id="rent-inf"
                  type="number" placeholder="0"
                  step="0.1"
                  value={rentInflation === 0 ? '' : rentInflation}
                  onChange={(e) => {
                    setRentInflation(parseRate(e.target.value));
                    handleCalculate();
                  }}
                  className="w-full text-xs border border-slate-200 rounded-xl p-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="tax-maint">
                  Property Tax & Maint (%)
                </label>
                <input
                  id="tax-maint"
                  type="number" placeholder="0"
                  step="0.1"
                  value={taxAndMaint === 0 ? '' : taxAndMaint}
                  onChange={(e) => {
                    setTaxAndMaint(parseRate(e.target.value));
                    handleCalculate();
                  }}
                  className="w-full text-xs border border-slate-200 rounded-xl p-2 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Outputs Panel */}
        <div className="lg:col-span-7 space-y-6">
          {results && (
            <>
              <ResultsCard
                title="Simulation Verdict"
                subtitle={`Projection over ${loanTerm} years comparison`}
                metrics={[
                  {
                    label: `Verdict: ${results.decision} Saves You`,
                    value: `${currencySymbol}${results.difference.toLocaleString(numberLocale(currencySymbol))}`,
                    isPrimary: true,
                    isProfit: true,
                  },
                  {
                    label: 'Buying Final Net Worth',
                    value: `${currencySymbol}${results.buyerFinalNW.toLocaleString(numberLocale(currencySymbol))}`,
                  },
                  {
                    label: 'Renting Final Net Worth',
                    value: `${currencySymbol}${results.renterFinalNW.toLocaleString(numberLocale(currencySymbol))}`,
                  },
                ]}
                chart={
                  isMounted ? (
                    <div className="space-y-4">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/30">
                        <TrendingUp className="h-3.5 w-3.5" />
                        <span>Recommended Option: {results.decision}</span>
                      </div>
                      <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={results.chartData}
                            margin={{ top: 10, right: 5, left: 10, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="colorBuyer" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.0}/>
                              </linearGradient>
                              <linearGradient id="colorRenter" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                              </linearGradient>
                            </defs>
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
                              tickFormatter={(v: number) => {
                                if (currencyCode === 'INR') {
                                  return `${currencySymbol}${v >= 10000000 ? `${(v / 10000000).toFixed(1)}Cr` : v >= 100000 ? `${(v / 100000).toFixed(0)}L` : `${(v / 1000).toFixed(0)}k`}`;
                                }
                                return `${currencySymbol}${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`;
                              }}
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
                            <Area
                              name="Buyer Net Worth"
                              type="monotone"
                              dataKey="buyerNetWorth"
                              stroke="#0ea5e9"
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill="url(#colorBuyer)"
                            />
                            <Area
                              name="Renter Net Worth"
                              type="monotone"
                              dataKey="renterNetWorth"
                              stroke="#10b981"
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill="url(#colorRenter)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : (
                    <div className="h-[250px] w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 rounded-xl animate-pulse text-xs text-slate-400">
                      Loading comparison chart...
                    </div>
                  )
                }
                copyValue={copyText}
              />

              <ShareCard
                toolId="rent-vs-buy-calculator"
                title="Rent vs Buy Simulator"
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
