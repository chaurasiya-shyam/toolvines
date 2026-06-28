'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Globe3D from '@/components/tools/shared/Globe3D';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Sun, Compass, Play, Pause, RefreshCw, ZoomIn, Info, Columns, BookOpen, ChevronDown } from 'lucide-react';

interface PlanetDetail {
  name: string;
  period: number; // orbital period in Earth days
  color: string;
  distance: number; // AU scale
  size: number; // diameter scale
  temp: string;
  diameter: string;
  atm: string;
  desc: string;
}

const PLANET_DETAILS: PlanetDetail[] = [
  {
    name: 'Mercury',
    period: 88,
    color: '#9ca3af',
    distance: 0.6,
    size: 0.05,
    temp: '167°C',
    diameter: '4,879 km',
    atm: 'Trace Helium, Sodium',
    desc: 'The smallest and closest planet to the Sun. It experiences extreme temperature swings from day to night.'
  },
  {
    name: 'Venus',
    period: 224.7,
    color: '#f59e0b',
    distance: 0.9,
    size: 0.08,
    temp: '464°C',
    diameter: '12,104 km',
    atm: 'Dense Carbon Dioxide, Nitrogen',
    desc: 'Hottest planet in the solar system due to a runaway greenhouse effect from its thick toxic atmosphere.'
  },
  {
    name: 'Earth',
    period: 365.2,
    color: '#3b82f6',
    distance: 1.3,
    size: 0.09,
    temp: '15°C',
    diameter: '12,742 km',
    atm: 'Nitrogen, Oxygen, Argon',
    desc: 'Our home planet, and the only known celestial body in the universe to support liquid water and active life.'
  },
  {
    name: 'Mars',
    period: 687,
    color: '#ef4444',
    distance: 1.7,
    size: 0.07,
    temp: '-65°C',
    diameter: '6,779 km',
    atm: 'Carbon Dioxide, Nitrogen',
    desc: 'The Red Planet. Features massive volcanoes, grand canyons, and polar ice sheets containing frozen water.'
  },
  {
    name: 'Jupiter',
    period: 4333,
    color: '#fb923c',
    distance: 2.2,
    size: 0.18,
    temp: '-110°C',
    diameter: '139,820 km',
    atm: 'Hydrogen, Helium',
    desc: 'The largest planet in the solar system. A massive gas giant famous for its century-old Great Red Spot storm.'
  },
  {
    name: 'Saturn',
    period: 10759,
    color: '#eab308',
    distance: 2.8,
    size: 0.15,
    temp: '-140°C',
    diameter: '116,460 km',
    atm: 'Hydrogen, Helium',
    desc: 'Stunning gas giant adorned with a complex, bright ring system composed of millions of ice and rock particles.'
  },
  {
    name: 'Uranus',
    period: 30689,
    color: '#22d3ee',
    distance: 3.4,
    size: 0.11,
    temp: '-195°C',
    diameter: '50,724 km',
    atm: 'Hydrogen, Helium, Methane',
    desc: 'An ice giant with a unique pale cyan color and a highly tilted rotation axis, making it spin almost completely on its side.'
  },
  {
    name: 'Neptune',
    period: 60182,
    color: '#6366f1',
    distance: 3.9,
    size: 0.10,
    temp: '-200°C',
    diameter: '49,244 km',
    atm: 'Hydrogen, Helium, Methane',
    desc: 'The most distant planet. It is an ice giant experiencing the strongest winds in the solar system, up to 2,100 km/h.'
  }
];

function OrbitPath({ distance, color }: { distance: number; color: string }) {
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
      <lineBasicMaterial color={color} transparent opacity={0.12} linewidth={1} />
    </lineLoop>
  );
}

function OrbitControlsUpdater({ target, isSun }: { target: THREE.Vector3; isSun: boolean }) {
  const { camera } = useThree();
  
  useEffect(() => {
    if (isSun) {
      // Lerp camera back to top-down overview of Sun
      const overview = new THREE.Vector3(0, 3.5, 6);
      camera.position.lerp(overview, 0.15);
    } else {
      // Focus planet close-up
      const offset = new THREE.Vector3(target.x, target.y + 0.3, target.z + 0.6);
      camera.position.lerp(offset, 0.15);
    }
  }, [target, isSun, camera]);

  return null;
}

export default function SolarSystemExplorer() {
  const [speed, setSpeed] = useState<number>(50); // relative time scale multiplier
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [focusedPlanetIdx, setFocusedPlanetIdx] = useState<number | null>(null);
  const [orbitTime, setOrbitTime] = useState<number>(0);
  const [scaleMode, setScaleMode] = useState<'logarithmic' | 'standard'>('logarithmic');

  // Animation Loop for planetary orbits
  useEffect(() => {
    if (!isPlaying) return;
    let frame: number;
    const tick = () => {
      setOrbitTime((prev) => prev + 0.005 * speed);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, speed]);

  // Orbit coordinates computed dynamically
  const planetsData = useMemo(() => {
    return PLANET_DETAILS.map((p) => {
      const angle = (orbitTime / p.period) * 2 * Math.PI;
      const dist = scaleMode === 'logarithmic' ? p.distance : Math.log10(p.distance * 9 + 1) * 3;
      const x = dist * Math.cos(angle);
      const z = dist * Math.sin(angle);
      return {
        ...p,
        x,
        z
      };
    });
  }, [orbitTime, scaleMode]);

  // Focused planet Cartesian position
  const focusedPosition = useMemo(() => {
    if (focusedPlanetIdx === null) return new THREE.Vector3(0, 0, 0);
    const p = planetsData[focusedPlanetIdx];
    return new THREE.Vector3(p.x, 0, p.z);
  }, [focusedPlanetIdx, planetsData]);

  const activePlanet = focusedPlanetIdx !== null ? PLANET_DETAILS[focusedPlanetIdx] : null;

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Controls Sidebar */}
          <div className="space-y-4 bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Sun className="w-4 h-4 text-amber-500" />
                Orbits Controller
              </h3>

              {/* Multiplier Slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono text-slate-500">
                  <span>ORBIT MULTIPLIER</span>
                  <span className="text-amber-400 font-bold">{speed}x</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={speed}
                  onChange={(e) => setSpeed(parseInt(e.target.value, 10))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-950 rounded-lg outline-none"
                />
              </div>

              {/* Scale Toggles */}
              <div className="space-y-1.5">
                <span className="text-xs font-mono text-slate-500 block uppercase">Visual Scale Mode</span>
                <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-850">
                  <button
                    onClick={() => setScaleMode('logarithmic')}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition-all ${
                      scaleMode === 'logarithmic'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    LOGARITHMIC
                  </button>
                  <button
                    onClick={() => setScaleMode('standard')}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition-all ${
                      scaleMode === 'standard'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    NORMALIZED
                  </button>
                </div>
              </div>

              {/* Play Pause buttons */}
              <div className="flex gap-2">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-950 border border-slate-850 hover:border-amber-500/50 rounded-lg text-xs font-mono font-semibold transition-all"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'PAUSE' : 'PLAY'}
                </button>
                <button
                  onClick={() => setOrbitTime(0)}
                  className="px-3 py-2 bg-slate-950 border border-slate-850 hover:border-amber-500/50 rounded-lg text-xs font-mono font-semibold transition-all flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  RESET
                </button>
              </div>
            </div>

            {/* Quick selection selector list */}
            <div className="pt-4 border-t border-slate-850 space-y-2">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide">
                FOCUS FOCUS PLANET
              </span>
              <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                <button
                  onClick={() => setFocusedPlanetIdx(null)}
                  className={`px-2 py-1.5 rounded-lg border text-left text-xs font-mono truncate transition-all ${
                    focusedPlanetIdx === null
                      ? 'bg-amber-500/10 border-amber-500/40 text-amber-400 font-bold'
                      : 'bg-slate-950 border-slate-900 text-slate-400'
                  }`}
                >
                  ☀️ Sun (Center)
                </button>
                {PLANET_DETAILS.map((p, idx) => (
                  <button
                    key={p.name}
                    onClick={() => setFocusedPlanetIdx(idx)}
                    className={`px-2 py-1.5 rounded-lg border text-left text-xs font-mono truncate transition-all ${
                      focusedPlanetIdx === idx
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-400 font-bold'
                        : 'bg-slate-950 border-slate-900 text-slate-400'
                    }`}
                  >
                    🪐 {p.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive 3D Canvas */}
          <div className="lg:col-span-3 bg-slate-900/30 border border-slate-900 rounded-2xl overflow-hidden min-h-[400px] flex flex-col justify-between relative">
            <div className="absolute top-4 left-4 z-20 pointer-events-none">
              <span className="text-xs font-mono text-slate-500 uppercase tracking-wide">
                ORBITAL DYNAMICS VISUALIZER
              </span>
              <h4 className="text-sm font-bold text-slate-300">Rotate and zoom to explore planetary models</h4>
            </div>

            <div className="flex-1 w-full h-full min-h-[400px]">
              <Globe3D cameraPosition={[0, 3.5, 6]}>
                <OrbitControlsUpdater target={focusedPosition} isSun={focusedPlanetIdx === null} />
                
                {/* Sun */}
                <mesh position={[0, 0, 0]}>
                  <sphereGeometry args={[0.3, 24, 24]} />
                  <meshBasicMaterial color="#fbbf24" />
                </mesh>

                {/* Planterary Orbits and bodies */}
                {planetsData.map((p) => (
                  <group key={p.name}>
                    <OrbitPath distance={scaleMode === 'logarithmic' ? p.distance : Math.log10(p.distance * 9 + 1) * 3} color={p.color} />
                    <mesh position={[p.x, 0, p.z]}>
                      <sphereGeometry args={[p.size, 16, 16]} />
                      <meshBasicMaterial color={p.color} />
                    </mesh>
                  </group>
                ))}
              </Globe3D>
            </div>
          </div>
        </div>

        {/* Detailed drawer / telemetry card */}
        {activePlanet && (
          <div className="bg-slate-900/75 border border-slate-800/80 p-6 rounded-2xl backdrop-blur-md space-y-4 animate-fade-in">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: activePlanet.color }} />
              <h3 className="text-lg font-bold text-white tracking-tight">{activePlanet.name} Profile</h3>
              <span className="text-xs font-mono text-slate-500 uppercase">TELEMETRY RECEIVED</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Diameter</span>
                <div className="text-base font-bold font-mono text-amber-400 mt-1">{activePlanet.diameter}</div>
              </div>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Surface Temp</span>
                <div className="text-base font-bold font-mono text-amber-400 mt-1">{activePlanet.temp}</div>
              </div>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Orbit Period</span>
                <div className="text-base font-bold font-mono text-amber-400 mt-1">{activePlanet.period} Earth days</div>
              </div>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900">
                <span className="text-[10px] font-mono text-slate-500 uppercase">Atmosphere</span>
                <div className="text-xs font-bold font-mono text-slate-300 mt-1 truncate" title={activePlanet.atm}>
                  {activePlanet.atm}
                </div>
              </div>
            </div>

            <p className="text-slate-400 text-sm leading-relaxed mt-2">{activePlanet.desc}</p>
          </div>
        )}

        {/* Educational Explainer Section */}
        <div className="w-full mt-8 border-t border-slate-900 pt-8 z-10 relative">
          <details className="group border border-slate-800 rounded-2xl bg-slate-950/40 p-6 shadow-xl transition-all duration-350">
            <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-350 list-none select-none">
              <div className="flex items-center gap-2.5 text-base font-mono tracking-wide">
                <BookOpen className="h-5 w-5 text-amber-500" />
                <span>HOW IT WORKS: ORBITAL PHYSICS & KEPLER&apos;S LAWS</span>
              </div>
              <span className="transition-transform duration-300 group-open:rotate-180">
                <ChevronDown className="h-5 w-5 text-slate-500" />
              </span>
            </summary>

            <div className="mt-6 border-t border-slate-900 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 text-sm text-slate-400 leading-relaxed font-sans">
              
              {/* Left Column: Physics Text */}
              <div className="lg:col-span-8 space-y-6">
                <div>
                  <h4 className="font-semibold text-slate-200 text-sm flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Sun className="h-4.5 w-4.5 text-amber-500" />
                    1. Kepler&apos;s Third Law (The Harmonic Law)
                  </h4>
                  <p>
                    Planets do not orbit the Sun at the same speed. Johannes Kepler discovered that the square of a planet&apos;s orbital period ($T$) is directly proportional to the cube of the semi-major axis ($a$) of its orbit:
                  </p>
                  <div className="bg-slate-950/70 rounded-xl p-4 my-3 font-mono text-amber-400 text-xs md:text-sm border border-slate-850 flex justify-center">
                    T² ∝ a³ &nbsp;⇒&nbsp; T = a^{3/2}
                  </div>
                  <p className="text-xs text-slate-500">
                    As a planet&apos;s distance from the Sun increases, its orbital speed drops exponentially. For instance, Mercury cruises at ~47 km/s, while distant Neptune travels at a leisurely ~5.4 km/s.
                  </p>
                </div>

                <hr className="border-slate-900" />

                <div>
                  <h4 className="font-semibold text-slate-200 text-sm flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Columns className="h-4.5 w-4.5 text-amber-500" />
                    2. Scale Compression: Standard vs Logarithmic
                  </h4>
                  <p>
                    The solar system is mostly empty space. If drawn to actual scale, the outer planets would be kilometers away, rendering the inner rocky planets completely invisible. 
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    To make exploration possible, this simulator supports a <strong className="text-slate-350">Logarithmic Scale mode</strong>, compressing distance ratios into a normalized model where all planets can be focused and examined together.
                  </p>
                </div>
              </div>

              {/* Right Column: Kepler Race Track CSS Animation */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-900/40 rounded-2xl border border-slate-850 space-y-4">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest text-center">
                  Proportional Speed Race
                </span>
                
                {/* Visual Racetrack */}
                <div className="relative h-44 w-44 rounded-full border border-slate-800 bg-slate-950 flex items-center justify-center overflow-hidden">
                  
                  {/* The Sun */}
                  <div className="h-5 w-5 rounded-full bg-amber-500 shadow-[0_0_12px_#f59e0b] relative z-10" />
                  
                  {/* Orbit Track 1: Mercury */}
                  <div className="absolute h-14 w-14 rounded-full border border-slate-900 flex items-center justify-center animate-[spin_2s_linear_infinite]">
                    <div className="absolute top-0 h-1.5 w-1.5 rounded-full bg-slate-400" />
                  </div>
                  
                  {/* Orbit Track 2: Venus */}
                  <div className="absolute h-22 w-22 rounded-full border border-slate-900 flex items-center justify-center animate-[spin_5.1s_linear_infinite]">
                    <div className="absolute top-0 h-2 w-2 rounded-full bg-amber-600" />
                  </div>

                  {/* Orbit Track 3: Earth */}
                  <div className="absolute h-30 w-30 rounded-full border border-slate-900 flex items-center justify-center animate-[spin_8.3s_linear_infinite]">
                    <div className="absolute top-0 h-2 w-2 rounded-full bg-blue-500" />
                  </div>

                  {/* Orbit Track 4: Mars */}
                  <div className="absolute h-38 w-38 rounded-full border border-slate-900 flex items-center justify-center animate-[spin_15.6s_linear_infinite]">
                    <div className="absolute top-0 h-2 w-2 rounded-full bg-red-500" />
                  </div>
                </div>

                <div className="text-center font-mono text-[9px] text-slate-500 space-y-1">
                  <div className="text-amber-400 font-bold text-[10px] animate-pulse">PROPORTIONAL RELATIVE SPEEDS</div>
                  <div>Mercury: 88d &nbsp;•&nbsp; Venus: 224d</div>
                  <div>Earth: 365d &nbsp;•&nbsp; Mars: 687d</div>
                </div>
              </div>

            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
