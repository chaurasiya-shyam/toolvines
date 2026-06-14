'use client';

import { useState } from 'react';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { parseIntegerInput } from '@/lib/validation';

export default function BmiCalculator() {
  const [heightInput, setHeightInput] = useState('170');
  const [weightInput, setWeightInput] = useState('65');
  const [error, setError] = useState('');
  const [result, setResult] = useState<string | null>(null);

  function parseHeight(showError: boolean) {
    const parsed = parseIntegerInput(heightInput, {
      label: 'Height',
      min: 50,
      max: 300,
    });

    if (parsed.error || parsed.value === null) {
      if (showError) {
        setError(parsed.error ?? 'Height must be between 50 and 300 cm.');
      }
      return null;
    }

    return parsed.value;
  }

  function parseWeight(showError: boolean) {
    const parsed = parseIntegerInput(weightInput, {
      label: 'Weight',
      min: 20,
      max: 500,
    });

    if (parsed.error || parsed.value === null) {
      if (showError) {
        setError(parsed.error ?? 'Weight must be between 20 and 500 kg.');
      }
      return null;
    }

    return parsed.value;
  }

  function commitHeight(showError: boolean) {
    const parsed = parseHeight(showError);
    if (parsed === null) {
      return false;
    }
    setHeightInput(String(parsed));
    return true;
  }

  function commitWeight(showError: boolean) {
    const parsed = parseWeight(showError);
    if (parsed === null) {
      return false;
    }
    setWeightInput(String(parsed));
    return true;
  }

  function calculate() {
    const nextHeight = parseHeight(true);
    if (nextHeight === null) {
      return;
    }

    const nextWeight = parseWeight(true);
    if (nextWeight === null) {
      return;
    }

    setHeightInput(String(nextHeight));
    setWeightInput(String(nextWeight));

    const heightMeters = nextHeight / 100;
    const bmi = nextWeight / (heightMeters * heightMeters);
    if (!Number.isFinite(bmi)) {
      setError('Please provide valid height and weight values.');
      return;
    }

    const rounded = bmi.toFixed(1);
    let category = 'Underweight';
    if (bmi >= 18.5 && bmi < 25) category = 'Normal';
    else if (bmi >= 25 && bmi < 30) category = 'Overweight';
    else if (bmi >= 30) category = 'Obese';
    setError('');
    setResult(`${rounded} (${category})`);
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="tv-label">Height (cm)</label>
          <input type="text" inputMode="numeric" pattern="[0-9]*" value={heightInput} onChange={(event) => { setHeightInput(event.target.value); if (error) setError(''); }} onBlur={() => { void commitHeight(true); }} className="tv-input" />
        </div>
        <div>
          <label className="tv-label">Weight (kg)</label>
          <input type="text" inputMode="numeric" pattern="[0-9]*" value={weightInput} onChange={(event) => { setWeightInput(event.target.value); if (error) setError(''); }} onBlur={() => { void commitWeight(true); }} className="tv-input" />
        </div>
      </div>
      <div className="mt-4"><ActionBtn onClick={calculate}>Calculate BMI</ActionBtn></div>
      {error ? <div className="mt-4"><StatusBadge type="error">{error}</StatusBadge></div> : null}
      <div className="mt-5 rounded-xl border border-cyan-100 bg-cyan-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Result</p>
        <p className="mt-1 text-lg font-semibold text-slate-900">{result ?? 'Enter values and calculate BMI.'}</p>
      </div>
    </div>
  );
}
