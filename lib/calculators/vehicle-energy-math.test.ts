import { describe, expect, test } from 'vitest';
import {
  calculateCarAffordability,
  calculateFuelEfficiencyAll,
  calculateInverterAndBackup,
  calculateVehicleDepreciation,
} from '@/lib/calculators/vehicle-energy-math';
import { calculateEvCharging, calculateMileageAndTrip } from '@/lib/calculators/vehicle-energy-extended';
import { formatMetricValue } from '@/lib/calculators/metric-format';

describe('Vehicle & Energy Math Engine', () => {
  test('Fuel efficiency converter formats L/100km and km/L WITHOUT currency symbols and supports all source units', () => {
    const res = calculateFuelEfficiencyAll(15, 'km_l');
    const l100 = res.metrics.find((m) => m.key === 'l100km')!;
    const kml = res.metrics.find((m) => m.key === 'kml')!;
    expect(Number(l100.value)).toBeCloseTo(6.67, 1);
    expect(Number(kml.value)).toBe(15);
    expect(formatMetricValue(l100, '₹')).toBe('6.67 L/100km');
    expect(formatMetricValue(kml, '$')).toBe('15 km/L');
  });

  test('Car affordability models APR, term, sales tax, trade-in, and 20/4/10 financial rule', () => {
    const res = calculateCarAffordability({
      monthlyBudget: 600,
      downPayment: 5000,
      aprPct: 7,
      termMonths: 48,
      salesTaxPct: 10,
      tradeInValue: 2000,
      monthlyGrossIncome: 4000,
    });
    expect(res.warning).toContain('10% of gross income');
    expect(Number(res.metrics.find((m) => m.key === 'maxVehiclePrice')?.value)).toBeGreaterThan(25000);
  });

  test('Vehicle depreciation models year-1 cliff, annual rate, mileage adjustment, and full schedule', () => {
    const res = calculateVehicleDepreciation({
      vehiclePrice: 40000,
      ageYears: 5,
      year1DropPct: 20,
      annualDropPct: 15,
      annualKmOrMiles: 15000,
    });
    expect(res.schedule).toHaveLength(5);
    expect(res.schedule[0].remainingValue).toBe(32000);
    expect(res.schedule[4].remainingValue).toBeLessThan(32000);
  });

  test('Inverter & UPS sizing actively use batteryAh and format voltage without currency prefix', () => {
    const inv = calculateInverterAndBackup({
      mode: 'inverter',
      loadWatts: 500,
      powerFactor: 0.8,
      batteryAh: 200,
      batteryCount: 2,
      systemVoltage: 24,
      targetBackupHours: 4,
      chemistry: 'lifepo4',
      inverterEffPct: 90,
    });
    const sysVolt = inv.metrics.find((m) => m.key === 'sysVolt')!;
    const actualHours = inv.metrics.find((m) => m.key === 'actualHours')!;
    expect(formatMetricValue(sysVolt, '₹')).toBe('24 V');
    expect(Number(actualHours.value)).toBeGreaterThan(10);
  });

  test('EV charging time divides actual added energy by charger kW and road trip avoids hardcoded $100', () => {
    const ev = calculateEvCharging({
      batteryKwh: 60,
      startSocPct: 20,
      targetSocPct: 80,
      chargerKw: 11,
      elecRate: 0.2,
      efficiencyPct: 90,
      rangeFull: 400,
    });
    // Added usable = 36kWh, grid = 40kWh, time = 40/11 = 3.6h
    expect(Number(ev.metrics.find((m) => m.key === 'chargeTime')?.value)).toBeCloseTo(3.6, 1);

    const trip = calculateMileageAndTrip({
      mode: 'road-trip-planner',
      distance: 300,
      fuelUsed: 0,
      mileage: 15,
      fuelPrice: 5,
      roundTrip: true,
      travelers: 2,
      nights: 3,
      nightlyHotelCost: 200,
      dailyFoodAndTolls: 50,
    });
    expect(Number(trip.metrics.find((m) => m.key === 'lodgingCost')?.value)).toBe(600);
  });
});
