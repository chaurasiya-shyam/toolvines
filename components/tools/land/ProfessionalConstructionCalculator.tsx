'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

type ToolTab = 'excavation' | 'fence' | 'concrete';

export default function ProfessionalConstructionCalculator() {
  const [activeTab, setActiveTab] = useState<ToolTab>('excavation');

  // Excavation
  const [exLength, setExLength] = useState('50');
  const [exWidth, setExWidth] = useState('20');
  const [exDepth, setExDepth] = useState('6');
  const [truckCapacity, setTruckCapacity] = useState('10'); // 10 cubic yards per dumper truck

  // Fence / Wall
  const [wallLength, setWallLength] = useState('100');
  const [wallHeight, setWallHeight] = useState('6');
  const [wallThickness, setWallThickness] = useState('9'); // 9 inches (double brick)
  const [brickL, setBrickL] = useState('9'); // 9 inches
  const [brickW, setBrickW] = useState('4.5'); // 4.5 inches
  const [brickH, setBrickH] = useState('3'); // 3 inches

  // Concrete Volume
  const [slabLength, setSlabLength] = useState('30');
  const [slabWidth, setSlabWidth] = useState('15');
  const [slabThickness, setSlabThickness] = useState('6'); // 6 inches

  // URL State Sync
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qTool = query.get('tool');
    if (qTool === 'excavation-volume-calculator' || qTool === 'earthwork-calculator' || qTool === 'fill-material-calculator') {
      setActiveTab('excavation');
    } else if (qTool === 'fence-length-calculator' || qTool === 'boundary-wall-calculator') {
      setActiveTab('fence');
    } else if (qTool === 'concrete-volume-calculator') {
      setActiveTab('concrete');
    }
  });

  // 1. Excavation calculations
  const excavationResult = useMemo(() => {
    const l = parseFloat(exLength);
    const w = parseFloat(exWidth);
    const d = parseFloat(exDepth);
    const cap = parseFloat(truckCapacity);

    if (isNaN(l) || isNaN(w) || isNaN(d) || isNaN(cap) || l <= 0 || w <= 0 || d <= 0 || cap <= 0) {
      return { error: 'Please enter valid positive dimensions.' };
    }

    const volumeCuFt = l * w * d;
    const volumeCuYd = volumeCuFt / 27;
    const volumeCuM = volumeCuFt * 0.0283168;
    const truckLoads = volumeCuYd / cap;

    return {
      error: '',
      cuFt: volumeCuFt.toLocaleString('en-US', { maximumFractionDigits: 0 }),
      cuYd: volumeCuYd.toFixed(1),
      cuM: volumeCuM.toFixed(1),
      trucks: Math.ceil(truckLoads),
    };
  }, [exLength, exWidth, exDepth, truckCapacity]);

  // 2. Fence / Wall Bricks Calculation
  const fenceResult = useMemo(() => {
    const wl = parseFloat(wallLength);
    const wh = parseFloat(wallHeight);
    const wt = parseFloat(wallThickness); // in inches
    const bl = parseFloat(brickL); // in inches
    const bw = parseFloat(brickW);
    const bh = parseFloat(brickH);

    if (
      isNaN(wl) || isNaN(wh) || isNaN(wt) || isNaN(bl) || isNaN(bw) || isNaN(bh) ||
      wl <= 0 || wh <= 0 || wt <= 0 || bl <= 0 || bw <= 0 || bh <= 0
    ) {
      return { error: 'Please enter valid positive dimensions.' };
    }

    // Wall volume in cubic inches
    const wallVolInches = (wl * 12) * (wh * 12) * wt;
    // Brick volume in cubic inches (adding 10% allowance for mortar spacing, 9"x4.5"x3" becomes approx 9.5"x5"x3.5")
    const brickVolWithMortar = (bl + 0.5) * (bw + 0.5) * (bh + 0.5);
    
    const totalBricks = Math.ceil((wallVolInches / brickVolWithMortar) * 1.05); // 5% breakage wastage
    
    // Cement calculation: approx 1.2 bags of cement per 1000 bricks for standard mortar
    const cementBags = Math.ceil((totalBricks / 1000) * 1.2);
    // Sand: approx 15 cubic feet of sand per 1000 bricks
    const sandCuFt = Math.ceil((totalBricks / 1000) * 15);

    return {
      error: '',
      bricks: totalBricks.toLocaleString('en-US'),
      cement: cementBags,
      sand: sandCuFt,
    };
  }, [wallLength, wallHeight, wallThickness, brickL, brickW, brickH]);

  // 3. Concrete Volume Calculation
  const concreteResult = useMemo(() => {
    const l = parseFloat(slabLength);
    const w = parseFloat(slabWidth);
    const t = parseFloat(slabThickness); // in inches

    if (isNaN(l) || isNaN(w) || isNaN(t) || l <= 0 || w <= 0 || t <= 0) {
      return { error: 'Please enter valid positive dimensions.' };
    }

    const tFeet = t / 12;
    const volCuFt = l * w * tFeet;
    const volCuYd = volCuFt / 27;
    const volCuM = volCuFt * 0.0283168;

    // Concrete Mix ratio 1:2:4 (Cement : Sand : Gravel)
    // Dry volume is roughly 1.54 times wet volume
    const dryVol = volCuFt * 1.54;
    const totalParts = 1 + 2 + 4; // 7 parts
    
    // 1 part Cement = 1/7 of dry volume. 1 bag of cement = 1.25 cubic feet
    const cementBags = Math.ceil((dryVol / totalParts) / 1.25);
    const sandCuFt = ((dryVol * 2) / totalParts).toFixed(1);
    const gravelCuFt = ((dryVol * 4) / totalParts).toFixed(1);

    return {
      error: '',
      cuFt: volCuFt.toFixed(1),
      cuYd: volCuYd.toFixed(1),
      cuM: volCuM.toFixed(1),
      cement: cementBags,
      sand: sandCuFt,
      gravel: gravelCuFt,
    };
  }, [slabLength, slabWidth, slabThickness]);

  const copyText = useMemo(() => {
    if (activeTab === 'excavation') {
      if (excavationResult.error) return '';
      return `Excavation Estimation:\n- Trench Size: ${exLength} x ${exWidth} x ${exDepth} ft\n- Soil Volume: ${excavationResult.cuYd} cu yd (${excavationResult.cuM} cu m)\n- Truckloads: ${excavationResult.trucks} dump trucks (@${truckCapacity} cu yd)`;
    } else if (activeTab === 'fence') {
      if (fenceResult.error) return '';
      return `Boundary Wall Material Estimate:\n- Wall Size: ${wallLength} ft long, ${wallHeight} ft high, ${wallThickness} inch thick\n- Bricks: ${fenceResult.bricks} units\n- Cement: ${fenceResult.cement} bags\n- Sand: ${fenceResult.sand} cu ft`;
    } else {
      if (concreteResult.error) return '';
      return `Concrete Slab Pour Estimate:\n- Slab Size: ${slabLength} x ${slabWidth} ft, ${slabThickness} inches thick\n- Volume: ${concreteResult.cuYd} cu yd\n- Mix Materials (1:2:4): ${concreteResult.cement} bags cement, ${concreteResult.sand} cu ft sand, ${concreteResult.gravel} cu ft gravel`;
    }
  }, [activeTab, excavationResult, fenceResult, concreteResult, exLength, exWidth, exDepth, wallLength, wallHeight, wallThickness, slabLength, slabWidth, slabThickness, truckCapacity]);

  return (
    <div className="space-y-4">
      {/* Tab select */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {(['excavation', 'fence', 'concrete'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 text-xs font-semibold text-center transition-all ${
              activeTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {tab === 'excavation' && '🚜 Earthwork Excavation'}
            {tab === 'fence' && '🧱 Boundary Wall Material'}
            {tab === 'concrete' && '🎛️ Concrete Slab Mix'}
          </button>
        ))}
      </div>

      {activeTab === 'excavation' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="tv-label" htmlFor="ex-len">Length (Feet)</label>
              <input id="ex-len" type="number" value={exLength} onChange={(e) => setExLength(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="ex-wid">Width (Feet)</label>
              <input id="ex-wid" type="number" value={exWidth} onChange={(e) => setExWidth(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="ex-dep">Depth / Height (Feet)</label>
              <input id="ex-dep" type="number" value={exDepth} onChange={(e) => setExDepth(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="truck-cap">Truck Capacity (Cu Yd)</label>
              <input id="truck-cap" type="number" value={truckCapacity} onChange={(e) => setTruckCapacity(e.target.value)} className="tv-input border-indigo-150" min="0" />
            </div>
          </div>

          {excavationResult.error ? (
            <StatusBadge type="error">{excavationResult.error}</StatusBadge>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                <p className="text-xl font-bold text-slate-700">{excavationResult.cuYd} cu yd</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Volume (Cubic Yards)</p>
                <p className="text-[9px] text-slate-400 mt-0.5">{excavationResult.cuM} cu m</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                <p className="text-xl font-bold text-slate-700">{excavationResult.cuFt} cu ft</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Volume (Cubic Feet)</p>
              </div>
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-center">
                <p className="text-2xl font-black text-indigo-700">{excavationResult.trucks} loads</p>
                <p className="text-[10px] font-bold text-indigo-400 mt-1">Dump Truckloads Required</p>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'fence' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="tv-label" htmlFor="wall-len">Wall Length (Feet)</label>
              <input id="wall-len" type="number" value={wallLength} onChange={(e) => setWallLength(e.target.value)} className="tv-input text-xs" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="wall-hei">Wall Height (Feet)</label>
              <input id="wall-hei" type="number" value={wallHeight} onChange={(e) => setWallHeight(e.target.value)} className="tv-input text-xs" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="wall-thick">Wall Thickness (Inches)</label>
              <select id="wall-thick" value={wallThickness} onChange={(e) => setWallThickness(e.target.value)} className="tv-input text-xs">
                <option value="4.5">4.5 Inches (Single Brick)</option>
                <option value="9">9 Inches (Double Brick Wall)</option>
                <option value="13.5">13.5 Inches (Triple Brick Wall)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 bg-slate-50 rounded-xl p-3 border border-slate-100">
            <div>
              <label className="tv-label text-[10px]" htmlFor="br-l">Brick Length (in)</label>
              <input id="br-l" type="number" value={brickL} onChange={(e) => setBrickL(e.target.value)} className="tv-input text-xs bg-white" min="0" />
            </div>
            <div>
              <label className="tv-label text-[10px]" htmlFor="br-w">Brick Width (in)</label>
              <input id="br-w" type="number" value={brickW} onChange={(e) => setBrickW(e.target.value)} className="tv-input text-xs bg-white" min="0" />
            </div>
            <div>
              <label className="tv-label text-[10px]" htmlFor="br-h">Brick Height (in)</label>
              <input id="br-h" type="number" value={brickH} onChange={(e) => setBrickH(e.target.value)} className="tv-input text-xs bg-white" min="0" />
            </div>
          </div>

          {fenceResult.error ? (
            <StatusBadge type="error">{fenceResult.error}</StatusBadge>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-center">
                <p className="text-2xl font-black text-indigo-700">{fenceResult.bricks}</p>
                <p className="text-[10px] font-bold text-indigo-400 mt-1 uppercase">Bricks Needed</p>
                <p className="text-[9px] text-indigo-400 mt-0.5">(Includes 5% wastage)</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                <p className="text-2xl font-bold text-slate-700">{fenceResult.cement} Bags</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Cement Bags (OPC)</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                <p className="text-2xl font-bold text-slate-700">{fenceResult.sand} cu ft</p>
                <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Plastering Sand Volume</p>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'concrete' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="tv-label" htmlFor="slab-len">Slab Length (Feet)</label>
              <input id="slab-len" type="number" value={slabLength} onChange={(e) => setSlabLength(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="slab-wid">Slab Width (Feet)</label>
              <input id="slab-wid" type="number" value={slabWidth} onChange={(e) => setSlabWidth(e.target.value)} className="tv-input" min="0" />
            </div>
            <div>
              <label className="tv-label" htmlFor="slab-thick">Slab Thickness (Inches)</label>
              <input id="slab-thick" type="number" value={slabThickness} onChange={(e) => setSlabThickness(e.target.value)} className="tv-input border-indigo-200" min="0" />
            </div>
          </div>

          {concreteResult.error ? (
            <StatusBadge type="error">{concreteResult.error}</StatusBadge>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                  <p className="text-xl font-bold text-slate-700">{concreteResult.cuYd} cu yd</p>
                  <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Wet Concrete Volume</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">{concreteResult.cuM} cu m / {concreteResult.cuFt} cu ft</p>
                </div>
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-center">
                  <p className="text-xl font-bold text-indigo-700">{concreteResult.cement} Bags</p>
                  <p className="text-[10px] font-bold text-indigo-400 mt-1 uppercase">Cement Bags (Mortar 1:2:4)</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center">
                  <p className="text-xl font-bold text-slate-700">{concreteResult.sand} cu ft</p>
                  <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Sand (Fine Aggregate)</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">Gravel/Stone: {concreteResult.gravel} cu ft</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {copyText && (
        <div className="flex justify-end">
          <CopyBtn value={copyText} />
        </div>
      )}
    </div>
  );
}
