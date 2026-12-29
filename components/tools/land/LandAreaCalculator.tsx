'use client';

import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ChevronDown, BookOpen, Calculator, Ruler, Compass, Share2, RotateCcw } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
type ShapeType = 'rectangle' | 'triangle' | 'circle' | 'trapezoid' | 'irregular' | 'coordinate';
type DimUnit = 'ft' | 'm';
type OutputUnit = 'sqft' | 'sqm' | 'sqyd' | 'acre' | 'bigha_up' | 'bigha_wb' | 'gunta' | 'cent' | 'marla' | 'kanal';

// ─── Output unit configuration ────────────────────────────────────────────────
const OUTPUT_UNITS: Record<OutputUnit, { label: string; perSqFt: number }> = {
  sqft: { label: 'Square Feet (sq ft)', perSqFt: 1 },
  sqm: { label: 'Square Meters (sq m)', perSqFt: 1 / 10.76391041671 },
  sqyd: { label: 'Square Yards (sq yd)', perSqFt: 1 / 9 },
  acre: { label: 'Acres (ac)', perSqFt: 1 / 43560 },
  bigha_up: { label: 'Bigha — UP Pucca (27,225 sq ft)', perSqFt: 1 / 27225 },
  bigha_wb: { label: 'Bigha — WB/Assam (14,400 sq ft)', perSqFt: 1 / 14400 },
  gunta: { label: 'Gunta (1,089 sq ft)', perSqFt: 1 / 1089 },
  cent: { label: 'Cent / Decimal (435.6 sq ft)', perSqFt: 1 / 435.6 },
  marla: { label: 'Marla (272.25 sq ft)', perSqFt: 1 / 272.25 },
  kanal: { label: 'Kanal (5,445 sq ft)', perSqFt: 1 / 5445 },
};

// ─── Multi-unit breakdown reference units ─────────────────────────────────────
const BREAKDOWN_UNITS: { key: OutputUnit; label: string }[] = [
  { key: 'sqft', label: 'Sq Ft' },
  { key: 'sqm', label: 'Sq Meters' },
  { key: 'sqyd', label: 'Sq Yards' },
  { key: 'acre', label: 'Acres' },
  { key: 'bigha_up', label: 'Bigha (UP)' },
  { key: 'bigha_wb', label: 'Bigha (WB)' },
  { key: 'gunta', label: 'Gunta' },
  { key: 'cent', label: 'Cent' },
  { key: 'marla', label: 'Marla' },
  { key: 'kanal', label: 'Kanal' },
];

// ─── Coordinate area using Shoelace + Mercator projection ────────────────────
const calculateCoordinateArea = (coords: { lat: number; lng: number }[]): number => {
  if (coords.length < 3) return 0;
  const avgLat = coords.reduce((sum, c) => sum + c.lat, 0) / coords.length;
  const latCenterRad = (avgLat * Math.PI) / 180;
  const R = 6378137;
  const xys = coords.map((c) => ({
    x: R * (c.lng * Math.PI / 180) * Math.cos(latCenterRad),
    y: R * (c.lat * Math.PI / 180),
  }));
  let area = 0;
  const n = xys.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += xys[i].x * xys[j].y;
    area -= xys[j].x * xys[i].y;
  }
  return (Math.abs(area) / 2) * 10.76391041671;
};

// ─── Coordinate SVG Plot ──────────────────────────────────────────────────────
function CoordinatePlot({ coords }: { coords: { lat: number; lng: number }[] }) {
  if (coords.length < 3) return null;
  const avgLat = coords.reduce((s, c) => s + c.lat, 0) / coords.length;
  const R = 6378137;
  const latCenterRad = (avgLat * Math.PI) / 180;
  const projected = coords.map((c) => ({
    x: R * (c.lng * Math.PI / 180) * Math.cos(latCenterRad),
    y: R * (c.lat * Math.PI / 180),
  }));
  const xs = projected.map((p) => p.x);
  const ys = projected.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = maxX - minX || 1, h = maxY - minY || 1;
  const padding = 25, viewW = 320, viewH = 220;
  const scale = Math.min((viewW - padding * 2) / w, (viewH - padding * 2) / h);
  const offsetX = padding + (viewW - padding * 2 - w * scale) / 2 - minX * scale;
  const offsetY = padding + (viewH - padding * 2 - h * scale) / 2 - minY * scale;
  const pointsString = projected.map((p) => {
    const sx = p.x * scale + offsetX;
    const sy = viewH - (p.y * scale + offsetY);
    return `${sx.toFixed(1)},${sy.toFixed(1)}`;
  }).join(' ');
  const plotDescription = coords.map((c, i) => `Point ${i + 1} at Lat ${c.lat.toFixed(4)}, Lng ${c.lng.toFixed(4)}`).join(', ');
  return (
    <div className="border border-slate-200/60 rounded-xl bg-white p-2 shadow-xs flex justify-center dark:border-slate-800 dark:bg-slate-900">
      <svg width={viewW} height={viewH} className="bg-slate-50/50 rounded-lg dark:bg-slate-950/40" role="img" aria-label={`Coordinate polygon SVG diagram: ${plotDescription}`}>
        {[55, 110, 165].map((y) => <line key={`h${y}`} x1="0" y1={y} x2="320" y2={y} stroke="#f1f5f9" strokeWidth="1" />)}
        {[80, 160, 240].map((x) => <line key={`v${x}`} x1={x} y1="0" x2={x} y2="220" stroke="#f1f5f9" strokeWidth="1" />)}
        <polygon points={pointsString} fill="rgba(20,122,92,0.12)" stroke="#147a5c" strokeWidth="2" strokeLinejoin="round" />
        {projected.map((p, idx) => {
          const sx = p.x * scale + offsetX;
          const sy = viewH - (p.y * scale + offsetY);
          return (
            <g key={idx}>
              <circle cx={sx} cy={sy} r="4" fill="#147a5c" stroke="white" strokeWidth="1.5" />
              <text x={sx + 6} y={sy - 6} fontSize="9" fontWeight="bold" fill="#64748b" fontFamily="sans-serif">P{idx + 1}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─── Slider + Stepper input group ─────────────────────────────────────────────
function SliderInput({
  id, label, value, setValue, min, max, step, dimUnit, showUnit = true,
}: {
  id: string; label: string; value: string; setValue: (v: string) => void;
  min: number; max: number; step: number; dimUnit: DimUnit; showUnit?: boolean;
}) {
  const num = parseFloat(value) || 0;
  const stepSize = 5;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400">
        <label htmlFor={id}>{label}</label>
        <span className="text-indigo-600 dark:text-indigo-400">{value} {showUnit ? dimUnit : ''}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label={`${label} range slider`}
        className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer dark:bg-slate-800"
      />
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setValue(String(Math.max(min, num - stepSize)))}
          aria-label={`Decrease ${label} by ${stepSize}`}
          className="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 text-sm font-bold flex items-center justify-center shrink-0 transition dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:bg-slate-800"
        >−</button>
        <input
          id={id}
          type="number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="tv-input text-xs flex-1"
          min={0}
        />
        <button
          type="button"
          onClick={() => setValue(String(Math.min(max, num + stepSize)))}
          aria-label={`Increase ${label} by ${stepSize}`}
          className="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 text-sm font-bold flex items-center justify-center shrink-0 transition dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:bg-slate-800"
        >+</button>
      </div>
    </div>
  );
}

// ─── Default values ───────────────────────────────────────────────────────────
const DEFAULTS = {
  length: '100', width: '50',
  triBase: '60', triHeight: '40',
  radius: '30',
  trapBase1: '80', trapBase2: '60', trapHeight: '40',
  sideA: '100', sideB: '80', sideC: '110', sideD: '70', diagonalE: '120',
  coordinates: [
    { lat: 28.6139, lng: 77.209 },
    { lat: 28.6149, lng: 77.209 },
    { lat: 28.6149, lng: 77.21 },
    { lat: 28.6139, lng: 77.21 },
  ],
};

// ─── Main Component ───────────────────────────────────────────────────────────
export default function LandAreaCalculator() {
  const preset = useToolPreset();
  const [shape, setShape] = useState<ShapeType>('rectangle');
  const [outputUnit, setOutputUnit] = useState<OutputUnit>('sqft');
  const [dimUnit, setDimUnit] = useState<DimUnit>('ft');

  // Rectangle
  const [length, setLength] = useState(DEFAULTS.length);
  const [width, setWidth] = useState(DEFAULTS.width);

  // Triangle
  const [triBase, setTriBase] = useState(DEFAULTS.triBase);
  const [triHeight, setTriHeight] = useState(DEFAULTS.triHeight);

  // Circle
  const [radius, setRadius] = useState(DEFAULTS.radius);

  // Trapezoid
  const [trapBase1, setTrapBase1] = useState(DEFAULTS.trapBase1);
  const [trapBase2, setTrapBase2] = useState(DEFAULTS.trapBase2);
  const [trapHeight, setTrapHeight] = useState(DEFAULTS.trapHeight);

  // Irregular plot
  const [sideA, setSideA] = useState(DEFAULTS.sideA);
  const [sideB, setSideB] = useState(DEFAULTS.sideB);
  const [sideC, setSideC] = useState(DEFAULTS.sideC);
  const [sideD, setSideD] = useState(DEFAULTS.sideD);
  const [diagonalE, setDiagonalE] = useState(DEFAULTS.diagonalE);

  // Coordinate polygon
  const [coordinates, setCoordinates] = useState(DEFAULTS.coordinates);

  // URL sync — read
  useEffect(() => {
    const params = readToolQuery(preset);
    setTimeout(() => {
      const qShape = params.get('shape') as ShapeType | null;
      const qUnit = params.get('unit') as OutputUnit | null;
      const qDim = params.get('dim') as DimUnit | null;
      const qCoords = params.get('coords');
      if (qShape && ['rectangle', 'triangle', 'circle', 'trapezoid', 'irregular', 'coordinate'].includes(qShape)) setShape(qShape);
      if (qUnit && qUnit in OUTPUT_UNITS) setOutputUnit(qUnit);
      if (qDim === 'ft' || qDim === 'm') setDimUnit(qDim);
      if (qCoords) { try { const p = JSON.parse(qCoords); if (Array.isArray(p)) setCoordinates(p); } catch { /**/ } }
      const setIfExists = (key: string, setter: (v: string) => void) => { const v = params.get(key); if (v) setter(v); };
      setIfExists('length', setLength); setIfExists('width', setWidth);
      setIfExists('triBase', setTriBase); setIfExists('triHeight', setTriHeight);
      setIfExists('radius', setRadius);
      setIfExists('trapBase1', setTrapBase1); setIfExists('trapBase2', setTrapBase2); setIfExists('trapHeight', setTrapHeight);
      setIfExists('sideA', setSideA); setIfExists('sideB', setSideB); setIfExists('sideC', setSideC); setIfExists('sideD', setSideD);
      setIfExists('diagonalE', setDiagonalE);
    }, 0);
  }, [preset]);

  // URL sync — write
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('shape', shape);
    params.set('unit', outputUnit);
    params.set('dim', dimUnit);
    if (shape === 'rectangle') { params.set('length', length); params.set('width', width); }
    else if (shape === 'triangle') { params.set('triBase', triBase); params.set('triHeight', triHeight); }
    else if (shape === 'circle') { params.set('radius', radius); }
    else if (shape === 'trapezoid') { params.set('trapBase1', trapBase1); params.set('trapBase2', trapBase2); params.set('trapHeight', trapHeight); }
    else if (shape === 'irregular') { params.set('sideA', sideA); params.set('sideB', sideB); params.set('sideC', sideC); params.set('sideD', sideD); params.set('diagonalE', diagonalE); }
    else if (shape === 'coordinate') { params.set('coords', JSON.stringify(coordinates)); }
    window.history.replaceState(null, '', window.location.pathname + '?' + params.toString());
  }, [shape, outputUnit, dimUnit, length, width, triBase, triHeight, radius, trapBase1, trapBase2, trapHeight, sideA, sideB, sideC, sideD, diagonalE, coordinates]);

  // Convert dimension value to feet for calculations
  const toFt = useCallback((val: string): number => {
    const n = parseFloat(val);
    if (isNaN(n)) return NaN;
    return dimUnit === 'm' ? n * 3.28084 : n;
  }, [dimUnit]);

  // Heron's Formula
  const heronArea = (a: number, b: number, c: number): number | null => {
    if (a + b <= c || a + c <= b || b + c <= a) return null;
    const s = (a + b + c) / 2;
    return Math.sqrt(s * (s - a) * (s - b) * (s - c));
  };

  // Reset to defaults
  const resetToDefaults = () => {
    setLength(DEFAULTS.length); setWidth(DEFAULTS.width);
    setTriBase(DEFAULTS.triBase); setTriHeight(DEFAULTS.triHeight);
    setRadius(DEFAULTS.radius);
    setTrapBase1(DEFAULTS.trapBase1); setTrapBase2(DEFAULTS.trapBase2); setTrapHeight(DEFAULTS.trapHeight);
    setSideA(DEFAULTS.sideA); setSideB(DEFAULTS.sideB); setSideC(DEFAULTS.sideC); setSideD(DEFAULTS.sideD);
    setDiagonalE(DEFAULTS.diagonalE);
    setCoordinates(DEFAULTS.coordinates);
    setShape('rectangle');
    setOutputUnit('sqft');
    setDimUnit('ft');
  };

  // Share link
  const copyShareLink = () => {
    void navigator.clipboard.writeText(window.location.href);
  };

  // Slider max based on dim unit
  const sliderMax = dimUnit === 'm' ? 1500 : 5000;

  // ─── Core calculation ─────────────────────────────────────────────────────
  const calculation = useMemo(() => {
    let areaInSqFt = 0;
    let perimeterInSqFt = 0; // actually linear feet
    let err = '';

    if (shape === 'rectangle') {
      const l = toFt(length), w = toFt(width);
      if (isNaN(l) || isNaN(w) || l <= 0 || w <= 0) { err = 'Please enter valid positive dimensions.'; }
      else { areaInSqFt = l * w; perimeterInSqFt = 2 * (l + w); }
    } else if (shape === 'triangle') {
      const b = toFt(triBase), h = toFt(triHeight);
      if (isNaN(b) || isNaN(h) || b <= 0 || h <= 0) { err = 'Please enter valid positive base and height values.'; }
      else { areaInSqFt = 0.5 * b * h; /* perimeter not calculable without side info */ perimeterInSqFt = 0; }
    } else if (shape === 'circle') {
      const r = toFt(radius);
      if (isNaN(r) || r <= 0) { err = 'Please enter a valid positive radius.'; }
      else { areaInSqFt = Math.PI * r * r; perimeterInSqFt = 2 * Math.PI * r; }
    } else if (shape === 'trapezoid') {
      const b1 = toFt(trapBase1), b2 = toFt(trapBase2), h = toFt(trapHeight);
      if (isNaN(b1) || isNaN(b2) || isNaN(h) || b1 <= 0 || b2 <= 0 || h <= 0) { err = 'Please enter valid positive bases and height.'; }
      else { areaInSqFt = 0.5 * (b1 + b2) * h; perimeterInSqFt = 0; /* needs leg lengths */ }
    } else if (shape === 'irregular') {
      const a = toFt(sideA), b = toFt(sideB), c = toFt(sideC), d = toFt(sideD), e = toFt(diagonalE);
      if ([a, b, c, d, e].some((v) => isNaN(v) || v <= 0)) { err = 'Please enter valid positive boundary lengths.'; }
      else {
        const area1 = heronArea(a, b, e);
        const area2 = heronArea(c, d, e);
        if (area1 === null || area2 === null) { err = 'Invalid dimensions: diagonal does not form valid triangles.'; }
        else { areaInSqFt = area1 + area2; perimeterInSqFt = a + b + c + d; }
      }
    } else if (shape === 'coordinate') {
      if (coordinates.length < 3) { err = 'A polygon requires at least 3 coordinate points.'; }
      else {
        const hasInvalid = coordinates.some((c) => isNaN(c.lat) || isNaN(c.lng) || c.lat < -90 || c.lat > 90 || c.lng < -180 || c.lng > 180);
        if (hasInvalid) { err = 'Please enter valid coordinates (Lat: −90 to 90, Lng: −180 to 180).'; }
        else { areaInSqFt = calculateCoordinateArea(coordinates); }
      }
    }

    if (err) return { error: err, sqFt: 0, converted: '0', label: '', perimeter: 0 };

    const cfg = OUTPUT_UNITS[outputUnit];
    const convertedVal = areaInSqFt * cfg.perSqFt;
    const perimeterDisplay = dimUnit === 'm' ? perimeterInSqFt / 3.28084 : perimeterInSqFt;

    return {
      error: '',
      sqFt: areaInSqFt,
      converted: convertedVal.toLocaleString('en-US', { maximumFractionDigits: 4 }),
      label: cfg.label,
      perimeter: perimeterDisplay,
    };
  }, [shape, outputUnit, dimUnit, length, width, triBase, triHeight, radius, trapBase1, trapBase2, trapHeight, sideA, sideB, sideC, sideD, diagonalE, coordinates, toFt]);

  // Multi-unit breakdown
  const unitBreakdown = useMemo(() => {
    if (calculation.sqFt <= 0) return [];
    return BREAKDOWN_UNITS.map(({ key, label }) => {
      const cfg = OUTPUT_UNITS[key];
      const val = calculation.sqFt * cfg.perSqFt;
      return { key, label, value: val.toLocaleString('en-US', { maximumFractionDigits: 4 }) };
    });
  }, [calculation.sqFt]);

  // Canvas ref for irregular plot
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (shape !== 'irregular' || calculation.error || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cc = ctx;

    const a = parseFloat(sideA), b = parseFloat(sideB), c = parseFloat(sideC), d = parseFloat(sideD), e = parseFloat(diagonalE);
    if ([a, b, c, d, e].some((v) => isNaN(v) || v <= 0)) return;
    if (a + b <= e || a + e <= b || b + e <= a || c + d <= e || c + e <= d || d + e <= c) return;

    const cWidth = 400, cHeight = 300;
    canvas.width = cWidth; canvas.height = cHeight;

    const cosAlpha = (a * a + e * e - b * b) / (2 * a * e);
    const alpha = Math.acos(Math.max(-1, Math.min(1, cosAlpha)));
    const x1 = a * Math.cos(alpha), y1 = a * Math.sin(alpha);
    const cosBeta = (d * d + e * e - c * c) / (2 * d * e);
    const beta = Math.acos(Math.max(-1, Math.min(1, cosBeta)));
    const x3 = d * Math.cos(beta), y3 = -d * Math.sin(beta);

    const points = [{ x: 0, y: 0 }, { x: x1, y: y1 }, { x: e, y: 0 }, { x: x3, y: y3 }];
    const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const plotW = maxX - minX || 1, plotH = maxY - minY || 1;
    const padding = 45;
    const scale = Math.min((cWidth - padding * 2) / plotW, (cHeight - padding * 2) / plotH);
    const offsetX = padding + (cWidth - padding * 2 - plotW * scale) / 2 - minX * scale;
    const offsetY = padding + (cHeight - padding * 2 - plotH * scale) / 2 - minY * scale;
    const q = points.map((p) => ({ x: p.x * scale + offsetX, y: cHeight - (p.y * scale + offsetY) }));

    cc.clearRect(0, 0, cWidth, cHeight);
    cc.strokeStyle = '#f8fafc'; cc.lineWidth = 1;
    for (let x = 0; x < cWidth; x += 20) { cc.beginPath(); cc.moveTo(x, 0); cc.lineTo(x, cHeight); cc.stroke(); }
    for (let y = 0; y < cHeight; y += 20) { cc.beginPath(); cc.moveTo(0, y); cc.lineTo(cWidth, y); cc.stroke(); }

    cc.beginPath(); cc.moveTo(q[0].x, q[0].y); cc.lineTo(q[1].x, q[1].y); cc.lineTo(q[2].x, q[2].y); cc.closePath();
    cc.fillStyle = 'rgba(14,165,233,0.15)'; cc.fill();
    cc.strokeStyle = '#0284c7'; cc.lineWidth = 2.5; cc.stroke();

    cc.beginPath(); cc.moveTo(q[0].x, q[0].y); cc.lineTo(q[2].x, q[2].y); cc.lineTo(q[3].x, q[3].y); cc.closePath();
    cc.fillStyle = 'rgba(16,185,129,0.12)'; cc.fill();
    cc.strokeStyle = '#059669'; cc.stroke();

    cc.beginPath(); cc.moveTo(q[0].x, q[0].y); cc.lineTo(q[2].x, q[2].y);
    cc.strokeStyle = '#147a5c'; cc.lineWidth = 2; cc.setLineDash([4, 4]); cc.stroke(); cc.setLineDash([]);

    q.forEach((pt, idx) => {
      cc.beginPath(); cc.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      cc.fillStyle = '#1e293b'; cc.fill(); cc.strokeStyle = '#ffffff'; cc.lineWidth = 1.5; cc.stroke();
      cc.fillStyle = '#64748b'; cc.font = 'bold 10px sans-serif';
      const offsets = [{ x: -12, y: -10 }, { x: -3, y: -12 }, { x: 10, y: 3 }, { x: -3, y: 15 }];
      cc.fillText(`P${idx + 1}`, pt.x + offsets[idx].x, pt.y + offsets[idx].y);
    });

    const drawLabel = (txt: string, p1: { x: number; y: number }, p2: { x: number; y: number }, color: string) => {
      const midX = (p1.x + p2.x) / 2, midY = (p1.y + p2.y) / 2;
      cc.save(); cc.font = 'bold 10px sans-serif';
      const tw = cc.measureText(txt).width;
      cc.fillStyle = 'rgba(255,255,255,0.95)'; cc.shadowColor = 'rgba(0,0,0,0.05)'; cc.shadowBlur = 4;
      cc.beginPath();
      if ((cc as CanvasRenderingContext2D & { roundRect?: (...args: number[]) => void }).roundRect) {
        (cc as CanvasRenderingContext2D & { roundRect?: (...args: number[]) => void }).roundRect?.(midX - tw / 2 - 4, midY - 7, tw + 8, 14, 4);
      } else {
        cc.rect(midX - tw / 2 - 4, midY - 7, tw + 8, 14);
      }
      cc.fill(); cc.shadowColor = 'transparent';
      cc.fillStyle = color; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText(txt, midX, midY); cc.restore();
    };
    drawLabel(`A: ${sideA} ${dimUnit}`, q[0], q[1], '#0284c7');
    drawLabel(`B: ${sideB} ${dimUnit}`, q[1], q[2], '#0284c7');
    drawLabel(`C: ${sideC} ${dimUnit}`, q[2], q[3], '#059669');
    drawLabel(`D: ${sideD} ${dimUnit}`, q[3], q[0], '#059669');
    drawLabel(`E: ${diagonalE} ${dimUnit}`, q[0], q[2], '#147a5c');
  }, [shape, sideA, sideB, sideC, sideD, diagonalE, dimUnit, calculation.error]);

  const copyText = calculation.error
    ? ''
    : `Land Area Calculation (${shape.toUpperCase()} Shape):\nTotal Area = ${calculation.converted} ${calculation.label}\n(= ${calculation.sqFt.toLocaleString('en-US', { maximumFractionDigits: 0 })} sq ft)${calculation.perimeter > 0 ? `\nPerimeter ≈ ${calculation.perimeter.toLocaleString('en-US', { maximumFractionDigits: 1 })} ${dimUnit}` : ''}`;

  return (
    <div className="space-y-6">
      {/* ── Shape Tabs ──────────────────────────────────────────────────────── */}
      <div
        role="tablist"
        aria-label="Select plot shape for calculation"
        className="flex overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 min-w-full shadow-sm dark:border-slate-800 dark:bg-slate-950/40"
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
            className={`flex-1 py-2.5 px-4 text-xs font-semibold whitespace-nowrap text-center transition-all ${shape === s ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}`}
          >
            {s === 'rectangle' && 'Rectangle'}
            {s === 'triangle' && 'Triangle'}
            {s === 'circle' && '⭕ Circle'}
            {s === 'trapezoid' && '⏢ Trapezoid'}
            {s === 'irregular' && 'Irregular Plot'}
            {s === 'coordinate' && 'Coordinate Polygon'}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── Input Panel ──────────────────────────────────────────────────── */}
        <div
          id={`shape-panel-${shape}`}
          role="tabpanel"
          aria-labelledby={`shape-tab-${shape}`}
          className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2 dark:text-slate-200">
              <Compass className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              {shape === 'irregular' ? 'Triangulation (Quadrilateral)' : shape === 'coordinate' ? 'GPS Corner Coordinates' : `Dimensions (${dimUnit === 'ft' ? 'Feet' : 'Meters'})`}
            </h2>

            {/* Controls row */}
            <div className="flex items-center gap-2">
              {/* Dim unit toggle */}
              {shape !== 'coordinate' && (
                <div className="flex rounded-lg border border-slate-200 overflow-hidden text-[10px] font-bold dark:border-slate-800">
                  {(['ft', 'm'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setDimUnit(u)}
                      aria-label={`Switch dimension unit to ${u === 'ft' ? 'feet' : 'meters'}`}
                      className={`px-2.5 py-1 transition ${dimUnit === u ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800'}`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}

              {/* Output unit */}
              <select
                id="area-output-unit"
                value={outputUnit}
                onChange={(e) => setOutputUnit(e.target.value as OutputUnit)}
                className="rounded border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 focus:outline-indigo-600 bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:bg-slate-950/40"
                aria-label="Output area unit"
              >
                <optgroup label="International">
                  <option value="sqft">Sq Ft</option>
                  <option value="sqm">Sq Meters</option>
                  <option value="sqyd">Sq Yards</option>
                  <option value="acre">Acres</option>
                </optgroup>
                <optgroup label="Indian / Regional">
                  <option value="bigha_up">Bigha (UP Pucca)</option>
                  <option value="bigha_wb">Bigha (WB/Assam)</option>
                  <option value="gunta">Gunta</option>
                  <option value="cent">Cent / Decimal</option>
                  <option value="marla">Marla</option>
                  <option value="kanal">Kanal</option>
                </optgroup>
              </select>
            </div>
          </div>

          {/* ── Shape-specific Inputs ────────────────────────────────────── */}
          {shape === 'rectangle' && (
            <div className="space-y-4">
              <SliderInput id="rect-length" label="Length" value={length} setValue={setLength} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
              <SliderInput id="rect-width" label="Width" value={width} setValue={setWidth} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
            </div>
          )}

          {shape === 'triangle' && (
            <div className="space-y-4">
              <SliderInput id="tri-base" label="Base Length" value={triBase} setValue={setTriBase} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
              <SliderInput id="tri-height" label="Height" value={triHeight} setValue={setTriHeight} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
            </div>
          )}

          {shape === 'circle' && (
            <SliderInput id="circle-radius" label="Radius" value={radius} setValue={setRadius} min={1} max={sliderMax / 2} step={5} dimUnit={dimUnit} />
          )}

          {shape === 'trapezoid' && (
            <div className="space-y-4">
              <SliderInput id="trap-base1" label="Parallel Base 1" value={trapBase1} setValue={setTrapBase1} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
              <SliderInput id="trap-base2" label="Parallel Base 2" value={trapBase2} setValue={setTrapBase2} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
              <SliderInput id="trap-height" label="Height / Distance" value={trapHeight} setValue={setTrapHeight} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
            </div>
          )}

          {shape === 'irregular' && (
            <div className="space-y-4">
              <div className="space-y-3 bg-slate-50 rounded-xl p-4 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider">Configure Quad Sides &amp; Diagonal ({dimUnit})</span>
                <SliderInput id="side-a" label="Side A" value={sideA} setValue={setSideA} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
                <SliderInput id="side-b" label="Side B" value={sideB} setValue={setSideB} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
                <SliderInput id="side-c" label="Side C" value={sideC} setValue={setSideC} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
                <SliderInput id="side-d" label="Side D" value={sideD} setValue={setSideD} min={1} max={sliderMax} step={5} dimUnit={dimUnit} />
                <SliderInput id="diag-e" label="Diagonal E (splits quad)" value={diagonalE} setValue={setDiagonalE} min={1} max={sliderMax * 1.4} step={5} dimUnit={dimUnit} />
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">*Triangulation splits the quadrilateral into two triangles: △(A, B, E) and △(C, D, E) along diagonal E.</p>
            </div>
          )}

          {shape === 'coordinate' && (
            <div className="space-y-4">
              <div className="space-y-3 bg-slate-50 rounded-xl p-4 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider">Corner points (latitude, longitude)</span>
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  {coordinates.map((coord, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <span className="text-xs font-bold text-slate-500 shrink-0 w-6 dark:text-slate-400">P{index + 1}</span>
                      <input
                        type="number" step="any" placeholder="Latitude" value={coord.lat === 0 ? '' : coord.lat}
                        onChange={(e) => { const next = [...coordinates]; next[index] = { ...next[index], lat: e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0) }; setCoordinates(next); }}
                        className="tv-input text-xs w-full bg-white h-9 dark:bg-slate-900"
                        aria-label={`Point ${index + 1} latitude`}
                      />
                      <input
                        type="number" step="any" placeholder="Longitude" value={coord.lng === 0 ? '' : coord.lng}
                        onChange={(e) => { const next = [...coordinates]; next[index] = { ...next[index], lng: e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0) }; setCoordinates(next); }}
                        className="tv-input text-xs w-full bg-white h-9 dark:bg-slate-900"
                        aria-label={`Point ${index + 1} longitude`}
                      />
                      {coordinates.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setCoordinates(coordinates.filter((_, idx) => idx !== index))}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition shrink-0 dark:hover:bg-red-950/60"
                          aria-label={`Remove coordinate point ${index + 1}`}
                        >✕</button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const last = coordinates[coordinates.length - 1] ?? { lat: 28.6139, lng: 77.209 };
                    setCoordinates([...coordinates, { lat: last.lat + 0.0005, lng: last.lng + 0.0005 }]);
                  }}
                  className="py-1 px-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-150 text-indigo-700 text-xs font-semibold rounded-lg shadow-xs transition dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/60 dark:border-indigo-900"
                >
                  + Add Vertex Point
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">*Uses local transverse Mercator projection + Shoelace polygon area triangulation.</p>
            </div>
          )}

          {/* Reset + Share buttons */}
          <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={resetToDefaults}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-800 dark:text-slate-400"
            >
              <RotateCcw className="h-3 w-3" /> Reset to Defaults
            </button>
            <button
              type="button"
              onClick={copyShareLink}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 transition dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
            >
              <Share2 className="h-3 w-3" /> Copy Share Link
            </button>
          </div>
        </div>

        {/* ── Results Panel ────────────────────────────────────────────────── */}
        <div className="lg:col-span-6 space-y-6" aria-live="polite">
          {calculation.error ? (
            <div role="alert" className="w-full">
              <StatusBadge type="error">{calculation.error}</StatusBadge>
            </div>
          ) : (
            <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 p-6 shadow-sm space-y-4 dark:border-teal-900 dark:from-teal-950/40 dark:to-emerald-950/40">
              <div>
                <p className="text-[10px] font-bold text-teal-600 uppercase tracking-widest dark:text-teal-400">Calculated Area</p>
                <div className="mt-3 flex flex-wrap items-baseline gap-2">
                  <span className="text-5xl font-bold text-teal-700 dark:text-teal-300">{calculation.converted}</span>
                  <span className="text-sm font-bold text-teal-600 dark:text-teal-400">{calculation.label}</span>
                </div>
                {/* Perimeter */}
                {calculation.perimeter > 0 && (
                  <p className="mt-2 text-xs text-teal-700 font-semibold dark:text-teal-300">
                    Perimeter ≈ {calculation.perimeter.toLocaleString('en-US', { maximumFractionDigits: 2 })} {dimUnit === 'm' ? 'meters' : 'feet'}
                  </p>
                )}
                <div className="mt-1 text-xs text-slate-500 font-medium dark:text-slate-400">
                  <p>Absolute: {calculation.sqFt.toLocaleString('en-US', { maximumFractionDigits: 0 })} sq ft</p>
                </div>
              </div>

              {/* Canvas diagram for irregular */}
              {shape === 'irregular' && (
                <div className="space-y-2 pt-2 border-t border-teal-100/50 dark:border-teal-900">
                  <span className="block text-[10px] font-sans font-bold text-teal-600 uppercase tracking-wider dark:text-teal-400">Visual Plot Map (Surveyor Triangulation)</span>
                  <div className="border border-slate-200/60 rounded-xl bg-white p-2 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                    <canvas
                      ref={canvasRef}
                      className="w-full aspect-[4/3] rounded-lg bg-slate-50/50 dark:bg-slate-950/40"
                      role="img"
                      aria-label={`Triangulation plot: Side A=${sideA} ${dimUnit}, B=${sideB} ${dimUnit}, C=${sideC} ${dimUnit}, D=${sideD} ${dimUnit}, Diag E=${diagonalE} ${dimUnit}`}
                    />
                  </div>
                </div>
              )}

              {/* SVG Coordinate diagram */}
              {shape === 'coordinate' && (
                <div className="space-y-2 pt-2 border-t border-teal-100/50 dark:border-teal-900">
                  <span className="block text-[10px] font-sans font-bold text-teal-600 uppercase tracking-wider dark:text-teal-400">Visual Plot Map (SVG Coordinate Diagram)</span>
                  <CoordinatePlot coords={coordinates} />
                </div>
              )}

              <div className="flex justify-end">
                <CopyBtn value={copyText} />
              </div>
            </div>
          )}

          {/* ── Multi-unit comparison table ─────────────────────────────── */}
          {unitBreakdown.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 dark:text-slate-300">
                <Ruler className="h-4 w-4 text-indigo-500" /> All Unit Equivalents
              </h3>
              <div className="grid gap-2 grid-cols-2 sm:grid-cols-3">
                {unitBreakdown.map((item) => (
                  <div
                    key={item.key}
                    className={`rounded-xl p-3 border text-center ${item.key === outputUnit ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-950/40 dark:border-indigo-800' : 'bg-slate-50 border-slate-100 dark:bg-slate-950/40 dark:border-slate-800'}`}
                  >
                    <span className={`block text-[10px] font-sans font-bold uppercase tracking-wide truncate ${item.key === outputUnit ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400'}`}>
                      {item.label}
                    </span>
                    <span className={`block text-sm font-bold mt-0.5 font-mono truncate ${item.key === outputUnit ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Educational Section ─────────────────────────────────────────────── */}
      <div className="w-full">
        <details className="group border border-slate-200 rounded-2xl bg-white p-6 shadow-sm transition-all duration-350 dark:border-slate-800 dark:bg-slate-900">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-800 list-none dark:text-slate-200">
            <div className="flex items-center gap-2.5 text-base">
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>Plot Geometry Formulas &amp; Worked Examples</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500 dark:text-slate-400" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-100 pt-6 space-y-6 text-sm text-slate-600 leading-relaxed dark:border-slate-800 dark:text-slate-400">
            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2 dark:text-slate-200">
                <Calculator className="h-4.5 w-4.5 text-indigo-500" />
                Mathematical Formulas for Shapes
              </h4>
              <p className="mb-4">Land area is calculated using standard geometric formulas based on the chosen plot layout:</p>
              <div className="grid gap-3 sm:grid-cols-2 text-xs font-mono">
                {[
                  { label: 'Rectangle', formula: 'Area = Length × Width', peri: 'Perimeter = 2 × (L + W)' },
                  { label: 'Triangle', formula: 'Area = 0.5 × Base × Height' },
                  { label: 'Circle', formula: 'Area = π × Radius²', peri: 'Circumference = 2π × r' },
                  { label: 'Trapezoid', formula: 'Area = 0.5 × (Base1 + Base2) × Height' },
                ].map((item) => (
                  <div key={item.label} className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 space-y-1 dark:bg-slate-950/40 dark:border-slate-800">
                    <span className="font-sans font-bold text-slate-700 block dark:text-slate-300">{item.label}:</span>
                    <div className="text-indigo-700 font-bold dark:text-indigo-300">{item.formula}</div>
                    {item.peri && <div className="text-teal-700 font-semibold text-[10px] dark:text-teal-300">{item.peri}</div>}
                  </div>
                ))}
              </div>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            <div>
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2 dark:text-slate-200">
                Understanding Triangulation &amp; Heron&apos;s Formula
              </h4>
              <p className="mb-3">
                Irregular 4-sided plots are split diagonally into two triangles. Each triangle&apos;s area is computed separately using Heron&apos;s Formula, and their sum is the total plot area:
              </p>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 font-mono text-xs space-y-2.5 dark:bg-slate-950/40 dark:border-slate-800">
                <div><span className="text-slate-400"># Semi-perimeter:</span><br />s = (a + b + c) / 2</div>
                <div><span className="text-slate-400"># Area:</span><br />Area = √[s(s − a)(s − b)(s − c)]</div>
              </div>
              <p className="mt-3 text-xs">
                <strong>Worked Example:</strong> Side A=100 ft, B=80 ft, C=110 ft, D=70 ft, Diagonal E=120 ft:
              </p>
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 font-mono text-[11px] space-y-2 mt-2 leading-relaxed dark:bg-slate-950/40 dark:border-slate-800">
                <div><span className="font-sans font-bold text-slate-700 block mb-1 dark:text-slate-300">1. △(A=100, B=80, E=120):</span>s1 = 150 → Area1 ≈ 3,968.63 sq ft</div>
                <div><span className="font-sans font-bold text-slate-700 block mb-1 dark:text-slate-300">2. △(C=110, D=70, E=120):</span>s2 = 150 → Area2 ≈ 3,794.73 sq ft</div>
                <hr className="border-slate-200 dark:border-slate-800" />
                <div className="font-bold text-indigo-700 dark:text-indigo-300">Total = 3,968.63 + 3,794.73 ≈ 7,763.36 sq ft</div>
              </div>
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
