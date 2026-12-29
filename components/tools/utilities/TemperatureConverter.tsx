'use client';

import { ArrowLeftRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

type TempUnit = 'c' | 'f' | 'k' | 'r' | 're';

const UNIT_LABELS: Record<TempUnit, string> = {
  c: 'Celsius (degC)',
  f: 'Fahrenheit (degF)',
  k: 'Kelvin (K)',
  r: 'Rankine (degR)',
  re: 'Reaumur (degRe)',
};

function toKelvin(value: number, unit: TempUnit) {
  switch (unit) {
    case 'c':
      return value + 273.15;
    case 'f':
      return (value + 459.67) * (5 / 9);
    case 'k':
      return value;
    case 'r':
      return value * (5 / 9);
    case 're':
      return value * 1.25 + 273.15;
    default:
      return Number.NaN;
  }
}

function fromKelvin(value: number, unit: TempUnit) {
  switch (unit) {
    case 'c':
      return value - 273.15;
    case 'f':
      return value * (9 / 5) - 459.67;
    case 'k':
      return value;
    case 'r':
      return value * (9 / 5);
    case 're':
      return (value - 273.15) * 0.8;
    default:
      return Number.NaN;
  }
}

function formatTemperature(value: number) {
  if (!Number.isFinite(value)) {
    return '';
  }

  const rounded = Math.abs(value) >= 1000 ? value.toFixed(3) : value.toFixed(4);
  return rounded.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

export default function TemperatureConverter() {
  const [inputValue, setInputValue] = useState('25');
  const [fromUnit, setFromUnit] = useState<TempUnit>(() => {
    if (typeof window === 'undefined') return 'c';
    try {
      const locale = navigator.language;
      const country = locale.split('-')[1]?.toUpperCase();
      const FAHRENHEIT_COUNTRIES = ['US', 'BS', 'KY', 'LR', 'PW', 'FM', 'MH'];
      if (FAHRENHEIT_COUNTRIES.includes(country)) return 'f';

      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('New_York') || tz.includes('Chicago') || tz.includes('Denver') || tz.includes('Los_Angeles') || tz.includes('Anchorage') || tz.includes('Honolulu')) {
        return 'f';
      }
    } catch {}
    return 'c';
  });
  const [toUnit, setToUnit] = useState<TempUnit>(() => {
    if (typeof window === 'undefined') return 'f';
    try {
      const locale = navigator.language;
      const country = locale.split('-')[1]?.toUpperCase();
      const FAHRENHEIT_COUNTRIES = ['US', 'BS', 'KY', 'LR', 'PW', 'FM', 'MH'];
      if (FAHRENHEIT_COUNTRIES.includes(country)) return 'c';

      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('New_York') || tz.includes('Chicago') || tz.includes('Denver') || tz.includes('Los_Angeles') || tz.includes('Anchorage') || tz.includes('Honolulu')) {
        return 'c';
      }
    } catch {}
    return 'f';
  });

  const conversion = useMemo(() => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      return {
        error: 'Enter a temperature value to convert.',
        outputValue: '',
      };
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      return {
        error: 'Temperature must be a valid number.',
        outputValue: '',
      };
    }

    const kelvin = toKelvin(parsed, fromUnit);
    if (!Number.isFinite(kelvin) || kelvin < 0) {
      return {
        error: 'Value is below absolute zero for the selected source unit.',
        outputValue: '',
      };
    }

    const converted = fromKelvin(kelvin, toUnit);
    if (!Number.isFinite(converted)) {
      return {
        error: 'Could not convert this temperature.',
        outputValue: '',
      };
    }

    return {
      error: '',
      outputValue: formatTemperature(converted),
    };
  }, [fromUnit, inputValue, toUnit]);

  function swapUnits() {
    const nextFrom = toUnit;
    const nextTo = fromUnit;
    const nextInput = conversion.outputValue || inputValue;

    setFromUnit(nextFrom);
    setToUnit(nextTo);
    setInputValue(nextInput);
  }

  const copyValue = `${conversion.outputValue} ${UNIT_LABELS[toUnit]}`;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-end">
        <div>
          <label className="tv-label">From</label>
          <input
            type="text"
            inputMode="decimal"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            className="tv-input"
            aria-label="Temperature input"
          />
          <select
            value={fromUnit}
            onChange={(event) => setFromUnit(event.target.value as TempUnit)}
            className="tv-input mt-2"
            aria-label="From temperature unit"
          >
            {Object.entries(UNIT_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:mb-1">
          <ActionBtn
            variant="secondary"
            icon={<ArrowLeftRight className="h-4 w-4" />}
            onClick={swapUnits}
          >
            Swap
          </ActionBtn>
        </div>

        <div>
          <label className="tv-label">To</label>
          <div className="tv-input flex items-center font-semibold">
            {conversion.outputValue || '--'}
          </div>
          <select
            value={toUnit}
            onChange={(event) => setToUnit(event.target.value as TempUnit)}
            className="tv-input mt-2"
            aria-label="To temperature unit"
          >
            {Object.entries(UNIT_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <CopyBtn value={copyValue} disabled={!conversion.outputValue || Boolean(conversion.error)} />
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
        <p>
          <span className="font-semibold">Formula route:</span> Source unit to Kelvin to target unit.
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Supports Celsius, Fahrenheit, Kelvin, Rankine, and Reaumur with instant updates.</p>
      </div>

      {conversion.error ? (
        <div className="mt-4">
          <StatusBadge type="error">{conversion.error}</StatusBadge>
        </div>
      ) : (
        <div className="mt-4">
          <StatusBadge type="success">Converted successfully.</StatusBadge>
        </div>
      )}
    </div>
  );
}
