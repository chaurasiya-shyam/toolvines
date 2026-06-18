'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { HelpCircle, ChevronDown, BookOpen, Calculator, Ruler, Compass } from 'lucide-react';

type ShapeType = 'rectangle' | 'triangle' | 'circle' | 'trapezoid' | 'irregular' | 'coordinate';

const calculateCoordinateArea = (coords: { lat: number; lng: number }[]): number => {
  if (coords.length < 3) return 0;
  // Central point as origin
  const avgLat = coords.reduce((sum, c) => sum + c.lat, 0) / coords.length;
  const latCenterRad = (avgLat * Math.PI) / 180;
  const R = 6378137; // Earth radius in meters
  const xys = coords.map((c) => {
    const latRad = (c.lat * Math.PI) / 180;
    const lngRad = (c.lng * Math.PI) / 180;
    return {
      x: R * lngRad * Math.cos(latCenterRad),
      y: R * latRad,
    };
  });
  // Shoelace formula
  let area = 0;
  const n = xys.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += xys[i].x * xys[j].y;
    area -= xys[j].x * xys[i].y;
  }
  const areaInSqMeters = Math.abs(area) / 2;
  return areaInSqMeters * 10.763910416709722; // to square feet
};

function CoordinatePlot({ coords }: { coords: { lat: number; lng: number }[] }) {
  if (coords.length < 3) return null;
  const avgLat = coords.reduce((sum, c) => sum + c.lat, 0) / coords.length;
  const latCenterRad = (avgLat * Math.PI) / 180;
  const R = 6378137;
  const projected = coords.map((c) => {
    const latRad = (c.lat * Math.PI) / 180;
    const lngRad = (c.lng * Math.PI) / 180;
    return {
      x: R * lngRad * Math.cos(latCenterRad),
      y: R * latRad,
    };
  });

  const xs = projected.map((p) => p.x);
  const ys = projected.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const w = maxX - minX || 1;
  const h = maxY - minY || 1;

  const padding = 25;
  const viewW = 320;
  const viewH = 220;

  const scale = Math.min((viewW - padding * 2) / w, (viewH - padding * 2) / h);
  const offsetX = padding + (viewW - padding * 2 - w * scale) / 2 - minX * scale;
  const offsetY = padding + (viewH - padding * 2 - h * scale) / 2 - minY * scale;

  const pointsString = projected
    .map((p) => {
      const sx = p.x * scale + offsetX;
      const sy = viewH - (p.y * scale + offsetY);
      return `${sx.toFixed(1)},${sy.toFixed(1)}`;
    })
    .join(' ');

  const plotDescription = coords.map((c, i) => `Point ${i + 1} at Latitude ${c.lat.toFixed(4)}, Longitude ${c.lng.toFixed(4)}`).join(', ');

  return (
    <div className="border border-slate-200/60 rounded-xl bg-white p-2 shadow-xs flex justify-center">
      <svg
        width={viewW}
        height={viewH}
        className="bg-slate-50/50 rounded-lg"
        role="img"
        aria-label={`Visual SVG coordinate polygon diagram showing points: ${plotDescription}`}
      >
        <line x1="0" y1="55" x2="320" y2="55" stroke="#f1f5f9" strokeWidth="1" />
        <line x1="0" y1="110" x2="320" y2="110" stroke="#f1f5f9" strokeWidth="1" />
        <line x1="0" y1="165" x2="320" y2="165" stroke="#f1f5f9" strokeWidth="1" />
        <line x1="80" y1="0" x2="80" y2="220" stroke="#f1f5f9" strokeWidth="1" />
        <line x1="160" y1="0" x2="160" y2="220" stroke="#f1f5f9" strokeWidth="1" />
        <line x1="240" y1="0" x2="240" y2="220" stroke="#f1f5f9" strokeWidth="1" />

        <polygon
          points={pointsString}
          fill="rgba(99, 102, 241, 0.12)"
          stroke="#4f46e5"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {projected.map((p, idx) => {
          const sx = p.x * scale + offsetX;
          const sy = viewH - (p.y * scale + offsetY);
          return (
            <g key={idx}>
              <circle cx={sx} cy={sy} r="4" fill="#4f46e5" stroke="white" strokeWidth="1.5" />
              <text x={sx + 6} y={sy - 6} fontSize="9" fontWeight="bold" fill="#64748b" fontFamily="sans-serif">
                P{idx + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function LandAreaCalculator() {
  const [shape, setShape] = useState<ShapeType>('rectangle');
  const [outputUnit, setOutputUnit] = useState<'sqft' | 'sqm' | 'sqyd' | 'acre'>('sqft');

  // Input states
  // Rectangle
  const [length, setLength] = useState('100');
  const [width, setWidth] = useState('50');

  // Triangle
  const [triBase, setTriBase] = useState('60');
  const [triHeight, setTriHeight] = useState('40');

  // Circle
  const [radius, setRadius] = useState('30');

  // Trapezoid
  const [trapBase1, setTrapBase1] = useState('80');
  const [trapBase2, setTrapBase2] = useState('60');
  const [trapHeight, setTrapHeight] = useState('40');

  // Irregular 4-sided Plot
  const [sideA, setSideA] = useState('100');
  const [sideB, setSideB] = useState('80');
  const [sideC, setSideC] = useState('110');
  const [sideD, setSideD] = useState('70');
  const [diagonalE, setDiagonalE] = useState('120');

  // Coordinate Polygon points state
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number }[]>([
    { lat: 28.6139, lng: 77.2090 }, // Central Delhi coordinates
    { lat: 28.6149, lng: 77.2090 },
    { lat: 28.6149, lng: 77.2100 },
    { lat: 28.6139, lng: 77.2100 }
  ]);

  // Sync URL search parameters to state on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qShape = params.get('shape');
    const qUnit = params.get('unit');
    const qCoords = params.get('coords');
    const qLength = params.get('length');
    const qWidth = params.get('width');
    const qTriBase = params.get('triBase');
    const qTriHeight = params.get('triHeight');
    const qRadius = params.get('radius');
    const qTrapBase1 = params.get('trapBase1');
    const qTrapBase2 = params.get('trapBase2');
    const qTrapHeight = params.get('trapHeight');
    const qSideA = params.get('sideA');
    const qSideB = params.get('sideB');
    const qSideC = params.get('sideC');
    const qSideD = params.get('sideD');
    const qDiagonalE = params.get('diagonalE');

    setTimeout(() => {
      if (qShape && (qShape === 'rectangle' || qShape === 'triangle' || qShape === 'circle' || qShape === 'trapezoid' || qShape === 'irregular' || qShape === 'coordinate')) {
        setShape(qShape);
      }
      if (qUnit && (qUnit === 'sqft' || qUnit === 'sqm' || qUnit === 'sqyd' || qUnit === 'acre')) {
        setOutputUnit(qUnit);
      }
      if (qCoords) {
        try {
          const parsed = JSON.parse(qCoords);
          if (Array.isArray(parsed)) setCoordinates(parsed);
        } catch {}
      }
      if (qLength) setLength(qLength);
      if (qWidth) setWidth(qWidth);
      if (qTriBase) setTriBase(qTriBase);
      if (qTriHeight) setTriHeight(qTriHeight);
      if (qRadius) setRadius(qRadius);
      if (qTrapBase1) setTrapBase1(qTrapBase1);
      if (qTrapBase2) setTrapBase2(qTrapBase2);
      if (qTrapHeight) setTrapHeight(qTrapHeight);
      if (qSideA) setSideA(qSideA);
      if (qSideB) setSideB(qSideB);
      if (qSideC) setSideC(qSideC);
      if (qSideD) setSideD(qSideD);
      if (qDiagonalE) setDiagonalE(qDiagonalE);
    }, 0);
  }, []);

  // Sync state to URL search parameters on change
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('shape', shape);
    params.set('unit', outputUnit);
    
    if (shape === 'rectangle') {
      params.set('length', length);
      params.set('width', width);
    } else if (shape === 'triangle') {
      params.set('triBase', triBase);
      params.set('triHeight', triHeight);
    } else if (shape === 'circle') {
      params.set('radius', radius);
    } else if (shape === 'trapezoid') {
      params.set('trapBase1', trapBase1);
      params.set('trapBase2', trapBase2);
      params.set('trapHeight', trapHeight);
    } else if (shape === 'irregular') {
      params.set('sideA', sideA);
      params.set('sideB', sideB);
      params.set('sideC', sideC);
      params.set('sideD', sideD);
      params.set('diagonalE', diagonalE);
    } else if (shape === 'coordinate') {
      params.set('coords', JSON.stringify(coordinates));
    }

    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [shape, outputUnit, length, width, triBase, triHeight, radius, trapBase1, trapBase2, trapHeight, sideA, sideB, sideC, sideD, diagonalE, coordinates]);

  // Triangulation helper using Heron's Formula
  const heronArea = (a: number, b: number, c: number): number | null => {
    if (a + b <= c || a + c <= b || b + c <= a) return null;
    const s = (a + b + c) / 2;
    return Math.sqrt(s * (s - a) * (s - b) * (s - c));
  };

  const calculation = useMemo(() => {
    let areaInSqFt = 0;
    let err = '';

    if (shape === 'rectangle') {
      const l = parseFloat(length);
      const w = parseFloat(width);
      if (isNaN(l) || isNaN(w) || l <= 0 || w <= 0) {
        err = 'Please enter valid positive dimensions.';
      } else {
        areaInSqFt = l * w;
      }
    } else if (shape === 'triangle') {
      const b = parseFloat(triBase);
      const h = parseFloat(triHeight);
      if (isNaN(b) || isNaN(h) || b <= 0 || h <= 0) {
        err = 'Please enter valid positive base and height values.';
      } else {
        areaInSqFt = 0.5 * b * h;
      }
    } else if (shape === 'circle') {
      const r = parseFloat(radius);
      if (isNaN(r) || r <= 0) {
        err = 'Please enter a valid positive radius.';
      } else {
        areaInSqFt = Math.PI * r * r;
      }
    } else if (shape === 'trapezoid') {
      const b1 = parseFloat(trapBase1);
      const b2 = parseFloat(trapBase2);
      const h = parseFloat(trapHeight);
      if (isNaN(b1) || isNaN(b2) || isNaN(h) || b1 <= 0 || b2 <= 0 || h <= 0) {
        err = 'Please enter valid positive bases and height.';
      } else {
        areaInSqFt = 0.5 * (b1 + b2) * h;
      }
    } else if (shape === 'irregular') {
      const a = parseFloat(sideA);
      const b = parseFloat(sideB);
      const c = parseFloat(sideC);
      const d = parseFloat(sideD);
      const e = parseFloat(diagonalE);

      if (isNaN(a) || isNaN(b) || isNaN(c) || isNaN(d) || isNaN(e) || a <= 0 || b <= 0 || c <= 0 || d <= 0 || e <= 0) {
        err = 'Please enter valid positive boundary lengths.';
      } else {
        const area1 = heronArea(a, b, e);
        const area2 = heronArea(c, d, e);

        if (area1 === null || area2 === null) {
          err = 'Invalid coordinates. The diagonal does not form valid triangles with the side lengths.';
        } else {
          areaInSqFt = area1 + area2;
        }
      }
    } else if (shape === 'coordinate') {
      if (coordinates.length < 3) {
        err = 'A polygon requires at least 3 coordinates.';
      } else {
        const hasInvalid = coordinates.some(c => isNaN(c.lat) || isNaN(c.lng) || c.lat < -90 || c.lat > 90 || c.lng < -180 || c.lng > 180);
        if (hasInvalid) {
          err = 'Please enter valid coordinate parameters (-90 to 90 for Lat, -180 to 180 for Lng).';
        } else {
          areaInSqFt = calculateCoordinateArea(coordinates);
        }
      }
    }

    if (err) return { error: err, sqFt: 0, converted: '0', label: '' };

    let convertedVal = areaInSqFt;
    let unitLabel = 'Square Feet (sq ft)';
    if (outputUnit === 'sqm') {
      convertedVal = areaInSqFt / 10.763910416709722;
      unitLabel = 'Square Meters (sq m)';
    } else if (outputUnit === 'sqyd') {
      convertedVal = areaInSqFt / 9;
      unitLabel = 'Square Yards (sq yd)';
    } else if (outputUnit === 'acre') {
      convertedVal = areaInSqFt / 43560;
      unitLabel = 'Acres (ac)';
    }

    return {
      error: '',
      sqFt: areaInSqFt,
      converted: convertedVal.toLocaleString(undefined, { maximumFractionDigits: 4 }),
      label: unitLabel,
    };
  }, [shape, outputUnit, length, width, triBase, triHeight, radius, trapBase1, trapBase2, trapHeight, sideA, sideB, sideC, sideD, diagonalE]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (shape !== 'irregular' || calculation.error || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentCtx = ctx;

    // Get input numbers
    const a = parseFloat(sideA);
    const b = parseFloat(sideB);
    const c = parseFloat(sideC);
    const d = parseFloat(sideD);
    const e = parseFloat(diagonalE);

    if (isNaN(a) || isNaN(b) || isNaN(c) || isNaN(d) || isNaN(e) || a <= 0 || b <= 0 || c <= 0 || d <= 0 || e <= 0) return;

    // Verify triangle inequality
    if (a + b <= e || a + e <= b || b + e <= a || c + d <= e || c + e <= d || d + e <= c) return;

    // Set canvas dimensions
    const width = 400;
    const height = 300;
    canvas.width = width;
    canvas.height = height;

    // Reconstruct vertices
    // V0 = (0, 0), V2 = (E, 0)
    // Triangle 1 (A, B, E): angle alpha at V0
    const cosAlpha = (a * a + e * e - b * b) / (2 * a * e);
    const alpha = Math.acos(cosAlpha);
    const x1 = a * Math.cos(alpha);
    const y1 = a * Math.sin(alpha); // above diagonal

    // Triangle 2 (C, D, E): angle beta at V0 (sides D, C, E)
    // D is V0-V3, C is V3-V2, E is V0-V2
    const cosBeta = (d * d + e * e - c * c) / (2 * d * e);
    const beta = Math.acos(cosBeta);
    const x3 = d * Math.cos(beta);
    const y3 = -d * Math.sin(beta); // below diagonal

    // Points: P0(0, 0), P1(x1, y1), P2(e, 0), P3(x3, y3)
    const points = [
      { x: 0, y: 0 },
      { x: x1, y: y1 },
      { x: e, y: 0 },
      { x: x3, y: y3 }
    ];

    // Bounding Box
    const xs = points.map(p => p.x);
    const ys = points.map(p => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const plotW = maxX - minX;
    const plotH = maxY - minY;

    // Scale & Offset (padding 45px)
    const padding = 45;
    const scale = Math.min((width - padding * 2) / plotW, (height - padding * 2) / plotH);
    const offsetX = padding + (width - padding * 2 - plotW * scale) / 2 - minX * scale;
    const offsetY = padding + (height - padding * 2 - plotH * scale) / 2 - minY * scale;

    const q = points.map(p => ({
      x: p.x * scale + offsetX,
      y: height - (p.y * scale + offsetY) // invert Y for canvas orientation
    }));

    // Clear canvas
    currentCtx.clearRect(0, 0, width, height);

    // Draw grid background
    currentCtx.strokeStyle = '#f8fafc';
    currentCtx.lineWidth = 1;
    for (let x = 0; x < width; x += 20) {
      currentCtx.beginPath();
      currentCtx.moveTo(x, 0);
      currentCtx.lineTo(x, height);
      currentCtx.stroke();
    }
    for (let y = 0; y < height; y += 20) {
      currentCtx.beginPath();
      currentCtx.moveTo(0, y);
      currentCtx.lineTo(width, y);
      currentCtx.stroke();
    }

    // Draw Triangle 1 (V0 -> V1 -> V2)
    currentCtx.beginPath();
    currentCtx.moveTo(q[0].x, q[0].y);
    currentCtx.lineTo(q[1].x, q[1].y);
    currentCtx.lineTo(q[2].x, q[2].y);
    currentCtx.closePath();
    currentCtx.fillStyle = 'rgba(14, 165, 233, 0.15)'; // sky-500 alpha 0.15
    currentCtx.fill();
    currentCtx.strokeStyle = '#0284c7'; // sky-600
    currentCtx.lineWidth = 2.5;
    currentCtx.stroke();

    // Draw Triangle 2 (V0 -> V2 -> V3)
    currentCtx.beginPath();
    currentCtx.moveTo(q[0].x, q[0].y);
    currentCtx.lineTo(q[2].x, q[2].y);
    currentCtx.lineTo(q[3].x, q[3].y);
    currentCtx.closePath();
    currentCtx.fillStyle = 'rgba(16, 185, 129, 0.12)'; // emerald-500 alpha 0.12
    currentCtx.fill();
    currentCtx.strokeStyle = '#059669'; // emerald-600
    currentCtx.stroke();

    // Draw Diagonal E (V0 -> V2)
    currentCtx.beginPath();
    currentCtx.moveTo(q[0].x, q[0].y);
    currentCtx.lineTo(q[2].x, q[2].y);
    currentCtx.strokeStyle = '#6366f1'; // indigo-500
    currentCtx.lineWidth = 2;
    currentCtx.setLineDash([4, 4]);
    currentCtx.stroke();
    currentCtx.setLineDash([]); // reset

    // Draw Vertex Nodes
    q.forEach((pt, idx) => {
      currentCtx.beginPath();
      currentCtx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      currentCtx.fillStyle = '#1e293b'; // slate-800
      currentCtx.fill();
      currentCtx.strokeStyle = '#ffffff';
      currentCtx.lineWidth = 1.5;
      currentCtx.stroke();
      
      // Node Labels
      currentCtx.fillStyle = '#64748b';
      currentCtx.font = 'bold 10px sans-serif';
      const offsets = [
        { x: -12, y: -10 },
        { x: -3, y: -12 },
        { x: 10, y: 3 },
        { x: -3, y: 15 }
      ];
      currentCtx.fillText(`P${idx + 1}`, pt.x + offsets[idx].x, pt.y + offsets[idx].y);
    });

    // Label drawer helper
    function drawLabel(txt: string, pStart: any, pEnd: any, color: string) {
      const midX = (pStart.x + pEnd.x) / 2;
      const midY = (pStart.y + pEnd.y) / 2;

      currentCtx.save();
      currentCtx.font = 'bold 10px sans-serif';
      const textWidth = currentCtx.measureText(txt).width;

      // Draw background pill
      currentCtx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      currentCtx.shadowColor = 'rgba(0, 0, 0, 0.05)';
      currentCtx.shadowBlur = 4;
      currentCtx.beginPath();
      if ((currentCtx as any).roundRect) {
        (currentCtx as any).roundRect(midX - textWidth / 2 - 4, midY - 7, textWidth + 8, 14, 4);
      } else {
        currentCtx.rect(midX - textWidth / 2 - 4, midY - 7, textWidth + 8, 14);
      }
      currentCtx.fill();
      currentCtx.shadowColor = 'transparent'; // reset shadow

      // Draw text
      currentCtx.fillStyle = color;
      currentCtx.textAlign = 'center';
      currentCtx.textBaseline = 'middle';
      currentCtx.fillText(txt, midX, midY);
      currentCtx.restore();
    }

    // Draw Labels on edges
    drawLabel(`Side A: ${a} ft`, q[0], q[1], '#0284c7');
    drawLabel(`Side B: ${b} ft`, q[1], q[2], '#0284c7');
    drawLabel(`Side C: ${c} ft`, q[2], q[3], '#059669');
    drawLabel(`Side D: ${d} ft`, q[3], q[0], '#059669');
    drawLabel(`Diag E: ${e} ft`, q[0], q[2], '#4f46e5');

  }, [shape, sideA, sideB, sideC, sideD, diagonalE, calculation.error]);

  const copyText = calculation.error
    ? ''
    : `Land Area Calculation (${shape.toUpperCase()} Shape):\nTotal Area = ${calculation.converted} ${calculation.label} (Equivalent to ${calculation.sqFt.toLocaleString(undefined, { maximumFractionDigits: 0 })} sq ft)`;

  return (
    <div className="space-y-6">
      {/* Shape Tabs */}
      <div
        role="tablist"
        aria-label="Select plot shape for calculation"
        className="flex overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 min-w-full shadow-sm"
      >
        {(['rectangle', 'triangle', 'circle', 'trapezoid', 'irregular', 'coordinate'] as const).map((s) => (
          <button
            key={s}
            id={`shape-tab-${s}`}
            role="tab"
            aria-selected={shape === s}
            aria-controls={`shape-panel-${s}`}
            type="button"
            onClick={() => setShape(s)}
            className={`flex-1 py-2.5 px-4 text-xs font-semibold whitespace-nowrap text-center transition-all ${
              shape === s ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {s === 'rectangle' && '📐 Rectangle'}
            {s === 'triangle' && '🔺 Triangle'}
            {s === 'circle' && '⭕ Circle'}
            {s === 'trapezoid' && '⏢ Trapezoid'}
            {s === 'irregular' && '🗺️ Irregular Plot'}
            {s === 'coordinate' && '🛰️ Coordinate Polygon'}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Dimension Configurations */}
        <div
          id={`shape-panel-${shape}`}
          role="tabpanel"
          aria-labelledby={`shape-tab-${shape}`}
          className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
              <Compass className="h-5 w-5 text-indigo-600" />
              {shape === 'irregular' ? 'Triangulation (Quadrilateral)' : shape === 'coordinate' ? 'GPS Corner Coordinates' : 'Dimension Parameters (Feet)'}
            </h3>
            
            <select
              id="area-output-unit"
              value={outputUnit}
              onChange={(e) => setOutputUnit(e.target.value as any)}
              className="rounded border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 focus:outline-indigo-600 bg-slate-50"
              aria-label="Output area unit"
            >
              <option value="sqft">Result in Sq Ft</option>
              <option value="sqm">Result in Sq Meters</option>
              <option value="sqyd">Result in Sq Yards</option>
              <option value="acre">Result in Acres</option>
            </select>
          </div>

          {/* Inputs based on shape */}
          {shape === 'rectangle' && (
            <div className="space-y-4">
              {/* Length */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label id="rect-length-label" htmlFor="rect-length" className="tv-label font-bold">Length (Feet)</label>
                  <span className="text-indigo-600 font-bold">{length} ft</span>
                </div>
                <input
                  id="rect-length-slider"
                  type="range"
                  min="1"
                  max="5000"
                  step="5"
                  value={length}
                  onChange={(e) => setLength(e.target.value)}
                  aria-label="Rectangle length slider in feet"
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="rect-length" type="number" value={length} onChange={(e) => setLength(e.target.value)} className="tv-input" min="0" aria-describedby="rect-length-label" />
              </div>

              {/* Width */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label id="rect-width-label" htmlFor="rect-width" className="tv-label font-bold">Width (Feet)</label>
                  <span className="text-indigo-600 font-bold">{width} ft</span>
                </div>
                <input
                  id="rect-width-slider"
                  type="range"
                  min="1"
                  max="5000"
                  step="5"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                  aria-label="Rectangle width slider in feet"
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="rect-width" type="number" value={width} onChange={(e) => setWidth(e.target.value)} className="tv-input" min="0" aria-describedby="rect-width-label" />
              </div>
            </div>
          )}

          {shape === 'triangle' && (
            <div className="space-y-4">
              {/* Triangle Base */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label id="tri-base-label" htmlFor="tri-base" className="tv-label font-bold">Base Length (Feet)</label>
                  <span className="text-indigo-600 font-bold">{triBase} ft</span>
                </div>
                <input
                  id="tri-base-slider"
                  type="range"
                  min="1"
                  max="5000"
                  step="5"
                  value={triBase}
                  onChange={(e) => setTriBase(e.target.value)}
                  aria-label="Triangle base length slider in feet"
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="tri-base" type="number" value={triBase} onChange={(e) => setTriBase(e.target.value)} className="tv-input" min="0" aria-describedby="tri-base-label" />
              </div>

              {/* Triangle Height */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label id="tri-height-label" htmlFor="tri-height" className="tv-label font-bold">Height (Feet)</label>
                  <span className="text-indigo-600 font-bold">{triHeight} ft</span>
                </div>
                <input
                  id="tri-height-slider"
                  type="range"
                  min="1"
                  max="5000"
                  step="5"
                  value={triHeight}
                  onChange={(e) => setTriHeight(e.target.value)}
                  aria-label="Triangle height slider in feet"
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="tri-height" type="number" value={triHeight} onChange={(e) => setTriHeight(e.target.value)} className="tv-input" min="0" aria-describedby="tri-height-label" />
              </div>
            </div>
          )}

          {shape === 'circle' && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <label id="circle-radius-label" htmlFor="circle-radius" className="tv-label font-bold">Radius (Feet)</label>
                <span className="text-indigo-600 font-bold">{radius} ft</span>
              </div>
              <input
                id="circle-radius-slider"
                type="range"
                min="1"
                max="2500"
                step="5"
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
                aria-label="Circle radius slider in feet"
                className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
              />
              <input id="circle-radius" type="number" value={radius} onChange={(e) => setRadius(e.target.value)} className="tv-input" min="0" aria-describedby="circle-radius-label" />
            </div>
          )}

          {shape === 'trapezoid' && (
            <div className="space-y-4">
              {/* parallel base 1 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label id="trap-base1-label" htmlFor="trap-base1" className="tv-label font-bold">Parallel Base 1 (Feet)</label>
                  <span className="text-indigo-600 font-bold">{trapBase1} ft</span>
                </div>
                <input
                  id="trap-base1-slider"
                  type="range"
                  min="1"
                  max="5000"
                  step="5"
                  value={trapBase1}
                  onChange={(e) => setTrapBase1(e.target.value)}
                  aria-label="Trapezoid parallel base 1 slider in feet"
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="trap-base1" type="number" value={trapBase1} onChange={(e) => setTrapBase1(e.target.value)} className="tv-input" min="0" aria-describedby="trap-base1-label" />
              </div>

              {/* parallel base 2 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label id="trap-base2-label" htmlFor="trap-base2" className="tv-label font-bold">Parallel Base 2 (Feet)</label>
                  <span className="text-indigo-600 font-bold">{trapBase2} ft</span>
                </div>
                <input
                  id="trap-base2-slider"
                  type="range"
                  min="1"
                  max="5000"
                  step="5"
                  value={trapBase2}
                  onChange={(e) => setTrapBase2(e.target.value)}
                  aria-label="Trapezoid parallel base 2 slider in feet"
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="trap-base2" type="number" value={trapBase2} onChange={(e) => setTrapBase2(e.target.value)} className="tv-input" min="0" aria-describedby="trap-base2-label" />
              </div>

              {/* trapezoid height */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label id="trap-height-label" htmlFor="trap-height" className="tv-label font-bold">Height / Distance (Feet)</label>
                  <span className="text-indigo-600 font-bold">{trapHeight} ft</span>
                </div>
                <input
                  id="trap-height-slider"
                  type="range"
                  min="1"
                  max="5000"
                  step="5"
                  value={trapHeight}
                  onChange={(e) => setTrapHeight(e.target.value)}
                  aria-label="Trapezoid height distance slider in feet"
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="trap-height" type="number" value={trapHeight} onChange={(e) => setTrapHeight(e.target.value)} className="tv-input" min="0" aria-describedby="trap-height-label" />
              </div>
            </div>
          )}

          {shape === 'irregular' && (
            <div className="space-y-4">
              <div className="space-y-3 bg-slate-50 rounded-xl p-4 border border-slate-100">
                <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider">Configure Quad Sides & Diagonal (Feet)</span>
                
                {/* Side A */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label id="side-a-label" htmlFor="side-a">Side A</label>
                    <span className="text-indigo-600">{sideA} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sideA}
                    onChange={(e) => setSideA(e.target.value)}
                    aria-label="Side A boundary length slider in feet"
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="side-a" type="number" value={sideA} onChange={(e) => setSideA(e.target.value)} className="tv-input text-xs bg-white" min="0" aria-describedby="side-a-label" />
                </div>

                {/* Side B */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label id="side-b-label" htmlFor="side-b">Side B</label>
                    <span className="text-indigo-600">{sideB} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sideB}
                    onChange={(e) => setSideB(e.target.value)}
                    aria-label="Side B boundary length slider in feet"
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="side-b" type="number" value={sideB} onChange={(e) => setSideB(e.target.value)} className="tv-input text-xs bg-white" min="0" aria-describedby="side-b-label" />
                </div>

                {/* Side C */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label id="side-c-label" htmlFor="side-c">Side C</label>
                    <span className="text-indigo-600">{sideC} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sideC}
                    onChange={(e) => setSideC(e.target.value)}
                    aria-label="Side C boundary length slider in feet"
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="side-c" type="number" value={sideC} onChange={(e) => setSideC(e.target.value)} className="tv-input text-xs bg-white" min="0" aria-describedby="side-c-label" />
                </div>

                {/* Side D */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label id="side-d-label" htmlFor="side-d">Side D</label>
                    <span className="text-indigo-600">{sideD} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sideD}
                    onChange={(e) => setSideD(e.target.value)}
                    aria-label="Side D boundary length slider in feet"
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="side-d" type="number" value={sideD} onChange={(e) => setSideD(e.target.value)} className="tv-input text-xs bg-white" min="0" aria-describedby="side-d-label" />
                </div>

                {/* Diagonal E */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label id="diag-e-label" htmlFor="diag-e">Diagonal E (Splits Quad)</label>
                    <span className="text-indigo-600">{diagonalE} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="7000"
                    step="5"
                    value={diagonalE}
                    onChange={(e) => setDiagonalE(e.target.value)}
                    aria-label="Diagonal E splitter slider in feet"
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="diag-e" type="number" value={diagonalE} onChange={(e) => setDiagonalE(e.target.value)} className="tv-input text-xs bg-white" min="0" aria-describedby="diag-e-label" />
                </div>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                *Triangulation splits the quadrilateral plot into two triangles: Triangle 1 (A, B, E) and Triangle 2 (C, D, E) along the diagonal line (E).
              </p>
            </div>
          )}

          {shape === 'coordinate' && (
            <div className="space-y-4">
              <div className="space-y-3 bg-slate-50 rounded-xl p-4 border border-slate-100">
                <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider">Configure Coordinates (Lat, Lng)</span>
                
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {coordinates.map((coord, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <span className="text-xs font-bold text-slate-500 shrink-0 w-6">P{index + 1}</span>
                      <input
                        type="number"
                        step="any"
                        placeholder="Latitude"
                        value={coord.lat}
                        onChange={(e) => {
                          const next = [...coordinates];
                          next[index].lat = parseFloat(e.target.value);
                          setCoordinates(next);
                        }}
                        className="tv-input text-xs w-full bg-white h-9"
                      />
                      <input
                        type="number"
                        step="any"
                        placeholder="Longitude"
                        value={coord.lng}
                        onChange={(e) => {
                          const next = [...coordinates];
                          next[index].lng = parseFloat(e.target.value);
                          setCoordinates(next);
                        }}
                        className="tv-input text-xs w-full bg-white h-9"
                      />
                      {coordinates.length > 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCoordinates(coordinates.filter((_, idx) => idx !== index));
                          }}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition shrink-0"
                          title="Remove coordinate"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const last = coordinates[coordinates.length - 1] || { lat: 28.6139, lng: 77.2090 };
                      setCoordinates([...coordinates, { lat: last.lat + 0.0005, lng: last.lng + 0.0005 }]);
                    }}
                    className="py-1 px-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-150 text-indigo-700 text-xs font-semibold rounded-lg shadow-xs transition"
                  >
                    + Add Vertex Point
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                *The area calculation uses local transverse Mercator projection mapping followed by Shoelace polygon triangulation.
              </p>
            </div>
          )}
        </div>

        {/* Calculation Result Banner */}
        <div className="lg:col-span-6 space-y-6" aria-live="polite">
          {calculation.error ? (
            <div role="alert" className="w-full">
              <StatusBadge type="error">{calculation.error}</StatusBadge>
            </div>
          ) : (
            <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 p-6 shadow-sm space-y-4">
              <div>
                <p className="text-[10px] font-black text-teal-600 uppercase tracking-widest">Calculated Area</p>
                <div className="mt-3 flex flex-wrap items-baseline gap-2">
                  <span className="text-5xl font-black text-teal-700">{calculation.converted}</span>
                  <span className="text-sm font-bold text-teal-600">{calculation.label}</span>
                </div>
                <div className="mt-2 text-xs text-slate-500 font-medium space-y-1">
                  <p>Absolute Area: {calculation.sqFt.toLocaleString(undefined, { maximumFractionDigits: 0 })} sq ft</p>
                  {shape === 'rectangle' && <p className="sr-only">Dimensions: Length {length} ft, Width {width} ft</p>}
                  {shape === 'triangle' && <p className="sr-only">Dimensions: Base {triBase} ft, Height {triHeight} ft</p>}
                  {shape === 'circle' && <p className="sr-only">Dimensions: Radius {radius} ft</p>}
                  {shape === 'trapezoid' && <p className="sr-only">Dimensions: Parallel Base 1 {trapBase1} ft, Parallel Base 2 {trapBase2} ft, Height {trapHeight} ft</p>}
                  {shape === 'irregular' && <p className="sr-only">Dimensions: Side A {sideA} ft, Side B {sideB} ft, Side C {sideC} ft, Side D {sideD} ft, Diagonal E {diagonalE} ft</p>}
                  {shape === 'coordinate' && <p className="sr-only">Dimensions: Coordinates points: {coordinates.map((c, i) => `Point ${i+1}(${c.lat.toFixed(4)}, ${c.lng.toFixed(4)})`).join(', ')}</p>}
                </div>
              </div>
              
              {shape === 'irregular' && (
                <div className="space-y-2 pt-2 border-t border-teal-100/50">
                  <span className="block text-[10px] font-sans font-bold text-teal-600 uppercase tracking-wider">Visual Plot Map (Surveyor Triangulation)</span>
                  <div className="border border-slate-200/60 rounded-xl bg-white p-2 shadow-xs">
                    <canvas
                      ref={canvasRef}
                      className="w-full aspect-[4/3] rounded-lg bg-slate-50/50"
                      role="img"
                      aria-label={`Visual surveyor triangulation plot map showing irregular 4-sided plot with Side A = ${sideA} ft, Side B = ${sideB} ft, Side C = ${sideC} ft, Side D = ${sideD} ft, and Diagonal E = ${diagonalE} ft.`}
                    />
                  </div>
                </div>
              )}

              {shape === 'coordinate' && (
                <div className="space-y-2 pt-2 border-t border-teal-100/50">
                  <span className="block text-[10px] font-sans font-bold text-teal-600 uppercase tracking-wider">Visual Plot Map (SVG Coordinate Diagram)</span>
                  <CoordinatePlot coords={coordinates} />
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <CopyBtn value={copyText} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Educational Collapsible Section */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all duration-350">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600" />
              <span>Plot Geometry Formulas & worked Examples</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2">
                <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                Mathematical Formulas for Shapes
              </h4>
              <p className="mb-4">
                The land area calculations are performed using standard geometric formulas based on the chosen plot layout:
              </p>
              
              <div className="grid gap-3 sm:grid-cols-2 text-xs font-mono">
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                  <span className="font-sans font-bold text-slate-700 block">Rectangle:</span>
                  <div className="text-indigo-700 font-bold">Area = Length x Width</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                  <span className="font-sans font-bold text-slate-700 block">Triangle:</span>
                  <div className="text-indigo-700 font-bold">Area = 0.5 x Base x Height</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                  <span className="font-sans font-bold text-slate-700 block">Circle:</span>
                  <div className="text-indigo-700 font-bold">Area = π x Radius²</div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1">
                  <span className="font-sans font-bold text-slate-700 block">Trapezoid:</span>
                  <div className="text-indigo-700 font-bold">Area = 0.5 x (Base1 + Base2) x Height</div>
                </div>
              </div>
            </div>

            <hr className="border-slate-100" />

            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2">
                Understanding Triangulation & Heron&apos;s Formula
              </h4>
              <p className="mb-3">
                Irregular 4-sided plots are rarely perfect rectangles or squares. To calculate their area accurately, land surveyors divide the plot diagonally into two triangles. The area of each triangle is computed separately using **Heron&apos;s Formula**, and their sum is the total plot area:
              </p>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 font-mono text-xs space-y-2.5">
                <div>
                  <span className="text-slate-400"># Semi-perimeter (s) calculation for a triangle with sides a, b, c:</span>
                  <br />s = (a + b + c) / 2
                </div>
                <div>
                  <span className="text-slate-400"># Area calculation:</span>
                  <br />Area = √[s(s - a)(s - b)(s - c)]
                </div>
              </div>

              <p className="mt-3 text-xs">
                <strong>Worked Example:</strong> Suppose you have an irregular 4-sided plot with boundary lengths of **Side A = 100 ft**, **Side B = 80 ft**, **Side C = 110 ft**, **Side D = 70 ft**, and a **Diagonal E = 120 ft**:
              </p>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 font-mono text-[11px] space-y-2 mt-2 leading-relaxed">
                <div>
                  <span className="font-sans font-bold text-slate-700 block mb-1">1. Triangle 1 (Sides A=100, B=80, E=120):</span>
                  s1 = (100 + 80 + 120) / 2 = 150
                  <br />Area1 = √[150(150-100)(150-80)(150-120)] = √[150 x 50 x 70 x 30] = √15,750,000 ≈ 3,968.63 sq ft
                </div>
                <div>
                  <span className="font-sans font-bold text-slate-700 block mb-1">2. Triangle 2 (Sides C=110, D=70, E=120):</span>
                  s2 = (110 + 70 + 120) / 2 = 150
                  <br />Area2 = √[150(150-110)(150-70)(150-120)] = √[150 x 40 x 80 x 30] = √14,400,000 ≈ 3,794.73 sq ft
                </div>
                <hr className="border-slate-200" />
                <div className="font-bold text-indigo-700">
                  Total Area = Area1 + Area2 = 3,968.63 + 3,794.73 ≈ 7,763.36 sq ft
                </div>
              </div>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
