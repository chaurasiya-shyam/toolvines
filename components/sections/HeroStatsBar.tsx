'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Zap, Layers, Sparkles } from 'lucide-react';

interface HeroStatsBarProps {
  toolCount: number;
  categoryCount: number;
}

export function HeroStatsBar({ toolCount, categoryCount }: HeroStatsBarProps) {
  // Initialize with real values so SSR/crawler sees actual numbers (not 0).
  // The animation runs client-side from 0 → real value after hydration.
  const [displayedToolCount, setDisplayedToolCount] = useState(toolCount);
  const [displayedCatCount, setDisplayedCatCount] = useState(categoryCount);
  const [displayedSpeedCount, setDisplayedSpeedCount] = useState(100);
  const [hasAnimated, setHasAnimated] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const animateCounts = useCallback(() => {
    const duration = 1200; // ms
    const startTime = performance.now();

    // Reset to 0 before animating for visual effect
    setDisplayedToolCount(0);
    setDisplayedCatCount(0);
    setDisplayedSpeedCount(0);

    const step = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3); // Ease out cubic

      setDisplayedToolCount(Math.floor(easeProgress * toolCount));
      setDisplayedCatCount(Math.floor(easeProgress * categoryCount));
      setDisplayedSpeedCount(Math.floor(easeProgress * 100));

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setDisplayedToolCount(toolCount);
        setDisplayedCatCount(categoryCount);
        setDisplayedSpeedCount(100);
      }
    };

    requestAnimationFrame(step);
  }, [toolCount, categoryCount]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      requestAnimationFrame(() => {
        setDisplayedToolCount(toolCount);
        setDisplayedCatCount(categoryCount);
        setDisplayedSpeedCount(100);
        setHasAnimated(true);
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          animateCounts();
        }
      },
      { threshold: 0.2 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [toolCount, categoryCount, hasAnimated, animateCounts]);

  return (
    <div
      ref={containerRef}
      className="card-spotlight relative mt-7 grid max-w-sm grid-cols-3 gap-2 rounded-2xl border-2 border-slate-200/90 dark:border-slate-800/90 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-2.5 sm:p-3 shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.35)] transition-all duration-300 select-none hover:border-indigo-400 dark:hover:border-indigo-600 hover:-translate-y-1 hover:shadow-xl"
    >
      {/* Stat 1: Free Tools */}
      <div className="group flex flex-col items-center justify-center text-center p-1.5 rounded-xl transition-all duration-300 hover:bg-indigo-50/80 dark:hover:bg-indigo-950/40 hover:scale-105 hover:-translate-y-1 cursor-default">
        <div className="flex items-center gap-1">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" aria-hidden="true" />
          <p className="text-xl sm:text-2xl font-black tracking-tight text-indigo-600 dark:text-indigo-400" aria-label={`${toolCount}+ free tools`}>
            {displayedToolCount}+
          </p>
        </div>
        <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
          Free tools
        </p>
      </div>

      {/* Stat 2: Categories */}
      <div className="group flex flex-col items-center justify-center text-center border-x border-slate-200/80 dark:border-slate-800/80 p-1.5 rounded-xl transition-all duration-300 hover:bg-purple-50/80 dark:hover:bg-purple-950/40 hover:scale-105 hover:-translate-y-1 cursor-default">
        <div className="flex items-center gap-1">
          <Layers className="h-3.5 w-3.5 text-purple-500 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" aria-hidden="true" />
          <p className="text-xl sm:text-2xl font-black tracking-tight text-purple-600 dark:text-purple-400" aria-label={`${categoryCount} categories`}>
            {displayedCatCount}
          </p>
        </div>
        <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5 group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors">
          Categories
        </p>
      </div>

      {/* Stat 3: Local Speed */}
      <div className="group flex flex-col items-center justify-center text-center p-1.5 rounded-xl transition-all duration-300 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40 hover:scale-105 hover:-translate-y-1 cursor-default">
        <div className="flex items-center gap-1">
          <Zap className="h-3.5 w-3.5 text-emerald-500 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all animate-pulse" aria-hidden="true" />
          <p className="text-xl sm:text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400" aria-label="100% local speed">
            {displayedSpeedCount}%
          </p>
        </div>
        <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mt-0.5 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition-colors">
          Local Speed
        </p>
      </div>
    </div>
  );
}
