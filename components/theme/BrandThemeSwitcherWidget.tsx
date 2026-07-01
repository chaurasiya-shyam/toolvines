'use client';

import { useState, useEffect, useRef } from 'react';
import { Palette, X } from 'lucide-react';
import { useBrandTheme, type BrandTheme } from '@/lib/contexts/BrandThemeContext';

export function BrandThemeSwitcherWidget() {
  const { theme, setTheme } = useBrandTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const themesList: { id: BrandTheme; name: string; color: string }[] = [
    { id: 'indigo', name: 'Indigo Royal', color: 'bg-indigo-650' },
    { id: 'emerald', name: 'Emerald', color: 'bg-emerald-600' },
    { id: 'violet', name: 'Amethyst', color: 'bg-violet-600' },
    { id: 'rose', name: 'Rose Quartz', color: 'bg-rose-650' },
    { id: 'amber', name: 'Amber Glow', color: 'bg-amber-600' },
  ];

  const activeThemeObj = themesList.find(t => t.id === theme) || themesList[0];

  return (
    <div ref={containerRef} className="fixed bottom-6 left-6 z-40 font-sans select-none animate-fade-in">
      {open ? (
        <div className="w-52 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5 shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-900 pb-2">
            <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-[10px] uppercase tracking-widest flex items-center gap-1.5">
              <Palette className="h-3.5 w-3.5 text-indigo-500" />
              Theme Settings
            </h3>
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-650 dark:hover:text-slate-200 transition cursor-pointer"
              aria-label="Close theme settings"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-3 space-y-1">
            <p className="text-[8px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-1">
              Select Color Theme
            </p>
            {themesList.map(t => (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`w-full flex items-center justify-between rounded-xl px-2 py-1.5 text-xs text-left cursor-pointer transition-colors ${
                  theme === t.id
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-bold border border-indigo-100 dark:border-indigo-900/40'
                    : 'text-slate-600 dark:text-slate-350 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 hover:text-indigo-700 dark:hover:text-indigo-400 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-3.5 h-3.5 rounded-full ${t.color} border border-white/20`} />
                  <span>{t.name}</span>
                </div>
                {theme === t.id && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-650 dark:bg-indigo-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-350 shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition cursor-pointer hover:border-indigo-500 dark:hover:border-indigo-400 group"
          aria-label="Change brand color theme"
          title="Change brand color theme"
        >
          <Palette className="h-5 w-5 text-indigo-600 dark:text-indigo-400 group-hover:rotate-12 transition-transform duration-200" />
        </button>
      )}
    </div>
  );
}
