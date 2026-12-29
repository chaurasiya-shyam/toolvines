'use client';

import { useEffect, useState, type ReactNode, type RefObject } from 'react';

/** Small controls shared by the photo editors, so they look and behave the same. */

export function Choice({ active, onClick, children, label, className = '' }: { active: boolean; onClick: () => void; children: ReactNode; label?: string; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
        active
          ? 'border-indigo-600 bg-indigo-50 text-indigo-800 ring-1 ring-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-200'
          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="min-w-0">
      <p className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</p>
      {children}
    </div>
  );
}

/** One line that slides sideways on phones and wraps on larger screens. */
export function ChoiceRow({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-px [scrollbar-width:none] sm:-mx-1 sm:px-1 lg:flex-wrap lg:overflow-visible">
      {children}
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, display }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void; display?: string }) {
  return (
    <label className="flex min-h-11 min-w-0 items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
      <span className="w-24 shrink-0">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-6 min-w-0 flex-1 accent-indigo-600" />
      {display ? <span className="w-12 shrink-0 text-right tabular-nums text-slate-500 dark:text-slate-400">{display}</span> : null}
    </label>
  );
}

export const COLORS = [
  { value: '#ffffff', name: 'White' },
  { value: '#111827', name: 'Black' },
  { value: '#f5efe6', name: 'Cream' },
  { value: '#dbeafe', name: 'Light blue' },
  { value: '#fce7f3', name: 'Pink' },
  { value: '#0f7a55', name: 'Green' },
];

export function ColorChoice({ value, onChange, before }: { value: string; onChange: (color: string) => void; before?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {before}
      {COLORS.map((color) => (
        <button
          key={color.value}
          type="button"
          aria-label={color.name}
          title={color.name}
          aria-pressed={value === color.value}
          onClick={() => onChange(color.value)}
          className={`h-10 w-10 rounded-full border border-slate-300 dark:border-slate-600 ${value === color.value ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-offset-slate-900' : ''}`}
          style={{ backgroundColor: color.value }}
        />
      ))}
      <label title="Any colour" className="relative grid h-10 w-10 cursor-pointer place-items-center overflow-hidden rounded-full border border-slate-300 bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)] focus-within:ring-2 focus-within:ring-indigo-600 dark:border-slate-700">
        <span className="sr-only">Pick any colour</span>
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff'} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </label>
    </div>
  );
}

/** Largest size with this shape that fits the space next to the settings. */
export function useStageSize(ref: RefObject<HTMLDivElement | null>, width: number, height: number, ready: boolean) {
  const [space, setSpace] = useState({ w: 320, h: 360 });
  useEffect(() => {
    const element = ref.current;
    if (!ready || !element) return;
    const measure = () => {
      const w = element.clientWidth || 320;
      const h = window.innerWidth < 1024 ? Math.max(240, Math.min(440, window.innerHeight * 0.46)) : Math.max(360, Math.min(620, window.innerHeight - 260));
      setSpace((old) => (Math.abs(old.w - w) < 1 && Math.abs(old.h - h) < 24 ? old : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, ready]);
  const scale = Math.min(space.w / width, space.h / height);
  return { w: Math.max(1, Math.round(width * scale)), h: Math.max(1, Math.round(height * scale)) };
}

export const pixelRatio = () => (typeof window === 'undefined' ? 1 : Math.min(2, window.devicePixelRatio || 1));
