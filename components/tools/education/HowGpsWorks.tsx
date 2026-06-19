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
