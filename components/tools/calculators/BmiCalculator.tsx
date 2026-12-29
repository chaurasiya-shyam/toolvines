'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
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

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function BmiCalculator({ tool }: ToolRendererProps) {
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  const [metricHeightCm, setMetricHeightCm] = useState('');
  const [metricWeightKg, setMetricWeightKg] = useState('');
  const [feet, setFeet] = useState('');
  const [inches, setInches] = useState('');
  const [weightLb, setWeightLb] = useState('');
  const [weightStone, setWeightStone] = useState('');
  const [imperialWeightMode, setImperialWeightMode] = useState<'lb' | 'st'>('lb');

  const calculation = useMemo(() => {
    let heightMeters = 0;
    let weightKg = 0;

    if (unitSystem === 'metric') {
      if (!metricHeightCm && !metricWeightKg) {
        return { error: '', bmi: null as number | null, category: '' };
      }

      const h = parsePositiveNumber(metricHeightCm);
      const w = parsePositiveNumber(metricWeightKg);

      if (metricHeightCm && h === null) {
        return { error: 'Invalid height: Height must be a positive number. Enter valid metric values for height and weight (e.g., 170).', bmi: null, category: '' };
      }
      if (metricWeightKg && w === null) {
        return { error: 'Invalid weight: Weight must be a positive number. Enter valid metric values for height and weight (e.g., 65).', bmi: null, category: '' };
      }
      if (h === null || w === null) {
        return { error: '', bmi: null, category: '' };
      }

      if (h < 50 || h > 300) {
        return { error: 'Height out of range: The height must be between 50 and 300 cm. Please check your height value.', bmi: null as number | null, category: '' };
      }

      if (w < 20 || w > 500) {
        return { error: 'Weight out of range: The weight must be between 20 and 500 kg. Please check your weight value.', bmi: null as number | null, category: '' };
      }

      heightMeters = h / 100;
      weightKg = w;
    } else {
      const isWeightEmpty = imperialWeightMode === 'lb' ? !weightLb : !weightStone;
      if (!feet && !inches && isWeightEmpty) {
        return { error: '', bmi: null as number | null, category: '' };
      }

      const ft = parsePositiveNumber(feet);
      const inchText = inches.trim();
      const inch = inchText ? Number(inchText) : 0;

      if (feet && ft === null) {
        return { error: 'Invalid height: Feet must be a positive number. Please enter a valid value (e.g., 5).', bmi: null, category: '' };
      }
      if (inchText && (!Number.isFinite(inch) || inch < 0 || inch >= 12)) {
        return { error: 'Invalid height: Inches must be a positive number between 0 and 11.99. Please check your input.', bmi: null, category: '' };
      }
      if (ft === null) {
        return { error: '', bmi: null, category: '' };
      }

      const totalInches = ft * 12 + inch;
      if (totalInches < 20 || totalInches > 120) {
        return { error: 'Height out of range: The computed height must be between 20 and 120 inches. Please verify feet and inches.', bmi: null as number | null, category: '' };
      }

      const rawWeight = imperialWeightMode === 'lb' ? weightLb : weightStone;
      if (!rawWeight) {
        return { error: '', bmi: null, category: '' };
      }

      const imperialWeight = parsePositiveNumber(rawWeight);
      if (imperialWeight === null) {
        return { error: `Invalid weight: Weight must be a positive number. Please enter a valid number of ${imperialWeightMode === 'lb' ? 'pounds' : 'stone'}.`, bmi: null, category: '' };
      }

      weightKg = imperialWeightMode === 'lb' ? imperialWeight * 0.45359237 : imperialWeight * 6.35029318;
      if (weightKg < 20 || weightKg > 500) {
        return { error: 'Weight out of range: The computed weight must be between 20 and 500 kg (approx 44 to 1100 lbs). Please adjust the value.', bmi: null as number | null, category: '' };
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
    const currentKg = calculation.weightKg ?? 0;
    const deltaToMinKg = currentKg < minKg ? minKg - currentKg : 0;
    const deltaAboveMaxKg = currentKg > maxKg ? currentKg - maxKg : 0;
    return {
      minKg,
      maxKg,
      minLb: minKg * 2.20462262,
      maxLb: maxKg * 2.20462262,
      deltaToMinKg,
      deltaAboveMaxKg,
    };
  }, [calculation.heightMeters, calculation.weightKg]);

  const copySummary = useMemo(() => {
    if (!bmiValue) return '';
    const rangeLine = idealWeight
      ? `\nHealthy BMI Weight Range: ${idealWeight.minKg.toFixed(1)}-${idealWeight.maxKg.toFixed(1)} kg (${idealWeight.minLb.toFixed(1)}-${idealWeight.maxLb.toFixed(1)} lb)`
      : '';
    return `BMI Result: ${bmiValue.toFixed(1)} (${calculation.category})${rangeLine}`;
  }, [bmiValue, calculation.category, idealWeight]);

  const handleReset = () => {
    setMetricHeightCm('');
    setMetricWeightKg('');
    setFeet('');
    setInches('');
    setWeightLb('');
    setWeightStone('');
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="tv-label mb-0">Unit system</span>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setUnitSystem('metric');
              setMetricHeightCm('172');
              setMetricWeightKg('68');
            }}
            className="font-semibold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
          >
            Use Example
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="font-semibold text-slate-500 hover:text-rose-600 cursor-pointer dark:text-slate-400 dark:hover:text-rose-400"
          >
            Reset
          </button>
        </div>
      </div>
      <div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setUnitSystem('metric')}
            className={`min-h-11 flex-1 rounded-xl border py-2.5 text-sm font-semibold cursor-pointer ${
              unitSystem === 'metric' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300' : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Metric
          </button>
          <button
            type="button"
            onClick={() => setUnitSystem('imperial')}
            className={`min-h-11 flex-1 rounded-xl border py-2.5 text-sm font-semibold cursor-pointer ${
              unitSystem === 'imperial' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300' : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Imperial
          </button>
        </div>
      </div>

      {unitSystem === 'metric' ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bmi-metric-height" className="tv-label">Height (cm)</label>
            <input
              id="bmi-metric-height"
              type="text"
              inputMode="decimal"
              value={metricHeightCm}
              onChange={(event) => setMetricHeightCm(event.target.value)}
              className="tv-input"
              placeholder="e.g. 170"
            />
          </div>
          <div>
            <label htmlFor="bmi-metric-weight" className="tv-label">Weight (kg)</label>
            <input
              id="bmi-metric-weight"
              type="text"
              inputMode="decimal"
              value={metricWeightKg}
              onChange={(event) => setMetricWeightKg(event.target.value)}
              className="tv-input"
              placeholder="e.g. 65"
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bmi-imp-feet" className="tv-label">Height (feet)</label>
              <input
                id="bmi-imp-feet"
                type="text"
                inputMode="decimal"
                value={feet}
                onChange={(event) => setFeet(event.target.value)}
                className="tv-input"
                placeholder="e.g. 5"
              />
            </div>
            <div>
              <label htmlFor="bmi-imp-inches" className="tv-label">Height (inches)</label>
              <input
                id="bmi-imp-inches"
                type="text"
                inputMode="decimal"
                value={inches}
                onChange={(event) => setInches(event.target.value)}
                className="tv-input"
                placeholder="e.g. 7"
              />
            </div>
          </div>

          <div>
            <span className="tv-label block">Weight unit</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setImperialWeightMode('lb')}
                className={`min-h-11 flex-1 rounded-xl border py-2.5 text-sm font-semibold cursor-pointer ${
                  imperialWeightMode === 'lb' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300' : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                Pounds (lb)
              </button>
              <button
                type="button"
                onClick={() => setImperialWeightMode('st')}
                className={`min-h-11 flex-1 rounded-xl border py-2.5 text-sm font-semibold cursor-pointer ${
                  imperialWeightMode === 'st' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300' : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                Stone (st)
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="bmi-imp-weight" className="tv-label">Weight ({imperialWeightMode})</label>
            <input
              id="bmi-imp-weight"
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
              placeholder={imperialWeightMode === 'lb' ? 'e.g. 143' : 'e.g. 10.2'}
            />
          </div>
        </div>
      )}

      {calculation.error ? (
        <div className="mt-4">
          <StatusBadge type="error">{calculation.error}</StatusBadge>
        </div>
      ) : null}

      <div className="mt-5 rounded-xl border border-cyan-100 bg-cyan-50 p-4 flex flex-wrap items-center justify-between gap-3 dark:border-cyan-900 dark:bg-cyan-950/40">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">BMI result</p>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            {bmiValue ? `${bmiValue.toFixed(1)} (${calculation.category})` : 'Enter valid values to view BMI.'}
          </p>
        </div>
        {bmiValue ? <CopyBtn value={copySummary} /> : null}
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Where you are on the BMI scale</p>
        {/* Proportional widths matching 10..40 span: 8.5/30, 6.5/30, 5/30, 10/30 */}
        <div
          className="mt-3 grid overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800"
          style={{ gridTemplateColumns: '28.33% 21.67% 16.67% 33.33%' }}
        >
          {BMI_BANDS.map((band) => (
            <div key={band.name} className={`h-4 ${band.color}`} title={`${band.name}: ${band.min}-${band.max}`} />
          ))}
        </div>
        <div className="relative mt-2 h-5">
          <div
            className="absolute top-0 -translate-x-1/2 rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            style={{ left: markerLeft }}
          >
            {bmiValue ? bmiValue.toFixed(1) : '--'}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4 dark:text-slate-400">
          {BMI_BANDS.map((band) => (
            <p key={`${band.name}-label`}>
              {band.name}: {band.min.toFixed(band.min % 1 ? 1 : 0)}-{band.max.toFixed(band.max % 1 ? 1 : 0)}
            </p>
          ))}
        </div>
      </div>

      {idealWeight ? (
        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4 space-y-1 dark:bg-emerald-950/40 dark:border-emerald-900">
          <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">Healthy weight for your height</p>
          <p className="text-sm text-emerald-900 dark:text-emerald-300">
            {idealWeight.minKg.toFixed(1)} kg to {idealWeight.maxKg.toFixed(1)} kg
          </p>
          <p className="text-sm text-emerald-900 dark:text-emerald-300">
            {idealWeight.minLb.toFixed(1)} lb to {idealWeight.maxLb.toFixed(1)} lb
          </p>
          {idealWeight.deltaToMinKg > 0 && (
            <p className="text-xs font-medium text-cyan-800 pt-1 dark:text-cyan-300">
              +{idealWeight.deltaToMinKg.toFixed(1)} kg ({(idealWeight.deltaToMinKg * 2.20462).toFixed(1)} lb) to reach healthy BMI 18.5.
            </p>
          )}
          {idealWeight.deltaAboveMaxKg > 0 && (
            <p className="text-xs font-medium text-amber-800 pt-1 dark:text-amber-200">
              -{idealWeight.deltaAboveMaxKg.toFixed(1)} kg ({(idealWeight.deltaAboveMaxKg * 2.20462).toFixed(1)} lb) to reach healthy BMI 24.9.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
