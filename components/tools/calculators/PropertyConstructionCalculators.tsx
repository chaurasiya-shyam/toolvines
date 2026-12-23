'use client';

import { useRupeeDefaults } from '@/lib/hooks/useRupeeDefaults';
import { useMemo, useState, useEffect, useSyncExternalStore } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { RangeNumberField } from '@/components/tools/shared/RangeNumberField';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol, numberLocale } from '@/lib/currency-detection';
import { triggerDownload } from '@/lib/tool-utils';
import { buildMetricsCsvBlob, buildMetricsSummaryText, formatMetricValue, type FormattedMetricRow } from '@/lib/calculators/metric-format';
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
  type AggregateMaterial,
  type BrickStandard,
  type ConcreteGrade,
  type ConstructionQuality,
  type PropUnitSystem,
} from '@/lib/calculators/property-construction-math';
import {
  calculateDownPaymentPlan,
  calculateMortgageAndLoanEmi,
  calculatePropertyAppreciationSchedule,
  calculatePropertyTax,
  calculateRentalYieldAnalysis,
} from '@/lib/calculators/property-finance-math';
import { Download, RotateCcw } from 'lucide-react';
import { triggerNavigationProgress } from '@/components/navigation-progress';

type PropTab =
  | 'home-loan-emi-calculator' | 'property-tax-calculator' | 'rent-vs-buy-calculator' | 'down-payment-calculator'
  | 'mortgage-calculator' | 'rental-yield-calculator' | 'property-appreciation-calculator' | 'construction-cost-calculator'
  | 'home-renovation-calculator' | 'interior-cost-calculator' | 'concrete-calculator' | 'cement-calculator'
  | 'sand-calculator' | 'brick-calculator' | 'tile-calculator' | 'paint-calculator'
  | 'steel-weight-calculator' | 'excavation-calculator' | 'plaster-calculator' | 'aggregate-calculator';

const FINANCE_TABS: PropTab[] = [
  'home-loan-emi-calculator',
  'mortgage-calculator',
  'property-tax-calculator',
  'down-payment-calculator',
  'rental-yield-calculator',
  'property-appreciation-calculator',
];

function safeNumParam(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default function PropertyConstructionCalculators({ tool }: ToolRendererProps) {
  const searchParams = useSearchParams();
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<PropTab>(() => (tool?.id as PropTab) || 'home-loan-emi-calculator');
  const router = useRouter();

  const currencySymbol = useSyncExternalStore(
    () => () => {},
    () => getLocalCurrencySymbol(),
    () => '₹'
  );

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as PropTab);
  }

  // Real Estate / Loan / Tax / Down Payment / Rental Inputs
  const [price, setPrice] = useState<number>(() => safeNumParam(searchParams.get('p'), 500000));
  const [downPaymentPct, setDownPaymentPct] = useState<number>(() => safeNumParam(searchParams.get('dp'), 20));
  const [interestRate, setInterestRate] = useState<number>(() => safeNumParam(searchParams.get('ir'), 7.5));
  const [loanTerm, setLoanTerm] = useState<number>(() => safeNumParam(searchParams.get('lt'), 20));
  const [monthlyRent, setMonthlyRent] = useState<number>(() => safeNumParam(searchParams.get('mr'), 2200));
  const [extraPrepayment, setExtraPrepayment] = useState<number>(0);

  // Tax / Down Payment / Appreciation / Rental Extra Controls
  const [propTaxRatePct, setPropTaxRatePct] = useState<number>(1.2);
  const [assessmentRatioPct, setAssessmentRatioPct] = useState<number>(100);
  const [homesteadExemption, setHomesteadExemption] = useState<number>(0);
  const [annualInsurance, setAnnualInsurance] = useState<number>(1400);
  const [monthlyHoa, setMonthlyHoa] = useState<number>(150);
  const [closingCostPct, setClosingCostPct] = useState<number>(3.0);
  const [currentSavings, setCurrentSavings] = useState<number>(25000);
  const [monthlySavings, setMonthlySavings] = useState<number>(2000);
  const [annualExpenses, setAnnualExpenses] = useState<number>(3200);
  const [vacancyRatePct, setVacancyRatePct] = useState<number>(5);
  const [appreciationRatePct, setAppreciationRatePct] = useState<number>(6.0);
  const [sellingCostPct, setSellingCostPct] = useState<number>(5.0);

  // Building / Remodel / Interior Inputs
  const [builtUpArea, setBuiltUpArea] = useState<number>(1200);
  const [floorsCount, setFloorsCount] = useState<number>(2);
  const [costPerSqFt, setCostPerSqFt] = useState<number>(1600);
  const [qualityTier, setQualityTier] = useState<ConstructionQuality>('standard');
  const [kitchenWardrobeCost, setKitchenWardrobeCost] = useState<number>(150000);

  // Construction Materials Inputs
  const [unitSystem, setUnitSystem] = useState<PropUnitSystem>('imperial');
  const [length, setLength] = useState<number>(20);
  const [width, setWidth] = useState<number>(12);
  const [depthOrThickness, setDepthOrThickness] = useState<number>(6);
  const [mixRatioSand, setMixRatioSand] = useState<number>(4);
  const [wastagePct, setWastagePct] = useState<number>(10);
  const [concreteGrade, setConcreteGrade] = useState<ConcreteGrade>('M20');
  const [aggregateMat, setAggregateMat] = useState<AggregateMaterial>('gravel');
  const [brickStandard, setBrickStandard] = useState<BrickStandard>('india');
  const [openingsSqFt, setOpeningsSqFt] = useState<number>(25);

  // Tiles / Paint / Plaster / Steel / Excavation Extras
  const [tileW, setTileW] = useState<number>(24);
  const [tileL, setTileL] = useState<number>(24);
  const [tilesPerBox, setTilesPerBox] = useState<number>(4);
  const [includeFourWalls, setIncludeFourWalls] = useState<boolean>(true);
  const [includeCeiling, setIncludeCeiling] = useState<boolean>(true);
  const [wallHeight, setWallHeight] = useState<number>(10);
  const [paintCoats, setPaintCoats] = useState<number>(2);
  const [paintCoverage, setPaintCoverage] = useState<number>(110);
  const [plasterRateSqFt, setPlasterRateSqFt] = useState<number>(45);
  const [rebarDiameterMm, setRebarDiameterMm] = useState<number>(12);
  const [rebarLengthM, setRebarLengthM] = useState<number>(12);
  const [rebarBarCount, setRebarBarCount] = useState<number>(20);
  const [rebarPriceKg, setRebarPriceKg] = useState<number>(68);
  const [soilSwellPct, setSoilSwellPct] = useState<number>(20);

  useRupeeDefaults(() => {
    // Keep the amounts from a shared link.
    if (['p', 'dp', 'ir', 'lt', 'mr'].some((key) => searchParams.has(key))) return;
    setPrice(6000000);
    setInterestRate(8.5);
    setMonthlyRent(18000);
    setPropTaxRatePct(0.2);
    setAnnualInsurance(6000);
    setMonthlyHoa(2500);
    setClosingCostPct(7);
    setCurrentSavings(400000);
    setMonthlySavings(40000);
    setAnnualExpenses(30000);
    setSellingCostPct(2);
  });

  useEffect(() => {
    if (!FINANCE_TABS.includes(activeTab)) return;
    const params = new URLSearchParams();
    params.set('p', String(price));
    params.set('dp', String(downPaymentPct));
    params.set('ir', String(interestRate));
    params.set('lt', String(loanTerm));
    if (activeTab === 'rental-yield-calculator') params.set('mr', String(monthlyRent));
    router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false });
  }, [price, downPaymentPct, interestRate, loanTerm, monthlyRent, activeTab, router]);

  const computed = useMemo(() => {
    switch (activeTab) {
      case 'home-loan-emi-calculator':
      case 'mortgage-calculator':
        return calculateMortgageAndLoanEmi({
          isMortgage: activeTab === 'mortgage-calculator',
          price,
          downPaymentPct,
          interestRatePct: interestRate,
          loanTermYears: loanTerm,
          extraPrepaymentMonthly: extraPrepayment,
          annualTaxRatePct: propTaxRatePct,
          annualInsurance,
          monthlyHoa,
        });
      case 'property-tax-calculator':
        return calculatePropertyTax({
          marketValue: price,
          taxRatePct: propTaxRatePct,
          assessmentRatioPct,
          exemptionAmount: homesteadExemption,
        });
      case 'down-payment-calculator':
        return calculateDownPaymentPlan({
          homePrice: price,
          downPaymentPct,
          closingCostPct,
          currentSavings,
          monthlySavings,
        });
      case 'rental-yield-calculator':
        return calculateRentalYieldAnalysis({
          propertyPrice: price,
          monthlyRent,
          annualExpenses,
          vacancyRatePct,
          downPaymentPct,
          interestRatePct: interestRate,
          loanTermYears: loanTerm,
        });
      case 'property-appreciation-calculator':
        return calculatePropertyAppreciationSchedule({
          purchasePrice: price,
          annualAppreciationPct: appreciationRatePct,
          holdingYears: loanTerm,
          sellingClosingCostPct: sellingCostPct,
        });
      case 'construction-cost-calculator':
      case 'home-renovation-calculator':
      case 'interior-cost-calculator':
        return calculateBuildingRemodelInterior({
          mode: activeTab,
          builtUpAreaSqFt: builtUpArea,
          floors: floorsCount,
          ratePerSqFt: costPerSqFt,
          kitchenAndWardrobeAllowance: kitchenWardrobeCost,
          qualityTier,
        });
      case 'cement-calculator':
        return calculateCementMortar({
          unitSystem,
          length,
          width,
          thicknessMm: depthOrThickness,
          mixRatioSand,
          wastagePct,
        });
      case 'sand-calculator':
        return calculateSandVolume({
          unitSystem,
          length,
          width,
          depthFtOrM: depthOrThickness,
          bulkingAndWastagePct: wastagePct,
          densityKgPerM3: 1600,
        });
      case 'concrete-calculator':
        return calculateConcreteMix({
          unitSystem,
          length,
          width,
          thicknessInchesOrCm: depthOrThickness,
          grade: concreteGrade,
          wastagePct,
        });
      case 'aggregate-calculator':
        return calculateAggregateEstimate({
          unitSystem,
          length,
          width,
          depthInchesOrCm: depthOrThickness,
          material: aggregateMat,
          compactionWastagePct: wastagePct,
        });
      case 'excavation-calculator':
        return calculateExcavationVolume({
          unitSystem,
          length,
          width,
          depthFtOrM: depthOrThickness,
          swellPct: soilSwellPct,
          truckCapacityCuYd: 10,
        });
      case 'brick-calculator':
        return calculateBrickWall({
          unitSystem,
          wallLength: length,
          wallHeight: width,
          wallThicknessInches: depthOrThickness,
          brickType: brickStandard,
          openingsSqFt,
          wastagePct,
        });
      case 'tile-calculator':
        return calculateTileEstimate({
          unitSystem,
          roomLength: length,
          roomWidth: width,
          tileLengthInOrMm: tileL,
          tileWidthInOrMm: tileW,
          tilesPerBox,
          wastagePct,
        });
      case 'paint-calculator':
        return calculatePaintQuantity({
          unitSystem,
          roomLength: length,
          roomWidth: width,
          wallHeight,
          includeFourWalls,
          includeCeiling,
          openingsDeductionSqFt: openingsSqFt,
          coats: paintCoats,
          coverageSqFtPerLiter: paintCoverage,
        });
      case 'plaster-calculator':
        return calculatePlasterEstimator({
          unitSystem,
          length,
          height: width,
          thicknessMm: depthOrThickness,
          mixRatioSand,
          materialAndLaborRatePerSqFt: plasterRateSqFt,
        });
      case 'steel-weight-calculator':
        return calculateSteelRebarWeight({
          diameterMm: rebarDiameterMm,
          rodLengthM: rebarLengthM,
          barCount: rebarBarCount,
          pricePerKg: rebarPriceKg,
        });
      default:
        return { metrics: [] as FormattedMetricRow[] };
    }
  }, [
    activeTab,
    price,
    downPaymentPct,
    interestRate,
    loanTerm,
    extraPrepayment,
    propTaxRatePct,
    annualInsurance,
    monthlyHoa,
    assessmentRatioPct,
    homesteadExemption,
    closingCostPct,
    currentSavings,
    monthlySavings,
    monthlyRent,
    annualExpenses,
    vacancyRatePct,
    appreciationRatePct,
    sellingCostPct,
    builtUpArea,
    floorsCount,
    costPerSqFt,
    kitchenWardrobeCost,
    qualityTier,
    unitSystem,
    length,
    width,
    depthOrThickness,
    mixRatioSand,
    wastagePct,
    concreteGrade,
    aggregateMat,
    soilSwellPct,
    brickStandard,
    openingsSqFt,
    tileL,
    tileW,
    tilesPerBox,
    wallHeight,
    includeFourWalls,
    includeCeiling,
    paintCoats,
    paintCoverage,
    plasterRateSqFt,
    rebarDiameterMm,
    rebarLengthM,
    rebarBarCount,
    rebarPriceKg,
  ]);

  const metricsList: FormattedMetricRow[] = 'metrics' in computed ? computed.metrics : [];
  const copyText = useMemo(
    () => buildMetricsSummaryText(tool?.name || activeTab, metricsList, currencySymbol),
    [tool?.name, activeTab, metricsList, currencySymbol],
  );

  const isFinancialTab = FINANCE_TABS.includes(activeTab);
  const isRemodelOrBuildTab = ['construction-cost-calculator', 'home-renovation-calculator', 'interior-cost-calculator'].includes(activeTab);
  const lenUnit = unitSystem === 'imperial' ? 'ft' : 'm';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl">
        {(
          [
            ['home-loan-emi-calculator', '🏠 Loan EMI'],
            ['property-tax-calculator', '🏛️ Prop Tax'],
            ['rent-vs-buy-calculator', '⚖️ Rent vs Buy'],
            ['down-payment-calculator', '💰 Down Pay'],
            ['mortgage-calculator', '🏦 Mortgage'],
            ['rental-yield-calculator', '📈 Rental Yield'],
            ['property-appreciation-calculator', '📈 Appreciation'],
            ['construction-cost-calculator', '🏗️ Build Cost'],
            ['home-renovation-calculator', '🛠️ Remodel'],
            ['interior-cost-calculator', '🛋️ Interior'],
            ['concrete-calculator', '🧱 Concrete'],
            ['cement-calculator', '🧱 Cement'],
            ['sand-calculator', '🏜️ Sand'],
            ['brick-calculator', '🧱 Bricks'],
            ['tile-calculator', '⏹️ Tiles'],
            ['paint-calculator', '🎨 Paint'],
            ['steel-weight-calculator', '⛓️ Rebar Steel'],
            ['excavation-calculator', '🚜 Excavation'],
            ['plaster-calculator', '🧱 Plaster'],
            ['aggregate-calculator', '💎 Aggregate'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              triggerNavigationProgress('Opening...');
              router.push('/tools/' + tab);
            }}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === tab
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">Calculator Inputs</h3>
            {!isFinancialTab && !isRemodelOrBuildTab && activeTab !== 'steel-weight-calculator' && (
              <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                {(['imperial', 'metric'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnitSystem(u)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer ${
                      unitSystem === u ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    {u === 'imperial' ? 'ft / in' : 'm / cm'}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {/* Financial Property Tabs */}
            {isFinancialTab && (
              <>
                <RangeNumberField
                  id="prop-price-input"
                  label={`Property Value (${currencySymbol})`}
                  value={price}
                  onChange={setPrice}
                  min={10000}
                  sliderMax={15000000}
                  step={5000}
                  prefix={currencySymbol}
                />

                {['home-loan-emi-calculator', 'mortgage-calculator', 'down-payment-calculator', 'rental-yield-calculator'].includes(activeTab) && (
                  <RangeNumberField
                    id="down-payment"
                    label="Down Payment (%)"
                    value={downPaymentPct}
                    onChange={setDownPaymentPct}
                    min={0}
                    max={95}
                    sliderMax={80}
                    step={1}
                    suffix="%"
                  />
                )}

                {['home-loan-emi-calculator', 'mortgage-calculator', 'rental-yield-calculator'].includes(activeTab) && (
                  <div className="grid grid-cols-2 gap-3">
                    <RangeNumberField id="loan-rate-input" label="Interest Rate (%)" value={interestRate} onChange={setInterestRate} min={0} max={25} sliderMax={18} step={0.1} suffix="%" />
                    <RangeNumberField id="loan-term-input" label="Loan Tenure (Years)" value={loanTerm} onChange={setLoanTerm} min={1} max={40} sliderMax={35} step={1} suffix="yr" allowDecimal={false} />
                  </div>
                )}

                {['home-loan-emi-calculator', 'mortgage-calculator'].includes(activeTab) && (
                  <RangeNumberField id="extra-prepay-input" label={`Extra Monthly Prepayment (${currencySymbol})`} value={extraPrepayment} onChange={setExtraPrepayment} min={0} sliderMax={50000} step={100} prefix={currencySymbol} />
                )}

                {activeTab === 'mortgage-calculator' && (
                  <div className="grid grid-cols-3 gap-2">
                    <RangeNumberField id="mort-tax-pct" label="Tax Rate %" value={propTaxRatePct} onChange={setPropTaxRatePct} min={0} max={10} sliderMax={5} step={0.1} suffix="%" />
                    <RangeNumberField id="mort-ins" label="Ins. / Yr" value={annualInsurance} onChange={setAnnualInsurance} min={0} sliderMax={10000} step={100} prefix={currencySymbol} />
                    <RangeNumberField id="mort-hoa" label="HOA / Mo" value={monthlyHoa} onChange={setMonthlyHoa} min={0} sliderMax={2000} step={25} prefix={currencySymbol} />
                  </div>
                )}

                {activeTab === 'property-tax-calculator' && (
                  <>
                    <RangeNumberField id="tax-rate-input" label="Local Property Tax Rate (%)" value={propTaxRatePct} onChange={setPropTaxRatePct} min={0.05} max={10} sliderMax={5} step={0.05} suffix="%" />
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="tax-assess-ratio" label="Assessment Ratio (%)" value={assessmentRatioPct} onChange={setAssessmentRatioPct} min={10} max={100} sliderMax={100} suffix="%" />
                      <RangeNumberField id="tax-exempt-input" label="Homestead Exemption" value={homesteadExemption} onChange={setHomesteadExemption} min={0} sliderMax={200000} step={1000} prefix={currencySymbol} />
                    </div>
                  </>
                )}

                {activeTab === 'down-payment-calculator' && (
                  <>
                    <RangeNumberField id="closing-cost-pct" label="Est. Closing / Stamp Duty (%)" value={closingCostPct} onChange={setClosingCostPct} min={0} max={15} sliderMax={12} step={0.25} suffix="%" />
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="current-savings-input" label="Current Savings" value={currentSavings} onChange={setCurrentSavings} min={0} sliderMax={1000000} step={1000} prefix={currencySymbol} />
                      <RangeNumberField id="monthly-savings-input" label="Monthly Savings" value={monthlySavings} onChange={setMonthlySavings} min={0} sliderMax={100000} step={250} prefix={currencySymbol} />
                    </div>
                  </>
                )}

                {activeTab === 'rental-yield-calculator' && (
                  <>
                    <RangeNumberField id="monthly-rent" label={`Monthly Gross Rent (${currencySymbol})`} value={monthlyRent} onChange={setMonthlyRent} min={100} sliderMax={100000} step={100} prefix={currencySymbol} />
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="annual-expenses-input" label="Annual Operating Costs" value={annualExpenses} onChange={setAnnualExpenses} min={0} sliderMax={200000} step={250} prefix={currencySymbol} />
                      <RangeNumberField id="vacancy-rate-input" label="Vacancy Allowance (%)" value={vacancyRatePct} onChange={setVacancyRatePct} min={0} max={50} sliderMax={25} suffix="%" />
                    </div>
                  </>
                )}

                {activeTab === 'property-appreciation-calculator' && (
                  <>
                    <RangeNumberField id="appreciation-rate-input" label="Annual Appreciation Rate (%)" value={appreciationRatePct} onChange={setAppreciationRatePct} min={-10} max={30} sliderMax={20} sliderMin={-5} step={0.25} suffix="%" />
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="holding-years-input" label="Holding Period (Years)" value={loanTerm} onChange={setLoanTerm} min={1} max={40} sliderMax={30} step={1} suffix="yr" allowDecimal={false} />
                      <RangeNumberField id="selling-cost-pct" label="Selling Cost (%)" value={sellingCostPct} onChange={setSellingCostPct} min={0} max={15} sliderMax={12} step={0.5} suffix="%" />
                    </div>
                  </>
                )}
              </>
            )}

            {/* Construction / Remodel / Interior Estimators (Now Real Inputs!) */}
            {isRemodelOrBuildTab && (
              <>
                <RangeNumberField id="build-area-input" label="Floor / Built-Up Area (sq ft)" value={builtUpArea} onChange={setBuiltUpArea} min={50} sliderMax={15000} step={50} suffix="sq ft" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="quality-tier-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Specification Tier</label>
                    <select id="quality-tier-select" value={qualityTier} onChange={(e) => setQualityTier(e.target.value as ConstructionQuality)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2">
                      <option value="basic">Basic Economy (0.85×)</option>
                      <option value="standard">Standard Grade (1.0×)</option>
                      <option value="premium">Premium Finish (1.3×)</option>
                      <option value="luxury">Luxury Bespoke (1.65×)</option>
                    </select>
                  </div>
                  <RangeNumberField id="build-rate-input" label={`Base Rate (${currencySymbol}/sq ft)`} value={costPerSqFt} onChange={setCostPerSqFt} min={10} sliderMax={10000} step={25} prefix={currencySymbol} />
                </div>
                {activeTab === 'construction-cost-calculator' ? (
                  <RangeNumberField id="build-floors-input" label="Number of Floors" value={floorsCount} onChange={setFloorsCount} min={1} max={20} sliderMax={10} allowDecimal={false} />
                ) : (
                  <RangeNumberField id="kitchen-wardrobe-input" label={`Modular Kitchen / Fixtures Add-On (${currencySymbol})`} value={kitchenWardrobeCost} onChange={setKitchenWardrobeCost} min={0} sliderMax={1000000} step={1000} prefix={currencySymbol} />
                )}
              </>
            )}

            {/* Steel Rebar Calculator */}
            {activeTab === 'steel-weight-calculator' && (
              <>
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Standard Bar Diameter (mm)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[6, 8, 10, 12, 16, 20, 25, 32].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setRebarDiameterMm(d)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          rebarDiameterMm === d ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {d} mm
                      </button>
                    ))}
                  </div>
                </div>
                <RangeNumberField id="rebar-len-input" label="Single Rod Length (meters)" value={rebarLengthM} onChange={setRebarLengthM} min={0.5} sliderMax={24} step={0.5} suffix="m" />
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="rebar-count-input" label="Number of Bars" value={rebarBarCount} onChange={setRebarBarCount} min={1} sliderMax={500} allowDecimal={false} />
                  <RangeNumberField id="rebar-price-input" label={`Steel Rate (${currencySymbol}/kg)`} value={rebarPriceKg} onChange={setRebarPriceKg} min={0} sliderMax={200} prefix={currencySymbol} />
                </div>
              </>
            )}

            {/* Masonry / Slab / Paint / Tile / Sand / Cement / Excavation Materials */}
            {!isFinancialTab && !isRemodelOrBuildTab && activeTab !== 'steel-weight-calculator' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="mat-length-input" label={`Length (${lenUnit})`} value={length} onChange={setLength} min={1} sliderMax={500} step={0.5} suffix={lenUnit} />
                  <RangeNumberField
                    id="mat-width-input"
                    label={`${['brick-calculator', 'plaster-calculator'].includes(activeTab) ? 'Wall Height' : 'Width'} (${lenUnit})`}
                    value={width}
                    onChange={setWidth}
                    min={1}
                    sliderMax={500}
                    step={0.5}
                    suffix={lenUnit}
                  />
                </div>

                {['concrete-calculator', 'aggregate-calculator'].includes(activeTab) && (
                  <RangeNumberField
                    id="mat-depth-input"
                    label={`Slab / Layer Thickness (${unitSystem === 'imperial' ? 'in' : 'cm'})`}
                    value={depthOrThickness}
                    onChange={setDepthOrThickness}
                    min={1}
                    sliderMax={72}
                    step={0.5}
                    suffix={unitSystem === 'imperial' ? 'in' : 'cm'}
                  />
                )}

                {['sand-calculator', 'excavation-calculator'].includes(activeTab) && (
                  <RangeNumberField
                    id="mat-depth-large"
                    label={`Excavation / Fill Depth (${lenUnit})`}
                    value={depthOrThickness}
                    onChange={setDepthOrThickness}
                    min={0.5}
                    sliderMax={100}
                    step={0.5}
                    suffix={lenUnit}
                  />
                )}

                {['cement-calculator', 'plaster-calculator'].includes(activeTab) && (
                  <div className="grid grid-cols-2 gap-3">
                    <RangeNumberField
                      id="mortar-thick-mm"
                      label="Mortar / Plaster Thickness (mm)"
                      value={depthOrThickness}
                      onChange={setDepthOrThickness}
                      min={6}
                      max={100}
                      sliderMax={50}
                      suffix="mm"
                      presets={[{ label: '12mm', value: 12 }, { label: '15mm', value: 15 }, { label: '20mm', value: 20 }]}
                    />
                    <div>
                      <label htmlFor="mix-ratio-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Cement : Sand Mix</label>
                      <select id="mix-ratio-select" value={mixRatioSand} onChange={(e) => setMixRatioSand(Number(e.target.value))} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2">
                        <option value={3}>1 : 3 (Rich Structural)</option>
                        <option value={4}>1 : 4 (Standard Plaster/Masonry)</option>
                        <option value={5}>1 : 5 (Internal Brickwork)</option>
                        <option value={6}>1 : 6 (Partition Masonry)</option>
                      </select>
                    </div>
                  </div>
                )}

                {activeTab === 'plaster-calculator' && (
                  <RangeNumberField id="plaster-rate-input" label={`Material + Labor Rate (${currencySymbol}/sq ft)`} value={plasterRateSqFt} onChange={setPlasterRateSqFt} min={0} sliderMax={300} prefix={currencySymbol} />
                )}

                {activeTab === 'concrete-calculator' && (
                  <div>
                    <label htmlFor="concrete-grade-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Concrete Mix Grade</label>
                    <select id="concrete-grade-select" value={concreteGrade} onChange={(e) => setConcreteGrade(e.target.value as ConcreteGrade)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2">
                      <option value="M10">M10 (1 : 3 : 6 · Footings / Bed)</option>
                      <option value="M15">M15 (1 : 2 : 4 · Driveways / Paths)</option>
                      <option value="M20">M20 (1 : 1.5 : 3 · RCC Slabs & Beams)</option>
                      <option value="M25">M25 (1 : 1 : 2 · Heavy Columns)</option>
                    </select>
                  </div>
                )}

                {activeTab === 'aggregate-calculator' && (
                  <div>
                    <label htmlFor="aggregate-mat-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Aggregate Material Density</label>
                    <select id="aggregate-mat-select" value={aggregateMat} onChange={(e) => setAggregateMat(e.target.value as AggregateMaterial)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2">
                      <option value="gravel">Crushed Gravel (~1600 kg/m³)</option>
                      <option value="pea_gravel">Pea Gravel (~1680 kg/m³)</option>
                      <option value="limestone">Crushed Limestone (~1550 kg/m³)</option>
                      <option value="basalt">Basalt Stone Metal (~1750 kg/m³)</option>
                    </select>
                  </div>
                )}

                {activeTab === 'brick-calculator' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="brick-std-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Masonry Unit Standard</label>
                        <select id="brick-std-select" value={brickStandard} onChange={(e) => setBrickStandard(e.target.value as BrickStandard)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2">
                          <option value="india">India Clay Brick (190×90×90mm)</option>
                          <option value="us">US Modular Brick</option>
                          <option value="aac">AAC Light Block (600×200×150mm)</option>
                        </select>
                      </div>
                      <RangeNumberField id="brick-thick-in" label="Wall Thickness (in)" value={depthOrThickness} onChange={setDepthOrThickness} min={4} max={24} sliderMax={18} suffix="in" presets={[{ label: '4.5"', value: 4.5 }, { label: '9"', value: 9 }]} />
                    </div>
                    <RangeNumberField id="brick-openings" label="Door / Window Deduction (sq ft)" value={openingsSqFt} onChange={setOpeningsSqFt} min={0} sliderMax={200} suffix="sq ft" />
                  </>
                )}

                {activeTab === 'tile-calculator' && (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        ['12×12 in', 12, 12],
                        ['24×24 in', 24, 24],
                        ['24×48 in', 24, 48],
                        ['600×600 mm', 600, 600],
                      ].map(([lbl, w, l]) => (
                        <button
                          key={lbl as string}
                          type="button"
                          onClick={() => {
                            if ((lbl as string).includes('mm')) setUnitSystem('metric');
                            else setUnitSystem('imperial');
                            setTileW(w as number);
                            setTileL(l as number);
                          }}
                          className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold cursor-pointer"
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <RangeNumberField id="tile-w-in" label={`Tile W (${unitSystem === 'imperial' ? 'in' : 'mm'})`} value={tileW} onChange={setTileW} min={2} sliderMax={1200} />
                      <RangeNumberField id="tile-l-in" label={`Tile L (${unitSystem === 'imperial' ? 'in' : 'mm'})`} value={tileL} onChange={setTileL} min={2} sliderMax={1200} />
                      <RangeNumberField id="tiles-box" label="Tiles / Box" value={tilesPerBox} onChange={setTilesPerBox} min={1} sliderMax={20} allowDecimal={false} />
                    </div>
                  </>
                )}

                {activeTab === 'paint-calculator' && (
                  <>
                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input type="checkbox" checked={includeFourWalls} onChange={(e) => setIncludeFourWalls(e.target.checked)} className="rounded accent-indigo-600" />
                        4 Room Walls (Perimeter × Height)
                      </label>
                      {includeFourWalls && (
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                          <input type="checkbox" checked={includeCeiling} onChange={(e) => setIncludeCeiling(e.target.checked)} className="rounded accent-indigo-600" />
                          Include Ceiling
                        </label>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {includeFourWalls && <RangeNumberField id="paint-h" label={`Height (${lenUnit})`} value={wallHeight} onChange={setWallHeight} min={5} sliderMax={30} />}
                      <RangeNumberField id="paint-coats" label="Coats" value={paintCoats} onChange={setPaintCoats} min={1} max={5} sliderMax={4} allowDecimal={false} />
                      <RangeNumberField id="paint-cov" label="sq ft / Liter" value={paintCoverage} onChange={setPaintCoverage} min={40} sliderMax={180} />
                    </div>
                    <RangeNumberField id="paint-openings" label="Doors & Windows Deduction (sq ft)" value={openingsSqFt} onChange={setOpeningsSqFt} min={0} sliderMax={200} suffix="sq ft" />
                  </>
                )}

                {activeTab === 'excavation-calculator' ? (
                  <RangeNumberField id="soil-swell" label="Soil Bulking / Swell Factor (%)" value={soilSwellPct} onChange={setSoilSwellPct} min={0} max={50} sliderMax={40} suffix="%" />
                ) : activeTab !== 'paint-calculator' && activeTab !== 'plaster-calculator' && (
                  <RangeNumberField id="mat-wastage" label="Cutting / Handling Wastage (%)" value={wastagePct} onChange={setWastagePct} min={0} max={35} sliderMax={25} suffix="%" />
                )}
              </>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-slate-900 dark:to-indigo-950/30 p-6 shadow-xs h-full flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Calculated Metrics</span>
                {metricsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerDownload(buildMetricsCsvBlob(metricsList, currencySymbol), `${activeTab}-estimate.csv`)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    <Download className="h-3 w-3" /> Export CSV
                  </button>
                )}
              </div>

              {'warning' in computed && typeof computed.warning === 'string' && computed.warning && (
                <StatusBadge type="error">{computed.warning}</StatusBadge>
              )}

              <div className="space-y-2.5 text-xs">
                {metricsList.map((row) => (
                  <div key={row.key} className="flex justify-between items-center border-b border-indigo-100/60 dark:border-slate-800 pb-2">
                    <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                    <span
                      className={`font-bold tabular-nums ${
                        row.highlight === 'positive'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : row.highlight === 'danger'
                            ? 'text-rose-600 dark:text-rose-400'
                            : row.highlight === 'warning'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {formatMetricValue(row, currencySymbol)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Project Cost Breakdown (Build / Remodel / Interior) */}
              {isRemodelOrBuildTab && 'breakdown' in computed && (() => {
                const buildRes = computed as ReturnType<typeof calculateBuildingRemodelInterior>;
                return (
                  <div className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-[11px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200 block">Estimated Itemized Cost Split</span>
                    {buildRes.breakdown.map((b) => (
                      <div key={b.label} className="space-y-1">
                        <div className="flex justify-between text-slate-600 dark:text-slate-300">
                          <span>{b.label}</span>
                          <span className="font-bold">{currencySymbol}{b.amount.toLocaleString(numberLocale(currencySymbol))}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${b.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Appreciation Yearly Table */}
              {activeTab === 'property-appreciation-calculator' && 'schedule' in computed && (() => {
                const apprRes = computed as ReturnType<typeof calculatePropertyAppreciationSchedule>;
                return (
                  <div tabIndex={0} role="region" aria-label="Year by year value" className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 max-h-48 overflow-y-auto text-[11px]">
                    <div className="font-bold text-slate-700 dark:text-slate-200 mb-2">Year-by-Year Property Equity Schedule</div>
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-400">
                          <th className="py-1">Year</th>
                          <th className="py-1 text-right">Property Value</th>
                          <th className="py-1 text-right">Cumulative Gain</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {apprRes.schedule.map((row) => (
                          <tr key={row.year}>
                            <td className="py-1 font-mono">Yr {row.year}</td>
                            <td className="py-1 text-right font-bold">{currencySymbol}{row.propertyValue.toLocaleString(numberLocale(currencySymbol))}</td>
                            <td className="py-1 text-right text-emerald-600">+{currencySymbol}{row.equityGain.toLocaleString(numberLocale(currencySymbol))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {/* Payment Split for Loans */}
              {['home-loan-emi-calculator', 'mortgage-calculator'].includes(activeTab) && 'totalPayment' in computed && (() => {
                const loanRes = computed as ReturnType<typeof calculateMortgageAndLoanEmi>;
                if (loanRes.totalPayment <= 0) return null;
                return (
                  <div className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 text-[11px]">
                    <div className="flex justify-between font-bold text-slate-600 dark:text-slate-300">
                      <span>Principal vs Interest</span>
                      <span>{((loanRes.principal / loanRes.totalPayment) * 100).toFixed(0)}% / {((loanRes.totalInterest / loanRes.totalPayment) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-3.5 w-full rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                      <div className="bg-indigo-600 h-full" style={{ width: `${(loanRes.principal / loanRes.totalPayment) * 100}%` }} />
                      <div className="bg-orange-500 h-full" style={{ width: `${(loanRes.totalInterest / loanRes.totalPayment) * 100}%` }} />
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex justify-between items-center border-t border-indigo-100/60 dark:border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => {
                  setPrice(500000);
                  setLength(20);
                  setWidth(12);
                  setDepthOrThickness(6);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
