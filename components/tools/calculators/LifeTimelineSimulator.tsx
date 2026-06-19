'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { differenceInDays, differenceInWeeks, differenceInYears } from 'date-fns';
import { Clock, HelpCircle, Heart, ShieldAlert } from 'lucide-react';
import { ResultsCard } from '@/components/tools/shared/ResultsCard';
import { ShareCard } from '@/components/tools/shared/ShareCard';
import { trackCalculate, trackToolView } from '@/lib/analytics';

const LIFE_EXPECTANCY_DATA: Record<string, { name: string; male: number; female: number }> = {
  IN: { name: 'India', male: 68.7, female: 71.5 },
  US: { name: 'United States', male: 74.8, female: 80.2 },
  GB: { name: 'United Kingdom', male: 78.6, female: 82.6 },
  DE: { name: 'Germany', male: 78.3, female: 83.2 },
  JP: { name: 'Japan', male: 81.1, female: 87.1 },
  CN: { name: 'China', male: 75.3, female: 81.1 },
  CA: { name: 'Canada', male: 79.5, female: 84.0 },
  AU: { name: 'Australia', male: 81.2, female: 85.3 },
  FR: { name: 'France', male: 79.3, female: 85.1 },
  GLOBAL: { name: 'Global Average', male: 70.8, female: 76.0 },
};

export default function LifeTimelineSimulator() {
  const [isMounted, setIsMounted] = useState(false);

  // User input states
  const [dobString, setDobString] = useState('1998-05-15');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('female');
  const [countryCode, setCountryCode] = useState('IN');

  // Time allocation inputs
  const [sleepHours, setSleepHours] = useState<number>(8); // hours per day
  const [workHours, setWorkHours] = useState<number>(8);   // hours per day
  const [screenHours, setScreenHours] = useState<number>(5); // hours per day

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      trackToolView('life-timeline-simulator', 'Life Timeline Simulator');
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const results = useMemo(() => {
    if (!dobString) return null;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;

    const today = new Date();
    if (dob > today) return null;

    const daysLived = differenceInDays(today, dob);
    const weeksLived = differenceInWeeks(today, dob);
    const yearsLived = differenceInYears(today, dob);

    // Get life expectancy
    const countryData = LIFE_EXPECTANCY_DATA[countryCode] || LIFE_EXPECTANCY_DATA.GLOBAL;
    let expectedYears = countryData.female;
    if (gender === 'male') {
      expectedYears = countryData.male;
    } else if (gender === 'other') {
      expectedYears = (countryData.male + countryData.female) / 2;
    }

    const totalExpectedDays = Math.round(expectedYears * 365.25);
    const remainingDays = Math.max(0, totalExpectedDays - daysLived);
    const remainingYears = parseFloat((remainingDays / 365.25).toFixed(1));

    // Calculate proportions (of total expected life)
    const pctLived = Math.min(100, (daysLived / totalExpectedDays) * 100);
    const pctRemaining = 100 - pctLived;

    // Daily allocations as percentage of a 24h day
    const pctSleep = (sleepHours / 24) * pctRemaining;
    const pctWork = (workHours / 24) * pctRemaining;
    const pctScreen = (screenHours / 24) * pctRemaining;
    const pctFree = Math.max(0, pctRemaining - pctSleep - pctWork - pctScreen);

    // Cumulative stats
    const totalLifetimeSleepHours = totalExpectedDays * sleepHours;
    const totalLifetimeScreenHours = totalExpectedDays * screenHours;
    
    // Project remaining hours
    const remainingSleepHours = remainingDays * sleepHours;
    const remainingScreenHours = remainingDays * screenHours;

    return {
      daysLived,
      weeksLived,
      yearsLived,
      expectedYears,
      remainingDays,
      remainingYears,
      proportions: {
        lived: parseFloat(pctLived.toFixed(1)),
        sleep: parseFloat(pctSleep.toFixed(1)),
        work: parseFloat(pctWork.toFixed(1)),
        screen: parseFloat(pctScreen.toFixed(1)),
        free: parseFloat(pctFree.toFixed(1)),
      },
      remainingSleepHours,
      remainingScreenHours,
    };
  }, [dobString, gender, countryCode, sleepHours, workHours, screenHours]);

  const handleCalculate = () => {
    trackCalculate('life-timeline-simulator', {
      dob: dobString,
      gender,
      country: countryCode,
      sleep: sleepHours,
      screen: screenHours,
    });
  };

  const copyText = useMemo(() => {
    if (!results) return '';
    return `Life Timeline Simulator Results\n` +
      `Age Lived: ${results.yearsLived} Years (${results.daysLived.toLocaleString()} Days)\n` +
      `Expected Life Span: ${results.expectedYears} Years\n` +
      `Remaining Life: ${results.remainingYears} Years (${results.remainingDays.toLocaleString()} Days)\n` +
      `Projected Remaining Screen Time: ${Math.round(results.remainingScreenHours / 24).toLocaleString()} Days\n` +
      `Projected Remaining Sleep: ${Math.round(results.remainingSleepHours / 24).toLocaleString()} Days`;
  }, [results]);

  const queryParams = useMemo(() => {
    return {
      tool: 'life-timeline-simulator',
      dob: dobString,
      g: gender,
      c: countryCode,
      s: sleepHours,
      w: workHours,
      sc: screenHours,
    };
  }, [dobString, gender, countryCode, sleepHours, workHours, screenHours]);

  const ogParams = useMemo(() => {
    return {
      title: 'Life Timeline Simulator',
      val1: 'Years Lived',
      num1: results ? `${results.yearsLived} Years` : '',
      val2: 'Time Remaining',
      num2: results ? `${results.remainingYears} Years` : '',
      val3: 'Life Expectancy',
      num3: results ? `${results.expectedYears} Years` : '',
    };
  }, [results]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3">
            Life Parameters
          </h3>

          {/* DOB */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="dob">
              Date of Birth
            </label>
            <input
              id="dob"
              type="date"
              value={dobString}
              onChange={(e) => {
                setDobString(e.target.value);
                handleCalculate();
              }}
              className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Gender Context
            </label>
            <div className="flex rounded-lg border border-slate-200 p-1 bg-white dark:border-slate-800 dark:bg-slate-950">
              {(['female', 'male', 'other'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGender(g);
                    handleCalculate();
                  }}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all capitalize ${
                    gender === g 
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400' 
                      : 'text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Country Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1" htmlFor="country">
              Country of Residence
            </label>
            <select
              id="country"
              value={countryCode}
              onChange={(e) => {
                setCountryCode(e.target.value);
                handleCalculate();
              }}
              className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
            >
              {Object.entries(LIFE_EXPECTANCY_DATA).map(([code, data]) => (
                <option key={code} value={code}>
                  {data.name}
                </option>
              ))}
            </select>
          </div>

          {/* Daily Time Allocations */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Projected Time Allocation
            </h4>

            {/* Sleep */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                <label htmlFor="sleep-hours">Sleep (Hours/Day)</label>
                <span className="text-slate-800 dark:text-slate-200">{sleepHours} hrs</span>
              </div>
              <input
                id="sleep-hours"
                type="range"
                min="4"
                max="12"
                step="0.5"
                value={sleepHours}
                onChange={(e) => {
                  setSleepHours(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            {/* Work */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                <label htmlFor="work-hours">Work/Commute (Hours/Day)</label>
                <span className="text-slate-800 dark:text-slate-200">{workHours} hrs</span>
              </div>
              <input
                id="work-hours"
                type="range"
                min="0"
                max="16"
                step="0.5"
                value={workHours}
                onChange={(e) => {
                  setWorkHours(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full accent-indigo-600"
              />
            </div>

            {/* Screen Time */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                <label htmlFor="screen-hours">Leisure Screen Time (Hours/Day)</label>
                <span className="text-slate-800 dark:text-slate-200">{screenHours} hrs</span>
              </div>
              <input
                id="screen-hours"
                type="range"
                min="0"
                max="16"
                step="0.5"
                value={screenHours}
                onChange={(e) => {
                  setScreenHours(Number(e.target.value));
                  handleCalculate();
                }}
                className="w-full accent-indigo-600"
              />
            </div>
          </div>
        </div>

        {/* Right Outputs Panel */}
        <div className="lg:col-span-7 space-y-6">
          {results && (
            <>
              <ResultsCard
                title="Your Life Timeline Summary"
                subtitle={`Based on average life expectancy of ${results.expectedYears} years`}
                metrics={[
                  {
                    label: 'Remaining Time (Projected)',
                    value: `${results.remainingYears} Years (${results.remainingDays.toLocaleString()} Days)`,
                    isPrimary: true,
                  },
                  {
                    label: 'Days Lived so far',
                    value: `${results.daysLived.toLocaleString()} Days`,
                  },
                  {
                    label: 'Weeks Lived so far',
                    value: `${results.weeksLived.toLocaleString()} Weeks`,
                  },
                ]}
                chart={
                  isMounted ? (
                    <div className="space-y-6 font-sans">
                      {/* Horizontal stacked progress bar with animation */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                          Lifetime Proportion Bar
                        </span>
                        <div className="flex h-6 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
                          {/* Lived */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.lived}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="bg-slate-400 dark:bg-slate-600"
                            title={`Lived: ${results.proportions.lived}%`}
                          />
                          {/* Sleep */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.sleep}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
                            className="bg-sky-500"
                            title={`Sleep: ${results.proportions.sleep}%`}
                          />
                          {/* Work */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.work}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                            className="bg-indigo-500"
                            title={`Work: ${results.proportions.work}%`}
                          />
                          {/* Screen */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.screen}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
                            className="bg-violet-500"
                            title={`Screen Time: ${results.proportions.screen}%`}
                          />
                          {/* Free */}
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${results.proportions.free}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.4 }}
                            className="bg-emerald-500"
                            title={`Free Time: ${results.proportions.free}%`}
                          />
                        </div>
                      </div>

                      {/* Legend grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-slate-400 dark:bg-slate-600" />
                          <span>Lived: {results.proportions.lived}% ({results.yearsLived} yrs)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-sky-500" />
                          <span>Sleep: {results.proportions.sleep}% ({Math.round(results.remainingSleepHours / 24 / 365.25)} yrs left)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-indigo-500" />
                          <span>Work: {results.proportions.work}% ({Math.round((results.remainingDays * workHours) / 24 / 365.25)} yrs left)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-violet-500" />
                          <span>Screen Time: {results.proportions.screen}% ({Math.round(results.remainingScreenHours / 24 / 365.25)} yrs left)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="h-3 w-3 rounded-full bg-emerald-50" />
                          <div className="h-3 w-3 rounded-full bg-emerald-500 -ml-4.5" />
                          <span>Free Time: {results.proportions.free}%</span>
                        </div>
                      </div>

                      {/* Health / Mindful Callout */}
                      <div className="rounded-xl border border-indigo-50 bg-indigo-50/50 p-4 dark:border-indigo-950/20 dark:bg-indigo-950/10 space-y-1">
                        <div className="flex items-center gap-1.5 text-indigo-800 dark:text-indigo-400 font-bold text-xs">
                          <Clock className="h-4 w-4" />
                          <span>Visualizing Screen Time Impact</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                          Over your remaining timeline, you are projected to spend equivalent to{' '}
                          <strong className="text-indigo-700 dark:text-indigo-400">
                            {Math.round(results.remainingScreenHours / 24).toLocaleString()} full days
                          </strong>{' '}
                          staring at screens. Adjusting daily leisure screen time by just 1 hour recovers weeks of waking life!
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="h-[200px] w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950 rounded-xl animate-pulse text-xs text-slate-400">
                      Loading lifetime progress bars...
                    </div>
                  )
                }
                copyValue={copyText}
              />

              <ShareCard
                toolId="life-timeline-simulator"
                title="Life Timeline Simulator"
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
