'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Compass, Radio, Target, MapPin, Server, Sparkles } from 'lucide-react';
import FlowAnimator from '@/components/tools/shared/FlowAnimator';
import type { FlowStep } from '@/components/tools/shared/FlowAnimator';

// Dynamic client-side-only import for Three.js Canvas to prevent SSR hydration mismatches
import dynamic from 'next/dynamic';

const GPSCanvas = dynamic(() => import('./GPSCanvas'), {
  ssr: false,
  loading: () => (
    <div className="h-[250px] sm:h-[300px] w-full flex flex-col items-center justify-center bg-slate-950 rounded-xl border border-slate-800 text-slate-450 animate-pulse text-xs">
      <Compass className="h-8 w-8 text-indigo-500 animate-spin mb-2" />
      <span>Loading 3D Triangulation Canvas...</span>
    </div>
  ),
});

export default function HowGpsWorks() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setTimeout(() => {
      setIsMounted(true);
    }, 0);
  }, []);

  const steps: FlowStep[] = [
    {
      title: 'Satellite Constellation',
      description: 'The GPS network relies on a constellation of over 30 satellites orbiting Earth. At any given moment, at least 4 satellites are visible from any point on Earth, transmitting synchronized time and orbital data.',
      icon: <Compass className="h-5 w-5" />,
      visual: isMounted ? <GPSCanvas step={0} /> : <div className="h-full w-full bg-slate-950 rounded-xl" />,
    },
    {
      title: 'Signal Transmission',
      description: 'Satellites broadcast precise radio signals containing their exact orbital parameters and atomic clock timestamps. These signals travel through the atmosphere at the speed of light (~300,000 km/s).',
      icon: <Radio className="h-5 w-5" />,
      visual: isMounted ? <GPSCanvas step={1} /> : <div className="h-full w-full bg-slate-950 rounded-xl" />,
    },
    {
      title: 'Trilateration Intersection',
      description: 'By calculating the signal travel duration, your phone determines its precise distance from each satellite. Each distance forms a sphere; the overlap point of these spheres determines your location.',
      icon: <Target className="h-5 w-5" />,
      visual: isMounted ? <GPSCanvas step={2} /> : <div className="h-full w-full bg-slate-950 rounded-xl" />,
    },
    {
      title: 'Location Calculated',
      description: 'Using the intersection math, GPS derives your exact latitude, longitude, and elevation. A fourth satellite serves as a reference node to calibrate any local clock offsets on your device.',
      icon: <MapPin className="h-5 w-5" />,
      visual: isMounted ? <GPSCanvas step={3} /> : <div className="h-full w-full bg-slate-950 rounded-xl" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Interactive 3D Simulation</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          How GPS Works Explainer
        </h1>
        <p className="text-sm text-slate-650 dark:text-slate-405">
          Rotate and interact with the 3D globe to see how orbiting satellites coordinate radio signals to calculate your position.
        </p>
      </div>

      <FlowAnimator toolId="how-gps-works" steps={steps} />

      {/* Relativity & Atomic Clock Sub-panel */}
      <div className="bg-slate-900/60 border border-indigo-900/30 rounded-2xl p-5 backdrop-blur-md space-y-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-500/10 rounded-lg border border-indigo-500/20 text-indigo-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <h3 className="text-xs font-black text-indigo-400 uppercase tracking-widest">⏱ Relativity & Atomic Clock Corrections</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          GPS satellites orbit at ~20,200 km altitude traveling at 14,000 km/h. Einstein&apos;s <strong className="text-slate-300">Special Relativity</strong> causes onboard clocks to tick slower by ~7 microseconds/day (time slows at high speeds). Meanwhile, <strong className="text-slate-300">General Relativity</strong> causes them to tick faster by ~45 microseconds/day (time runs faster in weaker gravity at altitude).
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: 'Special Relativity Effect', val: '−7 μs/day', color: 'text-rose-400', bg: 'bg-rose-500/5 border-rose-500/20' },
            { label: 'General Relativity Effect', val: '+45 μs/day', color: 'text-emerald-400', bg: 'bg-emerald-500/5 border-emerald-500/20' },
            { label: 'Net Correction Applied', val: '+38 μs/day', color: 'text-indigo-400', bg: 'bg-indigo-500/5 border-indigo-500/20' },
          ].map(item => (
            <div key={item.label} className={`${item.bg} border rounded-xl p-3 text-center`}>
              <div className={`text-lg font-black font-mono ${item.color}`}>{item.val}</div>
              <div className="text-[9px] text-slate-500 font-mono uppercase mt-1">{item.label}</div>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-slate-500 italic">
          Without these corrections, GPS position errors would accumulate by ~10 km/day — rendering navigation useless within hours.
        </p>
      </div>


      {/* Semantic timeline list for crawlers */}
      <div className="sr-only">
        <h2>GPS Triangulation Steps Summary</h2>
        <ol>
          {steps.map((s, idx) => (
            <li key={idx}>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
