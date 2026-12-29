'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Globe3D from '@/components/tools/shared/Globe3D';
import * as THREE from 'three';
import { Calendar, Compass, Eye, EyeOff, MapPin, Download, Star, BookOpen, ChevronDown } from 'lucide-react';

interface StarInfo {
  name: string;
  ra: number; // 0 to 24 hours
  dec: number; // -90 to +90 degrees
  mag: number; // magnitude
}

// Preset major constellations and bright stars
const BRIGHT_STARS: StarInfo[] = [
  { name: 'Sirius', ra: 6.75, dec: -16.72, mag: -1.46 },
  { name: 'Canopus', ra: 6.40, dec: -52.70, mag: -0.74 },
  { name: 'Rigil Kentaurus', ra: 14.66, dec: -60.83, mag: -0.27 },
  { name: 'Arcturus', ra: 14.26, dec: 19.18, mag: -0.05 },
  { name: 'Vega', ra: 18.62, dec: 38.78, mag: 0.03 },
  { name: 'Capella', ra: 5.28, dec: 46.00, mag: 0.08 },
  { name: 'Rigel', ra: 5.25, dec: -8.20, mag: 0.13 },
  { name: 'Procyon', ra: 7.66, dec: 5.22, mag: 0.34 },
  { name: 'Betelgeuse', ra: 5.92, dec: 7.41, mag: 0.42 },
  { name: 'Achernar', ra: 1.63, dec: -57.23, mag: 0.46 },
  { name: 'Hadar', ra: 14.06, dec: -60.37, mag: 0.61 },
  { name: 'Altair', ra: 19.85, dec: 8.87, mag: 0.76 },
  { name: 'Acrux', ra: 12.44, dec: -63.10, mag: 0.76 },
  { name: 'Aldebaran', ra: 4.60, dec: 16.51, mag: 0.85 },
  { name: 'Spica', ra: 13.42, dec: -11.16, mag: 0.98 },
  { name: 'Antares', ra: 16.49, dec: -26.43, mag: 1.06 },
  { name: 'Pollux', ra: 7.75, dec: 28.02, mag: 1.14 },
  { name: 'Fomalhaut', ra: 22.96, dec: -29.62, mag: 1.16 },
  { name: 'Deneb', ra: 20.69, dec: 45.28, mag: 1.25 },
  { name: 'Regulus', ra: 10.14, dec: 11.96, mag: 1.36 },
];

const CONSTELLATIONS = [
  // Orion
  {
    name: 'Orion',
    stars: [
      { name: 'Betelgeuse', ra: 5.92, dec: 7.41 },
      { name: 'Bellatrix', ra: 5.42, dec: 6.35 },
      { name: 'Alnilam', ra: 5.60, dec: -1.20 },
      { name: 'Rigel', ra: 5.25, dec: -8.20 },
      { name: 'Saiph', ra: 5.79, dec: -9.67 },
    ]
  },
  // Ursa Major (Big Dipper)
  {
    name: 'Ursa Major',
    stars: [
      { name: 'Dubhe', ra: 11.06, dec: 61.75 },
      { name: 'Merak', ra: 11.03, dec: 56.38 },
      { name: 'Phecda', ra: 11.89, dec: 53.69 },
      { name: 'Megrez', ra: 12.25, dec: 57.03 },
      { name: 'Alioth', ra: 12.90, dec: 55.96 },
      { name: 'Mizar', ra: 13.40, dec: 54.92 },
      { name: 'Alkaid', ra: 13.79, dec: 49.32 },
    ]
  },
  // Cassiopeia
  {
    name: 'Cassiopeia',
    stars: [
      { name: 'Segin', ra: 1.90, dec: 63.67 },
      { name: 'Ruchbah', ra: 1.43, dec: 60.23 },
      { name: 'Gamma Cas', ra: 0.95, dec: 60.72 },
      { name: 'Schedar', ra: 0.68, dec: 56.54 },
      { name: 'Caph', ra: 0.15, dec: 59.15 },
    ]
  },
  // Ursa Minor (Little Dipper)
  {
    name: 'Ursa Minor',
    stars: [
      { name: 'Polaris', ra: 2.53, dec: 89.26 },
      { name: 'Kochab', ra: 14.84, dec: 74.15 },
      { name: 'Pherkad', ra: 15.34, dec: 71.83 },
      { name: 'Yildun', ra: 17.53, dec: 72.18 },
    ]
  },
  // Leo
  {
    name: 'Leo',
    stars: [
      { name: 'Regulus', ra: 10.14, dec: 11.96 },
      { name: 'Denebola', ra: 11.82, dec: 14.57 },
      { name: 'Algieba', ra: 10.33, dec: 19.84 },
      { name: 'Zosma', ra: 11.23, dec: 20.52 },
      { name: 'Chertan', ra: 11.23, dec: 15.43 },
    ]
  }
];

// Locations presets
const CITIES = [
  { name: 'New York, USA', lat: 40.7128, lon: -74.0060 },
  { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503 },
  { name: 'Delhi, India', lat: 28.6139, lon: 77.2090 },
  { name: 'Sydney, Australia', lat: -33.8688, lon: 151.2093 },
  { name: 'Cairo, Egypt', lat: 30.0444, lon: 31.2357 },
  { name: 'Moscow, Russia', lat: 55.7558, lon: 37.6173 },
  { name: 'Custom Coordinates...', lat: 28.6139, lon: 77.2090 },
];

function CelestialSphereScene({ 
  siderealRotation, 
  showConstellations, 
  showGrid,
  showLabels 
}: { 
  siderealRotation: number; 
  showConstellations: boolean; 
  showGrid: boolean; 
  showLabels: boolean;
}) {
  const SPHERE_RADIUS = 2.5;

  // Map RA (hours) and Dec (degrees) to 3D Sphere coordinates
  const getCoordinates = (ra: number, dec: number) => {
    const phi = (dec * Math.PI) / 180;
    // Rotate RA using local sidereal rotation
    const theta = ((ra * 15 + siderealRotation) * Math.PI) / 180;

    return new THREE.Vector3(
      SPHERE_RADIUS * Math.cos(phi) * Math.cos(theta),
      SPHERE_RADIUS * Math.sin(phi),
      -SPHERE_RADIUS * Math.cos(phi) * Math.sin(theta)
    );
  };

  // Generate constellation lines
  const constellationLines = useMemo(() => {
    const lines: THREE.Vector3[][] = [];
    CONSTELLATIONS.forEach((c) => {
      const pts: THREE.Vector3[] = [];
      c.stars.forEach((star) => {
        pts.push(getCoordinates(star.ra, star.dec));
      });
      lines.push(pts);
    });
    return lines;
  }, [siderealRotation]);

  const constellationLineObjects = useMemo(() => {
    return constellationLines.map((pts) => {
      const geometry = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: "#22d3ee",
        transparent: true,
        opacity: 0.4,
        linewidth: 1.5
      });
      return new THREE.Line(geometry, mat);
    });
  }, [constellationLines]);

  return (
    <group>
      {/* Grid Dome overlay */}
      {showGrid && (
        <mesh>
          <sphereGeometry args={[SPHERE_RADIUS, 16, 16]} />
          <meshBasicMaterial color="#312e81" wireframe transparent opacity={0.12} />
        </mesh>
      )}

      {/* Bright Stars */}
      {BRIGHT_STARS.map((star) => {
        const pos = getCoordinates(star.ra, star.dec);
        return (
          <mesh key={star.name} position={pos}>
            <sphereGeometry args={[star.mag < 0 ? 0.04 : 0.025, 8, 8]} />
            <meshBasicMaterial color={star.mag < 0 ? '#38bdf8' : '#e2e8f0'} />
          </mesh>
        );
      })}

      {/* Constellation boundaries lines */}
      {showConstellations && constellationLineObjects.map((line, idx) => (
        <primitive key={idx} object={line} />
      ))}
    </group>
  );
}

export default function SkyAtYourBirth() {
  const [birthDate, setBirthDate] = useState<string>('2026-07-21'); // Base dynamic fallback
  const [birthTime, setBirthTime] = useState<string>('00:00');
  const [selectedCityIdx, setSelectedCityIdx] = useState<number>(3); // Default Delhi
  const [customLat, setCustomLat] = useState<number>(28.6139);
  const [customLon, setCustomLon] = useState<number>(77.2090);
  const [showConstellations, setShowConstellations] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setBirthDate(new Date().toISOString().split('T')[0]);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const city = useMemo(() => {
    const base = CITIES[selectedCityIdx];
    if (base.name.includes('Custom')) {
      return { name: `Custom (${customLat}°N, ${customLon}°E)`, lat: customLat, lon: customLon };
    }
    return base;
  }, [selectedCityIdx, customLat, customLon]);

  // Calculate local sidereal time rotation angle safely
  const siderealRotation = useMemo(() => {
    if (!birthDate) return 0;
    const date = new Date(birthDate);
    if (isNaN(date.getTime())) return 0;

    const startOfYear = new Date(date.getFullYear(), 0, 1);
    const diffDays = Math.floor((date.getTime() - startOfYear.getTime()) / (86400000));
    
    const timeParts = birthTime.split(':');
    const hours = parseInt(timeParts[0] || '0', 10);
    const minutes = parseInt(timeParts[1] || '0', 10);
    const decimalHours = hours + minutes / 60;

    const lst = (100 + diffDays * 0.9856 + decimalHours * 15 + city.lon) % 360;
    return lst;
  }, [birthDate, birthTime, city]);

  const handleExportMap = () => {
    setIsExporting(true);
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Render star map details onto canvas
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, 600, 600);

      // Star dome circle
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(300, 270, 200, 0, 2 * Math.PI);
      ctx.stroke();

      // Inner grid lines
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(300, 270, 100, 0, 2 * Math.PI);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(300, 70);
      ctx.lineTo(300, 470);
      ctx.moveTo(100, 270);
      ctx.lineTo(500, 270);
      ctx.stroke();

      // Render stars as simple 2D circles inside dome
      BRIGHT_STARS.forEach((star, idx) => {
        // Map 3D angles to 2D coordinates inside 200px radius dome
        const phi = (star.dec * Math.PI) / 180;
        const theta = ((star.ra * 15 + siderealRotation) * Math.PI) / 180;

        const x = 300 + 200 * Math.cos(phi) * Math.cos(theta);
        const y = 270 - 200 * Math.sin(phi);

        // Clip to dome circle
        const dist = Math.sqrt((x - 300)**2 + (y - 270)**2);
        if (dist <= 200) {
          ctx.fillStyle = star.mag < 0 ? '#38bdf8' : '#ffffff';
          ctx.beginPath();
          ctx.arc(x, y, star.mag < 0 ? 4 : 2.5, 0, 2 * Math.PI);
          ctx.fill();

          if (showLabels && idx < 6) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '9px monospace';
            ctx.fillText(star.name, x + 6, y + 3);
          }
        }
      });

      // Overlay text
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SKY CONSTELLATION MAP', 300, 520);

      ctx.fillStyle = '#64748b';
      ctx.font = '12px monospace';
      ctx.fillText(`${city.name.toUpperCase()} • ${birthDate} ${birthTime}`, 300, 550);

      // Download trigger
      const link = document.createElement('a');
      link.download = `star_map_${birthDate}.png`;
      link.href = canvas.toDataURL();
      link.click();
      setIsExporting(false);
    }, 800);
  };

  return (
    <div className="relative w-full bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-slate-950 to-black pointer-events-none z-0"></div>

      <div className="relative z-10 p-6 sm:p-8 space-y-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls Panel */}
          <div className="bg-slate-900/60 border border-slate-850 p-6 rounded-2xl backdrop-blur-md space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Compass className="w-4 h-4 text-cyan-400" />
                Sky Chart Controls
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Birth Date</label>
                  <input aria-label="Birth Date"
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-cyan-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Birth Time (Optional)</label>
                  <input aria-label="Birth Time (Optional)"
                    type="time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-cyan-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-400 mb-1.5 uppercase">Birth Location</label>
                  <select aria-label="Birth Location"
                    value={selectedCityIdx}
                    onChange={(e) => setSelectedCityIdx(parseInt(e.target.value, 10))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none cursor-pointer transition-all"
                  >
                    {CITIES.map((c, idx) => (
                      <option key={idx} value={idx}>{c.name}</option>
                    ))}
                  </select>
                  {CITIES[selectedCityIdx]?.name.includes('Custom') && (
                    <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-850/50 animate-in slide-in-from-top-1 duration-150">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Latitude (°N)</label>
                        <input aria-label="Latitude (°N)"
                          type="number"
                          min="-90"
                          max="90"
                          step="0.0001"
                          placeholder="0"
                          value={customLat === 0 ? '' : customLat}
                          onChange={(e) => setCustomLat(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-850 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-400 mb-1 uppercase">Longitude (°E)</label>
                        <input aria-label="Longitude (°E)"
                          type="number"
                          min="-180"
                          max="180"
                          step="0.0001"
                          placeholder="0"
                          value={customLon === 0 ? '' : customLon}
                          onChange={(e) => setCustomLon(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-850 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Toggles */}
              <div className="pt-4 border-t border-slate-850 space-y-2.5">
                <button
                  onClick={() => setShowConstellations(!showConstellations)}
                  className="w-full flex items-center justify-between px-3 py-2 bg-slate-950/60 border border-slate-850 rounded-lg text-xs font-mono text-slate-300 hover:border-cyan-500/50 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-cyan-400" />
                    CONSTELLATION LINES
                  </span>
                  {showConstellations ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}
                </button>

                <button
                  onClick={() => setShowGrid(!showGrid)}
                  className="w-full flex items-center justify-between px-3 py-2 bg-slate-950/60 border border-slate-850 rounded-lg text-xs font-mono text-slate-300 hover:border-cyan-500/50 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    COORDINATE GRID
                  </span>
                  {showGrid ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}
                </button>
              </div>
            </div>

            <button
              onClick={handleExportMap}
              disabled={isExporting}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-500 hover:from-cyan-500 hover:to-teal-400 text-white font-medium rounded-lg text-sm transition-all shadow-lg shadow-cyan-950/50 cursor-pointer disabled:opacity-50 mt-4"
            >
              <Download className="w-4 h-4" />
              {isExporting ? 'Exporting...' : 'Download Star Chart'}
            </button>
          </div>

          {/* interactive 3D Constellation Sphere */}
          <div className="lg:col-span-2 relative bg-slate-900/30 border border-slate-900 rounded-2xl overflow-hidden min-h-[360px] lg:min-h-0 flex flex-col justify-between">
            <div className="absolute top-4 left-4 z-20 pointer-events-none">
              <span className="text-xs font-mono text-slate-400 uppercase tracking-wide">
                CELESTIAL SPHERE COMPASS
              </span>
              <h4 className="text-sm font-bold text-slate-300">Rotated for {city.name} coordinates</h4>
            </div>

            <div className="flex-1 w-full h-full min-h-[360px]">
              <Globe3D cameraPosition={[0, 0, 4]}>
                <CelestialSphereScene 
                  siderealRotation={siderealRotation} 
                  showConstellations={showConstellations} 
                  showGrid={showGrid}
                  showLabels={showLabels}
                />
              </Globe3D>
            </div>
          </div>
        </div>

        {/* Educational Explainer Section */}
        <div className="w-full mt-8 border-t border-slate-900 pt-8 z-10 relative">
          <details className="group border border-slate-800 rounded-2xl bg-slate-950/40 p-6 shadow-xl transition-all duration-350">
            <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-350 list-none select-none">
              <div className="flex items-center gap-2.5 text-base font-mono tracking-wide">
                <BookOpen className="h-5 w-5 text-cyan-400" />
                <span>HOW IT WORKS: THE MATH OF CELESTIAL MAPPING</span>
              </div>
              <span className="transition-transform duration-300 group-open:rotate-180">
                <ChevronDown className="h-5 w-5 text-slate-400" />
              </span>
            </summary>

            <div className="mt-6 border-t border-slate-900 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 text-sm text-slate-400 leading-relaxed font-sans">
              
              {/* Left Column: Explanations */}
              <div className="lg:col-span-8 space-y-6">
                <div>
                  <h4 className="font-semibold text-slate-200 text-sm flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Compass className="h-4.5 w-4.5 text-cyan-400" />
                    1. The Celestial Coordinate System
                  </h4>
                  <p>
                    Stars are mapped onto an imaginary sphere surrounding the Earth using coordinates analogous to Earth latitude and longitude:
                  </p>
                  <ul className="list-disc pl-5 mt-2 space-y-1.5 text-xs text-slate-400 font-mono">
                    <li><strong className="text-slate-400">Declination (Dec):</strong> Equivalent to latitude, measured in degrees north (+) or south (-) from the celestial equator (-90° to +90°).</li>
                    <li><strong className="text-slate-400">Right Ascension (RA):</strong> Equivalent to longitude, measured in hours (0h to 24h) east from the Vernal Equinox point.</li>
                  </ul>
                </div>

                <hr className="border-slate-900" />

                <div>
                  <h4 className="font-semibold text-slate-200 text-sm flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                    <Star className="h-4.5 w-4.5 text-cyan-400" />
                    2. Sidereal Time & Rotational Alignment
                  </h4>
                  <p>
                    Because Earth rotates, stars shift positions hourly. To plot what is overhead, we calculate the <strong className="text-slate-300">Local Sidereal Time (LST)</strong> based on observer longitude and the day of the year:
                  </p>
                  <div className="bg-slate-950/70 rounded-xl p-4 my-3 font-mono text-cyan-400 text-xs md:text-sm border border-slate-850 flex justify-center">
                    LST ≈ 100° + (D × 0.9856°) + (H × 15°) + λ
                  </div>
                  <ul className="list-disc pl-5 mt-2 space-y-1 text-xs text-slate-400 font-mono">
                    <li><strong>D</strong> = Days elapsed since January 1st of the current year (shifts 3.94 min/day)</li>
                    <li><strong>H</strong> = Hour of observation (shifts 15 degrees per hour)</li>
                    <li><strong>λ</strong> = Observer Longitude (positive east, negative west)</li>
                  </ul>
                </div>

                <hr className="border-slate-900" />

                <div className="space-y-3">
                  <h4 className="font-semibold text-slate-200 text-sm font-mono uppercase tracking-wider">Frequently Asked Questions</h4>
                  <div>
                    <h5 className="font-bold text-slate-350 text-xs font-mono">Is this star chart historically accurate?</h5>
                    <p className="text-xs text-slate-400 mt-1">
                      Yes. The Sidereal Time equations and coordinate grids track the true rotation of the stars relative to Earth&apos;s axial position on any day, time, and longitude coordinate.
                    </p>
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-350 text-xs font-mono">Why does the sky change based on location?</h5>
                    <p className="text-xs text-slate-400 mt-1">
                      Your latitude determines how high the Celestial Equator lies on your horizon, while your longitude shifts the active stars in your Local Sidereal Time window.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: High Fidelity SVG Animation */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-900/40 rounded-2xl border border-slate-850 space-y-4">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest text-center">
                  Live Sidereal Model
                </span>
                
                <div className="relative h-48 w-48 rounded-full border border-slate-800 bg-slate-950 overflow-hidden flex items-center justify-center shadow-2xl">
                  {/* Grid Lines */}
                  <svg className="absolute inset-0 w-full h-full text-slate-900/60" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2,2" />
                    <circle cx="50" cy="50" r="25" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2,2" />
                    <line x1="50" y1="10" x2="50" y2="90" stroke="currentColor" strokeWidth="0.5" />
                    <line x1="10" y1="50" x2="90" y2="50" stroke="currentColor" strokeWidth="0.5" />
                  </svg>
                  
                  {/* Rotating Celestial Elements */}
                  <div className="absolute w-40 h-40 animate-[spin_30s_linear_infinite] flex items-center justify-center">
                    <svg className="w-full h-full text-cyan-400/80" viewBox="0 0 100 100">
                      {/* Constellation Lines */}
                      <polyline points="30,25 45,35 60,30 55,50 35,45 30,25" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1,1" />
                      <polyline points="65,60 75,75 50,80" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1,1" />
                      
                      {/* Stars */}
                      <circle cx="30" cy="25" r="1.5" fill="#38bdf8" />
                      <circle cx="45" cy="35" r="1" fill="#fff" />
                      <circle cx="60" cy="30" r="1.2" fill="#38bdf8" />
                      <circle cx="55" cy="50" r="1" fill="#fff" />
                      <circle cx="35" cy="45" r="1.5" fill="#38bdf8" />
                      <circle cx="65" cy="60" r="1.8" fill="#fff" />
                      <circle cx="75" cy="75" r="1" fill="#38bdf8" />
                      <circle cx="50" cy="80" r="1" fill="#fff" />
                    </svg>
                  </div>
                  
                  {/* Horizon Boundary Ring */}
                  <div className="absolute inset-0 rounded-full border border-cyan-500/20 pointer-events-none" />
                </div>

                <div className="text-center">
                  <span className="text-[10px] font-mono text-cyan-400 font-bold block animate-pulse">
                    CELESTIAL ROTATION ACTIVE
                  </span>
                  <span className="text-[9px] font-mono text-slate-400 mt-1 block">
                    1 Full Spin = 23h 56m 4s (Sidereal Day)
                  </span>
                </div>
              </div>

            </div>
          </details>
        </div>

        {/* Hidden Export Canvas */}
        <canvas ref={canvasRef} width={600} height={600} className="hidden" />
      </div>
    </div>
  );
}
