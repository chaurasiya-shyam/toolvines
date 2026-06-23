'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Globe3D from '@/components/tools/shared/Globe3D';
import { LocalDateInput } from '@/components/tools/shared/LocalDateInput';
import * as THREE from 'three';
import { Calendar, Compass, Heart, Moon, Share2, ArrowRight, HelpCircle, Loader2, Info, User, MessageSquare, Printer } from 'lucide-react';
import { useToolState } from '@/hooks/useToolState';
import { trackError } from '@/lib/analytics/tool-events';
import { QRCodeCanvas } from 'qrcode.react';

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

const FALLBACK_SPACE_PHOTOS = [
  {
    title: 'The Majestic Andromeda Galaxy',
    url: 'https://images.unsplash.com/photo-1543722530-d2c3201371e7?w=800&auto=format&fit=crop&q=80',
    explanation: 'Andromeda is a spiral galaxy approximately 2.5 million light-years from Earth and the nearest major galaxy to the Milky Way.',
    media_type: 'image'
  },
  {
    title: 'Stellar Nursery in Orion Nebula',
    url: 'https://images.unsplash.com/photo-1464802686167-b939a6910659?w=800&auto=format&fit=crop&q=80',
    explanation: 'The Orion Nebula is a diffuse nebula situated in the Milky Way, south of Orion\'s Belt. It is one of the brightest nebulae and is visible to the naked eye.',
    media_type: 'image'
  },
  {
    title: 'The Ringed Planet Saturn',
    url: 'https://images.unsplash.com/photo-1614732414444-096e5f1122d5?w=800&auto=format&fit=crop&q=80',
    explanation: 'Saturn is the sixth planet from the Sun and the second-largest in the Solar System, after Jupiter. It is a gas giant with an average radius of about nine times that of Earth.',
    media_type: 'image'
  },
  {
    title: 'Hubble Cosmic Deep Field',
    url: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?w=800&auto=format&fit=crop&q=80',
    explanation: 'An image of a small region in the constellation Ursa Major, constructed from a series of observations by the Hubble Space Telescope.',
    media_type: 'image'
  },
  {
    title: 'Pillars of Creation',
    url: 'https://images.unsplash.com/photo-1538370965046-79c0d6907d47?w=800&auto=format&fit=crop&q=80',
    explanation: 'The Pillars of Creation are active star-forming regions in the Eagle Nebula, hiding newborn stars in their wispy columns of dust and gas.',
    media_type: 'image'
  }
];

export default function BirthdayUniverseExplorer() {
  const [toolState, updateToolState] = useToolState('birthday-universe', {
    date: '1995-06-15',
    time: '12:00',
    name: 'Explorer',
    msg: 'Wishing you a cosmic journey through the stars!',
  });

  const birthDate = toolState.date;
  const setBirthDate = (date: string) => updateToolState({ date });

  const birthTime = toolState.time;
  const setBirthTime = (time: string) => updateToolState({ time });

  const userName = toolState.name;
  const setUserName = (name: string) => updateToolState({ name });

  const personalMsg = toolState.msg;
  const setPersonalMsg = (msg: string) => updateToolState({ msg });

  const [isGeneratingCard, setIsGeneratingCard] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // NASA APOD states
  const [apodData, setApodData] = useState<any>(null);
  const [apodLoading, setApodLoading] = useState<boolean>(false);
  const [apodError, setApodError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'orbit' | 'apod'>('orbit');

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

  // Fetch NASA APOD on birthDate change
  useEffect(() => {
    if (!birthDate) return;
    
    let active = true;
    const loadApod = async () => {
      setApodLoading(true);
      setApodError(null);
      try {
        const dateObj = new Date(birthDate);
        let targetDateStr = birthDate;
        let isFallback = false;
        
        // APOD launched on June 16, 1995
        const apodLaunchDate = new Date('1995-06-16');
        if (isNaN(dateObj.getTime())) {
          throw new Error('Invalid birth date');
        }
        
        if (dateObj < apodLaunchDate) {
          isFallback = true;
          // Use matching month/day from 1996 (first full year of APOD)
          const month = String(dateObj.getMonth() + 1).padStart(2, '0');
          const day = String(dateObj.getDate()).padStart(2, '0');
          targetDateStr = `1996-${month}-${day}`;
        }
        
        const apiKey = process.env.NEXT_PUBLIC_NASA_API_KEY || 'DEMO_KEY';
        const url = `https://api.nasa.gov/planetary/apod?api_key=${apiKey}&date=${targetDateStr}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP error ${res.status}`);
        const data = await res.json();
        
        if (active) {
          setApodData({
            ...data,
            isFallback
          });
        }
      } catch (err: any) {
        if (active) {
          // If API fails or is rate limited, use beautiful offline fallback
          const dateVal = new Date(birthDate);
          const idx = isNaN(dateVal.getTime()) ? 0 : dateVal.getDate() % FALLBACK_SPACE_PHOTOS.length;
          const fallback = FALLBACK_SPACE_PHOTOS[idx];
          setApodData({
            title: fallback.title,
            url: fallback.url,
            explanation: fallback.explanation,
            media_type: 'image',
            isOfflineFallback: true,
            isFallback: false
          });
          trackError('birthday-universe', `NASA APOD API lookup failed: ${err.message || 'Unknown'}. Loaded offline fallback.`);
        }
      } finally {
        if (active) {
          setApodLoading(false);
        }
      }
    };
    
    loadApod();
    return () => {
      active = false;
    };
  }, [birthDate]);

  // Render poster onto the canvas
  const renderPosterCanvas = async (canvas: HTMLCanvasElement): Promise<boolean> => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Create image-loading helper
    const loadImage = (src: string): Promise<HTMLImageElement> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => {
          const fallbackImg = new Image();
          fallbackImg.onload = () => resolve(fallbackImg);
          fallbackImg.src = 'https://images.unsplash.com/photo-1543722530-d2c3201371e7?w=600&auto=format&fit=crop&q=80';
        };
        img.src = src;
      });
    };

    // Draw background space
    const grad = ctx.createLinearGradient(0, 0, 0, 1697);
    grad.addColorStop(0, '#0a0a16');
    grad.addColorStop(0.5, '#0c0f2b');
    grad.addColorStop(1, '#020208');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 1697);

    // Draw stellar dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (let i = 0; i < 300; i++) {
      const x = Math.random() * 1200;
      const y = Math.random() * 1697;
      const size = Math.random() * 2 + 1;
      ctx.fillRect(x, y, size, size);
    }

    // Draw futuristic orbital lines in background
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.1)';
    ctx.lineWidth = 1.5;
    for (let r = 200; r <= 800; r += 150) {
      ctx.beginPath();
      ctx.arc(600, 848, r, 0, 2 * Math.PI);
      ctx.stroke();
    }

    // 1. Title Block
    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COSMIC BIRTHDAY PROFILE', 600, 100);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(`EXPLORER: ${userName.toUpperCase()}`, 600, 160);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px monospace';
    ctx.fillText(`BIRTH TIME: ${birthDate} ${birthTime || '12:00'}`, 600, 210);

    // 2. NASA APOD Image in the middle
    if (apodData && apodData.url && apodData.media_type !== 'video') {
      // Draw decorative frame
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(148, 258, 904, 524, 20);
      ctx.stroke();

      const img = await loadImage(apodData.url);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(150, 260, 900, 520, 18);
      ctx.clip();
      
      // Draw cover fit
      const scale = Math.max(900 / img.width, 520 / img.height);
      const x = 150 + (900 - img.width * scale) / 2;
      const y = 260 + (520 - img.height * scale) / 2;
      ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
      ctx.restore();

      // Title of APOD
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(apodData.title || 'Astronomy Picture of the Day', 600, 825);
    }

    // 3. Stats & Moon Phase Block
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(150, 870, 900, 200, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('COSMIC LIFELINE STATISTICS', 200, 920);

    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('Days Lived on Earth:', 200, 965);
    ctx.fillText('Estimated Heartbeats:', 200, 1010);
    ctx.fillText('Birth Moon Phase:', 200, 1050);

    ctx.textAlign = 'right';
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(Math.floor(stats.daysLived).toLocaleString() + ' Days', 1000, 965);
    ctx.fillText(stats.heartbeats.toLocaleString(), 1000, 1010);
    ctx.fillText(`${stats.moonName} (${(stats.moonPhase * 100).toFixed(0)}% Illuminated)`, 1000, 1050);

    // 4. Planetary Ages Calendar
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('YOUR PLANETARY ORBITAL AGES', 600, 1120);

    const gridItems = stats.planetaryAges;
    gridItems.forEach((p, idx) => {
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      const width = 210;
      const height = 90;
      const x = 150 + col * (width + 20);
      const y = 1150 + row * (height + 20);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, 16);
      ctx.fill();
      ctx.stroke();

      // Planet indicator dot
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x + 30, y + 30, 8, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(p.name, x + 50, y + 35);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`${p.age.toFixed(2)} orbits`, x + 25, y + 70);
    });

    // 5. Message & QR Code Footer Area
    ctx.fillStyle = 'rgba(30, 41, 59, 0.3)';
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(150, 1390, 900, 190, 20);
    ctx.fill();
    ctx.stroke();

    // Custom message
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'italic 18px sans-serif';
    
    const words = personalMsg.split(' ');
    let line = '';
    let lineY = 1455;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > 620 && n > 0) {
        ctx.fillText(line, 190, lineY);
        line = words[n] + ' ';
        lineY += 32;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, 190, lineY);

    // Draw QR Code onto canvas
    const qrCanvas = document.getElementById('poster-qrcode') as HTMLCanvasElement;
    if (qrCanvas) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(868, 1420, 132, 132);
      ctx.drawImage(qrCanvas, 870, 1422, 128, 128);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SCAN TO SHARE PORTAL', 934, 1568);
    }

    // Branding
    ctx.fillStyle = '#64748b';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Generated with ToolVines Birthday Universe Explorer • Sourced from NASA Open APIs', 600, 1630);
    ctx.fillText('toolvines.com', 600, 1655);

    return true;
  };

  // Handle Share Card Canvas generation & download
  const handleDownloadCard = async () => {
    setIsGeneratingCard(true);
    try {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const success = await renderPosterCanvas(canvas);
      if (success) {
        const link = document.createElement('a');
        link.download = `cosmic_birthday_${userName.replace(/\s+/g, '_')}_${birthDate}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
    } catch (err: any) {
      console.error(err);
      trackError('birthday-universe', `Canvas poster render failure: ${err.message}`);
    } finally {
      setIsGeneratingCard(false);
    }
  };

  // Handle high-quality print preview/printing
  const handlePrintCard = async () => {
    try {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const success = await renderPosterCanvas(canvas);
      if (success) {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>Cosmic Birthday Profile - ${userName}</title>
                <style>
                  body {
                    margin: 0;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    background-color: #020208;
                  }
                  img {
                    max-width: 100%;
                    max-height: 100vh;
                    object-fit: contain;
                  }
                  @media print {
                    @page {
                      size: A4 portrait;
                      margin: 0;
                    }
                    body {
                      background-color: #020208 !important;
                      -webkit-print-color-adjust: exact !important;
                      print-color-adjust: exact !important;
                    }
                    img {
                      width: 100%;
                      height: 100%;
                      object-fit: contain;
                    }
                  }
                </style>
              </head>
              <body>
                <img src="${canvas.toDataURL('image/png')}" />
                <script>
                  window.onload = () => {
                    setTimeout(() => {
                      window.print();
                      window.close();
                    }, 500);
                  };
                </script>
              </body>
            </html>
          `);
          printWindow.document.close();
        }
      }
    } catch (err: any) {
      console.error(err);
      trackError('birthday-universe', `Canvas poster print failure: ${err.message}`);
    }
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
              <LocalDateInput
                value={birthDate}
                onChange={setBirthDate}
                label="Birth Date"
                id="birthDate"
                className="w-full text-slate-200"
              />

              <div>
                <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase">Birth Time (Optional)</label>
                <input
                  type="time"
                  value={birthTime}
                  onChange={(e) => setBirthTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-indigo-400" />
                  Your Name
                </label>
                <input
                  type="text"
                  placeholder="Explorer Name"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-sm outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-500 mb-1.5 uppercase flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                  Custom Message
                </label>
                <textarea
                  rows={2}
                  placeholder="Personal Birthday Message"
                  value={personalMsg}
                  onChange={(e) => setPersonalMsg(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 rounded-lg px-3 py-2 text-xs outline-none transition-all resize-none"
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

            {/* Actions */}
            <div className="space-y-2">
              <button
                onClick={handleDownloadCard}
                disabled={isGeneratingCard || stats.daysLived <= 0}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold rounded-lg text-xs transition-all disabled:opacity-40 cursor-pointer shadow-lg shadow-indigo-950/50"
              >
                <Share2 className="w-4 h-4" />
                {isGeneratingCard ? 'Generating Poster...' : 'Download Cosmic Poster'}
              </button>
              <button
                onClick={handlePrintCard}
                disabled={stats.daysLived <= 0}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-200 font-semibold rounded-lg text-xs transition-all disabled:opacity-40 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print / Save A4 PDF
              </button>
            </div>
          </div>

          {/* Main Visual Panel: 3D Orbit or APOD Photo */}
          <div className="lg:col-span-2 relative bg-slate-900/30 border border-slate-900 rounded-2xl overflow-hidden min-h-[400px] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-850 px-4 py-2 bg-slate-950/80 z-20">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab('orbit')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                    activeTab === 'orbit'
                      ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  3D ORBIT
                </button>
                <button
                  onClick={() => setActiveTab('apod')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === 'apod'
                      ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <span>NASA APOD</span>
                  {apodLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                </button>
              </div>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide hidden sm:inline">
                {activeTab === 'orbit' ? 'Positions at moment of birth' : 'Cosmic Snapshot'}
              </span>
            </div>

            <div className="flex-1 relative flex flex-col">
              {activeTab === 'orbit' ? (
                <div className="absolute inset-0 w-full h-full min-h-[300px]">
                  <Globe3D cameraPosition={[0, 4.5, 0]}>
                    <SolarSystemScene birthDaysSinceEpoch={stats.birthDaysSinceEpoch} />
                  </Globe3D>
                </div>
              ) : (
                <div className="p-5 flex-1 flex flex-col justify-between overflow-y-auto space-y-4 max-h-[420px] font-sans">
                  {apodLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-400">
                      <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-3" />
                      <p className="text-sm font-medium">Querying NASA Cosmic Archives...</p>
                    </div>
                  ) : apodError ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-8 text-slate-400 text-center px-4">
                      <Info className="w-8 h-8 text-rose-400 mb-2" />
                      <p className="text-sm font-semibold text-rose-400">APOD Lookup Failed</p>
                      <p className="text-xs mt-1 max-w-md">{apodError}. Operating with standard astronomical catalog.</p>
                    </div>
                  ) : apodData ? (
                    <div className="space-y-4">
                      {apodData.isFallback && (
                        <div className="rounded-lg bg-amber-950/20 border border-amber-500/20 p-3 text-[11px] text-amber-300 font-mono">
                          ℹ️ NASA APOD project launched in June 1995. Showing the cosmic event captured on your birthday month/day in 1996 ({apodData.date}).
                        </div>
                      )}
                      
                      <div className="relative group rounded-xl overflow-hidden border border-slate-800 bg-slate-950/50">
                        {apodData.media_type === 'video' ? (
                          <div className="aspect-video w-full">
                            <iframe
                              src={apodData.url}
                              title={apodData.title}
                              frameBorder="0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="w-full h-full"
                            />
                          </div>
                        ) : (
                          <img
                            src={apodData.url}
                            alt={apodData.title}
                            className="w-full max-h-[220px] object-cover transition-transform duration-300 group-hover:scale-102"
                          />
                        )}
                        <div className="absolute top-2 right-2 flex gap-1.5">
                          {apodData.hdurl && (
                            <a
                              href={apodData.hdurl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 bg-slate-950/80 hover:bg-slate-900 text-xs text-sky-400 font-semibold rounded-lg transition-colors border border-slate-850 flex items-center gap-1"
                            >
                              Open HD
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-base font-bold text-white leading-snug">{apodData.title}</h4>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1">
                          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest block">NASA Astronomy Pic of the Day</span>
                          {apodData.copyright && (
                            <span className="text-[10px] font-mono text-slate-500 block truncate max-w-[200px]">© {apodData.copyright}</span>
                          )}
                        </div>
                        
                        <p className="text-xs text-slate-400 leading-relaxed max-h-[145px] overflow-y-auto pr-1">
                          {apodData.explanation}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono italic pt-1">
                          Data &amp; imagery sourced from NASA Open APIs.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
                      No birth date coordinates parsed yet.
                    </div>
                  )}
                </div>
              )}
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
        <canvas ref={canvasRef} width={1200} height={1697} className="hidden" />

        {/* Hidden QR Code element for canvas export */}
        <div style={{ display: 'none' }}>
          <QRCodeCanvas
            id="poster-qrcode"
            value={typeof window !== 'undefined' ? window.location.href : ''}
            size={128}
            bgColor="#ffffff"
            fgColor="#000000"
            level="H"
            includeMargin={false}
          />
        </div>
      </div>
    </div>
  );
}
