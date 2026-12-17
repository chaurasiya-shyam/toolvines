import type { FormattedMetricRow } from '@/lib/calculators/metric-format';

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateSolarSystem(params: {
  monthlyBill: number;
  elecRate: number;
  peakSunHours: number;
  panelWatts: number;
  costPerKw: number;
  subsidyPct: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  if (params.elecRate <= 0 || params.peakSunHours <= 0 || params.panelWatts <= 0) {
    return {
      warning: 'Electricity rate, peak sun hours, and panel wattage must be greater than 0.',
      metrics: [],
    };
  }
  const dailyKwh = params.monthlyBill / params.elecRate / 30;
  const systemKw = (dailyKwh / params.peakSunHours) * 1.25;
  const panels = Math.ceil((systemKw * 1000) / params.panelWatts);
  const roofSqFt = panels * 21; // ~21 sq ft per panel
  const grossCost = systemKw * params.costPerKw;
  const netCost = grossCost * (1 - Math.max(0, Math.min(90, params.subsidyPct)) / 100);
  const annualSavings = params.monthlyBill * 12;
  const paybackYears = annualSavings > 0 ? netCost / annualSavings : 0;
  const twentyFiveYearNet = annualSavings * 25 - netCost;

  return {
    metrics: [
      { key: 'dailyKwh', label: 'Daily Energy Demand', value: round1(dailyKwh), format: 'decimal', unit: 'kWh/day' },
      { key: 'systemKw', label: 'Recommended Solar Size', value: round2(systemKw), format: 'decimal', unit: 'kW', highlight: 'positive' },
      { key: 'panels', label: `${params.panelWatts}W Solar Panels Required`, value: panels, format: 'integer', unit: 'panels' },
      { key: 'roofArea', label: 'Estimated Roof Space', value: roofSqFt, format: 'integer', unit: 'sq ft' },
      { key: 'netCost', label: `Net System Cost (After ${params.subsidyPct}% Subsidy)`, value: Math.round(netCost), format: 'currency' },
      { key: 'payback', label: 'Estimated Payback Period', value: round1(paybackYears), format: 'decimal', unit: 'years', highlight: paybackYears <= 7 ? 'positive' : 'neutral' },
      { key: 'lifetimeSavings', label: '25-Year Projected Net Savings', value: Math.round(twentyFiveYearNet), format: 'currency', highlight: twentyFiveYearNet >= 0 ? 'positive' : 'danger' },
    ],
  };
}

export function calculatePowerAndEnergyCost(params: {
  loadWatts: number;
  hoursPerDay: number;
  elecRate: number;
  applianceCount: number;
}): { metrics: FormattedMetricRow[] } {
  const totalWatts = Math.max(0, params.loadWatts) * Math.max(1, params.applianceCount);
  const dailyKwh = (totalWatts * Math.max(0, params.hoursPerDay)) / 1000;
  const monthlyKwh = dailyKwh * 30;
  const yearlyKwh = dailyKwh * 365;
  const dailyCost = dailyKwh * Math.max(0, params.elecRate);
  const monthlyCost = monthlyKwh * Math.max(0, params.elecRate);
  const yearlyCost = yearlyKwh * Math.max(0, params.elecRate);
  const yearlyCo2Kg = yearlyKwh * 0.7;

  return {
    metrics: [
      { key: 'dailyKwh', label: 'Daily Energy Usage', value: round2(dailyKwh), format: 'decimal', unit: 'kWh' },
      { key: 'monthlyKwh', label: 'Monthly Energy Usage', value: round1(monthlyKwh), format: 'decimal', unit: 'kWh' },
      { key: 'yearlyKwh', label: 'Annual Energy Usage', value: Math.round(yearlyKwh), format: 'integer', unit: 'kWh' },
      { key: 'dailyCost', label: 'Daily Electricity Cost', value: round2(dailyCost), format: 'currency' },
      { key: 'monthlyCost', label: 'Monthly Electricity Bill Impact', value: round2(monthlyCost), format: 'currency', highlight: 'positive' },
      { key: 'yearlyCost', label: 'Annual Electricity Cost', value: Math.round(yearlyCost), format: 'currency' },
      { key: 'co2', label: 'Est. Annual Carbon Footprint', value: Math.round(yearlyCo2Kg), format: 'integer', unit: 'kg CO2' },
    ],
  };
}

export function calculateEvCharging(params: {
  batteryKwh: number;
  startSocPct: number;
  targetSocPct: number;
  chargerKw: number;
  elecRate: number;
  efficiencyPct: number;
  rangeFull: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const deltaSoc = Math.max(0, params.targetSocPct - params.startSocPct);
  const usableAddedKwh = params.batteryKwh * (deltaSoc / 100);
  const eff = Math.max(0.5, Math.min(1, params.efficiencyPct / 100));
  const gridDrawnKwh = usableAddedKwh / eff;
  const cost = gridDrawnKwh * Math.max(0, params.elecRate);
  const chargeHours = params.chargerKw > 0 ? gridDrawnKwh / params.chargerKw : 0;
  const rangeAdded = params.rangeFull * (deltaSoc / 100);
  const costPer100 = rangeAdded > 0 ? (cost / rangeAdded) * 100 : 0;

  return {
    warning: deltaSoc <= 0 ? 'Target SoC % must be higher than Starting SoC %.' : undefined,
    metrics: [
      { key: 'batteryAdded', label: `Battery Energy Added (${params.startSocPct}%→${params.targetSocPct}%)`, value: round2(usableAddedKwh), format: 'decimal', unit: 'kWh' },
      { key: 'gridDrawn', label: `Grid Energy Billed (${params.efficiencyPct}% Eff.)`, value: round2(gridDrawnKwh), format: 'decimal', unit: 'kWh' },
      { key: 'chargeCost', label: 'Total Session Charging Cost', value: round2(cost), format: 'currency', highlight: 'positive' },
      { key: 'chargeTime', label: `Charging Time @ ${params.chargerKw} kW`, value: round1(chargeHours), format: 'decimal', unit: 'hours' },
      { key: 'rangeGain', label: 'Range Added', value: Math.round(rangeAdded), format: 'integer', unit: 'km/mi' },
      { key: 'costPer100', label: 'Cost per 100 km / miles', value: round2(costPer100), format: 'currency' },
    ],
  };
}

export function calculateKwHpAll(kwValue: number): { metrics: FormattedMetricRow[] } {
  const safeKw = Math.max(0, kwValue);
  return {
    metrics: [
      { key: 'kw', label: 'Kilowatts (kW)', value: round2(safeKw), format: 'decimal', unit: 'kW', highlight: 'positive' },
      { key: 'mechHp', label: 'Mechanical / Imperial HP (hp(I))', value: round2(safeKw * 1.341022), format: 'decimal', unit: 'HP', highlight: 'positive' },
      { key: 'metricHp', label: 'Metric Horsepower (PS / CV)', value: round2(safeKw * 1.359622), format: 'decimal', unit: 'PS' },
      { key: 'watts', label: 'Watts (W)', value: Math.round(safeKw * 1000), format: 'integer', unit: 'W' },
      { key: 'btuHr', label: 'BTU per Hour', value: Math.round(safeKw * 3412.14), format: 'integer', unit: 'BTU/h' },
    ],
  };
}

export function calculateMileageAndTrip(params: {
  mode: 'mileage' | 'trip-cost' | 'road-trip-planner';
  distance: number;
  fuelUsed: number;
  mileage: number;
  fuelPrice: number;
  roundTrip: boolean;
  travelers: number;
  nights: number;
  nightlyHotelCost: number;
  dailyFoodAndTolls: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const effDist = params.roundTrip ? params.distance * 2 : params.distance;
  if (params.mode === 'mileage') {
    if (params.fuelUsed <= 0) {
      return { warning: 'Fuel consumed must be greater than 0.', metrics: [] };
    }
    const efficiency = effDist / params.fuelUsed;
    const fuelCost = params.fuelUsed * Math.max(0, params.fuelPrice);
    const costPerUnitDist = effDist > 0 ? fuelCost / effDist : 0;
    return {
      metrics: [
        { key: 'mileage', label: 'Measured Fuel Economy', value: round2(efficiency), format: 'decimal', unit: 'km/L or MPG', highlight: 'positive' },
        { key: 'fuelCost', label: 'Fuel Fill Cost', value: round2(fuelCost), format: 'currency' },
        { key: 'perKm', label: 'Fuel Cost per km / mile', value: round2(costPerUnitDist), format: 'currency' },
      ],
    };
  }

  if (params.mileage <= 0) {
    return { warning: 'Vehicle fuel economy must be greater than 0.', metrics: [] };
  }
  const fuelNeeded = effDist / params.mileage;
  const fuelBill = fuelNeeded * Math.max(0, params.fuelPrice);
  const people = Math.max(1, Math.round(params.travelers));

  if (params.mode === 'trip-cost') {
    return {
      metrics: [
        { key: 'distEff', label: params.roundTrip ? 'Round-Trip Distance' : 'One-Way Distance', value: Math.round(effDist), format: 'integer', unit: 'km/mi' },
        { key: 'fuelNeeded', label: 'Fuel Required', value: round2(fuelNeeded), format: 'decimal', unit: 'L / gal' },
        { key: 'fuelBill', label: 'Total Fuel Cost', value: round2(fuelBill), format: 'currency', highlight: 'positive' },
        { key: 'perPerson', label: `Split per Traveler (${people})`, value: round2(fuelBill / people), format: 'currency' },
      ],
    };
  }

  const hotelTotal = Math.max(0, params.nights) * Math.max(0, params.nightlyHotelCost);
  const foodTollsTotal = Math.max(1, params.nights + 1) * Math.max(0, params.dailyFoodAndTolls);
  const grandTotal = fuelBill + hotelTotal + foodTollsTotal;
  return {
    metrics: [
      { key: 'distEff', label: params.roundTrip ? 'Round-Trip Distance' : 'One-Way Distance', value: Math.round(effDist), format: 'integer', unit: 'km/mi' },
      { key: 'fuelCost', label: `Fuel Budget (${round1(fuelNeeded)} L/gal)`, value: round2(fuelBill), format: 'currency' },
      { key: 'lodgingCost', label: `Hotels (${params.nights} nights)`, value: round2(hotelTotal), format: 'currency' },
      { key: 'foodTolls', label: 'Meals & Tolls Estimate', value: round2(foodTollsTotal), format: 'currency' },
      { key: 'grandTotal', label: 'Total Road Trip Budget', value: round2(grandTotal), format: 'currency', highlight: 'positive' },
      { key: 'perTraveler', label: `Cost per Traveler (${people})`, value: round2(grandTotal / people), format: 'currency' },
    ],
  };
}

export function calculateVehicleLoan(params: {
  vehiclePrice: number;
  downPayment: number;
  taxAndRtoPct: number;
  aprPct: number;
  termYears: number;
}): { metrics: FormattedMetricRow[]; principal: number; totalPayment: number; totalInterest: number; warning?: string } {
  const onRoadPrice = Math.max(0, params.vehiclePrice) * (1 + Math.max(0, params.taxAndRtoPct) / 100);
  const principal = Math.max(0, onRoadPrice - params.downPayment);
  const n = Math.max(1, Math.round(params.termYears * 12));
  const r = Math.max(0, params.aprPct) / 12 / 100;
  if (principal <= 0) {
    return {
      principal: 0,
      totalPayment: 0,
      totalInterest: 0,
      warning: 'Down Payment covers the full On-Road Vehicle Price (no loan required).',
      metrics: [{ key: 'emi', label: 'Monthly EMI', value: 0, format: 'currency', highlight: 'positive' }],
    };
  }
  const emi = r === 0 ? principal / n : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayment = emi * n;
  const totalInterest = totalPayment - principal;

  return {
    principal,
    totalPayment,
    totalInterest,
    metrics: [
      { key: 'onRoad', label: `On-Road Price (Incl. ${params.taxAndRtoPct}% Tax/RTO)`, value: Math.round(onRoadPrice), format: 'currency' },
      { key: 'principal', label: 'Financed Loan Principal', value: Math.round(principal), format: 'currency' },
      { key: 'emi', label: 'Monthly EMI Payment', value: round2(emi), format: 'currency', highlight: 'positive' },
      { key: 'interest', label: 'Total Interest Payable', value: Math.round(totalInterest), format: 'currency', highlight: 'warning' },
      { key: 'totalPay', label: 'Total Loan Cost (Principal + Interest)', value: Math.round(totalPayment), format: 'currency' },
    ],
  };
}
