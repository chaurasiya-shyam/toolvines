'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

type ShapeType = 'rectangle' | 'triangle' | 'circle' | 'trapezoid' | 'irregular';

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

  // URL State Sync
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qShape = query.get('shape');
    if (qShape === 'rectangle' || qShape === 'triangle' || qShape === 'circle' || qShape === 'trapezoid' || qShape === 'irregular') {
      setShape(qShape);
    }
  });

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
        // Calculate areas of two triangles: (A, B, E) and (C, D, E)
        const area1 = heronArea(a, b, e);
        const area2 = heronArea(c, d, e);

        if (area1 === null || area2 === null) {
          err = 'Invalid coordinates. The diagonal does not form valid triangles with the side lengths.';
        } else {
          areaInSqFt = area1 + area2;
        }
      }
    }

    if (err) return { error: err, sqFt: 0, converted: '0', label: '' };

    let convertedVal = areaInSqFt;
    let unitLabel = 'Square Feet (sq ft)';
    if (outputUnit === 'sqm') {
      convertedVal = areaInSqFt / 10.76391;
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

  const copyText = calculation.error
    ? ''
    : `Land Area Calculation (${shape.toUpperCase()} Shape):\nTotal Area = ${calculation.converted} ${calculation.label} (Equivalent to ${calculation.sqFt.toLocaleString(undefined, { maximumFractionDigits: 0 })} sq ft)`;

  return (
    <div className="space-y-4">
      {/* Shape tabs */}
      <div className="flex overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 min-w-full">
        {(['rectangle', 'triangle', 'circle', 'trapezoid', 'irregular'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setShape(s)}
            className={`flex-1 py-2.5 px-3 text-xs font-semibold whitespace-nowrap text-center transition-all ${
              shape === s ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {s === 'rectangle' && '📐 Rectangle'}
            {s === 'triangle' && '🔺 Triangle'}
            {s === 'circle' && '⭕ Circle'}
            {s === 'trapezoid' && '⏢ Trapezoid'}
            {s === 'irregular' && '🗺️ Irregular Plot'}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wide">
            {shape === 'irregular' ? 'Triangulation (4-Sides & 1 Diagonal)' : 'Dimension Parameters (Feet)'}
          </h3>
          
          <select
            id="area-output-unit"
            value={outputUnit}
            onChange={(e) => setOutputUnit(e.target.value as any)}
            className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600 focus:outline-indigo-600"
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
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="tv-label" htmlFor="rect-length">Length (Feet)</label>
              <input id="rect-length" type="number" value={length} onChange={(e) => setLength(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="rect-width">Width (Feet)</label>
              <input id="rect-width" type="number" value={width} onChange={(e) => setWidth(e.target.value)} className="tv-input" min="0" />
            </div>
          </div>
        )}

        {shape === 'triangle' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="tv-label" htmlFor="tri-base">Base Length (Feet)</label>
              <input id="tri-base" type="number" value={triBase} onChange={(e) => setTriBase(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="tri-height">Height (Feet)</label>
              <input id="tri-height" type="number" value={triHeight} onChange={(e) => setTriHeight(e.target.value)} className="tv-input" min="0" />
            </div>
          </div>
        )}

        {shape === 'circle' && (
          <div>
            <label className="tv-label" htmlFor="circle-radius">Radius (Feet)</label>
            <input id="circle-radius" type="number" value={radius} onChange={(e) => setRadius(e.target.value)} className="tv-input" min="0" />
          </div>
        )}

        {shape === 'trapezoid' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="tv-label" htmlFor="trap-base1">Parallel Base 1 (Feet)</label>
              <input id="trap-base1" type="number" value={trapBase1} onChange={(e) => setTrapBase1(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="trap-base2">Parallel Base 2 (Feet)</label>
              <input id="trap-base2" type="number" value={trapBase2} onChange={(e) => setTrapBase2(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="trap-height">Height / Distance (Feet)</label>
              <input id="trap-height" type="number" value={trapHeight} onChange={(e) => setTrapHeight(e.target.value)} className="tv-input" min="0" />
            </div>
          </div>
        )}

        {shape === 'irregular' && (
          <div className="space-y-4">
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
              <div>
                <label className="tv-label" htmlFor="side-a">Side A</label>
                <input id="side-a" type="number" value={sideA} onChange={(e) => setSideA(e.target.value)} className="tv-input text-xs" min="0" />
              </div>
              <div>
                <label className="tv-label" htmlFor="side-b">Side B</label>
                <input id="side-b" type="number" value={sideB} onChange={(e) => setSideB(e.target.value)} className="tv-input text-xs" min="0" />
              </div>
              <div>
                <label className="tv-label" htmlFor="side-c">Side C</label>
                <input id="side-c" type="number" value={sideC} onChange={(e) => setSideC(e.target.value)} className="tv-input text-xs" min="0" />
              </div>
              <div>
                <label className="tv-label" htmlFor="side-d">Side D</label>
                <input id="side-d" type="number" value={sideD} onChange={(e) => setSideD(e.target.value)} className="tv-input text-xs" min="0" />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="tv-label" htmlFor="diag-e">Diagonal E</label>
                <input id="diag-e" type="number" value={diagonalE} onChange={(e) => setDiagonalE(e.target.value)} className="tv-input text-xs border-indigo-200" min="0" />
              </div>
            </div>
            <p className="text-[10px] text-slate-400">
              *Triangulation splits the quadrilateral plot into two triangles (A, B, E) and (C, D, E) along the diagonal length (E).
            </p>
          </div>
        )}
      </div>

      {calculation.error ? (
        <StatusBadge type="error">{calculation.error}</StatusBadge>
      ) : (
        <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 p-6">
          <p className="text-xs font-bold text-teal-600 uppercase tracking-widest">Calculated Area</p>
          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="text-5xl font-black text-teal-700">{calculation.converted}</span>
            <span className="text-lg font-bold text-teal-600">{calculation.label}</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Absolute Area: {calculation.sqFt.toLocaleString(undefined, { maximumFractionDigits: 0 })} sq ft
          </p>
          <div className="mt-4"><CopyBtn value={copyText} /></div>
        </div>
      )}
    </div>
  );
}
