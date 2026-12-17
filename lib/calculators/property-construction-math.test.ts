import { describe, expect, test } from 'vitest';
import {
  calculateAggregateEstimate,
  calculateBrickWall,
  calculateBuildingRemodelInterior,
  calculateCementMortar,
  calculateConcreteMix,
  calculateExcavationVolume,
  calculatePaintQuantity,
  calculatePlasterEstimator,
  calculateSandVolume,
  calculateSteelRebarWeight,
  calculateTileEstimate,
} from '@/lib/calculators/property-construction-math';
import {
  calculateDownPaymentPlan,
  calculatePropertyAppreciationSchedule,
  calculatePropertyTax,
  calculateRentalYieldAnalysis,
} from '@/lib/calculators/property-finance-math';
import { formatMetricValue } from '@/lib/calculators/metric-format';

describe('Property & Construction Calculators Engine', () => {
  test('Cement mortar & Sand calculators are fully implemented without currency symbols', () => {
    const cement = calculateCementMortar({
      unitSystem: 'imperial',
      length: 20,
      width: 10,
      thicknessMm: 15,
      mixRatioSand: 4,
      wastagePct: 10,
    });
    const bags = cement.metrics.find((m) => m.key === 'bags')!;
    expect(Number(bags.value)).toBeGreaterThan(0);
    expect(formatMetricValue(bags, '₹')).not.toContain('₹');
    expect(formatMetricValue(bags, '₹')).toContain('bags');

    const sand = calculateSandVolume({
      unitSystem: 'imperial',
      length: 10,
      width: 10,
      depthFtOrM: 2,
      bulkingAndWastagePct: 10,
      densityKgPerM3: 1600,
    });
    const cuFt = sand.metrics.find((m) => m.key === 'cuFt')!;
    expect(Number(cuFt.value)).toBeGreaterThan(200);
    expect(formatMetricValue(cuFt, '$')).toContain('cu ft');
  });

  test('Construction, Remodel & Interior respond dynamically to Built-Up Area and Tier', () => {
    const a = calculateBuildingRemodelInterior({
      mode: 'construction-cost-calculator',
      builtUpAreaSqFt: 1000,
      floors: 1,
      ratePerSqFt: 1500,
      kitchenAndWardrobeAllowance: 0,
      qualityTier: 'standard',
    });
    const b = calculateBuildingRemodelInterior({
      mode: 'construction-cost-calculator',
      builtUpAreaSqFt: 2000,
      floors: 2,
      ratePerSqFt: 1500,
      kitchenAndWardrobeAllowance: 0,
      qualityTier: 'premium',
    });
    expect(b.metrics.find((m) => m.key === 'totalCost')?.value).not.toBe(
      a.metrics.find((m) => m.key === 'totalCost')?.value,
    );
  });

  test('Excavation unit math converts ft correctly to cu ft / cu yd / m³ without currency prefix', () => {
    const res = calculateExcavationVolume({
      unitSystem: 'imperial',
      length: 10,
      width: 10,
      depthFtOrM: 3,
      swellPct: 20,
      truckCapacityCuYd: 10,
    });
    const bankFt = res.metrics.find((m) => m.key === 'bankCuFt')!;
    expect(Number(bankFt.value)).toBeCloseTo(300, 0);
    expect(formatMetricValue(bankFt, '₹')).not.toContain('₹');
  });

  test('Brick, Tile, Paint, Plaster, Concrete, Aggregate & Rebar never format physical quantities as currency', () => {
    const concrete = calculateConcreteMix({ unitSystem: 'metric', length: 5, width: 4, thicknessInchesOrCm: 15, grade: 'M20', wastagePct: 5 });
    expect(formatMetricValue(concrete.metrics.find((m) => m.key === 'bags')!, '₹')).not.toContain('₹');

    const brick = calculateBrickWall({ unitSystem: 'imperial', wallLength: 20, wallHeight: 10, wallThicknessInches: 9, brickType: 'india', openingsSqFt: 20, wastagePct: 5 });
    expect(formatMetricValue(brick.metrics.find((m) => m.key === 'bricksCount')!, '$')).toContain('bricks');

    const tiles = calculateTileEstimate({ unitSystem: 'imperial', roomLength: 12, roomWidth: 10, tileLengthInOrMm: 24, tileWidthInOrMm: 24, tilesPerBox: 4, wastagePct: 10 });
    expect(formatMetricValue(tiles.metrics.find((m) => m.key === 'tilesCount')!, '₹')).toContain('tiles');

    const paint = calculatePaintQuantity({ unitSystem: 'imperial', roomLength: 12, roomWidth: 10, wallHeight: 10, includeFourWalls: true, includeCeiling: true, openingsDeductionSqFt: 30, coats: 2, coverageSqFtPerLiter: 100 });
    expect(formatMetricValue(paint.metrics.find((m) => m.key === 'liters')!, '$')).toContain('L');

    const plaster = calculatePlasterEstimator({ unitSystem: 'imperial', length: 20, height: 10, thicknessMm: 12, mixRatioSand: 4, materialAndLaborRatePerSqFt: 40 });
    expect(formatMetricValue(plaster.metrics.find((m) => m.key === 'estCost')!, '₹')).toContain('₹');
    expect(formatMetricValue(plaster.metrics.find((m) => m.key === 'cementBags')!, '₹')).not.toContain('₹');

    const rebar = calculateSteelRebarWeight({ diameterMm: 12, rodLengthM: 12, barCount: 10, pricePerKg: 70 });
    expect(formatMetricValue(rebar.metrics.find((m) => m.key === 'totalKg')!, '₹')).toContain('kg');

    const agg = calculateAggregateEstimate({ unitSystem: 'metric', length: 10, width: 5, depthInchesOrCm: 10, material: 'basalt', compactionWastagePct: 10 });
    expect(formatMetricValue(agg.metrics.find((m) => m.key === 'tons')!, '$')).toContain('metric tons');
  });

  test('Property Tax, Rental Yield, Down Payment & Appreciation accept full editable parameters', () => {
    const tax = calculatePropertyTax({ marketValue: 500000, taxRatePct: 2.0, assessmentRatioPct: 80, exemptionAmount: 50000 });
    expect(tax.metrics.find((m) => m.key === 'annualTax')?.value).toBe(7000);

    const ry = calculateRentalYieldAnalysis({ propertyPrice: 400000, monthlyRent: 2500, annualExpenses: 4000, vacancyRatePct: 5, downPaymentPct: 20, interestRatePct: 6, loanTermYears: 30 });
    expect(Number(ry.metrics.find((m) => m.key === 'capRate')?.value)).toBeGreaterThan(5);

    const dp = calculateDownPaymentPlan({ homePrice: 300000, downPaymentPct: 10, closingCostPct: 4, currentSavings: 12000, monthlySavings: 1500 });
    expect(dp.warning).toContain('PMI');

    const app = calculatePropertyAppreciationSchedule({ purchasePrice: 200000, annualAppreciationPct: 10, holdingYears: 3, sellingClosingCostPct: 0 });
    expect(app.schedule[2].propertyValue).toBe(266200);
  });
});
