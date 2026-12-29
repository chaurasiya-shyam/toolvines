'use client';


export interface RangeNumberFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  sliderMax?: number;
  sliderMin?: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  hint?: string;
  presets?: Array<{ label: string; value: number }>;
  allowDecimal?: boolean;
}

export function RangeNumberField({
  id,
  label,
  value,
  onChange,
  min = 0,
  max,
  sliderMax = 1000,
  sliderMin,
  step = 1,
  prefix = '',
  suffix = '',
  hint,
  presets,
  allowDecimal = true,
}: RangeNumberFieldProps) {
  const sMin = sliderMin ?? min;
  const sMax = Math.max(sliderMax, sMin);
  const clampedSliderVal = Math.min(Math.max(Number.isFinite(value) ? value : sMin, sMin), sMax);
  const numberInputId = `${id}-number`;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <label htmlFor={id} className="cursor-pointer leading-tight">
          {label}
        </label>
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/80 px-2 py-1 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500">
          {prefix && <span className="text-[11px] font-bold text-slate-400 select-none">{prefix}</span>}
          <input
            id={numberInputId}
            aria-label={`${label} numeric value`}
            type="number"
            min={min}
            max={max}
            step={allowDecimal ? step : Math.max(1, Math.round(step))}
            value={Number.isFinite(value) ? value : ''}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                onChange(min > 0 ? min : 0);
                return;
              }
              const parsed = Number(raw);
              if (Number.isFinite(parsed)) {
                const clamped = max !== undefined ? Math.min(parsed, max) : parsed;
                onChange(clamped);
              }
            }}
            className="w-20 min-w-0 bg-transparent text-right text-xs sm:w-24 font-bold text-slate-900 dark:text-white focus:outline-none tabular-nums"
          />
          {suffix && <span className="text-[11px] font-bold text-slate-400 select-none">{suffix}</span>}
        </div>
      </div>

      <input
        id={id}
        type="range"
        min={sMin}
        max={sMax}
        step={step}
        value={clampedSliderVal}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-indigo-600 cursor-pointer"
      />

      {(hint || (presets && presets.length > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
          {hint ? <span className="text-[10px] text-slate-400 dark:text-slate-500">{hint}</span> : <span />}
          {presets && presets.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChange(preset.value)}
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold transition cursor-pointer ${
                    Math.abs(value - preset.value) < 0.0001
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
