'use client';

import { useMemo, useState } from 'react';

export default function AgeCalculator() {
  const [dob, setDob] = useState('');
  const [targetDate, setTargetDate] = useState(new Date().toISOString().slice(0, 10));

  const result = useMemo(() => {
    if (!dob) {
      return null;
    }

    const start = new Date(dob);
    const end = new Date(targetDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return null;
    }

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();
    if (days < 0) {
      months -= 1;
      days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    return `${years} years, ${months} months, ${days} days`;
  }, [dob, targetDate]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Date of birth</label>
          <input type="date" value={dob} onChange={(event) => setDob(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Calculate on date</label>
          <input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" />
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Result</p>
        <p className="mt-1 text-lg font-semibold text-slate-900">{result ?? 'Enter DOB to calculate age.'}</p>
      </div>
    </div>
  );
}
