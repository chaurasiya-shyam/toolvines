'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, RotateCcw, AlertTriangle, Activity, Navigation, Wind, Loader2, WifiOff } from 'lucide-react';
import {
  readCache, writeCache, readExpiredCache,
  TV_CACHE_KEYS, TV_CACHE_TTL, getInfraErrorMsg, getStaleCacheMsg
} from '@/lib/apiCache';

interface RocketConfig {
  name: string;
  totalMass: number; // kg
  emptyMass: number; // kg
  thrust: number; // N
  burnRate: number; // kg/s
  srbSeparationTime?: number; // seconds
  stage1Time: number; // seconds
  stage2Time: number; // seconds
  stage3Time?: number; // seconds
  maxThrustStage2: number; // N
  burnRateStage2: number; // kg/s
  maxThrustStage3?: number; // N
  burnRateStage3?: number; // kg/s
}

const ROCKETS: Record<string, RocketConfig> = {
  'falcon9': {
    name: 'Falcon 9',
    totalMass: 549000,
    emptyMass: 25000,
    thrust: 7607000,
    burnRate: 2500,
    stage1Time: 162,
    stage2Time: 559,
    maxThrustStage2: 981000,
    burnRateStage2: 300,
  },
  'saturnv': {
    name: 'Saturn V',
    totalMass: 2970000,
    emptyMass: 130000,
    thrust: 34500000,
    burnRate: 13000,
    stage1Time: 150,
    stage2Time: 510,
    stage3Time: 675,
    maxThrustStage2: 5100000,
    burnRateStage2: 1200,
    maxThrustStage3: 1000000,
    burnRateStage3: 250,
  },
  'sls': {
    name: 'Space Launch System (SLS)',
    totalMass: 2600000,
    emptyMass: 150000,
    thrust: 39000000,
    burnRate: 12000,
    srbSeparationTime: 126,
    stage1Time: 480,
    stage2Time: 750,
    maxThrustStage2: 440000,
    burnRateStage2: 110,
  }
};

interface TelemetryPoint {
  time: number;
  altitude: number; // km
  speed: number; // km/h
}

function LaunchCountdown({ t0 }: { t0: string | null }) {
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    if (!t0) {
      setTimeout(() => {
        setTimeLeft('TBD');
      }, 0);
      return;
    }

    const interval = setInterval(() => {
      const target = new Date(t0).getTime();
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft('LAUNCHED');
        clearInterval(interval);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      let parts: string[] = [];
      if (days > 0) parts.push(`${days}d`);
      if (hours > 0 || days > 0) parts.push(`${hours}h`);
      parts.push(`${minutes}m`);
      parts.push(`${seconds}s`);

      setTimeLeft(parts.join(' '));
    }, 1000);

    return () => clearInterval(interval);
  }, [t0]);

  return (
    <span className="font-mono text-emerald-400 font-bold bg-emerald-950/40 border border-emerald-500/20 px-2.5 py-0.5 rounded-md text-xs tracking-wider">
      {timeLeft === 'LAUNCHED' ? '🚀 LAUNCHED' : timeLeft === 'TBD' ? '⏳ TBD' : `⏳ T-${timeLeft}`}
    </span>
  );
}

export default function RocketLaunchSimulator() {
  const [selectedRocketId, setSelectedRocketId] = useState<string>('falcon9');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [simTime, setSimTime] = useState<number>(0);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([]);
  
  // Real-time Physics state
  const [altitude, setAltitude] = useState<number>(0); // meters
  const [velocity, setVelocity] = useState<number>(0); // m/s
  const [mass, setMass] = useState<number>(549000); // kg
  const [maxQTime, setMaxQTime] = useState<number | null>(null);
  const [maxQVal, setMaxQVal] = useState<number>(0); // Pa
  const [status, setStatus] = useState<string>('Ready for launch');
  const [gForce, setGForce] = useState<number>(1);

  const altitudeRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const massRef = useRef<number>(549000);
  const maxQValRef = useRef<number>(0);

  // Real-time space events API state
  const [activeTab, setActiveTab] = useState<'physics' | 'schedule'>('physics');
  const [launches, setLaunches] = useState<any[]>([]);
  const [launchesLoading, setLaunchesLoading] = useState<boolean>(false);
  const [launchesError, setLaunchesError] = useState<string | null>(null);
  const [launchesStaleMsg, setLaunchesStaleMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const particlesRef = useRef<{ x: number; y: number; vx: number; vy: number; life: number; color: string }[]>([]);

  const rocket = ROCKETS[selectedRocketId];

  // Fetch upcoming launches — 6h cache
  useEffect(() => {
    let active = true;
    const fetchUpcomingLaunches = async () => {
      setLaunchesLoading(true);
      setLaunchesError(null);
      setLaunchesStaleMsg(null);

      // 1. Check fresh cache
      const cached = readCache<any[]>(TV_CACHE_KEYS.ROCKET_LAUNCHES, TV_CACHE_TTL.ROCKET_LAUNCHES);
      if (cached && cached.length > 0) {
        if (active) setLaunches(cached);
        if (active) setLaunchesLoading(false);
        return;
      }

      try {
        let launchList: any[] | null = null;
        try {
          const proxyRes = await fetch('/api/space/launches');
          if (proxyRes.ok) {
            const proxyData = await proxyRes.json();
            if (Array.isArray(proxyData?.launches) && proxyData.launches.length > 0) {
              launchList = proxyData.launches;
            }
          }
        } catch {
          // Try direct live feeds below
        }

        if (!launchList) {
          for (const url of [
            'https://fdo.rocketlaunch.live/json/launches/next/5',
            'https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=5&mode=list',
          ]) {
            try {
              const fallbackRes = await fetch(url, { signal: AbortSignal.timeout(4500) });
              if (!fallbackRes.ok) continue;
              const fallbackData = await fallbackRes.json();
              if (Array.isArray(fallbackData?.result) && fallbackData.result.length > 0) {
                launchList = fallbackData.result;
                break;
              }
              if (Array.isArray(fallbackData?.launches) && fallbackData.launches.length > 0) {
                launchList = fallbackData.launches;
                break;
              }
              if (Array.isArray(fallbackData?.results) && fallbackData.results.length > 0) {
                launchList = fallbackData.results.map((item: any) => ({
                  id: item.id,
                  name: item.mission?.name || item.name || 'Orbital Mission',
                  provider: { name: item.launch_service_provider?.name || 'Space Agency' },
                  vehicle: { name: item.rocket?.configuration?.name || 'Launch Vehicle' },
                  pad: { location: { name: item.pad?.location?.name || item.pad?.name || 'Launch Complex' } },
                  launch_description: item.mission?.description || `${item.name} scheduled from ${item.pad?.name || 'orbital pad'}.`,
                  t0: item.net || null,
                  slug: item.slug || '',
                }));
                break;
              }
            } catch {
              // Try next feed
            }
          }
        }

        if (!launchList || launchList.length === 0) {
          throw new Error('Invalid response format');
        }

        // Write to cache
        writeCache(TV_CACHE_KEYS.ROCKET_LAUNCHES, launchList);

        if (active) setLaunches(launchList);
      } catch (err: any) {
        console.warn('[RocketLaunches] API failed:', err);

        // 2. Try stale cache
        const stale = readExpiredCache<any[]>(TV_CACHE_KEYS.ROCKET_LAUNCHES);
        if (stale && stale.length > 0) {
          const staleMeta = localStorage.getItem(TV_CACHE_KEYS.ROCKET_LAUNCHES);
          const staleTs = staleMeta ? JSON.parse(staleMeta)?.timestamp : null;
          if (active) setLaunches(stale);
          if (active && staleTs) setLaunchesStaleMsg(getStaleCacheMsg(staleTs));
        } else {
          // 3. No cache — generic infra error
          if (active) setLaunchesError(getInfraErrorMsg('Rocket Launch Schedule'));
        }
      } finally {
        if (active) setLaunchesLoading(false);
      }
    };

    fetchUpcomingLaunches();
    return () => { active = false; };
  }, []);

  // Reset physics state
  const handleReset = () => {
    setIsRunning(false);
    setSimTime(0);
    setTelemetry([]);
    setAltitude(0);
    setVelocity(0);
    setMass(rocket.totalMass);
    setMaxQTime(null);
    setMaxQVal(0);
    setStatus('Ready for launch');
    setGForce(1);
    particlesRef.current = [];

    // Reset refs
    altitudeRef.current = 0;
    velocityRef.current = 0;
    massRef.current = rocket.totalMass;
    maxQValRef.current = 0;
  };

  useEffect(() => {
    setTimeout(() => {
      handleReset();
    }, 0);
  }, [selectedRocketId]);

  // Main flight physics loop
  useEffect(() => {
    if (!isRunning) return;

    // Synchronize refs when starting
    altitudeRef.current = altitude;
    velocityRef.current = velocity;
    massRef.current = mass;
    maxQValRef.current = maxQVal;

    const interval = setInterval(() => {
      setSimTime((prevTime) => {
        const dt = 1; // 1 second step
        const t = prevTime + dt;

        const currentAltitude = altitudeRef.current;
        const currentVelocity = velocityRef.current;
        const currentMass = massRef.current;
        const currentMaxQVal = maxQValRef.current;

        // Gravity at current altitude
        const g = 9.81 * Math.pow(6371000 / (6371000 + currentAltitude), 2);
        
        // Air density approximation
        const rho = 1.225 * Math.exp(-currentAltitude / 8500);

        let currentThrust = 0;
        let currentBurnRate = 0;
        let currentStatus = 'Powered Flight';

        // Stage configurations
        if (selectedRocketId === 'falcon9') {
          if (t < rocket.stage1Time) {
            currentThrust = rocket.thrust;
            currentBurnRate = rocket.burnRate;
            currentStatus = 'Stage 1 Propulsion';
          } else if (t < rocket.stage2Time) {
            currentThrust = rocket.maxThrustStage2;
            currentBurnRate = rocket.burnRateStage2;
            currentStatus = 'Stage 2 Active (S1 Separated)';
          } else {
            currentStatus = 'Orbit Achieved (Payload Deployed)';
            setIsRunning(false);
          }
        } else if (selectedRocketId === 'saturnv') {
          if (t < rocket.stage1Time) {
            currentThrust = rocket.thrust;
            currentBurnRate = rocket.burnRate;
            currentStatus = 'S-IC Stage 1 Active';
          } else if (t < (rocket.stage2Time || 0)) {
            currentThrust = rocket.maxThrustStage2;
            currentBurnRate = rocket.burnRateStage2;
            currentStatus = 'S-II Stage 2 Active';
          } else if (t < (rocket.stage3Time || 0)) {
            currentThrust = rocket.maxThrustStage3 || 0;
            currentBurnRate = rocket.burnRateStage3 || 0;
            currentStatus = 'S-IVB Stage 3 Active';
          } else {
            currentStatus = 'Translunar Insertion Orbit Achieved';
            setIsRunning(false);
          }
        } else if (selectedRocketId === 'sls') {
          if (t < (rocket.srbSeparationTime || 0)) {
            currentThrust = rocket.thrust;
            currentBurnRate = rocket.burnRate;
            currentStatus = 'Core Stage + SRBs Burning';
          } else if (t < rocket.stage1Time) {
            currentThrust = rocket.thrust * 0.4; // core only
            currentBurnRate = rocket.burnRate * 0.3;
            currentStatus = 'Core Stage Only (SRB Separation)';
          } else if (t < rocket.stage2Time) {
            currentThrust = rocket.maxThrustStage2;
            currentBurnRate = rocket.burnRateStage2;
            currentStatus = 'Upper Stage ICPS Active';
          } else {
            currentStatus = 'Orion Spacecraft Orbit Insertion';
            setIsRunning(false);
          }
        }

        // Calculate mass decrease
        const nextMass = Math.max(rocket.emptyMass, currentMass - currentBurnRate * dt);
        massRef.current = nextMass;
        setMass(nextMass);

        // Aerodynamic Drag
        const cd = 0.3; // drag coefficient approximation
        const area = 15; // rocket cross-sectional area
        const drag = 0.5 * rho * Math.pow(currentVelocity, 2) * cd * area;

        // Dynamic Pressure (Q)
        const q = 0.5 * rho * Math.pow(currentVelocity, 2);
        if (q > currentMaxQVal && currentAltitude > 100) {
          maxQValRef.current = q;
          setMaxQVal(q);
          setMaxQTime(t);
        }

        // Force balance
        const netForce = currentThrust - drag - nextMass * g;
        const acc = netForce / nextMass;

        // Update kinematic values
        const nextVelocity = Math.max(0, currentVelocity + acc * dt);
        const nextAltitude = Math.max(0, currentAltitude + nextVelocity * dt);
        const nextGForce = Math.max(1, (currentThrust - drag) / (nextMass * 9.81));

        altitudeRef.current = nextAltitude;
        velocityRef.current = nextVelocity;

        setAltitude(nextAltitude);
        setVelocity(nextVelocity);
        setGForce(nextGForce);
        setStatus(currentStatus);

        // Record telemetry data point
        const nextPoint: TelemetryPoint = {
          time: t,
          altitude: nextAltitude / 1000,
          speed: nextVelocity * 3.6 // m/s to km/h
        };
        setTelemetry((prev) => [...prev, nextPoint]);

        return t;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, selectedRocketId]);

  // Particle graphics simulation inside HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;

      // Darken atmosphere based on altitude (blue to pitch black space)
      const currentAltitude = altitudeRef.current;
      const currentVelocity = velocityRef.current;
      const altKm = currentAltitude / 1000;
      const spaceFactor = Math.min(1, altKm / 80); // space boundary around 80km
      
      const r = Math.floor(14 * (1 - spaceFactor));
      const g = Math.floor(165 * (1 - spaceFactor));
      const b = Math.floor(233 * (1 - spaceFactor));

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(0, 0, w, h);

      // Draw starry sky when entering space boundary
      if (spaceFactor > 0.15) {
        ctx.fillStyle = `rgba(255, 255, 255, ${spaceFactor * 0.7})`;
        for (let i = 0; i < 40; i++) {
          const x = (Math.sin(i * 456.78) * 0.5 + 0.5) * w;
          const y = (Math.cos(i * 123.45) * 0.5 + 0.5) * h;
          ctx.fillRect(x, y, 1.5, 1.5);
        }
      }

      // Draw Earth horizon line
      if (altKm < 60) {
        const earthY = h - 20 + altKm * 1.5;
        ctx.fillStyle = '#0f766e';
        ctx.fillRect(0, earthY, w, 20);
      }

      // Generate booster flame particles
      if (isRunning && currentVelocity > 0) {
        const flameCount = altKm > 70 ? 2 : 8; // less visual combustion in space
        for (let i = 0; i < flameCount; i++) {
          particlesRef.current.push({
            x: w / 2 + (Math.random() - 0.5) * 6,
            y: h / 2 + 35,
            vx: (Math.random() - 0.5) * 3,
            vy: 8 + Math.random() * 8,
            life: 1,
            color: Math.random() > 0.4 ? '#ef4444' : '#f59e0b'
          });
        }
      }

      // Render & update particles
      particlesRef.current.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.05;

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.life * 5, 0, 2 * Math.PI);
        ctx.fill();
      });
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

      // Draw simple rocket silhouette
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      
      const rx = w / 2;
      const ry = h / 2 - 20;

      // Rocket body cap nosecone
      ctx.beginPath();
      ctx.moveTo(rx, ry - 30);
      ctx.lineTo(rx - 8, ry - 15);
      ctx.lineTo(rx + 8, ry - 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main stages body core cylinder
      ctx.fillRect(rx - 8, ry - 15, 16, 50);
      ctx.strokeRect(rx - 8, ry - 15, 16, 50);

      // Fins details
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(rx - 8, ry + 25);
      ctx.lineTo(rx - 16, ry + 35);
      ctx.lineTo(rx - 8, ry + 35);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(rx + 8, ry + 25);
      ctx.lineTo(rx + 16, ry + 35);
      ctx.lineTo(rx + 8, ry + 35);
      ctx.closePath();
      ctx.fill();

      // Stage boundary line indicator
      if (altKm > 0 && altKm < 150) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rx - 8, ry + 10);
        ctx.lineTo(rx + 8, ry + 10);
        ctx.stroke();
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isRunning]);

  // Compile coordinates coordinates for SVG plots
  const altitudeChartPoints = useMemo(() => {
    if (telemetry.length === 0) return '';
    const maxVal = Math.max(...telemetry.map((t) => t.altitude)) || 1;
    const maxTime = Math.max(...telemetry.map((t) => t.time)) || 1;

    return telemetry
      .map((t) => {
        const x = (t.time / maxTime) * 350;
        const y = 90 - (t.altitude / maxVal) * 80;
        return `${x},${y}`;
      })
      .join(' ');
  }, [telemetry]);

  const speedChartPoints = useMemo(() => {
    if (telemetry.length === 0) return '';
    const maxVal = Math.max(...telemetry.map((t) => t.speed)) || 1;
    const maxTime = Math.max(...telemetry.map((t) => t.time)) || 1;

    return telemetry
      .map((t) => {
        const x = (t.time / maxTime) * 350;
        const y = 90 - (t.speed / maxVal) * 80;
        return `${x},${y}`;
      })
      .join(' ');
  }, [telemetry]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        {/* Navigation Tab Bar */}
        <div className="flex border-b border-slate-850 pb-2 flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2 font-mono">
            <button
              onClick={() => setActiveTab('physics')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'physics'
                  ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              PHYSICS SIMULATOR
            </button>
            <button
              onClick={() => setActiveTab('schedule')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'schedule'
                  ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <span>UPCOMING LAUNCHES</span>
              {launchesLoading ? (
                <Loader2 className="w-3 h-3 animate-spin text-cyan-400" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>
          </div>
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest hidden sm:inline">
            Telemetry & Guidance System
          </span>
        </div>

        {activeTab === 'physics' ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Controls Sidebar */}
            <div className="bg-slate-900/60 border border-slate-850 p-5 rounded-xl backdrop-blur-md flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  Launch Director
                </h3>

                {/* Launcher Vehicle Selection */}
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Select Launch Vehicle</label>
                  <select aria-label="Select Launch Vehicle"
                    value={selectedRocketId}
                    onChange={(e) => setSelectedRocketId(e.target.value)}
                    disabled={isRunning}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none cursor-pointer transition-all"
                  >
                    {Object.entries(ROCKETS).map(([id, r]) => (
                      <option key={id} value={id}>{r.name}</option>
                    ))}
                  </select>
                </div>

                {/* Engine Status Drawer */}
                <div className="bg-slate-950/60 p-3.5 rounded-lg border border-slate-900 space-y-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">MISSION STATUS</span>
                  <div className="text-sm font-bold font-mono text-emerald-400">{status}</div>
                  {maxQTime && (
                    <div className="text-[10px] text-slate-400 font-mono">
                      MAX-Q DETECTED: <span className="text-amber-400 font-semibold">{maxQTime}s</span> ({(maxQVal / 1000).toFixed(1)} kPa)
                    </div>
                  )}
                </div>

                {/* Launch Action Controls */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setIsRunning(!isRunning)}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      isRunning 
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' 
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {isRunning ? 'HOLD' : 'LAUNCH'}
                  </button>
                  <button
                    onClick={handleReset}
                    aria-label="Reset Simulation"
                    className="px-3.5 py-2.5 bg-slate-950 border border-slate-850 hover:border-cyan-500/50 rounded-lg text-xs font-mono font-bold transition-all flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Stage timing details */}
              <div className="pt-4 border-t border-slate-850 text-xs font-mono text-slate-400 space-y-1 mt-4">
                <div>VEHICLE SPEC SHEET:</div>
                <div>• Initial Mass: {(rocket.totalMass / 1000).toLocaleString('en-US')} t</div>
                <div>• Booster Thrust: {(rocket.thrust / 1000).toLocaleString('en-US')} kN</div>
                {rocket.srbSeparationTime && <div>• SRB Sep: {rocket.srbSeparationTime}s</div>}
                <div>• Stage 1 separation: {rocket.stage1Time}s</div>
              </div>
            </div>

            {/* Interactive flight simulation canvas */}
            <div className="lg:col-span-2 relative bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden h-[380px] flex items-center justify-center">
              <canvas
                ref={canvasRef}
                width={400}
                height={380}
                className="w-full h-full max-w-full block"
              />
              {simTime > 0 && (
                <div className="absolute top-4 right-4 bg-slate-950/70 border border-slate-800 px-3 py-1.5 rounded-lg text-xs font-mono text-cyan-400 pointer-events-none">
                  MET: {simTime} s
                </div>
              )}
            </div>

            {/* Real-time Telemetry values grid */}
            <div className="space-y-4 flex flex-col justify-between">
              {[
                { label: 'Speed', val: `${(velocity * 3.6).toLocaleString('en-US', { maximumFractionDigits: 0 })} km/h`, icon: <Navigation className="w-3.5 h-3.5 text-cyan-400" /> },
                { label: 'Altitude', val: `${(altitude / 1000).toFixed(2)} km`, icon: <Activity className="w-3.5 h-3.5 text-indigo-400" /> },
                { label: 'Mass', val: `${Math.round(mass / 1000).toLocaleString('en-US')} t`, icon: <Wind className="w-3.5 h-3.5 text-amber-500" /> },
                { label: 'G-Force', val: `${gForce.toFixed(2)} G`, icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> }
              ].map((item, idx) => (
                <div key={idx} className="bg-slate-900/60 border border-slate-850 p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase block tracking-wider">{item.label}</span>
                    <span className="text-xl font-bold font-mono text-slate-100 tracking-tight mt-1 block">
                      {item.val}
                    </span>
                  </div>
                  <div className="p-2 bg-slate-950/50 rounded-lg border border-slate-850">
                    {item.icon}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4 font-sans">
            {launchesLoading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <Loader2 className="w-10 h-10 animate-spin text-cyan-500 mb-3" />
                <p className="text-sm font-semibold">Retrieving global launch calendar...</p>
              </div>
            ) : launchesError ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400 text-center px-6">
                <WifiOff className="w-10 h-10 text-rose-500 mb-3" />
                <p className="text-sm font-semibold text-rose-400">Launch Feed Unavailable</p>
                <p className="text-xs mt-2 max-w-md leading-relaxed">{launchesError}</p>
              </div>
            ) : launches.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {launchesStaleMsg && (
                  <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 px-4 py-2.5 bg-amber-950/30 border border-amber-500/20 rounded-xl text-amber-400 text-xs font-mono">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    {launchesStaleMsg}
                  </div>
                )}
                {launches.map((launch) => (
                  <div
                    key={launch.id}
                    className="relative overflow-hidden rounded-2xl border border-slate-850 bg-slate-900/40 p-5 hover:border-slate-750 transition-all flex flex-col justify-between min-h-[220px]"
                  >
                    <div className="absolute top-0 right-0 h-16 w-16 bg-gradient-to-br from-cyan-500/5 to-transparent rounded-full blur-xl pointer-events-none" />
                    
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-black text-cyan-400 uppercase tracking-wider block">
                          {launch.provider?.name || 'Unknown Provider'}
                        </span>
                        <LaunchCountdown t0={launch.t0} />
                      </div>
                      
                      <div>
                        <h4 className="text-base font-bold text-slate-100 leading-snug line-clamp-1">
                          {launch.name}
                        </h4>
                        <span className="text-xs text-slate-400 font-mono block mt-0.5">
                          🚀 {launch.vehicle?.name || 'Unconfirmed Rocket'}
                        </span>
                      </div>
                      
                      <p className="text-xs text-slate-400 leading-relaxed min-h-[50px] line-clamp-3">
                        {launch.launch_description || 'No detailed mission description available.'}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-850 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <div className="truncate pr-2">
                        📍 {launch.pad?.location?.name || 'Launch Complex'}
                      </div>
                      {launch.slug && (
                        <a
                          href={`https://rocketlaunch.live/launch/${launch.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-500 hover:text-cyan-400 font-bold flex-shrink-0"
                        >
                          Details →
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 text-sm font-mono">
                No upcoming launches scheduled in current feed.
              </div>
            )}
          </div>
        )}

        {/* Flight telemetry curves (Altitude/Velocity vs Time) */}
        {activeTab === 'physics' && telemetry.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Altitude Profile SVG Chart */}
            <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-2">
              <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                <span>Altitude Flight Profile (km)</span>
                <span className="text-indigo-400 font-bold">MAX: {(altitude / 1000).toFixed(1)} km</span>
              </div>
              <div className="h-24 w-full bg-slate-950 rounded-lg overflow-hidden border border-slate-900 relative">
                <svg className="w-full h-full" viewBox="0 0 350 100" preserveAspectRatio="none">
                  <line x1="0" y1="25" x2="350" y2="25" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="0" y1="50" x2="350" y2="50" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="0" y1="75" x2="350" y2="75" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />

                  {altitudeChartPoints && (
                    <polyline
                      fill="none"
                      stroke="#818cf8"
                      strokeWidth="2"
                      points={altitudeChartPoints}
                    />
                  )}
                </svg>
              </div>
            </div>

            {/* Velocity Profile SVG Chart */}
            <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-2">
              <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                <span>Velocity Profile (km/h)</span>
                <span className="text-cyan-400 font-bold">MAX: {(velocity * 3.6).toLocaleString('en-US', { maximumFractionDigits: 0 })} km/h</span>
              </div>
              <div className="h-24 w-full bg-slate-950 rounded-lg overflow-hidden border border-slate-900 relative">
                <svg className="w-full h-full" viewBox="0 0 350 100" preserveAspectRatio="none">
                  <line x1="0" y1="25" x2="350" y2="25" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="0" y1="50" x2="350" y2="50" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />
                  <line x1="0" y1="75" x2="350" y2="75" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3" />

                  {speedChartPoints && (
                    <polyline
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth="2"
                      points={speedChartPoints}
                    />
                  )}
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
