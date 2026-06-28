'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import Link from 'next/link';
import { ArrowLeftRight } from 'lucide-react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';

type ConversionTab =
  | 'length' | 'weight' | 'volume' | 'speed' | 'pressure'
  | 'energy' | 'power' | 'torque' | 'density' | 'fuel-economy'
  | 'data-storage' | 'frequency' | 'angle' | 'area' | 'currency';

const TAB_ROUTES: Record<ConversionTab, string> = {
  length: '/tools/length-converter',
  weight: '/tools/weight-converter',
  volume: '/tools/volume-converter',
  speed: '/tools/speed-converter',
  pressure: '/tools/pressure-converter',
  energy: '/tools/energy-converter',
  power: '/tools/power-converter',
  torque: '/tools/torque-converter',
  density: '/tools/density-converter',
  'fuel-economy': '/tools/fuel-economy-converter',
  'data-storage': '/tools/data-storage-converter',
  frequency: '/tools/frequency-converter',
  angle: '/tools/angle-converter',
  area: '/tools/area-converter',
  currency: '/tools/currency-converter',
};

interface Unit {
  label: string;
  factor: number; // Factor to multiply by to convert to base unit
}

const UNIT_GROUPS: Record<Exclude<ConversionTab, 'fuel-economy' | 'currency'>, Record<string, Unit>> = {
  length: {
    mm: { label: 'Millimeters (mm)', factor: 0.001 },
    cm: { label: 'Centimeters (cm)', factor: 0.01 },
    m: { label: 'Meters (m)', factor: 1 },
    km: { label: 'Kilometers (km)', factor: 1000 },
    in: { label: 'Inches (in)', factor: 0.0254 },
    ft: { label: 'Feet (ft)', factor: 0.3048 },
    yd: { label: 'Yards (yd)', factor: 0.9144 },
    mi: { label: 'Miles (mi)', factor: 1609.344 },
  },
  weight: {
    mg: { label: 'Milligrams (mg)', factor: 0.000001 },
    g: { label: 'Grams (g)', factor: 0.001 },
    kg: { label: 'Kilograms (kg)', factor: 1 },
    oz: { label: 'Ounces (oz)', factor: 0.0283495231 },
    lb: { label: 'Pounds (lb)', factor: 0.45359237 },
    st: { label: 'Stone (st)', factor: 6.35029318 },
    ton: { label: 'Metric Tons (t)', factor: 1000 },
  },
  volume: {
    ml: { label: 'Milliliters (ml)', factor: 0.001 },
    l: { label: 'Liters (l)', factor: 1 },
    cup: { label: 'Cups (cup)', factor: 0.2365882365 },
    pt: { label: 'Pints (pt)', factor: 0.473176473 },
    qt: { label: 'Quarts (qt)', factor: 0.946352946 },
    gal: { label: 'Gallons (gal)', factor: 3.785411784 },
    tbsp: { label: 'Tablespoons (tbsp)', factor: 0.0147867648 },
    tsp: { label: 'Teaspoons (tsp)', factor: 0.00492892159 },
    m3: { label: 'Cubic Meters (m³)', factor: 1000 },
  },
  speed: {
    ms: { label: 'Meters / Second (m/s)', factor: 1 },
    kmh: { label: 'Kilometers / Hour (km/h)', factor: 0.277777778 },
    mph: { label: 'Miles / Hour (mph)', factor: 0.44704 },
    knot: { label: 'Knots (kt)', factor: 0.514444444 },
    mach: { label: 'Mach', factor: 340.29 },
  },
  pressure: {
    pa: { label: 'Pascals (Pa)', factor: 1 },
    kpa: { label: 'Kilopascals (kPa)', factor: 1000 },
    bar: { label: 'Bar', factor: 100000 },
    mbar: { label: 'Millibar (mbar)', factor: 100 },
    psi: { label: 'PSI (lb/in²)', factor: 6894.75729 },
    atm: { label: 'Atmospheres (atm)', factor: 101325 },
  },
  energy: {
    j: { label: 'Joules (J)', factor: 1 },
    kj: { label: 'Kilojoules (kJ)', factor: 1000 },
    cal: { label: 'Calories (cal)', factor: 4.184 },
    kcal: { label: 'Kilocalories (kcal)', factor: 4184 },
    wh: { label: 'Watt-hours (Wh)', factor: 3600 },
    kwh: { label: 'Kilowatt-hours (kWh)', factor: 3600000 },
    btu: { label: 'British Thermal Units (BTU)', factor: 1055.05585 },
  },
  power: {
    w: { label: 'Watts (W)', factor: 1 },
    kw: { label: 'Kilowatts (kW)', factor: 1000 },
    mw: { label: 'Megawatts (MW)', factor: 1000000 },
    hp: { label: 'Horsepower (HP)', factor: 745.699872 },
    btuh: { label: 'BTU / Hour (BTU/h)', factor: 0.293071 },
  },
  torque: {
    nm: { label: 'Newton-meters (N·m)', factor: 1 },
    ncm: { label: 'Newton-centimeters (N·cm)', factor: 0.01 },
    ftlb: { label: 'Foot-pounds (ft·lb)', factor: 1.35581795 },
    inlb: { label: 'Inch-pounds (in·lb)', factor: 0.112984829 },
  },
  density: {
    gcm3: { label: 'Grams / Cubic Centimeter (g/cm³)', factor: 1000 },
    kgm3: { label: 'Kilograms / Cubic Meter (kg/m³)', factor: 1 },
    lbft3: { label: 'Pounds / Cubic Foot (lb/ft³)', factor: 16.018463 },
  },
  'data-storage': {
    b: { label: 'Bytes (B)', factor: 1 },
    kb: { label: 'Kilobytes (KB)', factor: 1000 },
    mb: { label: 'Megabytes (MB)', factor: 1000000 },
    gb: { label: 'Gigabytes (GB)', factor: 1000000000 },
    tb: { label: 'Terabytes (TB)', factor: 1000000000000 },
    pb: { label: 'Petabytes (PB)', factor: 1000000000000000 },
  },
  frequency: {
    hz: { label: 'Hertz (Hz)', factor: 1 },
    khz: { label: 'Kilohertz (kHz)', factor: 1000 },
    mhz: { label: 'Megahertz (MHz)', factor: 1000000 },
    ghz: { label: 'Gigahertz (GHz)', factor: 1000000000 },
  },
  angle: {
    deg: { label: 'Degrees (°)', factor: 1 },
    rad: { label: 'Radians (rad)', factor: 57.2957795 },
    grad: { label: 'Gradians (grad)', factor: 0.9 },
    arcmin: { label: 'Minutes of Arc (min)', factor: 0.0166666667 },
  },
  area: {
    m2: { label: 'Square Meters (m²)', factor: 1 },
    km2: { label: 'Square Kilometers (km²)', factor: 1000000 },
    ft2: { label: 'Square Feet (ft²)', factor: 0.09290304 },
    yd2: { label: 'Square Yards (yd²)', factor: 0.83612736 },
    mi2: { label: 'Square Miles (mi²)', factor: 2589988.11 },
    acre: { label: 'Acres (ac)', factor: 4046.85642 },
    hectare: { label: 'Hectares (ha)', factor: 10000 },
  },
};

const CURRENCY_RATES: Record<string, string> = {
  USD: 'US Dollar ($)',
  EUR: 'Euro (€)',
  GBP: 'British Pound (£)',
  INR: 'Indian Rupee (₹)',
  JPY: 'Japanese Yen (¥)',
  CAD: 'Canadian Dollar (C$)',
  AUD: 'Australian Dollar (A$)',
  CNY: 'Chinese Yuan (¥)',
};

const CURRENCY_CONVERSION: Record<string, number> = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.78,
  INR: 83.5,
  JPY: 157.2,
  CAD: 1.37,
  AUD: 1.50,
  CNY: 7.25,
};

const getCountry = () => {
  if (typeof window === 'undefined') return 'US';
  try {
    const locale = navigator.language;
    const country = locale.split('-')[1]?.toUpperCase();
    if (country) return country;
    
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kolkata')) return 'IN';
    if (tz.includes('London')) return 'GB';
    if (tz.includes('Europe')) return 'DE';
  } catch {}
  return 'US';
};

const getCountrySpecificDefaults = (tab: ConversionTab, country: string): { from: string; to: string } => {
  const isImperialCountry = ['US', 'GB', 'CA', 'MM', 'LR'].includes(country);
  
  switch (tab) {
    case 'length':
      return isImperialCountry ? { from: 'in', to: 'cm' } : { from: 'm', to: 'km' };
    case 'weight':
      return isImperialCountry ? { from: 'lb', to: 'kg' } : { from: 'g', to: 'kg' };
    case 'volume':
      return isImperialCountry ? { from: 'gal', to: 'l' } : { from: 'ml', to: 'l' };
    case 'area':
      return isImperialCountry ? { from: 'acre', to: 'm2' } : { from: 'm2', to: 'hectare' };
    case 'speed':
      return isImperialCountry ? { from: 'mph', to: 'kmh' } : { from: 'kmh', to: 'ms' };
    case 'currency':
      return country === 'IN' ? { from: 'INR', to: 'USD' } : { from: 'USD', to: 'EUR' };
    case 'fuel-economy':
      return isImperialCountry ? { from: 'mpg', to: 'l100k' } : { from: 'kml', to: 'l100k' };
    default: {
      const keys = Object.keys(UNIT_GROUPS[tab as keyof typeof UNIT_GROUPS] || {});
      return { from: keys[0] || '', to: keys[1] || keys[0] || '' };
    }
  }
};

export default function ConversionEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<ConversionTab>(() => {
    if (!tool?.id) return 'length';
    const cleanId = tool.id.replace('-converter', '');
    return cleanId as ConversionTab;
  });

  const [value, setValue] = useState<number>(1);
  
  const [fromUnit, setFromUnit] = useState<string>(() => {
    const country = getCountry();
    return getCountrySpecificDefaults(activeTab, country).from;
  });
  
  const [toUnit, setToUnit] = useState<string>(() => {
    const country = getCountry();
    return getCountrySpecificDefaults(activeTab, country).to;
  });

  // Sync state with tool.id on soft navigation
  useEffect(() => {
    if (!tool?.id) return;
    const cleanId = tool.id.replace('-converter', '');
    setActiveTab(cleanId as ConversionTab);
    const country = getCountry();
    const defaults = getCountrySpecificDefaults(cleanId as ConversionTab, country);
    setFromUnit(defaults.from);
    setToUnit(defaults.to);
  }, [tool?.id]);

  const handleTabChange = (tab: ConversionTab) => {
    setActiveTab(tab);
    const country = getCountry();
    const defaults = getCountrySpecificDefaults(tab, country);
    setFromUnit(defaults.from);
    setToUnit(defaults.to);
  };

  // Fuel Economy conversions
  const calculateFuelEconomy = (val: number, from: string, to: string): number => {
    if (from === to) return val;
    // Base unit is km/L (kml)
    let kml = val;
    if (from === 'mpg') {
      kml = val * 0.425143707;
    } else if (from === 'mpgp') { // UK MPG
      kml = val * 0.354006;
    } else if (from === 'l100k') {
      kml = val > 0 ? 100 / val : 0;
    }

    if (to === 'kml') return parseFloat(kml.toFixed(4));
    if (to === 'mpg') return parseFloat((kml / 0.425143707).toFixed(4));
    if (to === 'mpgp') return parseFloat((kml / 0.354006).toFixed(4));
    if (to === 'l100k') return kml > 0 ? parseFloat((100 / kml).toFixed(4)) : 0;
    return 0;
  };

  const conversionResult = useMemo(() => {
    if (isNaN(value)) return 0;
    if (activeTab === 'currency') {
      const fromRate = CURRENCY_CONVERSION[fromUnit] || 1;
      const toRate = CURRENCY_CONVERSION[toUnit] || 1;
      const baseUSD = value / fromRate;
      return parseFloat((baseUSD * toRate).toFixed(4));
    }
    if (activeTab === 'fuel-economy') {
      return calculateFuelEconomy(value, fromUnit, toUnit);
    }

    const group = UNIT_GROUPS[activeTab];
    const from = group[fromUnit];
    const to = group[toUnit];
    if (!from || !to) return 0;

    const baseVal = value * from.factor;
    return parseFloat((baseVal / to.factor).toFixed(6));
  }, [activeTab, value, fromUnit, toUnit]);

  const explanationText = useMemo(() => {
    if (activeTab === 'currency') {
      return `💡 1 ${fromUnit} = ${(CURRENCY_CONVERSION[toUnit] / CURRENCY_CONVERSION[fromUnit]).toFixed(4)} ${toUnit}`;
    }
    if (activeTab === 'fuel-economy') {
      return `💡 Calculated based on fuel efficiency formulas. Conversion includes MPG (US/UK), L/100km, and km/L.`;
    }
    const group = UNIT_GROUPS[activeTab];
    const from = group[fromUnit];
    const to = group[toUnit];
    if (!from || !to) return '';
    return `💡 1 ${fromUnit} = ${(from.factor / to.factor).toFixed(6)} ${toUnit}`;
  }, [activeTab, fromUnit, toUnit]);

  const copyText = useMemo(() => {
    return `${value} ${fromUnit} = ${conversionResult} ${toUnit}\n${explanationText}`;
  }, [value, fromUnit, conversionResult, toUnit, explanationText]);

  const handleSwap = () => {
    const temp = fromUnit;
    setFromUnit(toUnit);
    setToUnit(temp);
  };

  return (
    <div className="space-y-6">
      {/* Subcategory switcher tabs */}
      <div className="flex overflow-x-auto gap-1.5 p-1.5 bg-slate-100 rounded-2xl md:grid md:grid-cols-5 scrollbar-none select-none">
        {(
          [
            ['length', '📏 Length'],
            ['weight', '⚖️ Weight'],
            ['volume', '🧪 Volume'],
            ['speed', '⚡ Speed'],
            ['pressure', '🎈 Pressure'],
            ['energy', '🔋 Energy'],
            ['power', '🔌 Power'],
            ['torque', '🔧 Torque'],
            ['density', '🧱 Density'],
            ['fuel-economy', '⛽ Fuel Econ'],
            ['data-storage', '💾 Bytes'],
            ['frequency', '📡 Freq'],
            ['angle', '📐 Angle'],
            ['area', '🗺️ Area'],
            ['currency', '💵 Currency'],
          ] as const
        ).map(([tab, label]) => (
          <Link
            key={tab}
            href={TAB_ROUTES[tab]}
            className={`py-2 px-3 md:px-1 text-center text-xs font-bold rounded-xl transition-all shrink-0 ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Input Values
          </h3>

          <div className="space-y-4">
            <div>
              <label className="tv-label" htmlFor="convert-value">Value to Convert</label>
              <input
                id="convert-value"
                type="number"
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 sm:gap-4">
              <div>
                <label className="tv-label" htmlFor="from-unit-select">From Unit</label>
                <select
                  id="from-unit-select"
                  value={fromUnit}
                  onChange={(e) => setFromUnit(e.target.value)}
                  className="tv-input"
                >
                  {activeTab === 'currency' &&
                    Object.entries(CURRENCY_RATES).map(([code, label]) => (
                      <option key={code} value={code}>
                        {label}
                      </option>
                    ))
                  }
                  {activeTab === 'fuel-economy' && (
                    <>
                      <option value="mpg">Miles / Gallon (US MPG)</option>
                      <option value="mpgp">Miles / Gallon (UK MPG)</option>
                      <option value="kml">Kilometers / Liter (km/L)</option>
                      <option value="l100k">Liters / 100km (L/100km)</option>
                    </>
                  )}
                  {activeTab !== 'currency' && activeTab !== 'fuel-economy' &&
                    Object.entries(UNIT_GROUPS[activeTab]).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    ))
                  }
                </select>
              </div>

              <div className="pb-1">
                <ActionBtn
                  variant="secondary"
                  icon={<ArrowLeftRight className="h-4 w-4" />}
                  onClick={handleSwap}
                  aria-label="Swap units"
                />
              </div>

              <div>
                <label className="tv-label" htmlFor="to-unit-select">To Unit</label>
                <select
                  id="to-unit-select"
                  value={toUnit}
                  onChange={(e) => setToUnit(e.target.value)}
                  className="tv-input"
                >
                  {activeTab === 'currency' &&
                    Object.entries(CURRENCY_RATES).map(([code, label]) => (
                      <option key={code} value={code}>
                        {label}
                      </option>
                    ))
                  }
                  {activeTab === 'fuel-economy' && (
                    <>
                      <option value="mpg">Miles / Gallon (US MPG)</option>
                      <option value="mpgp">Miles / Gallon (UK MPG)</option>
                      <option value="kml">Kilometers / Liter (km/L)</option>
                      <option value="l100k">Liters / 100km (L/100km)</option>
                    </>
                  )}
                  {activeTab !== 'currency' && activeTab !== 'fuel-economy' &&
                    Object.entries(UNIT_GROUPS[activeTab]).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    ))
                  }
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs">
            <div>
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Converted Output
              </span>
              <span className="text-4xl font-black text-indigo-700 block mt-2 break-all">
                {conversionResult} <span className="text-lg font-medium text-indigo-500">{toUnit}</span>
              </span>
            </div>

            <div className="border-t border-indigo-100 pt-4 mt-4 text-[11px] text-slate-500 font-sans leading-relaxed">
              {explanationText}
            </div>

            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
