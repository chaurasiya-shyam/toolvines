'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { CARD, Fact } from '@/components/maps/PlacePicker';
import { Choice, Group } from '@/components/tools/shared/Controls';
import { PLANETS, planetPosition } from '@/lib/astro/planets';
import { useNow } from '@/lib/hooks/useNow';

const DAY = 86_400_000;
const FIRST = Date.UTC(1900, 0, 1);
const LAST = Date.UTC(2050, 11, 31);
const SPEEDS = [{ label: 'Slow', days: 1 }, { label: 'Medium', days: 7 }, { label: 'Fast', days: 40 }];
/** Real distances would hide the inner planets, so rings are evenly spread. Directions are real. */
const ringOf = (index: number) => 0.17 + (index * 0.78) / 7;

function dayLength(hours: number) {
  return hours < 48 ? `${hours.toFixed(1)} hours` : `${Math.round(hours / 24)} Earth days`;
}
function yearLength(days: number) {
  return days < 700 ? `${Math.round(days)} days` : `${(days / 365.25).toFixed(1)} years`;
}

export default function SolarSystemExplorer() {
  const now = useNow(60_000);
  const [at, setAt] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(7);
  const [id, setId] = useState('earth');
  const [width, setWidth] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setAt((t) => { const next = (t ?? Date.now()) + speed * DAY; return next > LAST ? FIRST : next; }), 50);
    return () => clearInterval(timer);
  }, [playing, speed]);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => setWidth(box.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const time = at !== null ? new Date(at) : now;
  const planet = PLANETS.find((p) => p.id === id)!;
  const earth = time ? planetPosition(PLANETS[2], time) : null;
  const here = time ? planetPosition(planet, time) : null;
  const gap = earth && here ? Math.hypot(here.x - earth.x, here.y - earth.y) * 149.5979 : 0;
  const size = Math.min(width || 340, 560);

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className={CARD}>
        <div ref={boxRef} className="rounded-xl bg-[#0b1220]">
          <svg viewBox="-106 -106 212 212" role="group" aria-label="The planets around the Sun, seen from above" className="mx-auto block touch-manipulation" style={{ width: size, height: size }}>
            <circle r="7" fill="#fbbf24" /><circle r="10" fill="#fbbf24" opacity="0.2" />
            {PLANETS.map((p, i) => {
              const spot = time ? planetPosition(p, time) : { x: 1, y: 0 };
              const angle = Math.atan2(spot.y, spot.x);
              const ring = ringOf(i) * 100;
              const x = Math.cos(angle) * ring;
              const y = -Math.sin(angle) * ring;
              const r = p.size * 0.42;
              const active = p.id === id;
              return (
                <g key={p.id}>
                  <circle r={ring} fill="none" stroke={active ? '#7dd3a8' : '#fff'} strokeOpacity={active ? 0.7 : 0.13} strokeWidth="0.4" />
                  <g role="button" tabIndex={0} aria-label={p.name} aria-pressed={active} onClick={() => setId(p.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setId(p.id))} className="cursor-pointer outline-none [&:focus-visible_.halo]:opacity-60" transform={`translate(${x} ${y})`}>
                    <circle r="8" fill="transparent" />
                    <circle className="halo" r={r + 1.8} fill="none" stroke="#fff" strokeWidth="0.6" opacity={active ? 0.9 : 0} />
                    {p.id === 'saturn' ? <ellipse rx={r * 1.8} ry={r * 0.55} fill="none" stroke="#d8c08d" strokeWidth="0.9" transform="rotate(-18)" /> : null}
                    <circle r={r} fill={p.color} />
                    <text y={r + 5.4} textAnchor="middle" fontSize="4.6" fill="#e2e8f0">{p.name}</text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Choice active={playing} label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying((p) => !p)}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Choice>
          <input
            type="date" aria-label="Date" min="1900-01-01" max="2050-12-31" value={time ? time.toISOString().slice(0, 10) : ''}
            onChange={(e) => { const next = Date.parse(e.target.value); if (next >= FIRST && next <= LAST) { setPlaying(false); setAt(next + DAY / 2); } }}
            className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <Choice active={at === null} onClick={() => { setPlaying(false); setAt(null); }}>Today</Choice>
        </div>
        {playing ? <div className="mt-2 grid grid-cols-3 gap-2">{SPEEDS.map((s) => <Choice key={s.label} active={speed === s.days} onClick={() => setSpeed(s.days)}>{s.label}</Choice>)}</div> : null}
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Each planet is in its true direction for the date you pick. Sizes and distances are not to scale.</p>
      </div>

      <div className={`grid gap-5 ${CARD}`}>
        <Group title="Pick a planet">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            {PLANETS.map((p) => <Choice key={p.id} active={p.id === id} onClick={() => setId(p.id)} className="!justify-start"><span aria-hidden className="h-4 w-4 rounded-full" style={{ background: p.color }} />{p.name}</Choice>)}
          </div>
        </Group>
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">{planet.name}</h3>
          <p className="mb-3 mt-1 text-sm text-slate-600 dark:text-slate-300">{planet.fact}</p>
          <div className="grid grid-cols-2 gap-2">
            <Fact label="Width" value={`${planet.diameterKm.toLocaleString('en-US')} km`} note={planet.id === 'earth' ? undefined : `${(planet.diameterKm / 12756).toFixed(1)} times Earth`} />
            <Fact label="One year" value={yearLength(planet.yearDays)} />
            <Fact label="One day" value={dayLength(planet.dayHours)} note="Noon to noon" />
            <Fact label="Moons" value={String(planet.moons)} />
            <Fact label="Temperature" value={planet.temperature} />
            {planet.id === 'earth' ? <Fact label="From the Sun" value={here ? `${(here.r * 149.6).toFixed(0)} million km` : '…'} /> : <Fact label="From Earth" value={here ? `${gap.toFixed(0)} million km` : '…'} note={here ? `Light takes ${Math.round(gap / 17.99)} min` : undefined} />}
            <Fact label="A 60 kg person feels" value={`${Math.round(60 * planet.gravity)} kg`} />
          </div>
        </div>
      </div>
    </div>
  );
}
