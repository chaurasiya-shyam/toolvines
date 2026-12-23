'use client';

import { parseRate, parseYears } from '@/lib/finance/limits';
import { numberLocale } from '@/lib/currency-detection';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AreaChart, Area, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Info, HelpCircle, TrendingUp, DollarSign } from 'lucide-react';
import { useCurrency } from '@/lib/contexts/CurrencyContext';
import { ResultsCard } from '@/components/tools/shared/ResultsCard';
import { ShareCard } from '@/components/tools/shared/ShareCard';
import { trackCalculate, trackToolView } from '@/lib/analytics';
import { useToast } from '@/lib/hooks/useToast';

// Zod schema for input validation
const inputSchema = z.object({
  principal: z.number().min(0, 'Principal must be positive'),
  rate: z.number().min(0.1, 'Rate must be at least 0.1%').max(100, 'Rate cannot exceed 100%'),
  tenure: z.number().min(1, 'Tenure must be at least 1 year').max(50, 'Tenure cannot exceed 50 years'),
  monthlyContribution: z.number().min(0, 'Monthly addition must be positive'),
  compoundingFrequency: z.coerce.number(),
  inflationRate: z.number().min(0).max(25),
});

type FormInputs = z.infer<typeof inputSchema>;

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function CompoundInterestSimulator({ tool }: ToolRendererProps) {
  const preset = useToolPreset();
  const { currencySymbol, currencyCode } = useCurrency();
  const [isMounted, setIsMounted] = useState(false);
  const startsSimple = readToolQuery(preset).get('compounding') === 'simple';
  const [mode, setMode] = useState<'sip' | 'lumpsum'>(startsSimple ? 'lumpsum' : 'sip');
  const [adjustInflation, setAdjustInflation] = useState(false);

  // Initialize form with defaults based on mode
  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormInputs>({
    defaultValues: {
      principal: 10000,
      rate: 10,
      tenure: 10,
      monthlyContribution: 5000,
      compoundingFrequency: startsSimple ? 0 : 12,
      inflationRate: 6, // 6% average inflation
    },
  });

  // Safe client-side mount state
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      trackToolView('compound-interest-calculator', 'Compound Interest Simulator');
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // eslint-disable-next-line react-hooks/incompatible-library
  const formValues = watch();

  // Calculation Logic
  const results = useMemo(() => {
    // Basic fallback parsing if form is invalid or values are undefined
    // Empty number fields arrive as NaN, and a mistyped tenure must not run a huge loop.
    const num = (value: unknown) => Number(value) || 0;
    const P = num(formValues.principal);
    const r = parseRate(num(formValues.rate)) / 100;
    const t = parseYears(num(formValues.tenure), 50);
    const n = Number(formValues.compoundingFrequency ?? 12);
    const monthlyAdd = mode === 'sip' ? num(formValues.monthlyContribution) : 0;
    const infRate = adjustInflation ? parseRate(num(formValues.inflationRate)) / 100 : 0;

    if (t <= 0) return null;

    const yearlyData = [];
    let balance = P;
    let totalInvested = P;

    // Initial year 0
    yearlyData.push({
      year: 0,
      invested: Math.round(totalInvested),
      interest: 0,
      wealth: Math.round(balance),
      purchasingPower: Math.round(balance),
    });

    const totalMonths = t * 12;
    let milestoneDetected: string | null = null;
    
    // Choose milestone threshold based on currency
    const milestoneThresholds = currencyCode === 'INR' 
      ? [100000, 1000000, 5000000, 10000000] // 1L, 10L, 50L, 1Cr
      : [10000, 100000, 500000, 1000000];   // $10k, $100k, $500k, $1M

    for (let m = 1; m <= totalMonths; m++) {
      // Monthly contributions occur at start of each month
      balance += monthlyAdd;
      totalInvested += monthlyAdd;

      if (n === 0) {
        // Simple interest: earned on the money put in, never on earlier interest.
        balance += (totalInvested * r) / 12;
      } else if (m % (12 / n) === 0) {
        const interest = balance * (r / n);
        balance += interest;
      }

      // Record state at the end of each year
      if (m % 12 === 0) {
        const year = m / 12;
        const interestEarned = Math.max(0, balance - totalInvested);

        // Inflation adjustment discount factor: 1 / (1 + inf)^year
        const inflationFactor = Math.pow(1 + infRate, year);
        const adjustedWealth = balance / inflationFactor;

        yearlyData.push({
          year,
          invested: Math.round(totalInvested),
          interest: Math.round(interestEarned),
          wealth: Math.round(balance),
          purchasingPower: Math.round(adjustedWealth),
        });

        // Milestone logging
        for (const threshold of milestoneThresholds) {
          if (balance >= threshold && !milestoneDetected) {
            const formattedVal = threshold >= 100000 && currencyCode === 'INR'
              ? `${currencySymbol}${(threshold / 100000).toFixed(0)}L`
              : `${currencySymbol}${(threshold / 1000).toFixed(0)}k`;
            milestoneDetected = `${formattedVal} reached in Year ${year}`;
          }
        }
      }
    }

    const finalVal = yearlyData[yearlyData.length - 1];
    const totalGains = Math.max(0, finalVal.wealth - finalVal.invested);
    const investedPct = finalVal.wealth > 0 ? Math.round((finalVal.invested / finalVal.wealth) * 100) : 50;
    const gainsPct = 100 - investedPct;

    return {
      chartData: yearlyData,
      totalInvested: finalVal.invested,
      maturityValue: finalVal.wealth,
      interestGains: totalGains,
      investedPct,
      gainsPct,
      purchasingPowerValue: finalVal.purchasingPower,
      milestone: milestoneDetected,
    };
  }, [formValues, mode, adjustInflation, currencyCode, currencySymbol]);

  const { success } = useToast();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [simulationIndex, setSimulationIndex] = useState<number | null>(null);
  const simulationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
      }
    };
  }, []);

  // progressive slice of chart data
  const chartData = useMemo(() => {
    if (!results) return [];
    if (simulationIndex === null) return results.chartData;
    return results.chartData.slice(0, simulationIndex + 1);
  }, [results, simulationIndex]);

  // Track calculations submitted on manual submit button trigger (or input changes via callback)
  const handleFormSubmit = (data: FormInputs) => {
    trackCalculate('compound-interest-calculator', {
      mode,
      adjust_inflation: adjustInflation,
      principal: data.principal,
      rate: data.rate,
      tenure: data.tenure,
      monthlyContribution: data.monthlyContribution,
    });

    if (!results) return;

    // Clear any existing animation timer
    if (simulationTimerRef.current) {
      clearInterval(simulationTimerRef.current);
    }

    // Scroll results into view
    if (resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    let current = 0;
    const totalPoints = results.chartData.length;
    setSimulationIndex(0);

    // Calculate step interval to complete total animation in ~1000ms
    const intervalTime = Math.max(25, Math.min(80, Math.round(1000 / totalPoints)));

    simulationTimerRef.current = setInterval(() => {
      current += 1;
      if (current >= totalPoints) {
        if (simulationTimerRef.current) clearInterval(simulationTimerRef.current);
        simulationTimerRef.current = null;
        setSimulationIndex(null);
        success('Simulation completed successfully!');
      } else {
        setSimulationIndex(current);
      }
    }, intervalTime);
  };

  const copyText = useMemo(() => {
    if (!results) return '';
    return `Compound Interest Results (${mode.toUpperCase()})\n` +
      `Initial Principal: ${currencySymbol}${formValues.principal?.toLocaleString(numberLocale(currencySymbol))}\n` +
      (mode === 'sip' ? `Monthly Contribution: ${currencySymbol}${formValues.monthlyContribution?.toLocaleString(numberLocale(currencySymbol))}\n` : '') +
      `Annual Interest Rate: ${formValues.rate}%\n` +
      `Tenure: ${formValues.tenure} Years\n` +
      `Total Capital Invested: ${currencySymbol}${results.totalInvested.toLocaleString(numberLocale(currencySymbol))}\n` +
      `Interest Earned: ${currencySymbol}${results.interestGains.toLocaleString(numberLocale(currencySymbol))}\n` +
      `Total Future Value: ${currencySymbol}${results.maturityValue.toLocaleString(numberLocale(currencySymbol))}\n` +
      (adjustInflation ? `Inflation Adjusted Value: ${currencySymbol}${results.purchasingPowerValue.toLocaleString(numberLocale(currencySymbol))}` : '');
  }, [results, formValues, mode, adjustInflation, currencySymbol]);

  const queryParams = useMemo(() => {
    return {
      tool: 'compound-interest-calculator',
      mode,
      p: formValues.principal,
      r: formValues.rate,
      t: formValues.tenure,
      m: formValues.monthlyContribution,
      inf: adjustInflation ? '1' : '0',
    };
  }, [mode, formValues, adjustInflation]);

  const ogParams = useMemo(() => {
    return {
      title: 'Compound Interest Simulator',
      val1: 'Future Value',
      num1: results ? `${currencySymbol}${results.maturityValue.toLocaleString(numberLocale(currencySymbol))}` : '',
      val2: 'Capital Invested',
      num2: results ? `${currencySymbol}${results.totalInvested.toLocaleString(numberLocale(currencySymbol))}` : '',
      val3: 'Interest Earned',
      num3: results ? `${currencySymbol}${results.interestGains.toLocaleString(numberLocale(currencySymbol))}` : '',
    };
  }, [results, currencySymbol]);

  return (
    <div className="space-y-6">
      {/* Mode selectors */}
      <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800/50">
        <button
          onClick={() => setMode('sip')}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            mode === 'sip' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          📈 Systematic Plan (SIP)
        </button>
        <button
          onClick={() => setMode('lumpsum')}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            mode === 'lumpsum' ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          💰 Lumpsum Mode
        </button>
      </div>

      <form onSubmit={handleSubmit(handleFormSubmit)} className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Card */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3">
            Simulation Inputs
          </h3>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="principal-in">
              {mode === 'sip' ? 'Initial Lump Sum' : 'One-time Investment'} ({currencySymbol})
            </label>
            <input
              id="principal-in"
              type="number"
              {...register('principal', { valueAsNumber: true })}
              className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            />
            {errors.principal && <p className="text-xs text-red-500 mt-1">{errors.principal.message}</p>}
          </div>

          {mode === 'sip' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="contribution-in">
                Monthly Contribution ({currencySymbol})
              </label>
              <input
                id="contribution-in"
                type="number"
                {...register('monthlyContribution', { valueAsNumber: true })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
              {errors.monthlyContribution && <p className="text-xs text-red-500 mt-1">{errors.monthlyContribution.message}</p>}
            </div>
          )}

          <div className="grid gap-4 grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="rate-in">
                Expected Interest Rate (%)
              </label>
              <input
                id="rate-in"
                type="number"
                step="0.1"
                {...register('rate', { valueAsNumber: true })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
              {errors.rate && <p className="text-xs text-red-500 mt-1">{errors.rate.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="tenure-in">
                Tenure (Years)
              </label>
              <input
                id="tenure-in"
                type="number"
                {...register('tenure', { valueAsNumber: true })}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
              {errors.tenure && <p className="text-xs text-red-500 mt-1">{errors.tenure.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="compounding-in">
              Compounding Frequency
            </label>
            <select
              id="compounding-in"
              {...register('compoundingFrequency')}
              className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            >
              <option value="12">Monthly</option>
              <option value="4">Quarterly</option>
              <option value="2">Half-Yearly</option>
              <option value="1">Yearly</option>
              <option value="0">Never (simple interest)</option>
            </select>
          </div>

          {/* Inflation Toggle */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Adjust for Inflation</span>
                <div className="group relative">
                  <HelpCircle className="h-3.5 w-3.5 text-slate-400 cursor-pointer" />
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:block w-48 rounded bg-slate-950 p-2 text-[10px] text-white shadow-md leading-relaxed z-10">
                    Reduces future returns to show their equivalent buying power in today&apos;s money.
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Adjust for Inflation"
                onClick={() => setAdjustInflation(!adjustInflation)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  adjustInflation ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                    adjustInflation ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {adjustInflation && (
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1" htmlFor="inflation-in">
                  Estimated Inflation Rate (% annually)
                </label>
                <input
                  id="inflation-in"
                  type="number"
                  {...register('inflationRate', { valueAsNumber: true })}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={simulationIndex !== null}
            className={`tv-btn-primary w-full ${simulationIndex !== null ? 'opacity-80 cursor-wait' : ''}`}
          >
            {simulationIndex !== null ? '⏳ Running Simulation...' : '🚀 Run Simulation'}
          </button>
        </div>

        {/* Right Outputs Card */}
        <div ref={resultsRef} className="lg:col-span-7 space-y-6">
          {results && (
            <>
              <ResultsCard
                title="Accumulated Wealth Summary"
                subtitle={`Projection based on a ${formValues.rate}% annualized return rate`}
                metrics={[
                  {
                    label: 'Total Future Value',
                    value: `${currencySymbol}${results.maturityValue.toLocaleString(numberLocale(currencySymbol))}`,
                    isPrimary: true,
                  },
                  {
                    label: 'Capital Invested',
                    value: `${currencySymbol}${results.totalInvested.toLocaleString(numberLocale(currencySymbol))}`,
                  },
                  {
                    label: 'Interest Wealth Gains',
                    value: `${currencySymbol}${results.interestGains.toLocaleString(numberLocale(currencySymbol))}`,
                    isProfit: true,
                  },
                  ...(adjustInflation
                    ? [
                        {
                          label: 'Inflation Adjusted Value',
                          value: `${currencySymbol}${results.purchasingPowerValue.toLocaleString(numberLocale(currencySymbol))}`,
                          isProfit: true,
                        },
                      ]
                    : []),
                ]}
                chart={
                  isMounted ? (
                    <div className="space-y-4">
                      {results.milestone && (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
                          <TrendingUp className="h-3.5 w-3.5" />
                          <span>Milestone: {results.milestone}</span>
                        </div>
                      )}
                      <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={chartData}
                            margin={{ top: 10, right: 5, left: 10, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="colorWealth" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0}/>
                              </linearGradient>
                              <linearGradient id="colorInvested" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#94a3b8" stopOpacity={0.0}/>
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
                            <Area
                              name="Total Future Value"
                              type="monotone"
                              dataKey="wealth"
                              stroke="#6366f1"
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill="url(#colorWealth)"
                            />
                            <Area
                              name="Capital Invested"
                              type="monotone"
                              dataKey="invested"
                              stroke="#94a3b8"
                              strokeWidth={2}
                              fillOpacity={1}
                              fill="url(#colorInvested)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : (
                    <div className="h-[250px] w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 rounded-xl animate-pulse text-xs text-slate-400">
                      Loading interactive simulation chart...
                    </div>
                  )
                }
                copyValue={copyText}
              />

              <ShareCard
                toolId="compound-interest-calculator"
                title="Compound Interest Simulator"
                queryParams={queryParams}
                ogParams={ogParams}
              />
            </>
          )}
        </div>
      </form>
    </div>
  );
}
