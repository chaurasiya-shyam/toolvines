'use client';

import React, { useState, useMemo, useRef } from 'react';
import Globe3D from '@/components/tools/shared/Globe3D';
import * as THREE from 'three';
import { Calendar, Compass, Heart, Moon, Share2, ArrowRight, HelpCircle } from 'lucide-react';

interface PlanetConfig {
  name: string;
  period: number; // in Earth days
  color: string;
  distance: number; // visual scale distance from Sun
  size: number; // visual size
}

const PLANETS: PlanetConfig[] = [
  { name: 'Mercury', period: 87.97, color: '#9ca3af', distance: 0.6, size: 0.04 },
  { name: 'Venus', period: 224.7, color: '#f59e0b', distance: 0.9, size: 0.07 },
  { name: 'Earth', period: 365.26, color: '#3b82f6', distance: 1.2, size: 0.08 },
  { name: 'Mars', period: 686.98, color: '#ef4444', distance: 1.5, size: 0.06 },
  { name: 'Jupiter', period: 4332.59, color: '#fb923c', distance: 2.0, size: 0.16 },
  { name: 'Saturn', period: 10759.22, color: '#fde047', distance: 2.6, size: 0.13 },
  { name: 'Uranus', period: 30688.5, color: '#22d3ee', distance: 3.2, size: 0.10 },
  { name: 'Neptune', period: 60182.0, color: '#6366f1', distance: 3.7, size: 0.09 },
];

function OrbitRing({ distance, color }: { distance: number; color: string }) {
  const points = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const segments = 64;
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * 2 * Math.PI;
      pts.push(new THREE.Vector3(distance * Math.cos(theta), 0, distance * Math.sin(theta)));
    }
    return pts;
  }, [distance]);

  const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points]);

  return (
    <lineLoop geometry={geometry}>
      <lineBasicMaterial color={color} transparent opacity={0.15} linewidth={1} />
    </lineLoop>
  );
}

function SolarSystemScene({ birthDaysSinceEpoch }: { birthDaysSinceEpoch: number }) {
  return (
    <>
      {/* The Sun */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.25, 24, 24]} />
        <meshBasicMaterial color="#f59e0b" />
      </mesh>

      {/* Orbit Rings & Planet spheres */}
      {PLANETS.map((planet) => {
        // Calculate orbital angle based on birth date relative to epoch
        const angle = (birthDaysSinceEpoch / planet.period) * 2 * Math.PI;
        const x = planet.distance * Math.cos(angle);
        const z = planet.distance * Math.sin(angle);

        return (
          <group key={planet.name}>
            <OrbitRing distance={planet.distance} color={planet.color} />
            <mesh position={[x, 0, z]}>
              <sphereGeometry args={[planet.size, 16, 16]} />
              <meshBasicMaterial color={planet.color} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

export default function BirthdayUniverseExplorer() {
  const [birthDate, setBirthDate] = useState<string>('1995-06-15');
  const [birthTime, setBirthTime] = useState<string>('12:00');
  const [isGeneratingCard, setIsGeneratingCard] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Compute standard dates
  const birthDateTime = useMemo(() => {
    try {
      return new Date(`${birthDate}T${birthTime || '12:00'}`);
    } catch {
      return new Date(birthDate);
    }
  }, [birthDate, birthTime]);

  const now = new Date();
  
  // Computations
  const stats = useMemo(() => {
    const timeDiff = now.getTime() - birthDateTime.getTime();
    if (timeDiff <= 0) {
      return {
        daysLived: 0,
        heartbeats: 0,
        moonPhase: 0,
        moonName: 'New Moon',
        planetaryAges: PLANETS.map(p => ({ name: p.name, age: 0, color: p.color })),
        birthDaysSinceEpoch: 0
      };
    }

    const daysLived = timeDiff / (1000 * 60 * 60 * 24);
    const heartbeats = Math.floor(daysLived * 24 * 60 * 80); // Average 80 bpm

    // Moon phase
    const knownNewMoon = new Date('1970-01-07T20:35:00Z');
    const diffDays = (birthDateTime.getTime() - knownNewMoon.getTime()) / (1000 * 60 * 60 * 24);
    const phase = (diffDays % 29.530588853) / 29.530588853;
    const moonPhase = phase < 0 ? phase + 1 : phase;

    let moonName = 'New Moon';
    if (moonPhase <= 0.03 || moonPhase > 0.97) moonName = 'New Moon';
    else if (moonPhase > 0.03 && moonPhase <= 0.22) moonName = 'Waxing Crescent';
    else if (moonPhase > 0.22 && moonPhase <= 0.28) moonName = 'First Quarter';
    else if (moonPhase > 0.28 && moonPhase <= 0.47) moonName = 'Waxing Gibbous';
    else if (moonPhase > 0.47 && moonPhase <= 0.53) moonName = 'Full Moon';
    else if (moonPhase > 0.53 && moonPhase <= 0.72) moonName = 'Waning Gibbous';
    else if (moonPhase > 0.72 && moonPhase <= 0.78) moonName = 'Third Quarter';
    else moonName = 'Waning Crescent';

    // Planetary ages
    const planetaryAges = PLANETS.map((planet) => {
      const age = daysLived / planet.period;
      return {
        name: planet.name,
        age,
        color: planet.color
      };
    });

    // Epoch reference for orbit angle alignment (J2000 epoch Jan 1, 2000)
    const epoch = new Date('2000-01-01T12:00:00Z');
    const birthDaysSinceEpoch = (birthDateTime.getTime() - epoch.getTime()) / (1000 * 60 * 60 * 24);

    return {
      daysLived,
      heartbeats,
      moonPhase,
      moonName,
      planetaryAges,
      birthDaysSinceEpoch
    };
  }, [birthDateTime]);

  // Handle Share Card Canvas generation & download
  const handleDownloadCard = () => {
    setIsGeneratingCard(true);
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw background space
      const grad = ctx.createLinearGradient(0, 0, 0, 600);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 600);

      // Draw stellar dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let i = 0; i < 150; i++) {
        const x = Math.random() * 800;
        const y = Math.random() * 600;
        ctx.fillRect(x, y, 1.5, 1.5);
      }

      // Draw glowing circles
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(400, 300, 220, 0, 2 * Math.PI);
      ctx.stroke();

      // Card Header text
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('COSMIC BIRTHDAY PROFILE', 400, 65);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px monospace';
      ctx.fillText(`BIRTH DATE: ${birthDate} ${birthTime || ''}`, 400, 95);

      // Draw main stats box
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(50, 130, 700, 120, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('DAYS LIVED:', 80, 175);
      ctx.fillText('ESTIMATED HEARTBEATS:', 80, 215);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(Math.floor(stats.daysLived).toLocaleString(), 320, 175);
      ctx.fillText(stats.heartbeats.toLocaleString(), 320, 215);

      // Moon details
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`MOON PHASE: ${stats.moonName}`, 80, 275);
      ctx.fillText(`ILLUMINATION: ${(stats.moonPhase * 100).toFixed(1)}%`, 80, 295);

      // Draw Planetary Ages details
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PLANETARY YEARS ALIGNMENT', 400, 360);

      // Draw Mars, Jupiter, Venus grids
      const gridItems = stats.planetaryAges.slice(0, 6);
      gridItems.forEach((p, idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        const x = 90 + col * 220;
        const y = 390 + row * 85;

        ctx.fillStyle = 'rgba(30, 41, 59, 0.4)';
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.3)';
        ctx.beginPath();
        ctx.roundRect(x, y, 200, 70, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = p.color;
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.name.toUpperCase(), x + 100, y + 25);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`${p.age.toFixed(2)} yrs`, x + 100, y + 53);
      });

      // Footer branding
      ctx.fillStyle = '#64748b';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Generated on ToolVines Cosmic Portal', 400, 575);

      // Save to link
      const link = document.createElement('a');
      link.download = `cosmic_birthday_${birthDate}.png`;
      link.href = canvas.toDataURL();
      link.click();
      setIsGeneratingCard(false);
    }, 800);
  };

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        {/* Upper Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Form inputs */}
          <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-2xl backdrop-blur-md space-y-4">
            <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-400" />
              Cosmic Coordinates
            </h3>
            
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Birth Date</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Birth Time (Optional)</label>
                <input
                  type="time"
                  value={birthTime}
                  onChange={(e) => setBirthTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                />
              </div>
            </div>

            {/* Quick Summary Numbers */}
            <div className="pt-4 border-t border-slate-850 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                  <Compass className="w-3.5 h-3.5 text-sky-400" />
                  Days Lived
                </span>
                <span className="text-sm font-bold font-mono text-sky-400">
                  {Math.floor(stats.daysLived).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                  <Heart className="w-3.5 h-3.5 text-rose-500" />
                  Heartbeats
                </span>
                <span className="text-sm font-bold font-mono text-rose-400">
                  {stats.heartbeats.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1 font-medium">
                  <Moon className="w-3.5 h-3.5 text-yellow-400" />
                  Moon Phase
                </span>
                <span className="text-xs font-bold font-mono text-yellow-400">
                  {stats.moonName}
                </span>
              </div>
            </div>

            <button
              onClick={handleDownloadCard}
              disabled={isGeneratingCard || stats.daysLived <= 0}
              className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-medium rounded-lg text-sm transition-all disabled:opacity-40 cursor-pointer shadow-lg shadow-indigo-950/50"
            >
              <Share2 className="w-4 h-4" />
              {isGeneratingCard ? 'Generating...' : 'Export Cosmic Card'}
            </button>
          </div>

          {/* 3D Solar System Alignment view */}
          <div className="lg:col-span-2 relative bg-slate-900/30 border border-slate-900 rounded-2xl overflow-hidden min-h-[300px] lg:min-h-0 flex flex-col">
            <div className="absolute top-4 left-4 z-20 pointer-events-none">
              <span className="text-xs font-mono text-slate-500 uppercase tracking-wide">
                ORBITAL ALIGNMENT SIMULATION
              </span>
              <h4 className="text-sm font-bold text-slate-300">Positions at moment of birth</h4>
            </div>

            <div className="flex-1 w-full h-full min-h-[300px]">
              <Globe3D cameraPosition={[0, 4.5, 0]}>
                <SolarSystemScene birthDaysSinceEpoch={stats.birthDaysSinceEpoch} />
              </Globe3D>
            </div>
          </div>
        </div>

        {/* Planet Age Grid */}
        <div className="space-y-4">
          <div className="border-b border-slate-800 pb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold tracking-wider text-slate-300 uppercase">
              Your Planetary Ages Calendar
            </h3>
            <span className="text-xs text-slate-500 font-mono">1 year = 1 solar orbit</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.planetaryAges.map((p) => (
              <div
                key={p.name}
                className="bg-slate-900/50 border border-slate-850 p-4 rounded-xl flex flex-col justify-between hover:border-slate-700 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{p.name}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full shadow-md"
                    style={{ backgroundColor: p.color }}
                  ></span>
                </div>
                <div className="mt-4">
                  <span className="text-2xl font-bold font-mono tracking-tight text-white">
                    {p.age.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono block mt-0.5">years old</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hidden Canvas for Export */}
        <canvas ref={canvasRef} width={800} height={600} className="hidden" />
      </div>
    </div>
  );
}
