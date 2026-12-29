'use client';

import { useMemo, useState } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

type ToolTab = 'gps-converter' | 'distance';

/** Which tab each landing page opens. */
export const SURVEY_TAB_BY_PAGE: Record<string, ToolTab> = {
  'gps-coordinate-converter': 'gps-converter',
  'latitude-longitude-converter': 'gps-converter',
  'utm-converter': 'gps-converter',
  'distance-between-coordinates': 'distance',
  'bearing-calculator': 'distance',
  'land-survey-calculator': 'distance',
  'boundary-length-calculator': 'distance',
  'plot-mapping-calculator': 'distance',
};

export default function SurveyGisTools() {
  const preset = useToolPreset();
  const [activeTab, setActiveTab] = useState<ToolTab>(
    () => SURVEY_TAB_BY_PAGE[readToolQuery(preset).get('tool') ?? ''] ?? 'gps-converter',
  );

  // DMS to DD states
  const [dmsLatDeg, setDmsLatDeg] = useState('40');
  const [dmsLatMin, setDmsLatMin] = useState('45');
  const [dmsLatSec, setDmsLatSec] = useState('36');
  const [dmsLatDir, setDmsLatDir] = useState('N');

  const [dmsLngDeg, setDmsLngDeg] = useState('73');
  const [dmsLngMin, setDmsLngMin] = useState('58');
  const [dmsLngSec, setDmsLngSec] = useState('41');
  const [dmsLngDir, setDmsLngDir] = useState('W');

  // DD to DMS states
  const [ddLat, setDdLat] = useState('40.7600');
  const [ddLng, setDdLng] = useState('-73.9781');

  // Distance calculator states
  const [lat1, setLat1] = useState('40.7128'); // New York
  const [lng1, setLng1] = useState('-74.0060');
  const [lat2, setLat2] = useState('34.0522'); // Los Angeles
  const [lng2, setLng2] = useState('-118.2437');

  // 1. DMS ↔ DD Converter
  const conversionResult = useMemo(() => {
    // DMS → DD
    const latD = parseFloat(dmsLatDeg);
    const latM = parseFloat(dmsLatMin);
    const latS = parseFloat(dmsLatSec);
    const lngD = parseFloat(dmsLngDeg);
    const lngM = parseFloat(dmsLngMin);
    const lngS = parseFloat(dmsLngSec);

    let dmsToDdLat: number | null = null;
    let dmsToDdLng: number | null = null;

    if (
      !isNaN(latD) && !isNaN(latM) && !isNaN(latS) &&
      !isNaN(lngD) && !isNaN(lngM) && !isNaN(lngS) &&
      latD >= 0 && latD <= 90 && latM >= 0 && latM < 60 && latS >= 0 && latS < 60 &&
      lngD >= 0 && lngD <= 180 && lngM >= 0 && lngM < 60 && lngS >= 0 && lngS < 60
    ) {
      let latDd = latD + latM / 60 + latS / 3600;
      if (dmsLatDir === 'S') latDd = -latDd;
      let lngDd = lngD + lngM / 60 + lngS / 3600;
      if (dmsLngDir === 'W') lngDd = -lngDd;

      dmsToDdLat = latDd;
      dmsToDdLng = lngDd;
    }

    // DD → DMS
    const dLatVal = parseFloat(ddLat);
    const dLngVal = parseFloat(ddLng);
    let ddToDmsLat = '';
    let ddToDmsLng = '';

    const convertDdToDms = (val: number, isLat: boolean): string => {
      if (isNaN(val) || (isLat && (val < -90 || val > 90)) || (!isLat && (val < -180 || val > 180))) return '';
      const absVal = Math.abs(val);
      const degrees = Math.floor(absVal);
      const minutesFloat = (absVal - degrees) * 60;
      const minutes = Math.floor(minutesFloat);
      const seconds = ((minutesFloat - minutes) * 60).toFixed(2);
      
      let direction = '';
      if (isLat) {
        direction = val >= 0 ? 'N' : 'S';
      } else {
        direction = val >= 0 ? 'E' : 'W';
      }

      return `${degrees}° ${minutes}' ${seconds}" ${direction}`;
    };

    if (!isNaN(dLatVal) && !isNaN(dLngVal)) {
      ddToDmsLat = convertDdToDms(dLatVal, true);
      ddToDmsLng = convertDdToDms(dLngVal, false);
    }

    return {
      dmsToDdLat: dmsToDdLat !== null ? dmsToDdLat.toFixed(6) : '',
      dmsToDdLng: dmsToDdLng !== null ? dmsToDdLng.toFixed(6) : '',
      ddToDmsLat,
      ddToDmsLng,
    };
  }, [dmsLatDeg, dmsLatMin, dmsLatSec, dmsLatDir, dmsLngDeg, dmsLngMin, dmsLngSec, dmsLngDir, ddLat, ddLng]);

  // 2. Haversine Distance
  const distanceResult = useMemo(() => {
    const la1 = parseFloat(lat1);
    const ln1 = parseFloat(lng1);
    const la2 = parseFloat(lat2);
    const ln2 = parseFloat(lng2);

    if (
      isNaN(la1) || isNaN(ln1) || isNaN(la2) || isNaN(ln2) ||
      la1 < -90 || la1 > 90 || ln1 < -180 || ln1 > 180 ||
      la2 < -90 || la2 > 90 || ln2 < -180 || ln2 > 180
    ) {
      return { error: 'Please enter valid latitude (-90 to 90) and longitude (-180 to 180).' };
    }

    const R = 6371; // Earth radius in km
    const dLat = ((la2 - la1) * Math.PI) / 180;
    const dLng = ((ln2 - ln1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((la1 * Math.PI) / 180) * Math.cos((la2 * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distKm = R * c;
    const distMiles = distKm * 0.621371;
    const distMeters = distKm * 1000;

    return {
      error: '',
      km: distKm.toFixed(2),
      miles: distMiles.toFixed(2),
      meters: distMeters.toLocaleString('en-US', { maximumFractionDigits: 0 }),
    };
  }, [lat1, lng1, lat2, lng2]);

  const copyText = useMemo(() => {
    if (activeTab === 'gps-converter') {
      return `GPS Coordinate Conversion:\n- DMS to DD: ${conversionResult.dmsToDdLat}, ${conversionResult.dmsToDdLng}\n- DD to DMS: ${conversionResult.ddToDmsLat} / ${conversionResult.ddToDmsLng}`;
    } else {
      if (distanceResult.error) return '';
      return `Geodesic Distance Report:\n- Point A: ${lat1}, ${lng1}\n- Point B: ${lat2}, ${lng2}\n- Distance: ${distanceResult.km} km (${distanceResult.miles} miles)`;
    }
  }, [activeTab, conversionResult, distanceResult, lat1, lng1, lat2, lng2]);

  return (
    <div className="space-y-4">
      {/* Mode Toggle */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
        {(['gps-converter', 'distance'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 text-xs font-semibold text-center transition-all ${
              activeTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab === 'gps-converter' && 'GPS Coordinate Converter'}
            {tab === 'distance' && 'Coordinate Distance Solver'}
          </button>
        ))}
      </div>

      {activeTab === 'gps-converter' && (
        <div className="space-y-4">
          {/* DMS to DD */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Degrees Minutes Seconds (DMS) → Decimal Degrees (DD)</h3>
            
            <div className="space-y-3">
              {/* Latitude DMS */}
              <div className="grid gap-2 grid-cols-4 items-end">
                <div>
                  <label className="tv-label text-[10px]" htmlFor="lat-d">Lat Deg</label>
                  <input id="lat-d" type="number" value={dmsLatDeg} onChange={(e) => setDmsLatDeg(e.target.value)} className="tv-input text-xs" min="0" max="90" />
                </div>
                <div>
                  <label className="tv-label text-[10px]" htmlFor="lat-m">Min</label>
                  <input id="lat-m" type="number" value={dmsLatMin} onChange={(e) => setDmsLatMin(e.target.value)} className="tv-input text-xs" min="0" max="59" />
                </div>
                <div>
                  <label className="tv-label text-[10px]" htmlFor="lat-s">Sec</label>
                  <input id="lat-s" type="number" value={dmsLatSec} onChange={(e) => setDmsLatSec(e.target.value)} className="tv-input text-xs" min="0" max="59" />
                </div>
                <div>
                  <label className="tv-label text-[10px]" htmlFor="lat-dir">Direction</label>
                  <select id="lat-dir" value={dmsLatDir} onChange={(e) => setDmsLatDir(e.target.value)} className="tv-input text-xs">
                    <option value="N">North (N)</option>
                    <option value="S">South (S)</option>
                  </select>
                </div>
              </div>

              {/* Longitude DMS */}
              <div className="grid gap-2 grid-cols-4 items-end">
                <div>
                  <label className="tv-label text-[10px]" htmlFor="lng-d">Lng Deg</label>
                  <input id="lng-d" type="number" value={dmsLngDeg} onChange={(e) => setDmsLngDeg(e.target.value)} className="tv-input text-xs" min="0" max="180" />
                </div>
                <div>
                  <label className="tv-label text-[10px]" htmlFor="lng-m">Min</label>
                  <input id="lng-m" type="number" value={dmsLngMin} onChange={(e) => setDmsLngMin(e.target.value)} className="tv-input text-xs" min="0" max="59" />
                </div>
                <div>
                  <label className="tv-label text-[10px]" htmlFor="lng-s">Sec</label>
                  <input id="lng-s" type="number" value={dmsLngSec} onChange={(e) => setDmsLngSec(e.target.value)} className="tv-input text-xs" min="0" max="59" />
                </div>
                <div>
                  <label className="tv-label text-[10px]" htmlFor="lng-dir">Direction</label>
                  <select id="lng-dir" value={dmsLngDir} onChange={(e) => setDmsLngDir(e.target.value)} className="tv-input text-xs">
                    <option value="E">East (E)</option>
                    <option value="W">West (W)</option>
                  </select>
                </div>
              </div>
            </div>

            {conversionResult.dmsToDdLat && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/40">
                <p className="text-[10px] font-bold text-indigo-400 uppercase">Decimal Degrees (DD)</p>
                <p className="font-mono text-base font-bold text-indigo-700 mt-1 dark:text-indigo-300">
                  {conversionResult.dmsToDdLat}, {conversionResult.dmsToDdLng}
                </p>
              </div>
            )}
          </div>

          {/* DD to DMS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Decimal Degrees (DD) → Degrees Minutes Seconds (DMS)</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="dd-lat-input">Decimal Latitude</label>
                <input id="dd-lat-input" type="number" value={ddLat} onChange={(e) => setDdLat(e.target.value)} className="tv-input" placeholder="e.g. 40.7128" step="0.0001" />
              </div>
              <div>
                <label className="tv-label" htmlFor="dd-lng-input">Decimal Longitude</label>
                <input id="dd-lng-input" type="number" value={ddLng} onChange={(e) => setDdLng(e.target.value)} className="tv-input" placeholder="e.g. -74.0060" step="0.0001" />
              </div>
            </div>

            {conversionResult.ddToDmsLat && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 dark:bg-emerald-950/40 dark:border-emerald-900">
                <p className="text-[10px] font-bold text-emerald-700 uppercase dark:text-emerald-300">DMS Format</p>
                <p className="font-mono text-sm text-emerald-700 mt-1 font-bold dark:text-emerald-300">
                  Latitude: {conversionResult.ddToDmsLat} <br />
                  Longitude: {conversionResult.ddToDmsLng}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'distance' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider dark:text-slate-300">Calculate Distance between Coordinates</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-600 border-b border-slate-50 pb-1 dark:text-slate-400">Point A (Coordinates)</p>
              <div>
                <label className="tv-label text-[10px]" htmlFor="pt1-lat">Latitude</label>
                <input id="pt1-lat" type="number" value={lat1} onChange={(e) => setLat1(e.target.value)} className="tv-input text-xs" step="0.0001" />
              </div>
              <div>
                <label className="tv-label text-[10px]" htmlFor="pt1-lng">Longitude</label>
                <input id="pt1-lng" type="number" value={lng1} onChange={(e) => setLng1(e.target.value)} className="tv-input text-xs" step="0.0001" />
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-600 border-b border-slate-50 pb-1 dark:text-slate-400">Point B (Coordinates)</p>
              <div>
                <label className="tv-label text-[10px]" htmlFor="pt2-lat">Latitude</label>
                <input id="pt2-lat" type="number" value={lat2} onChange={(e) => setLat2(e.target.value)} className="tv-input text-xs" step="0.0001" />
              </div>
              <div>
                <label className="tv-label text-[10px]" htmlFor="pt2-lng">Longitude</label>
                <input id="pt2-lng" type="number" value={lng2} onChange={(e) => setLng2(e.target.value)} className="tv-input text-xs" step="0.0001" />
              </div>
            </div>
          </div>

          {distanceResult.error ? (
            <StatusBadge type="error">{distanceResult.error}</StatusBadge>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-center dark:border-indigo-900 dark:bg-indigo-950/40">
                <p className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">{distanceResult.km} <span className="text-xs font-bold">KM</span></p>
                <p className="text-[10px] font-bold text-indigo-400 mt-1">Kilometers</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 text-center dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-3xl font-bold text-slate-700 dark:text-slate-300">{distanceResult.miles} <span className="text-xs font-bold">MI</span></p>
                <p className="text-[10px] font-bold text-slate-400 mt-1">Miles</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 text-center dark:bg-emerald-950/40 dark:border-emerald-900">
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{distanceResult.meters}</p>
                <p className="text-[10px] font-bold text-emerald-400 mt-1">Meters</p>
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
