'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type PayPeriod = 'yearly' | 'monthly' | 'weekly' | 'hourly';

export default function SalaryCalculator() {
  const [salaryValue, setSalaryValue] = useState<number>(600000); // 6 Lakhs
  const [salaryPeriod, setSalaryPeriod] = useState<PayPeriod>('yearly');
  const [workHoursWeek, setWorkHoursWeek] = useState<number>(40);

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
  const salaryCopy = `Salary Equivalences (${salaryValue} / ${salaryPeriod})\nYearly Rate: ₹ ${salaryResults.yearly.toLocaleString('en-IN')}\nMonthly Rate: ₹ ${salaryResults.monthly.toLocaleString('en-IN')}\nWeekly Rate: ₹ ${salaryResults.weekly.toLocaleString('en-IN')}\nDaily Rate: ₹ ${salaryResults.daily.toLocaleString('en-IN')}\nHourly Equivalent: ₹ ${salaryResults.hourly}`;

  return (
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
            onChange={(e) => setSalaryPeriod(e.target.value as PayPeriod)}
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
  );
}
