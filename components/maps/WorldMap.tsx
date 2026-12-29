'use client';

import { useIsDark } from '@/hooks/use-is-dark';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { geoCircle, geoEquirectangular, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import type { GeoPermissibleObjects } from 'd3-geo';
import { sunOverhead } from '@/lib/astro/sun';

export type MapPoint = { lat: number; lon: number };
export type MapMarker = MapPoint & { color: string; label?: string; kind?: 'pin' | 'sun' };
export type MapLine = { points: MapPoint[]; color: string; dashed?: boolean };

type Props = {
  view: 'flat' | 'globe';
  label: string;
  /** Globe only: the place that faces you. */
  center?: MapPoint;
  /** Shade the side of Earth that is in the dark at this moment. */
  night?: Date;
  markers?: MapMarker[];
  lines?: MapLine[];
  onPick?: (point: MapPoint) => void;
  className?: string;
};

/** Coastlines only. No country borders are drawn. */
let landPromise: Promise<GeoPermissibleObjects> | null = null;
function loadLand(): Promise<GeoPermissibleObjects> {
  landPromise ??= Promise.all([import('topojson-client'), import('world-atlas/land-50m.json')]).then(([topo, data]) => {
    const world = (data.default ?? data) as unknown as Parameters<typeof topo.feature>[0];
    return topo.feature(world, world.objects.land) as unknown as GeoPermissibleObjects;
  });
  return landPromise;
}

const LIGHT = { sea: '#dcebf3', land: '#a9cdb3', grid: 'rgba(15,23,42,0.07)', edge: '#9fb8c4', text: '#0f172a', halo: 'rgba(255,255,255,0.92)', night: 'rgba(15,23,60,0.17)' };
const DARK = { sea: '#132631', land: '#3f7056', grid: 'rgba(255,255,255,0.07)', edge: '#37505d', text: '#f1f5f9', halo: 'rgba(15,23,42,0.88)', night: 'rgba(0,0,12,0.26)' };

export function WorldMap({ view, label, center, night, markers = [], lines = [], onPick, className = '' }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [land, setLand] = useState<GeoPermissibleObjects | null>(null);
  const [width, setWidth] = useState(0);
  /** Set once the visitor turns the globe; forgotten when the centre changes. */
  const [turned, setTurned] = useState<{ key: string; lat: number; lon: number } | null>(null);
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const dark = useIsDark();

  const centerKey = `${center?.lat ?? 20},${center?.lon ?? 78}`;
  const facing = turned?.key === centerKey ? turned : { lat: center?.lat ?? 20, lon: center?.lon ?? 78 };
  const height = view === 'flat' ? width / 2 : Math.min(width, 460);

  useEffect(() => {
    let alive = true;
    loadLand().then((shape) => alive && setLand(shape)).catch(() => { landPromise = null; });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => setWidth(Math.floor(box.clientWidth));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const project = () =>
    view === 'flat'
      ? geoEquirectangular().scale(width / (2 * Math.PI)).translate([width / 2, height / 2]).precision(0.3)
      : geoOrthographic().scale(height / 2 - 8).translate([width / 2, height / 2]).rotate([-facing.lon, -facing.lat]).clipAngle(90).precision(0.4);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width < 10) return;
    const frame = requestAnimationFrame(() => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.scale(ratio, ratio);
      const color = dark ? DARK : LIGHT;
      const projection = project();
      const path = geoPath(projection, ctx);
      const fill = (shape: GeoPermissibleObjects, style: string) => { ctx.beginPath(); path(shape); ctx.fillStyle = style; ctx.fill(); };

      fill({ type: 'Sphere' }, color.sea);
      if (land) fill(land, color.land);
      ctx.beginPath(); path(geoGraticule10()); ctx.strokeStyle = color.grid; ctx.lineWidth = 0.7; ctx.stroke();

      if (night) {
        const sun = sunOverhead(night);
        // Dusk fades in four steps: sunset, then 6, 12 and 18 degrees below the horizon.
        for (const radius of [90, 84, 78, 72]) fill(geoCircle().center([sun.lon + 180, -sun.lat]).radius(radius)(), color.night);
      }
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.strokeStyle = color.edge; ctx.lineWidth = 1; ctx.stroke();

      for (const line of lines) {
        ctx.beginPath();
        path({ type: 'LineString', coordinates: line.points.map((p) => [p.lon, p.lat]) });
        ctx.strokeStyle = line.color; ctx.lineWidth = 2.5; ctx.setLineDash(line.dashed ? [5, 5] : []); ctx.stroke(); ctx.setLineDash([]);
      }

      ctx.font = '600 12px Inter, "Segoe UI", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      /** Name tags already drawn. A tag that would cover another one is left out; its dot stays. */
      const tags: { left: number; right: number; y: number }[] = [];
      for (const marker of markers) {
        // Points on the far side of the globe are hidden.
        if (view === 'globe' && !visible(facing, marker)) continue;
        const spot = projection([marker.lon, marker.lat]);
        if (!spot) continue;
        const [x, y] = spot;
        const size = marker.kind === 'sun' ? 9 : 6;
        ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fillStyle = marker.color; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        if (marker.label) {
          const w = ctx.measureText(marker.label).width + 12;
          const left = x + size + 5 + w > width ? x - size - 5 - w : x + size + 5;
          if (tags.some((tag) => Math.abs(tag.y - y) < 21 && left < tag.right + 2 && left + w > tag.left - 2)) continue;
          tags.push({ left, right: left + w, y });
          ctx.fillStyle = color.halo; ctx.beginPath(); ctx.roundRect(left, y - 10, w, 20, 6); ctx.fill();
          ctx.fillStyle = color.text; ctx.fillText(marker.label, left + 6, y + 0.5);
        }
      }
    });
    return () => cancelAnimationFrame(frame);
  });

  const turn = (dx: number, dy: number) =>
    setTurned({ key: centerKey, lon: ((facing.lon - dx * 0.4 + 540) % 360) - 180, lat: Math.max(-90, Math.min(90, facing.lat + dy * 0.4)) });

  const onPointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    const was = drag.current;
    drag.current = null;
    if (!was || was.moved > 8 || !onPick) return;
    const box = event.currentTarget.getBoundingClientRect();
    const point = project().invert?.([event.clientX - box.left, event.clientY - box.top]);
    if (point && Number.isFinite(point[0]) && Math.abs(point[1]) <= 90) onPick({ lon: point[0], lat: point[1] });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const steps: Record<string, [number, number]> = { ArrowLeft: [25, 0], ArrowRight: [-25, 0], ArrowUp: [0, 25], ArrowDown: [0, -25] };
    if (view !== 'globe' || !steps[event.key]) return;
    event.preventDefault();
    turn(...steps[event.key]);
  };

  return (
    <div ref={boxRef} className={`min-w-0 overflow-hidden rounded-xl ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        tabIndex={view === 'globe' ? 0 : -1}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => { drag.current = { x: event.clientX, y: event.clientY, moved: 0 }; if (view === 'globe') event.currentTarget.setPointerCapture?.(event.pointerId); }}
        onPointerMove={(event) => {
          const from = drag.current;
          if (!from) return;
          const dx = event.clientX - from.x;
          const dy = event.clientY - from.y;
          drag.current = { x: event.clientX, y: event.clientY, moved: from.moved + Math.abs(dx) + Math.abs(dy) };
          if (view === 'globe') turn(dx, dy);
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { drag.current = null; }}
        className={`block w-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 ${view === 'globe' ? 'cursor-grab touch-pan-y active:cursor-grabbing' : onPick ? 'cursor-crosshair' : ''}`}
        style={{ height: height || undefined, aspectRatio: height ? undefined : view === 'flat' ? '2 / 1' : '1 / 1' }}
      />
    </div>
  );
}

function visible(facing: MapPoint, point: MapPoint): boolean {
  const r = Math.PI / 180;
  return Math.sin(facing.lat * r) * Math.sin(point.lat * r) + Math.cos(facing.lat * r) * Math.cos(point.lat * r) * Math.cos((point.lon - facing.lon) * r) > 0;
}
