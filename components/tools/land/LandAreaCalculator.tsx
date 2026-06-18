'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { HelpCircle, ChevronDown, BookOpen, Calculator, Ruler, Compass } from 'lucide-react';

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

  // Sync URL search parameters to state on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qShape = params.get('shape');
    const qUnit = params.get('unit');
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
      if (qShape && (qShape === 'rectangle' || qShape === 'triangle' || qShape === 'circle' || qShape === 'trapezoid' || qShape === 'irregular')) {
        setShape(qShape);
      }
      if (qUnit && (qUnit === 'sqft' || qUnit === 'sqm' || qUnit === 'sqyd' || qUnit === 'acre')) {
        setOutputUnit(qUnit);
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
    }

    const newRelativePathQuery = window.location.pathname + '?' + params.toString();
    window.history.replaceState(null, '', newRelativePathQuery);
  }, [shape, outputUnit, length, width, triBase, triHeight, radius, trapBase1, trapBase2, trapHeight, sideA, sideB, sideC, sideD, diagonalE]);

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

  const copyText = calculation.error
    ? ''
    : `Land Area Calculation (${shape.toUpperCase()} Shape):\nTotal Area = ${calculation.converted} ${calculation.label} (Equivalent to ${calculation.sqFt.toLocaleString(undefined, { maximumFractionDigits: 0 })} sq ft)`;

  return (
    <div className="space-y-6">
      {/* Shape Tabs */}
      <div className="flex overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 min-w-full shadow-sm">
        {(['rectangle', 'triangle', 'circle', 'trapezoid', 'irregular'] as const).map((s) => (
          <button
            key={s}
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
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Dimension Configurations */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
              <Compass className="h-5 w-5 text-indigo-600" />
              {shape === 'irregular' ? 'Triangulation (Quadrilateral)' : 'Dimension Parameters (Feet)'}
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
                  <label htmlFor="rect-length" className="tv-label font-bold">Length (Feet)</label>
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
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="rect-length" type="number" value={length} onChange={(e) => setLength(e.target.value)} className="tv-input" min="0" />
              </div>

              {/* Width */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="rect-width" className="tv-label font-bold">Width (Feet)</label>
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
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="rect-width" type="number" value={width} onChange={(e) => setWidth(e.target.value)} className="tv-input" min="0" />
              </div>
            </div>
          )}

          {shape === 'triangle' && (
            <div className="space-y-4">
              {/* Triangle Base */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="tri-base" className="tv-label font-bold">Base Length (Feet)</label>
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
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="tri-base" type="number" value={triBase} onChange={(e) => setTriBase(e.target.value)} className="tv-input" min="0" />
              </div>

              {/* Triangle Height */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="tri-height" className="tv-label font-bold">Height (Feet)</label>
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
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="tri-height" type="number" value={triHeight} onChange={(e) => setTriHeight(e.target.value)} className="tv-input" min="0" />
              </div>
            </div>
          )}

          {shape === 'circle' && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <label htmlFor="circle-radius" className="tv-label font-bold">Radius (Feet)</label>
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
                className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
              />
              <input id="circle-radius" type="number" value={radius} onChange={(e) => setRadius(e.target.value)} className="tv-input" min="0" />
            </div>
          )}

          {shape === 'trapezoid' && (
            <div className="space-y-4">
              {/* parallel base 1 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="trap-base1" className="tv-label font-bold">Parallel Base 1 (Feet)</label>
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
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="trap-base1" type="number" value={trapBase1} onChange={(e) => setTrapBase1(e.target.value)} className="tv-input" min="0" />
              </div>

              {/* parallel base 2 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="trap-base2" className="tv-label font-bold">Parallel Base 2 (Feet)</label>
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
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="trap-base2" type="number" value={trapBase2} onChange={(e) => setTrapBase2(e.target.value)} className="tv-input" min="0" />
              </div>

              {/* trapezoid height */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="trap-height" className="tv-label font-bold">Height / Distance (Feet)</label>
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
                  className="w-full h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                />
                <input id="trap-height" type="number" value={trapHeight} onChange={(e) => setTrapHeight(e.target.value)} className="tv-input" min="0" />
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
                    <label htmlFor="side-a">Side A</label>
                    <span className="text-indigo-600">{sideA} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sideA}
                    onChange={(e) => setSideA(e.target.value)}
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="side-a" type="number" value={sideA} onChange={(e) => setSideA(e.target.value)} className="tv-input text-xs bg-white" min="0" />
                </div>

                {/* Side B */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label htmlFor="side-b">Side B</label>
                    <span className="text-indigo-600">{sideB} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sideB}
                    onChange={(e) => setSideB(e.target.value)}
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="side-b" type="number" value={sideB} onChange={(e) => setSideB(e.target.value)} className="tv-input text-xs bg-white" min="0" />
                </div>

                {/* Side C */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label htmlFor="side-c">Side C</label>
                    <span className="text-indigo-600">{sideC} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sideC}
                    onChange={(e) => setSideC(e.target.value)}
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="side-c" type="number" value={sideC} onChange={(e) => setSideC(e.target.value)} className="tv-input text-xs bg-white" min="0" />
                </div>

                {/* Side D */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label htmlFor="side-d">Side D</label>
                    <span className="text-indigo-600">{sideD} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sideD}
                    onChange={(e) => setSideD(e.target.value)}
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="side-d" type="number" value={sideD} onChange={(e) => setSideD(e.target.value)} className="tv-input text-xs bg-white" min="0" />
                </div>

                {/* Diagonal E */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <label htmlFor="diag-e">Diagonal E (Splits Quad)</label>
                    <span className="text-indigo-600">{diagonalE} ft</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="7000"
                    step="5"
                    value={diagonalE}
                    onChange={(e) => setDiagonalE(e.target.value)}
                    className="w-full h-1.5 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                  />
                  <input id="diag-e" type="number" value={diagonalE} onChange={(e) => setDiagonalE(e.target.value)} className="tv-input text-xs bg-white" min="0" />
                </div>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                *Triangulation splits the quadrilateral plot into two triangles: Triangle 1 (A, B, E) and Triangle 2 (C, D, E) along the diagonal line (E).
              </p>
            </div>
          )}
        </div>

        {/* Calculation Result Banner */}
        <div className="lg:col-span-6 space-y-6">
          {calculation.error ? (
            <StatusBadge type="error">{calculation.error}</StatusBadge>
          ) : (
            <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 p-6 shadow-sm">
              <p className="text-[10px] font-black text-teal-600 uppercase tracking-widest">Calculated Area</p>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="text-5xl font-black text-teal-700">{calculation.converted}</span>
                <span className="text-sm font-bold text-teal-600">{calculation.label}</span>
              </div>
              <p className="mt-2 text-xs text-slate-500 font-medium">
                Absolute Area: {calculation.sqFt.toLocaleString(undefined, { maximumFractionDigits: 0 })} sq ft
              </p>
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
