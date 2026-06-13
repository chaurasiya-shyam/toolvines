'use client';

import { useMemo, useState } from 'react';

export default function BmiCalculator() {
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(65);

  const result = useMemo(() => {
    const heightMeters = heightCm / 100;
    const bmi = weightKg / (heightMeters * heightMeters);
    if (!Number.isFinite(bmi)) {
      return null;
    }
    const rounded = bmi.toFixed(1);
    let category = 'Underweight';
    if (bmi >= 18.5 && bmi < 25) category = 'Normal';
    else if (bmi >= 25 && bmi < 30) category = 'Overweight';
    else if (bmi >= 30) category = 'Obese';
    return `${rounded} (${category})`;
  }, [heightCm, weightKg]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Height (cm)</label>
          <input type="number" min={50} value={heightCm} onChange={(event) => setHeightCm(Number(event.target.value))} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Weight (kg)</label>
          <input type="number" min={20} value={weightKg} onChange={(event) => setWeightKg(Number(event.target.value))} className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" />
        </div>
      </div>
      <div className="mt-5 rounded-xl border border-cyan-100 bg-cyan-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Result</p>
        <p className="mt-1 text-lg font-semibold text-slate-900">{result ?? 'Update values to calculate BMI.'}</p>
      </div>
    </div>
  );
}
