'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Sun, Play, Pause, RefreshCw, BookOpen, ChevronDown, Calendar, Clock, Sparkles, Compass, Gauge, Info, Globe, ZoomIn, ZoomOut, Move } from 'lucide-react';

interface PlanetData {
  id: string;
  name: string;
  periodDays: number; // orbital period in Earth days
  color: string;
  accentColor: string;
  semiMajorAxisAU: number; // AU
  eccentricity: number;
  meanLongitudeJ2000: number; // degrees at J2000.0
  dailyMotionDeg: number; // degrees per day
  perihelionDeg: number; // longitude of perihelion
  diameterKm: string;
  temp: string;
  atmosphere: string;
  description: string;
}

const PLANETS: PlanetData[] = [
  {
    id: 'mercury',
    name: 'Mercury',
    periodDays: 87.97,
    color: '#9ca3af',
    accentColor: '#cbd5e1',
    semiMajorAxisAU: 0.387,
    eccentricity: 0.2056,
    meanLongitudeJ2000: 252.25,
    dailyMotionDeg: 4.0923,
    perihelionDeg: 77.46,
    diameterKm: '4,879 km',
    temp: '167°C (-180 to 430)',
    atmosphere: 'Trace Helium, Sodium, Oxygen',
    description: 'The smallest planet and closest to the Sun. It has a heavily cratered surface and experiences extreme temperature fluctuations.'
  },
  {
    id: 'venus',
    name: 'Venus',
    periodDays: 224.7,
    color: '#f59e0b',
    accentColor: '#fde047',
    semiMajorAxisAU: 0.723,
    eccentricity: 0.0067,
    meanLongitudeJ2000: 181.98,
    dailyMotionDeg: 1.6021,
    perihelionDeg: 131.53,
    diameterKm: '12,104 km',
    temp: '464°C (Runaway Greenhouse)',
    atmosphere: '96.5% Carbon Dioxide, 3.5% Nitrogen',
    description: 'Hottest planet in the solar system shrouded in dense toxic clouds of sulfuric acid, generating intense surface pressure.'
  },
  {
    id: 'earth',
    name: 'Earth',
    periodDays: 365.256,
    color: '#3b82f6',
    accentColor: '#60a5fa',
    semiMajorAxisAU: 1.000,
    eccentricity: 0.0167,
    meanLongitudeJ2000: 100.46,
    dailyMotionDeg: 0.9856,
    perihelionDeg: 102.95,
    diameterKm: '12,742 km',
    temp: '15°C (-89 to 58)',
    atmosphere: '78% Nitrogen, 21% Oxygen, 1% Argon',
    description: 'Our vibrant home world—the only known planet with abundant liquid surface water, dynamic plate tectonics, and thriving life.'
  },
  {
    id: 'mars',
    name: 'Mars',
    periodDays: 686.98,
    color: '#ef4444',
    accentColor: '#fca5a5',
    semiMajorAxisAU: 1.524,
    eccentricity: 0.0934,
    meanLongitudeJ2000: 355.45,
    dailyMotionDeg: 0.5240,
    perihelionDeg: 336.04,
    diameterKm: '6,779 km',
    temp: '-65°C (-125 to 20)',
    atmosphere: '95.3% Carbon Dioxide, 2.6% Nitrogen',
    description: 'The Red Planet featuring oxidized iron soil, solar system’s highest volcano (Olympus Mons), and polar carbon dioxide ice caps.'
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    periodDays: 4332.59,
    color: '#fb923c',
    accentColor: '#fed7aa',
    semiMajorAxisAU: 5.204,
    eccentricity: 0.0485,
    meanLongitudeJ2000: 34.40,
    dailyMotionDeg: 0.0831,
    perihelionDeg: 14.73,
    diameterKm: '139,820 km',
    temp: '-110°C (Cloud Tops)',
    atmosphere: '89.8% Hydrogen, 10.2% Helium',
    description: 'King of planets—a giant gas sphere with iconic cloud bands, powerful magnetic fields, and the centuries-old Great Red Spot storm.'
  },
  {
    id: 'saturn',
    name: 'Saturn',
    periodDays: 10759.22,
    color: '#eab308',
    accentColor: '#fef08a',
    semiMajorAxisAU: 9.582,
    eccentricity: 0.0555,
    meanLongitudeJ2000: 49.94,
    dailyMotionDeg: 0.0335,
    perihelionDeg: 92.43,
    diameterKm: '116,460 km',
    temp: '-140°C',
    atmosphere: '96.3% Hydrogen, 3.2% Helium',
    description: 'Stunning gas giant recognized by its extensive, luminous ring system made of billions of icy particles and rocky debris.'
  },
  {
    id: 'uranus',
    name: 'Uranus',
    periodDays: 30685.4,
    color: '#22d3ee',
    accentColor: '#a5f3fc',
    semiMajorAxisAU: 19.201,
    eccentricity: 0.0463,
    meanLongitudeJ2000: 313.23,
    dailyMotionDeg: 0.0117,
    perihelionDeg: 170.96,
    diameterKm: '50,724 km',
    temp: '-195°C',
    atmosphere: '82.5% Hydrogen, 15.2% Helium, 2.3% Methane',
    description: 'An ice giant with a pale cyan hue, spinning almost sideways on a 98° axial tilt, surrounded by subtle ring arcs.'
  },
  {
    id: 'neptune',
    name: 'Neptune',
    periodDays: 60189.0,
    color: '#6366f1',
    accentColor: '#c7d2fe',
    semiMajorAxisAU: 30.047,
    eccentricity: 0.0095,
    meanLongitudeJ2000: 304.88,
    dailyMotionDeg: 0.0060,
    perihelionDeg: 44.97,
    diameterKm: '49,244 km',
    temp: '-200°C',
    atmosphere: '80% Hydrogen, 19% Helium, 1.5% Methane',
    description: 'The outermost major planet, an ice giant of deep azure color experiencing supersonic solar system winds up to 2,100 km/h.'
  }
];

// Calculate Julian Date from JavaScript Date
function getJulianDate(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

// Convert Julian Date to days relative to J2000 epoch (2000-01-01T12:00:00Z = JD 2451545.0)
function getDaysFromJ2000(date: Date): number {
  return getJulianDate(date) - 2451545.0;
}

// Format date to ISO input string YYYY-MM-DD
function formatDateInput(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Format time input HH:MM
function formatTimeInput(d: Date): string {
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
}

export default function SolarSystemExplorer() {
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => formatDateInput(new Date()));
  const [selectedTimeStr, setSelectedTimeStr] = useState<string>(() => formatTimeInput(new Date()));
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(50); // Days animated per second
  const [focusedPlanetId, setFocusedPlanetId] = useState<string | null>(null);
  const [birthdayStr, setBirthdayStr] = useState<string>('1998-05-15');

  // Zoom & Pan Viewport States
  const [zoom, setZoom] = useState<number>(1.0);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchDistRef = useRef<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const starsRef = useRef<Star[]>([]);

  // Internal time offset in days added during animation
  const [animatedDaysOffset, setAnimatedDaysOffset] = useState<number>(0);

  // Compute base Date object from inputs
  const baseDate = useMemo(() => {
    try {
      const [y, m, d] = selectedDateStr.split('-').map(Number);
      const [h, min] = selectedTimeStr.split(':').map(Number);
      if (isNaN(y) || isNaN(m) || isNaN(d)) return new Date();
      return new Date(y, m - 1, d, h || 0, min || 0);
    } catch {
      return new Date();
    }
  }, [selectedDateStr, selectedTimeStr]);

  // Combined current simulated date
  const simulatedDate = useMemo(() => {
    const t = baseDate.getTime() + animatedDaysOffset * 86400000;
    return new Date(t);
  }, [baseDate, animatedDaysOffset]);

  const daysFromJ2000 = useMemo(() => getDaysFromJ2000(simulatedDate), [simulatedDate]);

  // Handle animation loop
  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let animFrame: number;

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setAnimatedDaysOffset((prev) => prev + dt * speedMultiplier);
      animFrame = requestAnimationFrame(loop);
    };

    animFrame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrame);
  }, [isPlaying, speedMultiplier]);

  // Reset animation offset when user changes date inputs explicitly
  const handleDateChange = (newDateStr: string) => {
    setSelectedDateStr(newDateStr);
    setAnimatedDaysOffset(0);
  };

  const handleTimeChange = (newTimeStr: string) => {
    setSelectedTimeStr(newTimeStr);
    setAnimatedDaysOffset(0);
  };

  // Date Presets
  const setPresetDate = (d: Date) => {
    setSelectedDateStr(formatDateInput(d));
    setSelectedTimeStr(formatTimeInput(d));
    setAnimatedDaysOffset(0);
  };

  // Reset Zoom & Pan Viewport
  const resetView = () => {
    setZoom(1.0);
    setPanOffset({ x: 0, y: 0 });
  };

  // Generate starfield once
  useEffect(() => {
    const stars: Star[] = [];
    for (let i = 0; i < 220; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.7 + 0.3
      });
    }
    starsRef.current = stars;
  }, []);

  // Mouse wheel zoom event listener
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.88;
      setZoom((prev) => Math.min(4.5, Math.max(0.4, prev * zoomFactor)));
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, []);

  // Compute calculated positions for all planets at current simulated daysFromJ2000
  const planetsPositions = useMemo(() => {
    return PLANETS.map((p) => {
      let L = (p.meanLongitudeJ2000 + p.dailyMotionDeg * daysFromJ2000) % 360;
      if (L < 0) L += 360;

      const angleRad = (L * Math.PI) / 180;
      
      let M = (L - p.perihelionDeg) % 360;
      if (M < 0) M += 360;
      const mRad = (M * Math.PI) / 180;
      const currentDistAU = p.semiMajorAxisAU * (1 - p.eccentricity * Math.cos(mRad));
      const velocityKmS = 29.78 / Math.sqrt(Math.max(0.1, currentDistAU));

      return {
        ...p,
        currentLongitudeDeg: L,
        angleRad,
        currentDistAU,
        velocityKmS
      };
    });
  }, [daysFromJ2000]);

  // Scaled orbital radius mapping for canvas visualization (pixels)
  const getScaledRadius = useCallback((aAU: number, canvasWidth: number) => {
    const minDim = Math.min(canvasWidth, 640);
    const maxRadius = minDim * 0.42;
    const scaleFactor = Math.pow(aAU / 30, 0.45);
    return 35 + scaleFactor * (maxRadius - 35);
  }, []);

  // Mouse / Touch Event Handlers for Panning & Pinch Zoom
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - panOffset.x, y: e.clientY - panOffset.y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    setPanOffset({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchDistRef.current = dist;
    } else if (e.touches.length === 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.touches[0].clientX - panOffset.x,
        y: e.touches[0].clientY - panOffset.y
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2 && touchDistRef.current !== null) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / touchDistRef.current;
      setZoom((prev) => Math.min(4.5, Math.max(0.4, prev * factor)));
      touchDistRef.current = dist;
    } else if (e.touches.length === 1 && isDragging) {
      setPanOffset({
        x: e.touches[0].clientX - dragStartRef.current.x,
        y: e.touches[0].clientY - dragStartRef.current.y
      });
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    touchDistRef.current = null;
  };

  // Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const cx = width / 2 + panOffset.x;
    const cy = height / 2 + panOffset.y;

    const nowSec = Date.now() * 0.001;

    // 1. Draw Space Background
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, width, height);

    // Deep space subtle nebula radial glow
    const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, width * 0.7);
    bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
    bgGrad.addColorStop(0.5, 'rgba(2, 6, 23, 0.95)');
    bgGrad.addColorStop(1, '#020617');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Render Starfield
    starsRef.current.forEach((star) => {
      ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // 2. Render Sun
    const sunRadius = Math.max(12, 18 * Math.pow(zoom, 0.4));

    // Sun Corona Flare Rays
    ctx.save();
    ctx.translate(cx, cy);
    const flareCount = 14;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < flareCount; i++) {
      const angle = (i / flareCount) * Math.PI * 2 + nowSec * 0.2;
      const rayLen = sunRadius + 6 + Math.sin(nowSec * 3 + i) * 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * sunRadius, Math.sin(angle) * sunRadius);
      ctx.lineTo(Math.cos(angle) * rayLen, Math.sin(angle) * rayLen);
      ctx.stroke();
    }
    ctx.restore();

    // Sun Outer Glow
    if (typeof ctx.createRadialGradient === 'function') {
      const sunGlow = ctx.createRadialGradient(cx, cy, sunRadius * 0.4, cx, cy, sunRadius * 2.8);
      sunGlow.addColorStop(0, 'rgba(253, 224, 71, 0.9)');
      sunGlow.addColorStop(0.4, 'rgba(249, 115, 22, 0.4)');
      sunGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, sunRadius * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Sun Core
      const sunCore = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, sunRadius);
      sunCore.addColorStop(0, '#ffffff');
      sunCore.addColorStop(0.3, '#fde047');
      sunCore.addColorStop(0.7, '#f97316');
      sunCore.addColorStop(1, '#ea580c');
      ctx.fillStyle = sunCore;
    } else {
      ctx.fillStyle = '#fbbf24';
    }
    ctx.beginPath();
    ctx.arc(cx, cy, sunRadius, 0, Math.PI * 2);
    ctx.fill();

    // Vernal Equinox Direction Axis Line (0° reference)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + width * 0.45, cy);
    ctx.stroke();
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.font = '9px monospace';
    ctx.fillText('0° Vernal Equinox ♈', cx + width * 0.32, cy - 6);

    // 3. Render Planet Orbits and 3D Rotating Bodies
    planetsPositions.forEach((planet) => {
      const orbR = getScaledRadius(planet.semiMajorAxisAU, width) * zoom;

      // Center offset due to orbital eccentricity
      const offsetX = orbR * planet.eccentricity * Math.cos((planet.perihelionDeg * Math.PI) / 180);
      const offsetY = orbR * planet.eccentricity * Math.sin((planet.perihelionDeg * Math.PI) / 180);

      const orbitCx = cx - offsetX;
      const orbitCy = cy - offsetY;

      // Draw Orbit Path
      ctx.beginPath();
      if (typeof ctx.ellipse === 'function') {
        ctx.ellipse(orbitCx, orbitCy, orbR, orbR * (1 - planet.eccentricity * 0.15), 0, 0, Math.PI * 2);
      } else {
        ctx.arc(orbitCx, orbitCy, orbR, 0, Math.PI * 2);
      }
      ctx.strokeStyle = focusedPlanetId === planet.id ? planet.accentColor : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = focusedPlanetId === planet.id ? 1.5 : 1;
      ctx.stroke();

      // Planet Position Coordinates
      const px = cx + Math.cos(planet.angleRad) * orbR;
      const py = cy - Math.sin(planet.angleRad) * orbR;

      // Determine Planet Render Size (scales dynamically with zoom)
      let baseSize = 5;
      if (planet.id === 'jupiter') baseSize = 11;
      else if (planet.id === 'saturn') baseSize = 9;
      else if (planet.id === 'uranus' || planet.id === 'neptune') baseSize = 7.5;
      else if (planet.id === 'earth' || planet.id === 'venus') baseSize = 6;
      else baseSize = 4.5;

      const size = Math.max(3, baseSize * Math.pow(zoom, 0.5));

      // Draw Saturn Rings
      if (planet.id === 'saturn') {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-Math.PI / 6);
        
        if (typeof ctx.ellipse === 'function') {
          ctx.beginPath();
          ctx.ellipse(0, 0, size * 2.3, size * 0.8, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.75)';
          ctx.lineWidth = Math.max(1.5, 3 * Math.pow(zoom, 0.5));
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(0, 0, size * 1.6, size * 0.55, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        ctx.restore();
      }

      // Draw Selection Pulse Ring
      if (focusedPlanetId === planet.id) {
        ctx.strokeStyle = planet.accentColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, size + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Compute Sun Light Vector Shading (3D Directional Lighting towards Sun)
      const dx = cx - px;
      const dy = cy - py;
      const lightAngle = Math.atan2(dy, dx);

      // Light offset highlight point on the sphere surface
      const lightOffX = px + Math.cos(lightAngle) * (size * 0.45);
      const lightOffY = py + Math.sin(lightAngle) * (size * 0.45);

      // Render 3D Sphere Surface with Sun Light Gradient & Shadow Terminator
      let grad: CanvasGradient | string = planet.color;
      if (typeof ctx.createRadialGradient === 'function') {
        const g = ctx.createRadialGradient(lightOffX, lightOffY, size * 0.05, px, py, size * 1.05);

        if (planet.id === 'earth') {
          g.addColorStop(0, '#93c5fd'); // bright lit ocean
          g.addColorStop(0.35, '#3b82f6');
          g.addColorStop(0.75, '#1d4ed8');
          g.addColorStop(1, '#020617'); // night side shadow
        } else if (planet.id === 'mars') {
          g.addColorStop(0, '#fca5a5');
          g.addColorStop(0.4, '#ef4444');
          g.addColorStop(0.8, '#991b1b');
          g.addColorStop(1, '#020617');
        } else if (planet.id === 'jupiter') {
          g.addColorStop(0, '#fed7aa');
          g.addColorStop(0.4, '#fb923c');
          g.addColorStop(0.8, '#c2410c');
          g.addColorStop(1, '#020617');
        } else {
          g.addColorStop(0, planet.accentColor);
          g.addColorStop(0.5, planet.color);
          g.addColorStop(0.85, '#1e293b');
          g.addColorStop(1, '#020617');
        }
        grad = g;
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();

      // Render Rotating 3D Globe Surface Features (Earth Continents, Jupiter Bands & Great Red Spot, Mars Ice Cap)
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      if (typeof ctx.clip === 'function') ctx.clip(); // Clip surface details inside planet sphere boundary

      const spinAngle = nowSec * 0.8; // Globe rotation angle

      if (planet.id === 'earth') {
        // Rotating Green Continental Patches
        ctx.fillStyle = 'rgba(34, 197, 94, 0.8)';
        for (let i = 0; i < 3; i++) {
          const continentX = px + Math.sin(spinAngle + i * 2.1) * (size * 0.7);
          const continentY = py + Math.cos(spinAngle * 0.5 + i * 1.5) * (size * 0.4);
          if (Math.cos(spinAngle + i * 2.1) > -0.2) {
            ctx.beginPath();
            ctx.arc(continentX, continentY, size * 0.38, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // White Atmosphere Cloud Wisps
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(px - size * 0.2, py - size * 0.3, size * 0.4, 0, Math.PI * 2);
        ctx.fill();

        // Polar Ice Cap
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py - size * 0.6, size * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (planet.id === 'jupiter') {
        // Rotating Cloud Band Stripes
        ctx.fillStyle = 'rgba(124, 45, 18, 0.4)';
        ctx.fillRect(px - size, py - size * 0.4, size * 2, size * 0.25);
        ctx.fillRect(px - size, py + size * 0.15, size * 2, size * 0.25);

        // Great Red Spot Rotating Across Surface
        const spotX = px + Math.sin(spinAngle * 0.6) * (size * 0.6);
        if (Math.cos(spinAngle * 0.6) > -0.3) {
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          if (typeof ctx.ellipse === 'function') {
            ctx.ellipse(spotX, py + size * 0.2, size * 0.35, size * 0.2, 0, 0, Math.PI * 2);
          } else {
            ctx.arc(spotX, py + size * 0.2, size * 0.25, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      } else if (planet.id === 'mars') {
        // Rotating Dark Maria Patches
        ctx.fillStyle = 'rgba(127, 29, 29, 0.6)';
        const mariaX = px + Math.sin(spinAngle) * (size * 0.5);
        if (Math.cos(spinAngle) > -0.2) {
          ctx.beginPath();
          ctx.arc(mariaX, py + size * 0.1, size * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        // White Polar Ice Cap
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py - size * 0.6, size * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Render ALWAYS VISIBLE Planet Name & Angle Badge Label
      ctx.textAlign = 'center';
      const nameFontSize = Math.max(10, Math.min(15, 11 * Math.pow(zoom, 0.2)));
      
      const nameText = planet.name;
      const angleText = `${planet.currentLongitudeDeg.toFixed(1)}°`;
      
      ctx.font = focusedPlanetId === planet.id ? `bold ${nameFontSize}px sans-serif` : `${nameFontSize}px sans-serif`;
      const nameWidth = ctx.measureText(nameText).width;
      ctx.font = '9px monospace';
      const angleWidth = ctx.measureText(angleText).width;
      
      const padX = 8;
      const boxW = Math.max(nameWidth, angleWidth) + padX * 2;
      const boxH = nameFontSize + 14;
      const boxX = px - boxW / 2;
      const boxY = py - size - boxH - 6;

      // Draw dark semi-transparent pill container background
      ctx.fillStyle = focusedPlanetId === planet.id ? 'rgba(30, 41, 59, 0.92)' : 'rgba(15, 23, 42, 0.82)';
      ctx.strokeStyle = focusedPlanetId === planet.id ? planet.accentColor : 'rgba(51, 65, 85, 0.7)';
      ctx.lineWidth = focusedPlanetId === planet.id ? 1.5 : 1;

      if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 6);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeRect(boxX, boxY, boxW, boxH);
      }

      // Draw Planet Name Text
      ctx.fillStyle = focusedPlanetId === planet.id ? '#fbbf24' : '#f8fafc';
      ctx.font = focusedPlanetId === planet.id ? `bold ${nameFontSize}px sans-serif` : `${nameFontSize}px sans-serif`;
      ctx.fillText(nameText, px, boxY + nameFontSize + 1);

      // Draw Ecliptic Angle Subtext
      ctx.fillStyle = focusedPlanetId === planet.id ? '#fef08a' : '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText(angleText, px, boxY + nameFontSize + 12);

      ctx.shadowBlur = 0;
    });

  }, [planetsPositions, focusedPlanetId, zoom, panOffset, getScaledRadius]);

  // Handle Canvas Click to Focus Planet
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // Prevent focus trigger if user was dragging/panning
    if (Math.hypot(e.clientX - dragStartRef.current.x - panOffset.x, e.clientY - dragStartRef.current.y - panOffset.y) > 6) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const cx = width / 2 + panOffset.x;
    const cy = height / 2 + panOffset.y;

    // Check click on Sun
    const distSun = Math.hypot(mx - cx, my - cy);
    if (distSun < 25 * Math.pow(zoom, 0.4)) {
      setFocusedPlanetId(null);
      return;
    }

    // Check click on planets
    let foundId: string | null = null;
    let minDist = Infinity;

    planetsPositions.forEach((planet) => {
      const orbR = getScaledRadius(planet.semiMajorAxisAU, width) * zoom;
      const px = cx + Math.cos(planet.angleRad) * orbR;
      const py = cy - Math.sin(planet.angleRad) * orbR;

      const d = Math.hypot(mx - px, my - py);
      if (d < 24 && d < minDist) {
        minDist = d;
        foundId = planet.id;
      }
    });

    setFocusedPlanetId(foundId);
  };

  const activePlanet = useMemo(() => {
    return planetsPositions.find((p) => p.id === focusedPlanetId) || null;
  }, [planetsPositions, focusedPlanetId]);

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden select-none">
      {/* Background Gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none z-0" />

      <div className="relative z-10 p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-850 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sun className="w-5 h-5 text-amber-500 animate-spin-slow" />
              <h2 className="text-xl font-bold tracking-tight text-white font-mono">SOLAR SYSTEM EXPLORER</h2>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-mono uppercase tracking-wider">
                3D Globe & Pinch-Zoom
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Simulate actual planetary positions using Keplerian orbital mechanics and 3D rotating globe physics.
            </p>
          </div>

          {/* Quick Date Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mr-1">PRESETS:</span>
            <button
              onClick={() => setPresetDate(new Date())}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-xs font-mono text-slate-300 hover:text-amber-400 transition-all flex items-center gap-1"
            >
              <Clock className="w-3 h-3 text-amber-500" /> Today
            </button>
            <button
              onClick={() => setPresetDate(new Date(2000, 0, 1, 12, 0))}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-xs font-mono text-slate-300 hover:text-amber-400 transition-all"
            >
              J2000 Epoch
            </button>
            <button
              onClick={() => {
                const parts = birthdayStr.split('-').map(Number);
                if (parts.length === 3) setPresetDate(new Date(parts[0], parts[1] - 1, parts[2]));
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-xs font-mono text-slate-300 hover:text-amber-400 transition-all flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-amber-400" /> Birthday
            </button>
            <button
              onClick={() => setPresetDate(new Date(1900, 0, 1))}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-xs font-mono text-slate-300 hover:text-amber-400 transition-all"
            >
              Jan 1 1900
            </button>
            <button
              onClick={() => setPresetDate(new Date(2100, 0, 1))}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-xs font-mono text-slate-300 hover:text-amber-400 transition-all"
            >
              Jan 1 2100
            </button>
          </div>
        </div>

        {/* Main Grid: Controls + Interactive Canvas + Telemetry */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Controls Panel (4 Columns) */}
          <div className="lg:col-span-4 space-y-4 bg-slate-900/60 border border-slate-850 p-5 rounded-2xl backdrop-blur-md flex flex-col justify-between">
            <div className="space-y-4">
              
              {/* Date & Time Picker */}
              <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-850">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-slate-900 pb-2">
                  <span className="flex items-center gap-1.5 text-amber-400 font-semibold uppercase">
                    <Calendar className="w-3.5 h-3.5 text-amber-500" /> Date & Time Inputs
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">UT Longitude</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 block mb-1 uppercase">Calendar Date</label>
                    <input
                      type="date"
                      aria-label="Calendar Date"
                      value={selectedDateStr}
                      onChange={(e) => handleDateChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-500/60"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 block mb-1 uppercase">Time (HH:MM)</label>
                    <input
                      type="time"
                      aria-label="Time (HH:MM)"
                      value={selectedTimeStr}
                      onChange={(e) => handleTimeChange(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-amber-500/60"
                    />
                  </div>
                </div>

                {/* Birthday DOB quick-input field */}
                <div className="pt-2 border-t border-slate-900/80 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase">Your Birthday:</span>
                  <input
                    type="date"
                    aria-label="Your Birthday"
                    value={birthdayStr}
                    onChange={(e) => setBirthdayStr(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded px-2 py-0.5 text-[11px] font-mono text-amber-300"
                  />
                </div>

                {/* Epoch Elapsed Summary */}
                <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-850 text-center space-y-0.5">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Simulated Epoch Offset</div>
                  <div className="text-xs font-mono font-bold text-amber-400">
                    {daysFromJ2000 >= 0 ? `+${daysFromJ2000.toFixed(1)} days` : `${daysFromJ2000.toFixed(1)} days`}
                    <span className="text-slate-400 font-normal text-[11px] ml-1.5">
                      ({(daysFromJ2000 / 365.25).toFixed(2)} yrs from J2000)
                    </span>
                  </div>
                </div>
              </div>

              {/* Speed Controller */}
              <div className="space-y-2 bg-slate-950 p-4 rounded-xl border border-slate-850">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-slate-400 font-semibold uppercase flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-amber-500" /> Motion Speed
                  </span>
                  <span className="text-amber-400 font-bold font-mono">{speedMultiplier}x days/sec</span>
                </div>
                <input
                  type="range"
                  aria-label="Motion Speed"
                  min="1"
                  max="300"
                  value={speedMultiplier}
                  onChange={(e) => setSpeedMultiplier(parseInt(e.target.value, 10))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-900 rounded-lg outline-none"
                />
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-lg text-xs font-mono font-semibold transition-all text-amber-400"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {isPlaying ? 'PAUSE ORBITS' : 'RESUME ORBITS'}
                  </button>
                  <button
                    onClick={() => {
                      setAnimatedDaysOffset(0);
                      setSelectedDateStr(formatDateInput(new Date()));
                      setSelectedTimeStr(formatTimeInput(new Date()));
                    }}
                    className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-lg text-xs font-mono font-semibold transition-all flex items-center justify-center gap-1 text-slate-300"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> RESET
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Planet Selector */}
            <div className="pt-3 space-y-2 border-t border-slate-850">
              <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 uppercase tracking-wide">
                <span>Select Planet Focus</span>
                <span>{focusedPlanetId ? '1 Selected' : 'Overview'}</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-3 gap-1.5">
                <button
                  onClick={() => setFocusedPlanetId(null)}
                  className={`px-2 py-1.5 rounded-lg border text-center text-xs font-mono truncate transition-all ${
                    focusedPlanetId === null
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold'
                      : 'bg-slate-950 border-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ☀️ Sun
                </button>
                {PLANETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setFocusedPlanetId(p.id)}
                    className={`px-2 py-1.5 rounded-lg border text-center text-xs font-mono truncate transition-all ${
                      focusedPlanetId === p.id
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-bold'
                        : 'bg-slate-950 border-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* HTML5 Canvas View (8 Columns) */}
          <div
            ref={containerRef}
            className="lg:col-span-8 bg-slate-950 border border-slate-850 rounded-2xl overflow-hidden min-h-[460px] flex flex-col relative group"
          >
            {/* Top Canvas Overlay Bar */}
            <div className="absolute top-4 left-4 right-4 z-20 pointer-events-none flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                  3D GLOBE HELIOCENTRIC MODEL
                </span>
                <h4 className="text-xs font-bold text-slate-200 font-mono">
                  {simulatedDate.toUTCString().replace('GMT', 'UTC')}
                </h4>
              </div>

              {/* Viewport Zoom & Pan Indicator HUD */}
              <div className="flex items-center gap-2 pointer-events-auto bg-slate-900/90 border border-slate-800 p-1 rounded-xl shadow-lg">
                <span className="text-[10px] font-mono text-amber-400 px-2 font-bold">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((prev) => Math.min(4.5, prev * 1.2))}
                  aria-label="Zoom In"
                  title="Zoom In"
                  className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-amber-400 transition-all"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setZoom((prev) => Math.max(0.4, prev / 1.2))}
                  aria-label="Zoom Out"
                  title="Zoom Out"
                  className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-amber-400 transition-all"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={resetView}
                  aria-label="Reset Viewport"
                  title="Reset Viewport"
                  className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-amber-400 transition-all flex items-center gap-1 text-[10px] font-mono"
                >
                  <Move className="w-3.5 h-3.5" /> Reset
                </button>
              </div>
            </div>

            {/* Bottom Canvas Interaction Hint */}
            <div className="absolute bottom-3 left-4 z-20 pointer-events-none text-[10px] font-mono text-slate-500 bg-slate-950/80 px-2 py-0.5 rounded border border-slate-900">
              💡 Pinch or Scroll wheel to zoom &bull; Drag mouse/finger to pan viewport
            </div>

            {/* Interactive Canvas Renderer */}
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className={`w-full h-full min-h-[460px] flex-1 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            />
          </div>

        </div>

        {/* Selected Planet HUD Telemetry Card */}
        {activePlanet && (
          <div className="bg-slate-900/80 border border-slate-800/90 p-6 rounded-2xl backdrop-blur-md space-y-4 animate-fade-in shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded-full shadow-[0_0_8px_currentColor]"
                  style={{ backgroundColor: activePlanet.color, color: activePlanet.accentColor }}
                />
                <h3 className="text-lg font-bold text-white tracking-tight font-mono">{activePlanet.name} Telemetry</h3>
                <span className="px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800 text-[10px] font-mono uppercase">
                  ACTIVE TARGET
                </span>
              </div>
              <button
                onClick={() => setFocusedPlanetId(null)}
                className="text-xs font-mono text-slate-400 hover:text-slate-200"
              >
                Close HUD ✕
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-850">
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Ecliptic Longitude</span>
                <div className="text-base font-bold font-mono text-amber-400 mt-0.5">
                  {activePlanet.currentLongitudeDeg.toFixed(2)}°
                </div>
              </div>
              <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-850">
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Distance from Sun</span>
                <div className="text-base font-bold font-mono text-amber-400 mt-0.5">
                  {activePlanet.currentDistAU.toFixed(3)} AU
                </div>
              </div>
              <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-850">
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Orbital Velocity</span>
                <div className="text-base font-bold font-mono text-amber-400 mt-0.5">
                  {activePlanet.velocityKmS.toFixed(1)} km/s
                </div>
              </div>
              <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-850">
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Orbital Period</span>
                <div className="text-base font-bold font-mono text-amber-400 mt-0.5">
                  {activePlanet.periodDays} days
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
              <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-900">
                <span className="text-slate-500 uppercase block text-[9.5px]">Diameter:</span>
                <span className="text-slate-200 font-bold">{activePlanet.diameterKm}</span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-900">
                <span className="text-slate-500 uppercase block text-[9.5px]">Surface Temp:</span>
                <span className="text-slate-200 font-bold">{activePlanet.temp}</span>
              </div>
              <div className="bg-slate-950/40 p-2.5 rounded-lg border border-slate-900">
                <span className="text-slate-500 uppercase block text-[9.5px]">Atmosphere:</span>
                <span className="text-slate-200 truncate block" title={activePlanet.atmosphere}>
                  {activePlanet.atmosphere}
                </span>
              </div>
            </div>

            <p className="text-slate-300 text-xs leading-relaxed border-t border-slate-900 pt-3">
              {activePlanet.description}
            </p>
          </div>
        )}

        {/* Educational Explainer Section */}
        <div className="w-full mt-6 border-t border-slate-900 pt-6">
          <details className="group border border-slate-800 rounded-2xl bg-slate-950/40 p-6 shadow-xl transition-all duration-300">
            <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-300 list-none select-none">
              <div className="flex items-center gap-2.5 text-sm font-mono tracking-wide">
                <BookOpen className="h-5 w-5 text-amber-500" />
                <span>KEPLER&apos;S LAWS & JULIAN DATE CELESTIAL MECHANICS</span>
              </div>
              <span className="transition-transform duration-300 group-open:rotate-180">
                <ChevronDown className="h-5 w-5 text-slate-500" />
              </span>
            </summary>

            <div className="mt-6 border-t border-slate-900 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 text-sm text-slate-400 leading-relaxed font-sans">
              
              {/* Physics Explanation */}
              <div className="lg:col-span-8 space-y-5">
                <div>
                  <h4 className="font-semibold text-slate-200 text-xs flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Sun className="h-4 w-4 text-amber-500" />
                    1. Julian Date Positioning (J2000 Baseline)
                  </h4>
                  <p className="text-xs">
                    Planetary positions are calculated from the J2000.0 epoch standard (January 1, 2000 at 12:00 UTC). Julian Date math converts calendar dates into total days elapsed ($d$), enabling precise heliocentric mean longitude calculations:
                  </p>
                  <div className="bg-slate-950 rounded-xl p-3 my-2 font-mono text-amber-400 text-xs border border-slate-850 flex justify-center">
                    L(d) = (L₀ + n × d) mod 360°
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Where $L_0$ is the mean longitude at J2000 epoch and $n$ is the planet&apos;s mean daily motion in degrees per day.
                  </p>
                </div>

                <hr className="border-slate-900" />

                <div>
                  <h4 className="font-semibold text-slate-200 text-xs flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Compass className="h-4 w-4 text-amber-500" />
                    2. Kepler&apos;s Harmonic Law ($T^2 \propto a^3$)
                  </h4>
                  <p className="text-xs">
                    The square of an orbit&apos;s period ($T$) is directly proportional to the cube of its semi-major axis ($a$). Inner planets travel much faster than outer planets, dropping from Mercury&apos;s 47.4 km/s down to Neptune&apos;s 5.4 km/s.
                  </p>
                </div>
              </div>

              {/* Orbital Speed Comparison Track */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center p-5 bg-slate-900/40 rounded-2xl border border-slate-850 space-y-4">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest text-center">
                  Relative Speed Comparison
                </span>
                
                <div className="relative h-40 w-40 rounded-full border border-slate-800 bg-slate-950 flex items-center justify-center overflow-hidden">
                  <div className="h-4 w-4 rounded-full bg-amber-500 shadow-[0_0_12px_#f59e0b] relative z-10" />
                  
                  {/* Mercury */}
                  <div className="absolute h-12 w-12 rounded-full border border-slate-900 flex items-center justify-center animate-[spin_2s_linear_infinite]">
                    <div className="absolute top-0 h-1.5 w-1.5 rounded-full bg-slate-400" />
                  </div>
                  
                  {/* Venus */}
                  <div className="absolute h-20 w-20 rounded-full border border-slate-900 flex items-center justify-center animate-[spin_5.1s_linear_infinite]">
                    <div className="absolute top-0 h-2 w-2 rounded-full bg-amber-500" />
                  </div>

                  {/* Earth */}
                  <div className="absolute h-28 w-28 rounded-full border border-slate-900 flex items-center justify-center animate-[spin_8.3s_linear_infinite]">
                    <div className="absolute top-0 h-2 w-2 rounded-full bg-blue-500" />
                  </div>

                  {/* Mars */}
                  <div className="absolute h-36 w-36 rounded-full border border-slate-900 flex items-center justify-center animate-[spin_15.6s_linear_infinite]">
                    <div className="absolute top-0 h-2 w-2 rounded-full bg-red-500" />
                  </div>
                </div>

                <div className="text-center font-mono text-[9px] text-slate-500 space-y-0.5">
                  <div className="text-amber-400 font-bold text-[10px]">KEPLER RELATIVE RATIOS</div>
                  <div>Mercury: 88d &bull; Venus: 225d</div>
                  <div>Earth: 365d &bull; Mars: 687d</div>
                </div>
              </div>

            </div>
          </details>
        </div>

      </div>
    </div>
  );
}
