import type { FormattedMetricRow } from '@/lib/calculators/metric-format';

export type FuelEfficiencyUnit = 'us_mpg' | 'uk_mpg' | 'km_l' | 'l_100km';
export type VehicleClassPreset = 'sedan' | 'suv' | 'luxury' | 'ev' | 'custom';
export type BatteryChemistry = 'lead_acid' | 'lifepo4';

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateFuelEfficiencyAll(value: number, fromUnit: FuelEfficiencyUnit): {
  metrics: FormattedMetricRow[];
  warning?: string;
} {
  if (!Number.isFinite(value) || value <= 0) {
    return {
      warning: 'Enter a fuel efficiency value greater than 0.',
      metrics: [{ key: 'invalid', label: 'Status', value: 'Awaiting > 0 value', format: 'text', highlight: 'danger' }],
    };
  }
  let usMpg = value;
  if (fromUnit === 'uk_mpg') usMpg = value / 1.20095;
  else if (fromUnit === 'km_l') usMpg = value * 2.3521458;
  else if (fromUnit === 'l_100km') usMpg = 235.21458 / value;

  const ukMpg = usMpg * 1.20095;
  const kmPerL = usMpg * 0.4251437;
  const lPer100Km = 235.21458 / usMpg;
  // Gasoline energy equivalent (~8.9 kWh/L)
  const kwhPer100KmEquiv = lPer100Km * 8.9;
  const miPerKwhEquiv = usMpg / 33.7;

  return {
    metrics: [
      { key: 'l100km', label: 'Liters per 100 km (L/100km)', value: round2(lPer100Km), format: 'decimal', unit: 'L/100km', highlight: 'positive' },
      { key: 'kml', label: 'Kilometers per Liter (km/L)', value: round2(kmPerL), format: 'decimal', unit: 'km/L' },
      { key: 'usmpg', label: 'US Miles per Gallon (US MPG)', value: round2(usMpg), format: 'decimal', unit: 'US MPG' },
      { key: 'ukmpg', label: 'UK Imperial MPG', value: round2(ukMpg), format: 'decimal', unit: 'UK MPG' },
      { key: 'evMiKwh', label: 'EV Gasoline Equiv (EPA)', value: round2(miPerKwhEquiv), format: 'decimal', unit: 'mi/kWh' },
      { key: 'evKwh100', label: 'Thermal Energy Consumption', value: round1(kwhPer100KmEquiv), format: 'decimal', unit: 'kWh/100km' },
    ],
  };
}

export function calculateCarAffordability(params: {
  monthlyBudget: number;
  downPayment: number;
  aprPct: number;
  termMonths: number;
  salesTaxPct: number;
  tradeInValue: number;
  monthlyGrossIncome: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const r = Math.max(0, params.aprPct) / 12 / 100;
  const n = Math.max(1, Math.round(params.termMonths));
  const maxLoan =
    r === 0
      ? params.monthlyBudget * n
      : (params.monthlyBudget * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n));

  const taxMult = 1 + Math.max(0, params.salesTaxPct) / 100;
  const totalBuyingPowerAfterTax = maxLoan + params.downPayment + params.tradeInValue;
  const maxPreTaxVehiclePrice = Math.max(0, totalBuyingPowerAfterTax / taxMult);
  const totalInterestPaid = Math.max(0, params.monthlyBudget * n - maxLoan);
  const rule20DownTarget = maxPreTaxVehiclePrice * 0.2;
  const rule10MonthlyCap = params.monthlyGrossIncome * 0.1;
  const fits20410 =
    params.downPayment >= rule20DownTarget &&
    n <= 48 &&
    (params.monthlyGrossIncome <= 0 || params.monthlyBudget <= rule10MonthlyCap);

  return {
    warning:
      params.monthlyBudget <= 0
        ? 'Monthly Budget must be greater than 0.'
        : params.monthlyGrossIncome > 0 && params.monthlyBudget > rule10MonthlyCap
          ? `Caution: Monthly payment exceeds 10% of gross income (${Math.round(rule10MonthlyCap)} recommended under 20/4/10 rule).`
          : undefined,
    metrics: [
      { key: 'maxVehiclePrice', label: 'Max Pre-Tax Vehicle Price', value: Math.round(maxPreTaxVehiclePrice), format: 'currency', highlight: 'positive' },
      { key: 'maxLoanAmount', label: 'Maximum Affordable Loan', value: Math.round(maxLoan), format: 'currency' },
      { key: 'outTheDoor', label: 'Out-the-Door Buying Power (Incl. Tax)', value: Math.round(totalBuyingPowerAfterTax), format: 'currency' },
      { key: 'totalInterest', label: `Total Loan Interest (${n} mo @ ${params.aprPct}%)`, value: Math.round(totalInterestPaid), format: 'currency' },
      { key: 'rule20410', label: '20/4/10 Financial Health Check', value: fits20410 ? 'Fits 20/4/10 Rule' : 'Stretches 20/4/10 Rule', format: 'text', highlight: fits20410 ? 'positive' : 'warning' },
    ],
  };
}

export interface DepreciationYearPoint {
  year: number;
  label: string;
  remainingValue: number;
  annualLoss: number;
  cumulativeLoss: number;
  retainedPct: number;
}

export function calculateVehicleDepreciation(params: {
  vehiclePrice: number;
  ageYears: number;
  year1DropPct: number;
  annualDropPct: number;
  annualKmOrMiles: number;
}): { schedule: DepreciationYearPoint[]; metrics: FormattedMetricRow[] } {
  const safePrice = Math.max(0, params.vehiclePrice);
  const years = Math.max(1, Math.min(25, Math.round(params.ageYears)));
  // High-mileage penalty above 15,000 units/yr (~0.6% extra decay per +5,000)
  const excessMilesFactor = Math.max(0, (params.annualKmOrMiles - 15000) / 5000) * 0.006;

  const schedule: DepreciationYearPoint[] = [];
  let prevVal = safePrice;
  for (let y = 1; y <= years; y++) {
    const rate = Math.min(0.65, (y === 1 ? params.year1DropPct : params.annualDropPct) / 100 + excessMilesFactor);
    const val = prevVal * (1 - rate);
    schedule.push({
      year: y,
      label: `Yr ${y}`,
      remainingValue: Math.round(val),
      annualLoss: Math.round(prevVal - val),
      cumulativeLoss: Math.round(safePrice - val),
      retainedPct: safePrice > 0 ? round1((val / safePrice) * 100) : 0,
    });
    prevVal = val;
  }

  const finalPoint = schedule[schedule.length - 1];
  const avgAnnualCost = finalPoint.cumulativeLoss / years;

  return {
    schedule,
    metrics: [
      { key: 'resaleVal', label: `Estimated Resale Value (Year ${years})`, value: finalPoint.remainingValue, format: 'currency', highlight: 'positive' },
      { key: 'totalLost', label: 'Total Depreciation Lost', value: finalPoint.cumulativeLoss, format: 'currency', highlight: 'danger' },
      { key: 'retainedPct', label: 'Value Retained', value: finalPoint.retainedPct, format: 'percent' },
      { key: 'avgYearly', label: 'Average Annual Depreciation Cost', value: Math.round(avgAnnualCost), format: 'currency' },
    ],
  };
}

export function calculateInverterAndBackup(params: {
  mode: 'inverter' | 'battery-backup' | 'ups';
  loadWatts: number;
  powerFactor: number;
  batteryAh: number;
  batteryCount: number;
  systemVoltage: number;
  targetBackupHours: number;
  chemistry: BatteryChemistry;
  inverterEffPct: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const safeWatts = Math.max(1, params.loadWatts);
  const pf = Math.max(0.4, Math.min(1, params.powerFactor));
  const dod = params.chemistry === 'lifepo4' ? 0.85 : 0.55;
  const eff = Math.max(0.5, Math.min(0.98, params.inverterEffPct / 100));
  const totalWh = params.batteryAh * params.systemVoltage * Math.max(1, params.batteryCount);
  const usableWh = totalWh * dod * eff;
  const actualBackupHours = usableWh / safeWatts;

  if (params.mode === 'battery-backup') {
    return {
      metrics: [
        { key: 'nominalWh', label: 'Total Battery Bank Energy', value: Math.round(totalWh), format: 'integer', unit: 'Wh' },
        { key: 'usableWh', label: `Usable Energy (${Math.round(dod * 100)}% DoD · ${Math.round(eff * 100)}% Eff)`, value: Math.round(usableWh), format: 'integer', unit: 'Wh' },
        { key: 'runtime', label: 'Estimated Backup Runtime', value: round2(actualBackupHours), format: 'decimal', unit: 'hours', highlight: actualBackupHours >= 2 ? 'positive' : 'warning' },
      ],
    };
  }

  if (params.mode === 'ups') {
    const minVa = Math.ceil(safeWatts / pf);
    const recVa = Math.ceil(minVa * 1.25);
    const runtimeMins = (usableWh / safeWatts) * 60;
    return {
      warning: runtimeMins < 5 ? 'Configured battery capacity yields under 5 minutes of full-load backup.' : undefined,
      metrics: [
        { key: 'minVa', label: 'Minimum UPS Rating', value: minVa, format: 'integer', unit: 'VA' },
        { key: 'recVa', label: 'Recommended UPS (25% Surge Headroom)', value: recVa, format: 'integer', unit: 'VA', highlight: 'positive' },
        { key: 'runtimeMin', label: `Estimated Runtime (${params.batteryCount}×${params.batteryAh}Ah ${params.systemVoltage}V)`, value: round1(runtimeMins), format: 'decimal', unit: 'min' },
      ],
    };
  }

  // Inverter sizing + wired batteryAh runtime!
  const peakWatts = safeWatts * 1.25;
  const reqVa = Math.ceil(peakWatts / pf);
  const recommendedAhForTarget = Math.ceil((safeWatts * params.targetBackupHours) / (params.systemVoltage * dod * eff));

  return {
    metrics: [
      { key: 'reqVa', label: 'Recommended Inverter Rating (1.25× Peak)', value: reqVa, format: 'integer', unit: 'VA', highlight: 'positive' },
      { key: 'actualHours', label: `Runtime on Current ${params.batteryAh}Ah × ${params.batteryCount} Bank`, value: round2(actualBackupHours), format: 'decimal', unit: 'hours' },
      { key: 'recAh', label: `Recommended Ah for ${params.targetBackupHours}h Backup`, value: recommendedAhForTarget, format: 'integer', unit: 'Ah' },
      { key: 'sysVolt', label: 'System Battery Bus Voltage', value: params.systemVoltage, format: 'integer', unit: 'V' },
    ],
  };
}
