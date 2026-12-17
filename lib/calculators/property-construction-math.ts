import type { FormattedMetricRow } from '@/lib/calculators/metric-format';

export type PropUnitSystem = 'imperial' | 'metric';
export type ConcreteGrade = 'M10' | 'M15' | 'M20' | 'M25';
export type ConstructionQuality = 'basic' | 'standard' | 'premium' | 'luxury';
export type AggregateMaterial = 'gravel' | 'pea_gravel' | 'limestone' | 'basalt';
export type BrickStandard = 'india' | 'us' | 'aac';

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function toMeters(val: number, unitSystem: PropUnitSystem): number {
  return unitSystem === 'metric' ? val : val * 0.3048;
}

function toFeet(val: number, unitSystem: PropUnitSystem): number {
  return unitSystem === 'imperial' ? val : val * 3.28084;
}

export function calculateCementMortar(params: {
  unitSystem: PropUnitSystem;
  length: number;
  width: number;
  thicknessMm: number;
  mixRatioSand: number; // e.g. 4 for 1:4
  wastagePct: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const areaSqM = toMeters(params.length, params.unitSystem) * toMeters(params.width, params.unitSystem);
  const wetVolM3 = areaSqM * (Math.max(1, params.thicknessMm) / 1000);
  const dryVolM3 = wetVolM3 * 1.33 * (1 + Math.max(0, params.wastagePct) / 100);
  const totalParts = 1 + Math.max(1, params.mixRatioSand);
  const cementVolM3 = dryVolM3 / totalParts;
  const cementKg = cementVolM3 * 1440; // cement bulk density 1440 kg/m3
  const cementBags50kg = Math.ceil(cementKg / 50);
  const sandM3 = cementVolM3 * params.mixRatioSand;
  const sandCuFt = sandM3 * 35.3147;
  const waterLiters = Math.round(cementKg * 0.45);

  return {
    warning: areaSqM <= 0 ? 'Dimensions must be greater than 0.' : undefined,
    metrics: [
      { key: 'area', label: 'Surface / Mortar Area', value: round1(areaSqM * 10.7639), format: 'decimal', unit: 'sq ft' },
      { key: 'dryVol', label: 'Dry Mortar Volume (Incl. 1.33× Factor)', value: round2(dryVolM3), format: 'decimal', unit: 'm³' },
      { key: 'bags', label: `Cement Bags (50 kg · 1:${params.mixRatioSand})`, value: cementBags50kg, format: 'integer', unit: 'bags', highlight: 'positive' },
      { key: 'cementKg', label: 'Cement Mass Required', value: Math.round(cementKg), format: 'integer', unit: 'kg' },
      { key: 'sandCuFt', label: 'Fine River Sand Volume', value: round1(sandCuFt), format: 'decimal', unit: 'cu ft' },
      { key: 'waterL', label: 'Clean Water (0.45 W/C Ratio)', value: waterLiters, format: 'integer', unit: 'L' },
    ],
  };
}

export function calculateSandVolume(params: {
  unitSystem: PropUnitSystem;
  length: number;
  width: number;
  depthFtOrM: number;
  bulkingAndWastagePct: number;
  densityKgPerM3: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const volM3 =
    toMeters(params.length, params.unitSystem) *
    toMeters(params.width, params.unitSystem) *
    toMeters(params.depthFtOrM, params.unitSystem);
  const adjustedM3 = volM3 * (1 + Math.max(0, params.bulkingAndWastagePct) / 100);
  const cuFt = adjustedM3 * 35.3147;
  const brass = cuFt / 100;
  const weightKg = adjustedM3 * params.densityKgPerM3;
  const metricTons = weightKg / 1000;

  return {
    warning: adjustedM3 <= 0 ? 'Enter positive volume dimensions.' : undefined,
    metrics: [
      { key: 'cuFt', label: 'Sand Volume (Cubic Feet)', value: round1(cuFt), format: 'decimal', unit: 'cu ft', highlight: 'positive' },
      { key: 'cuM', label: 'Sand Volume (Cubic Meters)', value: round2(adjustedM3), format: 'decimal', unit: 'm³' },
      { key: 'brass', label: 'Indian Construction Brass (100 cu ft)', value: round2(brass), format: 'decimal', unit: 'brass' },
      { key: 'tons', label: 'Estimated Sand Weight', value: round2(metricTons), format: 'decimal', unit: 'tons', highlight: 'positive' },
      { key: 'kg', label: 'Total Weight in Kilograms', value: Math.round(weightKg), format: 'integer', unit: 'kg' },
    ],
  };
}

export function calculateConcreteMix(params: {
  unitSystem: PropUnitSystem;
  length: number;
  width: number;
  thicknessInchesOrCm: number;
  grade: ConcreteGrade;
  wastagePct: number;
}): { metrics: FormattedMetricRow[] } {
  const thicknessM = params.unitSystem === 'imperial' ? params.thicknessInchesOrCm * 0.0254 : params.thicknessInchesOrCm / 100;
  const wetVolM3 = toMeters(params.length, params.unitSystem) * toMeters(params.width, params.unitSystem) * thicknessM;
  const wetWithWasteM3 = wetVolM3 * (1 + Math.max(0, params.wastagePct) / 100);
  const dryVolM3 = wetWithWasteM3 * 1.54;
  const cuYd = wetWithWasteM3 * 1.30795;
  const cuFt = wetWithWasteM3 * 35.3147;

  const ratios: Record<ConcreteGrade, [number, number, number]> = {
    M10: [1, 3, 6],
    M15: [1, 2, 4],
    M20: [1, 1.5, 3],
    M25: [1, 1, 2],
  };
  const [cPart, sPart, aPart] = ratios[params.grade];
  const sumParts = cPart + sPart + aPart;
  const cementKg = (dryVolM3 * (cPart / sumParts)) * 1440;
  const cementBags = Math.ceil(cementKg / 50);
  const sandCuFt = (dryVolM3 * (sPart / sumParts)) * 35.3147;
  const aggCuFt = (dryVolM3 * (aPart / sumParts)) * 35.3147;

  return {
    metrics: [
      { key: 'cuYd', label: 'Wet Concrete Volume (cu yd)', value: round2(cuYd), format: 'decimal', unit: 'cu yd', highlight: 'positive' },
      { key: 'cuM', label: 'Wet Concrete Volume (m³)', value: round2(wetWithWasteM3), format: 'decimal', unit: 'm³' },
      { key: 'cuFt', label: 'Wet Concrete Volume (cu ft)', value: round1(cuFt), format: 'decimal', unit: 'cu ft' },
      { key: 'bags', label: `Cement Bags (50 kg · ${params.grade} ${cPart}:${sPart}:${aPart})`, value: cementBags, format: 'integer', unit: 'bags', highlight: 'positive' },
      { key: 'sand', label: 'Fine Sand Required', value: round1(sandCuFt), format: 'decimal', unit: 'cu ft' },
      { key: 'agg', label: 'Coarse Aggregate (20mm)', value: round1(aggCuFt), format: 'decimal', unit: 'cu ft' },
    ],
  };
}

export function calculateAggregateEstimate(params: {
  unitSystem: PropUnitSystem;
  length: number;
  width: number;
  depthInchesOrCm: number;
  material: AggregateMaterial;
  compactionWastagePct: number;
}): { metrics: FormattedMetricRow[] } {
  const depthM = params.unitSystem === 'imperial' ? params.depthInchesOrCm * 0.0254 : params.depthInchesOrCm / 100;
  const baseVolM3 = toMeters(params.length, params.unitSystem) * toMeters(params.width, params.unitSystem) * depthM;
  const totalVolM3 = baseVolM3 * (1 + Math.max(0, params.compactionWastagePct) / 100);
  const cuYd = totalVolM3 * 1.30795;
  const cuFt = totalVolM3 * 35.3147;

  const densities: Record<AggregateMaterial, { label: string; kgM3: number }> = {
    gravel: { label: 'Crushed Gravel', kgM3: 1600 },
    pea_gravel: { label: 'Pea Gravel', kgM3: 1680 },
    limestone: { label: 'Crushed Limestone', kgM3: 1550 },
    basalt: { label: 'Crushed Basalt / Metal', kgM3: 1750 },
  };
  const info = densities[params.material];
  const kg = totalVolM3 * info.kgM3;
  const metricTons = kg / 1000;
  const shortTons = metricTons * 1.10231;

  return {
    metrics: [
      { key: 'volYd', label: 'Required Volume (Cubic Yards)', value: round2(cuYd), format: 'decimal', unit: 'cu yd', highlight: 'positive' },
      { key: 'volM3', label: 'Required Volume (Cubic Meters)', value: round2(totalVolM3), format: 'decimal', unit: 'm³' },
      { key: 'volFt', label: 'Required Volume (Cubic Feet)', value: round1(cuFt), format: 'decimal', unit: 'cu ft' },
      { key: 'tons', label: `${info.label} Weight (Metric Tons)`, value: round2(metricTons), format: 'decimal', unit: 'metric tons', highlight: 'positive' },
      { key: 'shortTons', label: 'US Short Tons', value: round2(shortTons), format: 'decimal', unit: 'US tons' },
      { key: 'kg', label: 'Weight in Kilograms', value: Math.round(kg), format: 'integer', unit: 'kg' },
    ],
  };
}

export function calculateExcavationVolume(params: {
  unitSystem: PropUnitSystem;
  length: number;
  width: number;
  depthFtOrM: number;
  swellPct: number;
  truckCapacityCuYd: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const bankVolM3 =
    toMeters(params.length, params.unitSystem) *
    toMeters(params.width, params.unitSystem) *
    toMeters(params.depthFtOrM, params.unitSystem);
  const bankCuFt = bankVolM3 * 35.3147;
  const bankCuYd = bankCuFt / 27;
  const looseCuYd = bankCuYd * (1 + Math.max(0, params.swellPct) / 100);
  const looseM3 = bankVolM3 * (1 + Math.max(0, params.swellPct) / 100);
  const truckLoads = params.truckCapacityCuYd > 0 ? Math.ceil(looseCuYd / params.truckCapacityCuYd) : 0;

  return {
    warning: bankVolM3 <= 0 ? 'Excavation dimensions must all be greater than 0.' : undefined,
    metrics: [
      { key: 'bankCuFt', label: 'In-Ground Bank Volume (cu ft)', value: round1(bankCuFt), format: 'decimal', unit: 'cu ft' },
      { key: 'bankCuYd', label: 'In-Ground Bank Volume (cu yd)', value: round2(bankCuYd), format: 'decimal', unit: 'cu yd' },
      { key: 'bankM3', label: 'In-Ground Bank Volume (m³)', value: round2(bankVolM3), format: 'decimal', unit: 'm³' },
      { key: 'looseYd', label: `Loose Swelled Soil (+${params.swellPct}% Swell)`, value: round2(looseCuYd), format: 'decimal', unit: 'cu yd', highlight: 'positive' },
      { key: 'looseM3', label: 'Loose Volume (m³)', value: round2(looseM3), format: 'decimal', unit: 'm³' },
      { key: 'trucks', label: `Estimated Dump Truck Loads (${params.truckCapacityCuYd} cu yd)`, value: truckLoads, format: 'integer', unit: 'loads' },
    ],
  };
}

export function calculateBrickWall(params: {
  unitSystem: PropUnitSystem;
  wallLength: number;
  wallHeight: number;
  wallThicknessInches: number;
  brickType: BrickStandard;
  openingsSqFt: number;
  wastagePct: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const grossAreaSqFt = toFeet(params.wallLength, params.unitSystem) * toFeet(params.wallHeight, params.unitSystem);
  const netAreaSqFt = Math.max(0, grossAreaSqFt - Math.max(0, params.openingsSqFt));
  const wallVolCuFt = netAreaSqFt * (Math.max(3, params.wallThicknessInches) / 12);
  const wallVolM3 = wallVolCuFt / 35.3147;

  // Bricks per m3 with 10mm mortar joint:
  // India standard (190x90x90 + 10mm = 200x100x100 = 500/m3), US modular (~625/m3), AAC block (600x200x150 = ~55/m3)
  const unitsPerM3 = params.brickType === 'india' ? 500 : params.brickType === 'us' ? 625 : 55;
  const netBricks = Math.ceil(wallVolM3 * unitsPerM3 * (1 + Math.max(0, params.wastagePct) / 100));
  const mortarRatioFraction = params.brickType === 'aac' ? 0.12 : 0.25;
  const dryMortarM3 = wallVolM3 * mortarRatioFraction * 1.33;
  const cementKg = (dryMortarM3 / 6) * 1440; // 1:5 masonry mortar
  const cementBags = Math.ceil(cementKg / 50);
  const sandCuFt = (dryMortarM3 * (5 / 6)) * 35.3147;

  return {
    warning: netAreaSqFt <= 0 ? 'Net wall area after door/window deductions is 0.' : undefined,
    metrics: [
      { key: 'netArea', label: 'Net Masonry Wall Area', value: round1(netAreaSqFt), format: 'decimal', unit: 'sq ft' },
      { key: 'bricksCount', label: params.brickType === 'aac' ? 'AAC Blocks Needed' : 'Bricks Required', value: netBricks, format: 'integer', unit: params.brickType === 'aac' ? 'blocks' : 'bricks', highlight: 'positive' },
      { key: 'cementBags', label: 'Mortar Cement (50 kg · 1:5)', value: cementBags, format: 'integer', unit: 'bags' },
      { key: 'sandCuFt', label: 'Mortar River Sand', value: round1(sandCuFt), format: 'decimal', unit: 'cu ft' },
    ],
  };
}

export function calculateTileEstimate(params: {
  unitSystem: PropUnitSystem;
  roomLength: number;
  roomWidth: number;
  tileLengthInOrMm: number;
  tileWidthInOrMm: number;
  tilesPerBox: number;
  wastagePct: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const areaSqFt = toFeet(params.roomLength, params.unitSystem) * toFeet(params.roomWidth, params.unitSystem);
  const singleTileSqFt =
    params.unitSystem === 'imperial'
      ? (params.tileLengthInOrMm * params.tileWidthInOrMm) / 144
      : ((params.tileLengthInOrMm * params.tileWidthInOrMm) / 1_000_000) * 10.7639;
  const validTile = singleTileSqFt > 0;
  const netTiles = validTile ? areaSqFt / singleTileSqFt : 0;
  const totalTiles = Math.ceil(netTiles * (1 + Math.max(0, params.wastagePct) / 100));
  const boxes = params.tilesPerBox > 0 ? Math.ceil(totalTiles / params.tilesPerBox) : totalTiles;
  const adhesiveBags20kg = Math.ceil(areaSqFt / 35); // ~35 sq ft per 20kg thinset bag

  return {
    warning: !validTile ? 'Tile dimensions must be greater than 0.' : undefined,
    metrics: [
      { key: 'floorArea', label: 'Total Tiling Area', value: round1(areaSqFt), format: 'decimal', unit: 'sq ft' },
      { key: 'tilesCount', label: `Total Tiles Needed (+${params.wastagePct}% Cut Waste)`, value: totalTiles, format: 'integer', unit: 'tiles', highlight: 'positive' },
      { key: 'boxes', label: `Tile Cartons / Boxes (${params.tilesPerBox}/box)`, value: boxes, format: 'integer', unit: 'boxes', highlight: 'positive' },
      { key: 'adhesive', label: 'Est. Thinset / Tile Adhesive (20 kg)', value: adhesiveBags20kg, format: 'integer', unit: 'bags' },
    ],
  };
}

export function calculatePaintQuantity(params: {
  unitSystem: PropUnitSystem;
  roomLength: number;
  roomWidth: number;
  wallHeight: number;
  includeFourWalls: boolean;
  includeCeiling: boolean;
  openingsDeductionSqFt: number;
  coats: number;
  coverageSqFtPerLiter: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const L = toFeet(params.roomLength, params.unitSystem);
  const W = toFeet(params.roomWidth, params.unitSystem);
  const H = toFeet(params.wallHeight, params.unitSystem);
  const wallArea = params.includeFourWalls ? 2 * (L + W) * H : L * W;
  const ceilingArea = params.includeCeiling && params.includeFourWalls ? L * W : 0;
  const netSqFt = Math.max(0, wallArea + ceilingArea - Math.max(0, params.openingsDeductionSqFt));
  const safeCov = Math.max(10, params.coverageSqFtPerLiter);
  const totalPaintLiters = (netSqFt * Math.max(1, params.coats)) / safeCov;
  const gallons = totalPaintLiters / 3.78541;
  const primerLiters = netSqFt / (safeCov * 1.15);

  return {
    warning: netSqFt <= 0 ? 'Net paintable area is 0 after subtracting doors/windows.' : undefined,
    metrics: [
      { key: 'areaSqFt', label: 'Net Paintable Surface Area', value: round1(netSqFt), format: 'decimal', unit: 'sq ft' },
      { key: 'liters', label: `Topcoat Paint Required (${params.coats} Coats)`, value: round1(totalPaintLiters), format: 'decimal', unit: 'L', highlight: 'positive' },
      { key: 'gallons', label: 'Topcoat Volume (US Gallons)', value: round2(gallons), format: 'decimal', unit: 'gal' },
      { key: 'primer', label: 'Recommended Primer (1 Coat)', value: round1(primerLiters), format: 'decimal', unit: 'L' },
    ],
  };
}

export function calculatePlasterEstimator(params: {
  unitSystem: PropUnitSystem;
  length: number;
  height: number;
  thicknessMm: number;
  mixRatioSand: number;
  materialAndLaborRatePerSqFt: number;
}): { metrics: FormattedMetricRow[] } {
  const areaSqFt = toFeet(params.length, params.unitSystem) * toFeet(params.height, params.unitSystem);
  const areaSqM = areaSqFt / 10.7639;
  const wetVolM3 = areaSqM * (params.thicknessMm / 1000) * 1.12; // 12% unevenness/wastage
  const dryVolM3 = wetVolM3 * 1.33;
  const totalParts = 1 + Math.max(1, params.mixRatioSand);
  const cementKg = (dryVolM3 / totalParts) * 1440;
  const cementBags = Math.ceil(cementKg / 50);
  const sandCuFt = ((dryVolM3 * params.mixRatioSand) / totalParts) * 35.3147;
  const totalEstimatedCost = areaSqFt * Math.max(0, params.materialAndLaborRatePerSqFt);

  return {
    metrics: [
      { key: 'areaSqFt', label: 'Plaster Wall Area', value: round1(areaSqFt), format: 'decimal', unit: 'sq ft' },
      { key: 'cementBags', label: `Cement Bags (50 kg · ${params.thicknessMm}mm 1:${params.mixRatioSand})`, value: cementBags, format: 'integer', unit: 'bags' },
      { key: 'sandCuFt', label: 'Plaster Sand Volume', value: round1(sandCuFt), format: 'decimal', unit: 'cu ft' },
      { key: 'estCost', label: 'Estimated Total Material + Labor Cost', value: Math.round(totalEstimatedCost), format: 'currency', highlight: 'positive' },
    ],
  };
}

export function calculateSteelRebarWeight(params: {
  diameterMm: number;
  rodLengthM: number;
  barCount: number;
  pricePerKg: number;
}): { metrics: FormattedMetricRow[] } {
  const weightPerMeterKg = (params.diameterMm * params.diameterMm) / 162;
  const weightPerBarKg = weightPerMeterKg * params.rodLengthM;
  const totalBars = Math.max(1, Math.round(params.barCount));
  const totalWeightKg = weightPerBarKg * totalBars;
  const metricTons = totalWeightKg / 1000;
  const totalCost = totalWeightKg * Math.max(0, params.pricePerKg);

  return {
    metrics: [
      { key: 'unitWt', label: `Unit Weight (${params.diameterMm} mm Rebar)`, value: round2(weightPerMeterKg), format: 'decimal', unit: 'kg/m' },
      { key: 'perBar', label: `Weight per Bar (${params.rodLengthM} m)`, value: round2(weightPerBarKg), format: 'decimal', unit: 'kg' },
      { key: 'totalKg', label: `Total Steel Weight (${totalBars} Bars)`, value: round2(totalWeightKg), format: 'decimal', unit: 'kg', highlight: 'positive' },
      { key: 'tons', label: 'Total Steel Weight (Metric Tons)', value: round2(metricTons), format: 'decimal', unit: 'tons' },
      { key: 'estCost', label: 'Estimated Steel Procurement Cost', value: Math.round(totalCost), format: 'currency' },
    ],
  };
}

export function calculateBuildingRemodelInterior(params: {
  mode: 'construction-cost-calculator' | 'home-renovation-calculator' | 'interior-cost-calculator';
  builtUpAreaSqFt: number;
  floors: number;
  ratePerSqFt: number;
  kitchenAndWardrobeAllowance: number;
  qualityTier: ConstructionQuality;
}): { metrics: FormattedMetricRow[]; breakdown: Array<{ label: string; amount: number; pct: number }> } {
  const area = Math.max(0, params.builtUpAreaSqFt);
  const tierMult = params.qualityTier === 'basic' ? 0.85 : params.qualityTier === 'standard' ? 1.0 : params.qualityTier === 'premium' ? 1.3 : 1.65;
  const effectiveArea = params.mode === 'construction-cost-calculator' ? area * Math.max(1, params.floors) : area;
  const baseWorkCost = effectiveArea * Math.max(0, params.ratePerSqFt) * tierMult;
  const extraAddOn = params.mode === 'construction-cost-calculator' ? 0 : Math.max(0, params.kitchenAndWardrobeAllowance);
  const grandTotal = baseWorkCost + extraAddOn;

  const breakdown =
    params.mode === 'construction-cost-calculator'
      ? [
          { label: 'Structure & Grey Work (40%)', amount: Math.round(grandTotal * 0.4), pct: 40 },
          { label: 'Finishing, Flooring & Windows (32%)', amount: Math.round(grandTotal * 0.32), pct: 32 },
          { label: 'MEP: Electrical & Plumbing (18%)', amount: Math.round(grandTotal * 0.18), pct: 18 },
          { label: 'Contingency Buffer (10%)', amount: Math.round(grandTotal * 0.1), pct: 10 },
        ]
      : params.mode === 'home-renovation-calculator'
        ? [
            { label: 'Flooring & Tiling (30%)', amount: Math.round(baseWorkCost * 0.3), pct: 30 },
            { label: 'Painting, Ceiling & Civil (25%)', amount: Math.round(baseWorkCost * 0.25), pct: 25 },
            { label: 'Plumbing & Electrical Upgrade (25%)', amount: Math.round(baseWorkCost * 0.25), pct: 25 },
            { label: 'Kitchen / Bath Fixtures Allowance', amount: Math.round(baseWorkCost * 0.2 + extraAddOn), pct: 20 },
          ]
        : [
            { label: 'Modular Kitchen & Wardrobes', amount: Math.round(extraAddOn + baseWorkCost * 0.35), pct: 45 },
            { label: 'False Ceiling & Lighting', amount: Math.round(baseWorkCost * 0.25), pct: 20 },
            { label: 'Painting, Wallpaper & Paneling', amount: Math.round(baseWorkCost * 0.2), pct: 17 },
            { label: 'Loose Furniture & Soft Furnishings', amount: Math.round(baseWorkCost * 0.2), pct: 18 },
          ];

  return {
    breakdown,
    metrics: [
      { key: 'effArea', label: 'Total Project Scope Area', value: Math.round(effectiveArea), format: 'integer', unit: 'sq ft' },
      { key: 'effRate', label: `Effective Rate (${params.qualityTier} Tier)`, value: round1(params.ratePerSqFt * tierMult), format: 'currency', unit: '/sq ft' },
      { key: 'totalCost', label: 'Estimated Total Project Budget', value: Math.round(grandTotal), format: 'currency', highlight: 'positive' },
    ],
  };
}
