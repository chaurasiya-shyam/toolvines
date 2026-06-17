'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

// Conversion factors relative to Square Feet (1 unit = X sq ft)
const UNIT_FACTORS: Record<string, number> = {
  'square-feet': 1,
  'square-meter': 10.763910416709722,
  'square-yard': 9,
  'square-kilometer': 10763910.41671,
  acre: 43560,
  hectare: 107639.104167,
  are: 1076.391042,
  cent: 435.6,
  guntha: 1089,
  ground: 2400,
  ankanam: 72,
  dhur: 182.25, // Standard dhur (UP/Bihar is state dependent, default is standard Bihar/UP pucca factor)
  decimal: 435.6,
  kanal: 5445,
  marla: 272.25,
  ropani: 5476,
  aana: 342.25,
  paisa: 85.56,
  dam: 21.39,
  donum: 10763.91, // dunam / donum
  dunam: 10763.91,
  feddan: 45208.33,
  gaj: 9,
  jerib: 21527.82,
};

const UNIT_LABELS: Record<string, string> = {
  'square-feet': 'Square Feet (sq ft)',
  'square-meter': 'Square Meter (sq m)',
  'square-yard': 'Square Yard (sq yd)',
  'square-kilometer': 'Square Kilometer (sq km)',
  acre: 'Acre (ac)',
  hectare: 'Hectare (ha)',
  are: 'Are (a)',
  cent: 'Cent',
  guntha: 'Guntha',
  ground: 'Ground',
  ankanam: 'Ankanam',
  dhur: 'Dhur',
  decimal: 'Decimal',
  kanal: 'Kanal',
  marla: 'Marla',
  ropani: 'Ropani',
  aana: 'Aana',
  paisa: 'Paisa',
  dam: 'Dam',
  donum: 'Donum',
  dunam: 'Dunam',
  feddan: 'Feddan',
  jerib: 'Jerib',
  bigha: 'Bigha',
  katha: 'Katha',
  biswa: 'Biswa',
  gaj: 'Gaj',
};

// Regional Indian state factors for Bigha and Katha (values in sq ft)
interface StateFactor {
  bigha: number;
  katha: number;
  biswa: number;
}

const STATE_FACTORS: Record<string, StateFactor> = {
  up: { bigha: 27225, katha: 1361.25, biswa: 1361.25 }, // UP Pucca Bigha
  up_kucha: { bigha: 9075, katha: 453.75, biswa: 453.75 }, // UP Kucha Bigha
  bihar: { bigha: 27211, katha: 1360.55, biswa: 1360.55 },
  rajasthan: { bigha: 27225, katha: 1361.25, biswa: 1361.25 },
  mp: { bigha: 27225, katha: 1361.25, biswa: 1361.25 },
  haryana: { bigha: 27225, katha: 1361.25, biswa: 1361.25 },
  punjab: { bigha: 9075, katha: 453.75, biswa: 453.75 }, // local canal bigha
  himachal: { bigha: 9075, katha: 453.75, biswa: 453.75 },
  uttarakhand: { bigha: 24000, katha: 1200, biswa: 1200 },
  'west-bengal': { bigha: 14400, katha: 720, biswa: 720 },
  assam: { bigha: 14400, katha: 720, biswa: 720 },
  jharkhand: { bigha: 27211, katha: 1360.55, biswa: 1360.55 },
};

const STATE_LABELS: Record<string, string> = {
  up: 'Uttar Pradesh (Pucca Bigha - 27,225 sq ft)',
  up_kucha: 'Uttar Pradesh (Kucha Bigha - 9,075 sq ft)',
  bihar: 'Bihar (27,211 sq ft)',
  rajasthan: 'Rajasthan (27,225 sq ft)',
  mp: 'Madhya Pradesh (27,225 sq ft)',
  haryana: 'Haryana (27,225 sq ft)',
  punjab: 'Punjab / Haryana Local (9,075 sq ft)',
  himachal: 'Himachal Pradesh (9,075 sq ft)',
  uttarakhand: 'Uttarakhand (24,000 sq ft)',
  'west-bengal': 'West Bengal (14,400 sq ft)',
  assam: 'Assam (14,400 sq ft)',
  jharkhand: 'Jharkhand (27,211 sq ft)',
};

export default function UniversalLandUnitConverter() {
  const [value, setValue] = useState('1');
  const [fromUnit, setFromUnit] = useState('acre');
  const [toUnit, setToUnit] = useState('square-feet');
  const [stateRegion, setStateRegion] = useState('up');
  const [accuracy, setAccuracy] = useState(4);

  // Hook query parameters if custom intents are parsed
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qFrom = query.get('from');
    const qTo = query.get('to');
    const qState = query.get('state');
    if (qFrom && (UNIT_FACTORS[qFrom] || qFrom === 'bigha' || qFrom === 'katha' || qFrom === 'biswa')) {
      setFromUnit(qFrom);
    }
    if (qTo && (UNIT_FACTORS[qTo] || qTo === 'bigha' || qTo === 'katha' || qTo === 'biswa')) {
      setToUnit(qTo);
    }
    if (qState && STATE_FACTORS[qState]) {
      setStateRegion(qState);
    }
  });

  // Calculate the converted output
  const result = useMemo(() => {
    const num = parseFloat(value);
    if (isNaN(num) || num < 0) return null;

    let fromSqFt = 0;
    if (fromUnit === 'bigha') {
      fromSqFt = STATE_FACTORS[stateRegion]?.bigha || 27225;
    } else if (fromUnit === 'katha') {
      fromSqFt = STATE_FACTORS[stateRegion]?.katha || 1361.25;
    } else if (fromUnit === 'biswa') {
      fromSqFt = STATE_FACTORS[stateRegion]?.biswa || 1361.25;
    } else {
      fromSqFt = UNIT_FACTORS[fromUnit] || 1;
    }

    let toSqFt = 0;
    if (toUnit === 'bigha') {
      toSqFt = STATE_FACTORS[stateRegion]?.bigha || 27225;
    } else if (toUnit === 'katha') {
      toSqFt = STATE_FACTORS[stateRegion]?.katha || 1361.25;
    } else if (toUnit === 'biswa') {
      toSqFt = STATE_FACTORS[stateRegion]?.biswa || 1361.25;
    } else {
      toSqFt = UNIT_FACTORS[toUnit] || 1;
    }

    const valueInSqFt = num * fromSqFt;
    const converted = valueInSqFt / toSqFt;
    return converted.toFixed(accuracy).replace(/\.?0+$/, '');
  }, [value, fromUnit, toUnit, stateRegion, accuracy]);

  const showStateSelector =
    fromUnit === 'bigha' ||
    fromUnit === 'katha' ||
    fromUnit === 'biswa' ||
    toUnit === 'bigha' ||
    toUnit === 'katha' ||
    toUnit === 'biswa';

  const copyText = result ? `${value} ${UNIT_LABELS[fromUnit] || fromUnit} = ${result} ${UNIT_LABELS[toUnit] || toUnit}` : '';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="tv-label" htmlFor="conv-val">Area Value</label>
            <input
              id="conv-val"
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="tv-input"
              placeholder="e.g. 5"
              min="0"
            />
          </div>
          <div>
            <label className="tv-label" htmlFor="from-unit">From Unit</label>
            <select
              id="from-unit"
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className="tv-input"
            >
              <optgroup label="Standard Metric/Imperial">
                <option value="square-feet">Square Feet</option>
                <option value="square-meter">Square Meter</option>
                <option value="square-yard">Square Yard</option>
                <option value="acre">Acre</option>
                <option value="hectare">Hectare</option>
                <option value="are">Are</option>
                <option value="cent">Cent</option>
                <option value="decimal">Decimal</option>
              </optgroup>
              <optgroup label="Regional South Asia">
                <option value="bigha">Bigha</option>
                <option value="katha">Katha</option>
                <option value="biswa">Biswa</option>
                <option value="dhur">Dhur</option>
                <option value="gaj">Gaj</option>
                <option value="ground">Ground</option>
                <option value="ankanam">Ankanam</option>
                <option value="kanal">Kanal</option>
                <option value="marla">Marla</option>
                <option value="ropani">Ropani</option>
                <option value="aana">Aana</option>
                <option value="paisa">Paisa</option>
                <option value="dam">Dam</option>
              </optgroup>
              <optgroup label="Middle East & Africa">
                <option value="dunam">Dunam</option>
                <option value="donum">Donum</option>
                <option value="feddan">Feddan</option>
                <option value="jerib">Jerib</option>
              </optgroup>
            </select>
          </div>
          <div>
            <label className="tv-label" htmlFor="to-unit">To Unit</label>
            <select
              id="to-unit"
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className="tv-input"
            >
              <optgroup label="Standard Metric/Imperial">
                <option value="square-feet">Square Feet</option>
                <option value="square-meter">Square Meter</option>
                <option value="square-yard">Square Yard</option>
                <option value="acre">Acre</option>
                <option value="hectare">Hectare</option>
                <option value="are">Are</option>
                <option value="cent">Cent</option>
                <option value="decimal">Decimal</option>
              </optgroup>
              <optgroup label="Regional South Asia">
                <option value="bigha">Bigha</option>
                <option value="katha">Katha</option>
                <option value="biswa">Biswa</option>
                <option value="dhur">Dhur</option>
                <option value="gaj">Gaj</option>
                <option value="ground">Ground</option>
                <option value="ankanam">Ankanam</option>
                <option value="kanal">Kanal</option>
                <option value="marla">Marla</option>
                <option value="ropani">Ropani</option>
                <option value="aana">Aana</option>
                <option value="paisa">Paisa</option>
                <option value="dam">Dam</option>
              </optgroup>
              <optgroup label="Middle East & Africa">
                <option value="dunam">Dunam</option>
                <option value="donum">Donum</option>
                <option value="feddan">Feddan</option>
                <option value="jerib">Jerib</option>
              </optgroup>
            </select>
          </div>
        </div>

        {showStateSelector && (
          <div className="mt-4 rounded-xl bg-indigo-50 border border-indigo-100 p-4 transition-all">
            <label className="tv-label text-indigo-950 font-bold" htmlFor="state-select">
              Select Indian State/Region (for local factors)
            </label>
            <select
              id="state-select"
              value={stateRegion}
              onChange={(e) => setStateRegion(e.target.value)}
              className="tv-input bg-white border-indigo-200 focus:border-indigo-500"
            >
              {Object.entries(STATE_LABELS).map(([code, label]) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>
            <p className="mt-1 text-[10px] text-indigo-600">
              *Local land sizes vary. Uttar Pradesh Pucca Bigha uses 27,225 sq ft, whereas Kucha Bigha is exactly 1/3 of Pucca Bigha (9,075 sq ft).
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500" htmlFor="decimal-accuracy">Decimal places:</label>
            <select
              id="decimal-accuracy"
              value={accuracy}
              onChange={(e) => setAccuracy(parseInt(e.target.value, 10))}
              className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600 focus:outline-indigo-600"
            >
              {[2, 4, 6, 8].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {result && (
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6">
          <p className="text-xs font-bold text-indigo-500 uppercase tracking-widest">Converted Value</p>
          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="text-5xl font-black text-indigo-700">{result}</span>
            <span className="text-lg font-bold text-indigo-600">{UNIT_LABELS[toUnit] || toUnit}</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Equivalent to {value} {UNIT_LABELS[fromUnit] || fromUnit}
          </p>
          <div className="mt-4"><CopyBtn value={copyText} /></div>
        </div>
      )}
    </div>
  );
}
