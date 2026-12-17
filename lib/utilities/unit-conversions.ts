export type ConversionTab =
  | 'length'
  | 'weight'
  | 'volume'
  | 'speed'
  | 'pressure'
  | 'energy'
  | 'power'
  | 'torque'
  | 'density'
  | 'fuel-economy'
  | 'data-storage'
  | 'frequency'
  | 'angle'
  | 'area'
  | 'currency';

export interface UnitSpec {
  label: string;
  factor: number; // Multiply value by factor to get base SI/reference unit
  system?: 'si' | 'iec' | 'bit' | 'us' | 'uk' | 'other';
}

export interface UnitPreset {
  label: string;
  value: number;
  from: string;
  to: string;
}

export interface UnitInsight {
  title: string;
  value: string;
  detail: string;
}

export const NON_NEGATIVE_TABS = new Set<ConversionTab>([
  'length',
  'weight',
  'volume',
  'speed',
  'energy',
  'power',
  'density',
  'fuel-economy',
  'data-storage',
  'frequency',
  'area',
]);

export const UNIT_GROUPS: Record<
  Exclude<ConversionTab, 'fuel-economy' | 'currency'>,
  Record<string, UnitSpec>
> = {
  length: {
    nm: { label: 'Nanometers (nm)', factor: 1e-9 },
    um: { label: 'Micrometers (µm)', factor: 1e-6 },
    mm: { label: 'Millimeters (mm)', factor: 0.001 },
    cm: { label: 'Centimeters (cm)', factor: 0.01 },
    m: { label: 'Meters (m)', factor: 1 },
    km: { label: 'Kilometers (km)', factor: 1000 },
    in: { label: 'Inches (in)', factor: 0.0254 },
    ft: { label: 'Feet (ft)', factor: 0.3048 },
    yd: { label: 'Yards (yd)', factor: 0.9144 },
    mi: { label: 'Miles (mi)', factor: 1609.344 },
    nmi: { label: 'Nautical Miles (nmi)', factor: 1852 },
  },
  weight: {
    ug: { label: 'Micrograms (µg)', factor: 1e-9 },
    mg: { label: 'Milligrams (mg)', factor: 1e-6 },
    g: { label: 'Grams (g)', factor: 0.001 },
    kg: { label: 'Kilograms (kg)', factor: 1 },
    oz: { label: 'Ounces (oz)', factor: 0.028349523125 },
    lb: { label: 'Pounds (lb)', factor: 0.45359237 },
    st: { label: 'Stone (st)', factor: 6.35029318 },
    ton: { label: 'Metric Tonnes (t)', factor: 1000 },
    us_ton: { label: 'US Short Tons (2000 lb)', factor: 907.18474 },
    uk_ton: { label: 'UK Long Tons (2240 lb)', factor: 1016.0469088 },
    ozt: { label: 'Troy Ounces (oz t)', factor: 0.0311034768 },
    ct: { label: 'Carats (ct)', factor: 0.0002 },
  },
  volume: {
    ml: { label: 'Milliliters / cc (mL)', factor: 0.001, system: 'si' },
    l: { label: 'Liters (L)', factor: 1, system: 'si' },
    m3: { label: 'Cubic Meters (m³)', factor: 1000, system: 'si' },
    tsp: { label: 'Teaspoons (US tsp)', factor: 0.00492892159, system: 'us' },
    tbsp: { label: 'Tablespoons (US tbsp)', factor: 0.0147867648, system: 'us' },
    floz_us: { label: 'Fluid Ounces (US fl oz)', factor: 0.0295735296, system: 'us' },
    cup: { label: 'Cups (US cup)', factor: 0.2365882365, system: 'us' },
    pt: { label: 'Pints (US pt)', factor: 0.473176473, system: 'us' },
    qt: { label: 'Quarts (US qt)', factor: 0.946352946, system: 'us' },
    gal: { label: 'Gallons (US gal)', factor: 3.785411784, system: 'us' },
    uk_floz: { label: 'Fluid Ounces (UK Imp fl oz)', factor: 0.0284130625, system: 'uk' },
    uk_pt: { label: 'Pints (UK Imp pt)', factor: 0.56826125, system: 'uk' },
    uk_qt: { label: 'Quarts (UK Imp qt)', factor: 1.1365225, system: 'uk' },
    uk_gal: { label: 'Gallons (UK Imp gal)', factor: 4.54609, system: 'uk' },
    in3: { label: 'Cubic Inches (in³)', factor: 0.016387064, system: 'other' },
    ft3: { label: 'Cubic Feet (ft³)', factor: 28.316846592, system: 'other' },
  },
  speed: {
    ms: { label: 'Meters / Second (m/s)', factor: 1 },
    kmh: { label: 'Kilometers / Hour (km/h)', factor: 1 / 3.6 },
    mph: { label: 'Miles / Hour (mph)', factor: 0.44704 },
    fts: { label: 'Feet / Second (ft/s)', factor: 0.3048 },
    knot: { label: 'Knots (kt)', factor: 1852 / 3600 },
    mach: { label: 'Mach (ISA 15°C sea level)', factor: 340.29 },
    c: { label: 'Speed of Light (c)', factor: 299792458 },
  },
  pressure: {
    pa: { label: 'Pascals (Pa)', factor: 1 },
    hpa: { label: 'Hectopascals (hPa / mbar)', factor: 100 },
    kpa: { label: 'Kilopascals (kPa)', factor: 1000 },
    mpa: { label: 'Megapascals (MPa)', factor: 1000000 },
    bar: { label: 'Bar', factor: 100000 },
    mbar: { label: 'Millibar (mbar)', factor: 100 },
    psi: { label: 'PSI (lbf/in²)', factor: 6894.757293168 },
    atm: { label: 'Standard Atmospheres (atm)', factor: 101325 },
    mmhg: { label: 'mmHg / Torr', factor: 133.322387415 },
    inhg: { label: 'Inches of Mercury (inHg)', factor: 3386.389 },
    kgfcm2: { label: 'kgf / cm² (Technical atm)', factor: 98066.5 },
  },
  energy: {
    j: { label: 'Joules (J)', factor: 1 },
    kj: { label: 'Kilojoules (kJ)', factor: 1000 },
    mj: { label: 'Megajoules (MJ)', factor: 1e6 },
    gj: { label: 'Gigajoules (GJ)', factor: 1e9 },
    cal: { label: 'Calories (thermochemical cal)', factor: 4.184 },
    kcal: { label: 'Kilocalories (Food Cal / kcal)', factor: 4184 },
    wh: { label: 'Watt-hours (Wh)', factor: 3600 },
    kwh: { label: 'Kilowatt-hours (kWh)', factor: 3600000 },
    mwh: { label: 'Megawatt-hours (MWh)', factor: 3.6e9 },
    btu: { label: 'British Thermal Units (BTU IT)', factor: 1055.05585262 },
    therm: { label: 'US Therms (thm)', factor: 1.054804e8 },
    ftlbf: { label: 'Foot-pounds (ft·lbf)', factor: 1.35581794833 },
    ev: { label: 'Electronvolts (eV)', factor: 1.602176634e-19 },
  },
  power: {
    w: { label: 'Watts (W)', factor: 1 },
    kw: { label: 'Kilowatts (kW)', factor: 1000 },
    mw: { label: 'Megawatts (MW)', factor: 1e6 },
    gw: { label: 'Gigawatts (GW)', factor: 1e9 },
    hp: { label: 'Mechanical Horsepower (HP = 745.7 W)', factor: 745.69987158 },
    ps: { label: 'Metric Horsepower (PS / CV = 735.5 W)', factor: 735.49875 },
    btuh: { label: 'BTU / Hour (BTU/h)', factor: 0.29307107 },
    kcalh: { label: 'Kilocalories / Hour (kcal/h)', factor: 1.163 },
    tr: { label: 'Tons of Refrigeration (TR)', factor: 3516.85284 },
  },
  torque: {
    nm: { label: 'Newton-meters (N·m)', factor: 1 },
    ncm: { label: 'Newton-centimeters (N·cm)', factor: 0.01 },
    knm: { label: 'Kilonewton-meters (kN·m)', factor: 1000 },
    ftlb: { label: 'Pound-feet (lb·ft)', factor: 1.35581794833 },
    inlb: { label: 'Pound-inches (lb·in)', factor: 0.112984829028 },
    ozfin: { label: 'Ounce-force Inches (ozf·in)', factor: 0.007061551814 },
    kgfm: { label: 'Kilogram-force Meters (kgf·m)', factor: 9.80665 },
    kgfcm: { label: 'Kilogram-force Centimeters (kgf·cm)', factor: 0.0980665 },
    dyncm: { label: 'Dyne-centimeters (dyn·cm)', factor: 1e-7 },
  },
  density: {
    kgm3: { label: 'Kilograms / Cubic Meter (kg/m³)', factor: 1 },
    gcm3: { label: 'Grams / Cubic Centimeter (g/cm³ = g/mL)', factor: 1000 },
    kgl: { label: 'Kilograms / Liter (kg/L)', factor: 1000 },
    gl: { label: 'Grams / Liter (g/L = mg/mL)', factor: 1 },
    lbft3: { label: 'Pounds / Cubic Foot (lb/ft³)', factor: 16.01846337 },
    lbin3: { label: 'Pounds / Cubic Inch (lb/in³)', factor: 27679.9047 },
    lbgal_us: { label: 'Pounds / US Gallon (lb/gal)', factor: 119.826427 },
    ozin3: { label: 'Ounces / Cubic Inch (oz/in³)', factor: 1729.99404 },
  },
  'data-storage': {
    bit: { label: 'Bits (b)', factor: 0.125, system: 'bit' },
    kbit: { label: 'Kilobits (Kbit, 10³)', factor: 125, system: 'bit' },
    mbit: { label: 'Megabits (Mbit, 10⁶)', factor: 125000, system: 'bit' },
    gbit: { label: 'Gigabits (Gbit, 10⁹)', factor: 125000000, system: 'bit' },
    b: { label: 'Bytes (B)', factor: 1, system: 'si' },
    kb: { label: 'Kilobytes (KB, 10³)', factor: 1e3, system: 'si' },
    mb: { label: 'Megabytes (MB, 10⁶)', factor: 1e6, system: 'si' },
    gb: { label: 'Gigabytes (GB, 10⁹)', factor: 1e9, system: 'si' },
    tb: { label: 'Terabytes (TB, 10¹²)', factor: 1e12, system: 'si' },
    pb: { label: 'Petabytes (PB, 10¹⁵)', factor: 1e15, system: 'si' },
    kib: { label: 'Kibibytes (KiB, 2¹⁰)', factor: 1024, system: 'iec' },
    mib: { label: 'Mebibytes (MiB, 2²⁰)', factor: 1024 ** 2, system: 'iec' },
    gib: { label: 'Gibibytes (GiB, 2³⁰)', factor: 1024 ** 3, system: 'iec' },
    tib: { label: 'Tebibytes (TiB, 2⁴⁰)', factor: 1024 ** 4, system: 'iec' },
    pib: { label: 'Pebibytes (PiB, 2⁵⁰)', factor: 1024 ** 5, system: 'iec' },
  },
  frequency: {
    mhz_low: { label: 'Millihertz (mHz)', factor: 0.001 },
    hz: { label: 'Hertz (Hz = cycles/sec)', factor: 1 },
    khz: { label: 'Kilohertz (kHz)', factor: 1e3 },
    mhz: { label: 'Megahertz (MHz)', factor: 1e6 },
    ghz: { label: 'Gigahertz (GHz)', factor: 1e9 },
    thz: { label: 'Terahertz (THz)', factor: 1e12 },
    rpm: { label: 'Revolutions / Minute (RPM)', factor: 1 / 60 },
    rads: { label: 'Radians / Second (rad/s)', factor: 1 / (2 * Math.PI) },
    degs: { label: 'Degrees / Second (°/s)', factor: 1 / 360 },
  },
  angle: {
    deg: { label: 'Degrees (°)', factor: 1 },
    rad: { label: 'Radians (rad)', factor: 180 / Math.PI },
    mrad: { label: 'Milliradians (mrad)', factor: 0.18 / Math.PI },
    grad: { label: 'Gradians (grad / gon)', factor: 0.9 },
    arcmin: { label: 'Arcminutes (′)', factor: 1 / 60 },
    arcsec: { label: 'Arcseconds (″)', factor: 1 / 3600 },
    rev: { label: 'Revolutions / Turns (rev)', factor: 360 },
  },
  area: {
    mm2: { label: 'Square Millimeters (mm²)', factor: 1e-6 },
    cm2: { label: 'Square Centimeters (cm²)', factor: 1e-4 },
    m2: { label: 'Square Meters (m²)', factor: 1 },
    are: { label: 'Ares (a = 100 m²)', factor: 100 },
    hectare: { label: 'Hectares (ha)', factor: 10000 },
    km2: { label: 'Square Kilometers (km²)', factor: 1000000 },
    in2: { label: 'Square Inches (in²)', factor: 0.00064516 },
    ft2: { label: 'Square Feet (ft²)', factor: 0.09290304 },
    yd2: { label: 'Square Yards (yd² / gaj)', factor: 0.83612736 },
    acre: { label: 'Acres (ac)', factor: 4046.8564224 },
    mi2: { label: 'Square Miles (mi²)', factor: 2589988.110336 },
  },
};

export const FUEL_ECONOMY_UNITS: Record<string, string> = {
  mpg: 'Miles / Gallon (US MPG)',
  mpgp: 'Miles / Gallon (UK Imp MPG)',
  kml: 'Kilometers / Liter (km/L)',
  l100k: 'Liters / 100km (L/100km)',
  mpge: 'EV Gasoline Equivalent (MPGe)',
  kwh100km: 'EV Consumption (kWh/100km)',
};

export const FUEL_BENCHMARKS = [
  { vehicle: 'Efficient Hybrid Sedan (Prius)', kml: 23.0 },
  { vehicle: 'Compact Hatchback / City Car', kml: 18.0 },
  { vehicle: 'Mid-Size Petrol SUV / Crossover', kml: 11.5 },
  { vehicle: 'Heavy Pickup / Body-on-Frame 4x4', kml: 7.5 },
];

export const UNIT_PRESETS: Record<Exclude<ConversionTab, 'currency'>, UnitPreset[]> = {
  length: [
    { label: '1 in → cm', value: 1, from: 'in', to: 'cm' },
    { label: '100 m → ft', value: 100, from: 'm', to: 'ft' },
    { label: '1 mi → km', value: 1, from: 'mi', to: 'km' },
    { label: '1 nmi → km', value: 1, from: 'nmi', to: 'km' },
  ],
  weight: [
    { label: '1 lb → kg', value: 1, from: 'lb', to: 'kg' },
    { label: '70 kg → lb', value: 70, from: 'kg', to: 'lb' },
    { label: '1 oz t (Gold) → g', value: 1, from: 'ozt', to: 'g' },
    { label: '1 US ton → kg', value: 1, from: 'us_ton', to: 'kg' },
  ],
  volume: [
    { label: '1 US cup → mL', value: 1, from: 'cup', to: 'ml' },
    { label: '1 US gal → L', value: 1, from: 'gal', to: 'l' },
    { label: '1 UK gal → US gal', value: 1, from: 'uk_gal', to: 'gal' },
    { label: '1 m³ → US gal', value: 1, from: 'm3', to: 'gal' },
  ],
  speed: [
    { label: '100 km/h → mph', value: 100, from: 'kmh', to: 'mph' },
    { label: '60 mph → km/h', value: 60, from: 'mph', to: 'kmh' },
    { label: '1 Mach → km/h', value: 1, from: 'mach', to: 'kmh' },
    { label: '50 kt (Wind) → km/h', value: 50, from: 'knot', to: 'kmh' },
  ],
  pressure: [
    { label: '32 PSI (Tire) → bar', value: 32, from: 'psi', to: 'bar' },
    { label: '1 atm → PSI', value: 1, from: 'atm', to: 'psi' },
    { label: '120 mmHg → kPa', value: 120, from: 'mmhg', to: 'kpa' },
    { label: '1013.25 hPa → atm', value: 1013.25, from: 'hpa', to: 'atm' },
  ],
  energy: [
    { label: '1 kWh → MJ', value: 1, from: 'kwh', to: 'mj' },
    { label: '2000 kcal → kJ', value: 2000, from: 'kcal', to: 'kj' },
    { label: '1 therm → kWh', value: 1, from: 'therm', to: 'kwh' },
    { label: '75 kWh EV → BTU', value: 75, from: 'kwh', to: 'btu' },
  ],
  power: [
    { label: '1 HP → kW', value: 1, from: 'hp', to: 'kw' },
    { label: '150 PS → HP', value: 150, from: 'ps', to: 'hp' },
    { label: '1.5 TR (AC) → kW', value: 1.5, from: 'tr', to: 'kw' },
    { label: '22 kW EV → BTU/h', value: 22, from: 'kw', to: 'btuh' },
  ],
  torque: [
    { label: '100 ft·lb → N·m', value: 100, from: 'ftlb', to: 'nm' },
    { label: '25 N·m → in·lb', value: 25, from: 'nm', to: 'inlb' },
    { label: '10 kgf·m → N·m', value: 10, from: 'kgfm', to: 'nm' },
  ],
  density: [
    { label: 'Water (1 g/cm³)', value: 1, from: 'gcm3', to: 'lbft3' },
    { label: 'Steel (7.85 g/cm³)', value: 7.85, from: 'gcm3', to: 'kgm3' },
    { label: 'Aluminum (2.7 g/cm³)', value: 2.7, from: 'gcm3', to: 'lbft3' },
    { label: 'Air (1.225 kg/m³)', value: 1.225, from: 'kgm3', to: 'lbft3' },
    { label: 'Gold (19.32 g/cm³)', value: 19.32, from: 'gcm3', to: 'ozin3' },
  ],
  'fuel-economy': [
    { label: '35 US MPG → L/100km', value: 35, from: 'mpg', to: 'l100k' },
    { label: '18 km/L → US MPG', value: 18, from: 'kml', to: 'mpg' },
    { label: '6 L/100km → km/L', value: 6, from: 'l100k', to: 'kml' },
    { label: '120 MPGe → kWh/100km', value: 120, from: 'mpge', to: 'kwh100km' },
  ],
  'data-storage': [
    { label: '1000 GB (1TB) → GiB', value: 1000, from: 'gb', to: 'gib' },
    { label: '1 GiB → MB', value: 1, from: 'gib', to: 'mb' },
    { label: '1 Gbit/s → MB/s', value: 1, from: 'gbit', to: 'mb' },
    { label: '512 GiB → GB', value: 512, from: 'gib', to: 'gb' },
  ],
  frequency: [
    { label: '60 Hz Mains → RPM', value: 60, from: 'hz', to: 'rpm' },
    { label: '440 Hz A4 → mHz', value: 440, from: 'hz', to: 'khz' },
    { label: '2.4 GHz Wi-Fi → MHz', value: 2.4, from: 'ghz', to: 'mhz' },
    { label: '3000 RPM → Hz', value: 3000, from: 'rpm', to: 'hz' },
  ],
  angle: [
    { label: '45° → rad', value: 45, from: 'deg', to: 'rad' },
    { label: '90° → grad', value: 90, from: 'deg', to: 'grad' },
    { label: '1 rad → °', value: 1, from: 'rad', to: 'deg' },
    { label: '0.25 rev → °', value: 0.25, from: 'rev', to: 'deg' },
  ],
  area: [
    { label: '1 Acre → sq ft', value: 1, from: 'acre', to: 'ft2' },
    { label: '1 Hectare → Acre', value: 1, from: 'hectare', to: 'acre' },
    { label: '1200 sq ft → m²', value: 1200, from: 'ft2', to: 'm2' },
    { label: '1 km² → Hectares', value: 1, from: 'km2', to: 'hectare' },
  ],
};

// Gasoline 1 US gallon thermal energy = 33.7 kWh (~8.898 kWh/L)
const GASOLINE_KWH_PER_LITER = 8.89835;

export function calculateFuelEconomyConversion(
  val: number,
  from: string,
  to: string
): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  if (from === to) return val;

  // Normalize all modes to km/L gasoline-equivalent
  let kml = val;
  if (from === 'mpg') {
    kml = val * 0.425143707;
  } else if (from === 'mpgp') {
    kml = val * 0.35400619;
  } else if (from === 'l100k') {
    kml = 100 / val;
  } else if (from === 'mpge') {
    kml = val * 0.425143707;
  } else if (from === 'kwh100km') {
    // Convert kWh/100km -> equivalent L/100km -> km/L
    const eqL100k = val / GASOLINE_KWH_PER_LITER;
    kml = 100 / eqL100k;
  }

  if (to === 'kml') return kml;
  if (to === 'mpg') return kml / 0.425143707;
  if (to === 'mpgp') return kml / 0.35400619;
  if (to === 'l100k') return 100 / kml;
  if (to === 'mpge') return kml / 0.425143707;
  if (to === 'kwh100km') {
    const eqL100k = 100 / kml;
    return eqL100k * GASOLINE_KWH_PER_LITER;
  }
  return 0;
}

const ATM_PA = 101325;

export function convertLinearOrDomainUnit(params: {
  val: number;
  from: string;
  to: string;
  tab: Exclude<ConversionTab, 'currency'>;
  pressureIsGauge?: boolean;
}): number {
  const { val, from, to, tab, pressureIsGauge = false } = params;
  if (!Number.isFinite(val)) return 0;

  if (tab === 'fuel-economy') {
    return calculateFuelEconomyConversion(val, from, to);
  }

  const group = UNIT_GROUPS[tab];
  const fromSpec = group[from];
  const toSpec = group[to];
  if (!fromSpec || !toSpec) return 0;

  if (tab === 'pressure' && pressureIsGauge && from !== to) {
    // Convert gauge relative to sea-level 1 atm if needed
    const absPa = val * fromSpec.factor + ATM_PA;
    return (absPa - ATM_PA) / toSpec.factor;
  }

  const base = val * fromSpec.factor;
  return base / toSpec.factor;
}

export function formatConvertedNumber(n: number, precision: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e9 || abs < Math.pow(10, -Math.max(4, precision))) {
    return n.toExponential(Math.min(6, precision));
  }
  return parseFloat(n.toFixed(precision)).toString();
}

export function getExactFormulaText(
  tab: Exclude<ConversionTab, 'currency'>,
  fromUnit: string,
  toUnit: string,
  val: number,
  precision: number
): string {
  if (tab === 'fuel-economy') {
    if (fromUnit === toUnit) return `${fromUnit} equals ${toUnit} (1:1 identity)`;
    if (fromUnit === 'mpg' && toUnit === 'l100k') {
      return `Inverse efficiency formula: 235.214583 ÷ ${val || 'MPG'} = ${val > 0 ? formatConvertedNumber(235.214583 / val, precision) : '—'} L/100km`;
    }
    if (fromUnit === 'l100k' && toUnit === 'mpg') {
      return `Inverse efficiency formula: 235.214583 ÷ ${val || 'L/100km'} = ${val > 0 ? formatConvertedNumber(235.214583 / val, precision) : '—'} US MPG`;
    }
    if (fromUnit === 'l100k' && toUnit === 'kml') {
      return `Inverse efficiency formula: 100 ÷ ${val || 'L/100km'} = ${val > 0 ? formatConvertedNumber(100 / val, precision) : '—'} km/L`;
    }
    if (fromUnit === 'kml' && toUnit === 'l100k') {
      return `Inverse efficiency formula: 100 ÷ ${val || 'km/L'} = ${val > 0 ? formatConvertedNumber(100 / val, precision) : '—'} L/100km`;
    }
    return `Gasoline energy equivalence (~8.90 kWh/L, 1 US gal = 3.78541 L)`;
  }

  const group = UNIT_GROUPS[tab];
  const from = group[fromUnit];
  const to = group[toUnit];
  if (!from || !to) return '';
  const ratio = from.factor / to.factor;
  return `1 ${fromUnit} = ${formatConvertedNumber(ratio, Math.max(precision, 6))} ${toUnit}`;
}

export function getDomainInsights(
  tab: Exclude<ConversionTab, 'currency'>,
  val: number,
  fromUnit: string
): UnitInsight[] {
  if (!Number.isFinite(val)) return [];

  if (tab === 'angle') {
    const deg = convertLinearOrDomainUnit({ val, from: fromUnit, to: 'deg', tab: 'angle' });
    const wrapped = ((deg % 360) + 360) % 360;
    const d = Math.trunc(deg);
    const remM = Math.abs(deg - d) * 60;
    const m = Math.trunc(remM);
    const s = (remM - m) * 60;
    const piCoeff = parseFloat((deg / 180).toFixed(4));
    return [
      {
        title: 'DMS Notation',
        value: `${d}° ${m}′ ${s.toFixed(2)}″`,
        detail: `Coterminal 0–360° angle: ${wrapped.toFixed(2)}°`,
      },
      {
        title: 'Exact π Multiple',
        value: `${piCoeff}π rad`,
        detail: `${deg.toFixed(2)}° / 180° = ${piCoeff}π radians`,
      },
    ];
  }

  if (tab === 'frequency') {
    const hz = convertLinearOrDomainUnit({ val, from: fromUnit, to: 'hz', tab: 'frequency' });
    if (hz <= 0) return [];
    const periodSec = 1 / hz;
    const wavelengthM = 299792458 / hz;
    return [
      {
        title: 'Wave Period (T = 1/f)',
        value: periodSec >= 1 ? `${periodSec.toFixed(4)} s` : periodSec >= 1e-3 ? `${(periodSec * 1e3).toFixed(4)} ms` : `${(periodSec * 1e6).toFixed(4)} µs`,
        detail: 'Duration of one complete oscillation cycle',
      },
      {
        title: 'EM Wavelength (c/f)',
        value: wavelengthM >= 1000 ? `${(wavelengthM / 1000).toFixed(2)} km` : wavelengthM >= 1 ? `${wavelengthM.toFixed(3)} m` : `${(wavelengthM * 100).toFixed(2)} cm`,
        detail: 'Vacuum electromagnetic wavelength at c = 299,792.458 km/s',
      },
    ];
  }

  if (tab === 'density') {
    const kgm3 = convertLinearOrDomainUnit({ val, from: fromUnit, to: 'kgm3', tab: 'density' });
    const sg = kgm3 / 1000;
    return [
      {
        title: 'Specific Gravity (vs Water)',
        value: sg.toFixed(4),
        detail: sg > 1 ? 'Sinks in pure fresh water (SG > 1.0)' : sg > 0 ? 'Floats in pure fresh water (SG < 1.0)' : 'Zero density',
      },
    ];
  }

  if (tab === 'speed') {
    const ms = convertLinearOrDomainUnit({ val, from: fromUnit, to: 'ms', tab: 'speed' });
    if (ms <= 0) return [];
    const secPerKm = 1000 / ms;
    const minKm = Math.floor(secPerKm / 60);
    const remSecKm = Math.round(secPerKm % 60);
    return [
      {
        title: 'Running / Cycling Pace',
        value: `${minKm}:${String(remSecKm).padStart(2, '0')} /km`,
        detail: `Covers 10 km in ${(secPerKm * 10 / 60).toFixed(1)} min`,
      },
    ];
  }

  if (tab === 'data-storage') {
    const gb = convertLinearOrDomainUnit({ val, from: fromUnit, to: 'gb', tab: 'data-storage' });
    const gib = convertLinearOrDomainUnit({ val, from: fromUnit, to: 'gib', tab: 'data-storage' });
    return [
      {
        title: 'Decimal (SI) vs Binary (OS)',
        value: `${formatConvertedNumber(gb, 3)} GB = ${formatConvertedNumber(gib, 3)} GiB`,
        detail: 'Drive makers advertise base-10 GB; Windows/macOS often report base-2 GiB (~6.9% lower number).',
      },
    ];
  }

  if (tab === 'power') {
    const w = convertLinearOrDomainUnit({ val, from: fromUnit, to: 'w', tab: 'power' });
    if (w <= 0) return [];
    const dbm = 10 * Math.log10(w * 1000);
    return [
      {
        title: 'RF Power Level (dBm)',
        value: `${dbm.toFixed(2)} dBm`,
        detail: 'Decibel-milliwatts reference used in telecom & Wi-Fi radios',
      },
    ];
  }

  if (tab === 'fuel-economy' && val > 0) {
    const l100k = convertLinearOrDomainUnit({ val, from: fromUnit, to: 'l100k', tab: 'fuel-economy' });
    const co2GPerKm = l100k * 23.1; // ~2.31 kg CO2 per liter gasoline -> g/km
    return [
      {
        title: 'Estimated Tailpipe CO₂',
        value: `${co2GPerKm.toFixed(0)} g/km`,
        detail: 'Based on ~2.31 kg CO₂ emitted per liter of petrol burned (zero tailpipe for EV mode).',
      },
    ];
  }

  return [];
}

export function buildConversionTableCsv(
  rows: Array<{ key: string; label: string; result: number }>,
  fromValue: string,
  fromUnit: string,
  precision: number
): Blob {
  const lines = [
    ['Input Value', 'Input Unit', 'Target Key', 'Target Unit', 'Converted Value'].join(','),
    ...rows.map((r) =>
      [
        `"${fromValue.replace(/"/g, '""')}"`,
        `"${fromUnit}"`,
        `"${r.key}"`,
        `"${r.label.replace(/"/g, '""')}"`,
        formatConvertedNumber(r.result, precision),
      ].join(',')
    ),
  ];
  return new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
}
