'use client';

import { useMemo, useState } from 'react';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

type UnitSystem = 'metric' | 'imperial';

type BmiBand = {
  name: string;
  min: number;
  max: number;
  color: string;
};

const BMI_BANDS: BmiBand[] = [
  { name: 'Underweight', min: 0, max: 18.5, color: 'bg-cyan-400' },
  { name: 'Normal', min: 18.5, max: 24.9, color: 'bg-emerald-500' },
  { name: 'Overweight', min: 25, max: 29.9, color: 'bg-amber-400' },
  { name: 'Obese', min: 30, max: 60, color: 'bg-rose-500' },
];

function parsePositiveNumber(value: string) {
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function getCategory(bmi: number) {
  if (bmi < 18.5) {
    return 'Underweight';
  }
  if (bmi < 25) {
    return 'Normal';
  }
  if (bmi < 30) {
    return 'Overweight';
  }
  return 'Obese';
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function BmiCalculator() {
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  const [metricHeightCm, setMetricHeightCm] = useState('170');
  const [metricWeightKg, setMetricWeightKg] = useState('65');
  const [feet, setFeet] = useState('5');
  const [inches, setInches] = useState('7');
  const [weightLb, setWeightLb] = useState('143');
  const [weightStone, setWeightStone] = useState('10.2');
  const [imperialWeightMode, setImperialWeightMode] = useState<'lb' | 'st'>('lb');

  const calculation = useMemo(() => {
    let heightMeters = 0;
    let weightKg = 0;

    if (unitSystem === 'metric') {
      const h = parsePositiveNumber(metricHeightCm);
      const w = parsePositiveNumber(metricWeightKg);

      if (h === null || w === null) {
        return { error: 'Enter valid metric values for height and weight.', bmi: null as number | null, category: '' };
      }

      if (h < 50 || h > 300) {
        return { error: 'Height should be between 50 and 300 cm.', bmi: null as number | null, category: '' };
      }

      if (w < 20 || w > 500) {
        return { error: 'Weight should be between 20 and 500 kg.', bmi: null as number | null, category: '' };
      }

      heightMeters = h / 100;
      weightKg = w;
    } else {
      const ft = parsePositiveNumber(feet);
      const inch = Number(inches.trim());

      if (ft === null || !Number.isFinite(inch) || inch < 0 || inch >= 12) {
        return { error: 'Enter valid feet and inches (inches: 0 to 11.99).', bmi: null as number | null, category: '' };
      }

      const totalInches = ft * 12 + inch;
      if (totalInches < 20 || totalInches > 120) {
        return { error: 'Height should be between 20 and 120 inches.', bmi: null as number | null, category: '' };
      }

      const imperialWeight = imperialWeightMode === 'lb' ? parsePositiveNumber(weightLb) : parsePositiveNumber(weightStone);
      if (imperialWeight === null) {
        return { error: 'Enter a valid weight value for the selected unit.', bmi: null as number | null, category: '' };
      }

      weightKg = imperialWeightMode === 'lb' ? imperialWeight * 0.45359237 : imperialWeight * 6.35029318;
      if (weightKg < 20 || weightKg > 500) {
        return { error: 'Converted weight should be between 20 and 500 kg.', bmi: null as number | null, category: '' };
      }

      heightMeters = totalInches * 0.0254;
    }

    const bmi = weightKg / (heightMeters * heightMeters);
    if (!Number.isFinite(bmi) || bmi <= 0) {
      return { error: 'Unable to calculate BMI with provided values.', bmi: null as number | null, category: '' };
    }

    return {
      error: '',
      bmi,
      category: getCategory(bmi),
      heightMeters,
      weightKg,
    };
  }, [feet, imperialWeightMode, inches, metricHeightCm, metricWeightKg, unitSystem, weightLb, weightStone]);

  const bmiValue = calculation.bmi;
  const markerLeft = `${((clamp(bmiValue ?? 10, 10, 40) - 10) / 30) * 100}%`;

  const idealWeight = useMemo(() => {
    if (!calculation.heightMeters) {
      return null;
    }

    const minKg = 18.5 * calculation.heightMeters * calculation.heightMeters;
    const maxKg = 24.9 * calculation.heightMeters * calculation.heightMeters;
    return {
      minKg,
      maxKg,
      minLb: minKg * 2.20462262,
      maxLb: maxKg * 2.20462262,
    };
  }, [calculation.heightMeters]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div>
        <label className="tv-label">Unit system</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setUnitSystem('metric')}
            className={`min-h-11 flex-1 rounded-xl border py-2.5 text-sm font-semibold ${
              unitSystem === 'metric' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            Metric
          </button>
          <button
            type="button"
            onClick={() => setUnitSystem('imperial')}
            className={`min-h-11 flex-1 rounded-xl border py-2.5 text-sm font-semibold ${
              unitSystem === 'imperial' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            Imperial
          </button>
        </div>
      </div>

      {unitSystem === 'metric' ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="tv-label">Height (cm)</label>
            <input
              type="text"
              inputMode="decimal"
              value={metricHeightCm}
              onChange={(event) => setMetricHeightCm(event.target.value)}
              className="tv-input"
            />
          </div>
          <div>
            <label className="tv-label">Weight (kg)</label>
            <input
              type="text"
              inputMode="decimal"
              value={metricWeightKg}
              onChange={(event) => setMetricWeightKg(event.target.value)}
              className="tv-input"
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="tv-label">Height (feet)</label>
              <input
                type="text"
                inputMode="decimal"
                value={feet}
                onChange={(event) => setFeet(event.target.value)}
                className="tv-input"
              />
            </div>
            <div>
              <label className="tv-label">Height (inches)</label>
              <input
                type="text"
                inputMode="decimal"
                value={inches}
                onChange={(event) => setInches(event.target.value)}
                className="tv-input"
              />
            </div>
          </div>

          <div>
            <label className="tv-label">Weight unit</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setImperialWeightMode('lb')}
                className={`min-h-11 flex-1 rounded-xl border py-2.5 text-sm font-semibold ${
                  imperialWeightMode === 'lb' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                Pounds (lb)
              </button>
              <button
                type="button"
                onClick={() => setImperialWeightMode('st')}
                className={`min-h-11 flex-1 rounded-xl border py-2.5 text-sm font-semibold ${
                  imperialWeightMode === 'st' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                Stone (st)
              </button>
            </div>
          </div>

          <div>
            <label className="tv-label">Weight ({imperialWeightMode})</label>
            <input
              type="text"
              inputMode="decimal"
              value={imperialWeightMode === 'lb' ? weightLb : weightStone}
              onChange={(event) => {
                if (imperialWeightMode === 'lb') {
                  setWeightLb(event.target.value);
                } else {
                  setWeightStone(event.target.value);
                }
              }}
              className="tv-input"
            />
          </div>
        </div>
      )}

      {calculation.error ? (
        <div className="mt-4">
          <StatusBadge type="error">{calculation.error}</StatusBadge>
        </div>
      ) : null}

      <div className="mt-5 rounded-xl border border-cyan-100 bg-cyan-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">BMI result</p>
        <p className="mt-1 text-lg font-semibold text-slate-900">
          {bmiValue ? `${bmiValue.toFixed(1)} (${calculation.category})` : 'Enter valid values to view BMI.'}
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-sm font-semibold text-slate-800">BMI range chart (10-40)</p>
        <div className="mt-3 grid grid-cols-4 overflow-hidden rounded-lg border border-slate-200">
          {BMI_BANDS.map((band) => (
            <div key={band.name} className={`h-4 ${band.color}`} />
          ))}
        </div>
        <div className="relative mt-2 h-5">
          <div
            className="absolute top-0 -translate-x-1/2 rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700"
            style={{ left: markerLeft }}
          >
            {bmiValue ? bmiValue.toFixed(1) : '--'}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4">
          {BMI_BANDS.map((band) => (
            <p key={`${band.name}-label`}>
              {band.name}: {band.min.toFixed(band.min % 1 ? 1 : 0)}-{band.max.toFixed(band.max % 1 ? 1 : 0)}
            </p>
          ))}
        </div>
      </div>

      {idealWeight ? (
        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <p className="text-sm font-semibold text-emerald-800">Ideal weight guidance (BMI 18.5 to 24.9)</p>
          <p className="mt-1 text-sm text-emerald-900">
            {idealWeight.minKg.toFixed(1)} kg to {idealWeight.maxKg.toFixed(1)} kg
          </p>
          <p className="text-sm text-emerald-900">
            {idealWeight.minLb.toFixed(1)} lb to {idealWeight.maxLb.toFixed(1)} lb
          </p>
        </div>
      ) : null}
    </div>
  );
}
