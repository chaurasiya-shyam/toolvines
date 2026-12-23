'use client';

import { useRupeeDefaults } from '@/lib/hooks/useRupeeDefaults';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { RangeNumberField } from '@/components/tools/shared/RangeNumberField';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol, numberLocale } from '@/lib/currency-detection';
import { triggerDownload } from '@/lib/tool-utils';
import { buildMetricsCsvBlob, buildMetricsSummaryText, formatMetricValue, type FormattedMetricRow } from '@/lib/calculators/metric-format';
import {
  calculateCarAffordability,
  calculateFuelEfficiencyAll,
  calculateInverterAndBackup,
  calculateVehicleDepreciation,
  type BatteryChemistry,
  type FuelEfficiencyUnit,
  type VehicleClassPreset,
} from '@/lib/calculators/vehicle-energy-math';
import {
  calculateEvCharging,
  calculateKwHpAll,
  calculateMileageAndTrip,
  calculatePowerAndEnergyCost,
  calculateSolarSystem,
  calculateVehicleLoan,
} from '@/lib/calculators/vehicle-energy-extended';
import { Download, RotateCcw } from 'lucide-react';
import { triggerNavigationProgress } from '@/components/navigation-progress';

type VehicleEnergyTab =
  | 'solar-panel-calculator' | 'battery-backup-calculator' | 'ups-calculator' | 'inverter-calculator'
  | 'power-consumption-calculator' | 'kw-to-hp-converter' | 'energy-cost-calculator' | 'ev-charging-cost-calculator'
  | 'mileage-calculator' | 'trip-cost-calculator' | 'car-loan-calculator' | 'bike-loan-calculator'
  | 'vehicle-depreciation-calculator' | 'ev-savings-calculator' | 'road-trip-planner-calculator'
  | 'fuel-efficiency-converter' | 'car-affordability-calculator';

const CLASS_DEPRECIATION: Record<Exclude<VehicleClassPreset, 'custom'>, { yr1: number; annual: number }> = {
  sedan: { yr1: 18, annual: 14 },
  suv: { yr1: 15, annual: 12 },
  luxury: { yr1: 24, annual: 17 },
  ev: { yr1: 22, annual: 16 },
};

export default function VehicleEnergyCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<VehicleEnergyTab>(() => (tool?.id as VehicleEnergyTab) || 'solar-panel-calculator');
  const router = useRouter();

  const currencySymbol = useSyncExternalStore(
    () => () => {},
    () => getLocalCurrencySymbol(),
    () => '₹'
  );

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as VehicleEnergyTab);
  }

  // Power & Battery Inputs
  const [loadWatts, setLoadWatts] = useState<number>(500);
  const [applianceCount, setApplianceCount] = useState<number>(1);
  const [hoursPerDay, setHoursPerDay] = useState<number>(6);
  const [batteryAh, setBatteryAh] = useState<number>(150);
  const [batteryCount, setBatteryCount] = useState<number>(1);
  const [voltage, setVoltage] = useState<number>(12);
  const [powerFactor, setPowerFactor] = useState<number>(0.8);
  const [targetBackupHours, setTargetBackupHours] = useState<number>(4);
  const [chemistry, setChemistry] = useState<BatteryChemistry>('lead_acid');
  const [inverterEffPct, setInverterEffPct] = useState<number>(85);

  // Solar & Electricity Inputs
  const [solarBill, setSolarBill] = useState<number>(180);
  const [elecRate, setElecRate] = useState<number>(0.18);
  const [peakSunHours, setPeakSunHours] = useState<number>(4.8);
  const [panelWatts, setPanelWatts] = useState<number>(450);
  const [costPerKw, setCostPerKw] = useState<number>(2200);
  const [subsidyPct, setSubsidyPct] = useState<number>(20);

  // Power Conversion
  const [kwValue, setKwValue] = useState<number>(10);

  // EV & Vehicle Fuel / Trip Inputs
  const [evBatterySize, setEvBatterySize] = useState<number>(60);
  const [evStartSoc, setEvStartSoc] = useState<number>(20);
  const [evTargetSoc, setEvTargetSoc] = useState<number>(80);
  const [evChargerKw, setEvChargerKw] = useState<number>(7.4);
  const [evEfficiencyPct, setEvEfficiencyPct] = useState<number>(90);
  const [evRange, setEvRange] = useState<number>(420);

  const [fuelEfficiencyVal, setFuelEfficiencyVal] = useState<number>(30);
  const [fuelUnit, setFuelUnit] = useState<FuelEfficiencyUnit>('us_mpg');
  const [tripDistance, setTripDistance] = useState<number>(250);
  const [roundTrip, setRoundTrip] = useState<boolean>(false);
  const [fuelUsed, setFuelUsed] = useState<number>(15);
  const [fuelPrice, setFuelPrice] = useState<number>(4.2);
  const [vehicleMileage, setVehicleMileage] = useState<number>(16);
  const [travelers, setTravelers] = useState<number>(2);
  const [tripNights, setTripNights] = useState<number>(2);
  const [hotelRate, setHotelRate] = useState<number>(120);
  const [dailyFoodTolls, setDailyFoodTolls] = useState<number>(65);

  // Vehicle Loans, Depreciation & Affordability Inputs
  const [vehiclePrice, setVehiclePrice] = useState<number>(32000);
  const [downPayment, setDownPayment] = useState<number>(6000);
  const [taxAndRtoPct, setTaxAndRtoPct] = useState<number>(8);
  const [loanInterest, setLoanInterest] = useState<number>(6.5);
  const [loanTermYears, setLoanTermYears] = useState<number>(5);
  const [vehicleAge, setVehicleAge] = useState<number>(5);
  const [depClass, setDepClass] = useState<VehicleClassPreset>('sedan');
  const [yr1DropPct, setYr1DropPct] = useState<number>(18);
  const [annualDropPct, setAnnualDropPct] = useState<number>(14);
  const [annualDistance, setAnnualDistance] = useState<number>(15000);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(550);
  const [tradeInValue, setTradeInValue] = useState<number>(3000);
  const [monthlyIncome, setMonthlyIncome] = useState<number>(6500);

  useRupeeDefaults(() => {
    setSolarBill(3500);
    setElecRate(8);
    setCostPerKw(55000);
    setSubsidyPct(30);
    setFuelEfficiencyVal(18);
    setFuelUnit('km_l');
    setFuelPrice(100);
    setHotelRate(2500);
    setDailyFoodTolls(1500);
    setVehiclePrice(1000000);
    setDownPayment(200000);
    setTaxAndRtoPct(12);
    setLoanInterest(9);
    setMonthlyBudget(15000);
    setTradeInValue(100000);
    setMonthlyIncome(80000);
  });

  const computed = useMemo(() => {
    switch (activeTab) {
      case 'solar-panel-calculator':
        return calculateSolarSystem({
          monthlyBill: solarBill,
          elecRate,
          peakSunHours,
          panelWatts,
          costPerKw,
          subsidyPct,
        });
      case 'battery-backup-calculator':
        return calculateInverterAndBackup({
          mode: 'battery-backup',
          loadWatts,
          powerFactor,
          batteryAh,
          batteryCount,
          systemVoltage: voltage,
          targetBackupHours,
          chemistry,
          inverterEffPct,
        });
      case 'ups-calculator':
        return calculateInverterAndBackup({
          mode: 'ups',
          loadWatts,
          powerFactor,
          batteryAh,
          batteryCount,
          systemVoltage: voltage,
          targetBackupHours,
          chemistry,
          inverterEffPct,
        });
      case 'inverter-calculator':
        return calculateInverterAndBackup({
          mode: 'inverter',
          loadWatts,
          powerFactor,
          batteryAh,
          batteryCount,
          systemVoltage: voltage,
          targetBackupHours,
          chemistry,
          inverterEffPct,
        });
      case 'power-consumption-calculator':
      case 'energy-cost-calculator':
        return calculatePowerAndEnergyCost({ loadWatts, hoursPerDay, elecRate, applianceCount });
      case 'kw-to-hp-converter':
        return calculateKwHpAll(kwValue);
      case 'ev-charging-cost-calculator':
        return calculateEvCharging({
          batteryKwh: evBatterySize,
          startSocPct: evStartSoc,
          targetSocPct: evTargetSoc,
          chargerKw: evChargerKw,
          elecRate,
          efficiencyPct: evEfficiencyPct,
          rangeFull: evRange,
        });
      case 'mileage-calculator':
        return calculateMileageAndTrip({
          mode: 'mileage',
          distance: tripDistance,
          fuelUsed,
          mileage: vehicleMileage,
          fuelPrice,
          roundTrip: false,
          travelers: 1,
          nights: 0,
          nightlyHotelCost: 0,
          dailyFoodAndTolls: 0,
        });
      case 'trip-cost-calculator':
        return calculateMileageAndTrip({
          mode: 'trip-cost',
          distance: tripDistance,
          fuelUsed,
          mileage: vehicleMileage,
          fuelPrice,
          roundTrip,
          travelers,
          nights: 0,
          nightlyHotelCost: 0,
          dailyFoodAndTolls: 0,
        });
      case 'road-trip-planner-calculator':
        return calculateMileageAndTrip({
          mode: 'road-trip-planner',
          distance: tripDistance,
          fuelUsed,
          mileage: vehicleMileage,
          fuelPrice,
          roundTrip,
          travelers,
          nights: tripNights,
          nightlyHotelCost: hotelRate,
          dailyFoodAndTolls: dailyFoodTolls,
        });
      case 'car-loan-calculator':
      case 'bike-loan-calculator':
        return calculateVehicleLoan({
          vehiclePrice,
          downPayment,
          taxAndRtoPct,
          aprPct: loanInterest,
          termYears: loanTermYears,
        });
      case 'vehicle-depreciation-calculator':
        return calculateVehicleDepreciation({
          vehiclePrice,
          ageYears: vehicleAge,
          year1DropPct: yr1DropPct,
          annualDropPct,
          annualKmOrMiles: annualDistance,
        });
      case 'fuel-efficiency-converter':
        return calculateFuelEfficiencyAll(fuelEfficiencyVal, fuelUnit);
      case 'car-affordability-calculator':
        return calculateCarAffordability({
          monthlyBudget,
          downPayment,
          aprPct: loanInterest,
          termMonths: loanTermYears * 12,
          salesTaxPct: taxAndRtoPct,
          tradeInValue,
          monthlyGrossIncome: monthlyIncome,
        });
      default:
        return { metrics: [] as FormattedMetricRow[] };
    }
  }, [
    activeTab,
    solarBill,
    elecRate,
    peakSunHours,
    panelWatts,
    costPerKw,
    subsidyPct,
    loadWatts,
    powerFactor,
    batteryAh,
    batteryCount,
    voltage,
    targetBackupHours,
    chemistry,
    inverterEffPct,
    hoursPerDay,
    applianceCount,
    kwValue,
    evBatterySize,
    evStartSoc,
    evTargetSoc,
    evChargerKw,
    evEfficiencyPct,
    evRange,
    tripDistance,
    fuelUsed,
    vehicleMileage,
    fuelPrice,
    roundTrip,
    travelers,
    tripNights,
    hotelRate,
    dailyFoodTolls,
    vehiclePrice,
    downPayment,
    taxAndRtoPct,
    loanInterest,
    loanTermYears,
    vehicleAge,
    yr1DropPct,
    annualDropPct,
    annualDistance,
    fuelEfficiencyVal,
    fuelUnit,
    monthlyBudget,
    tradeInValue,
    monthlyIncome,
  ]);

  const metricsList: FormattedMetricRow[] = 'metrics' in computed ? computed.metrics : [];
  const copyText = useMemo(
    () => buildMetricsSummaryText(tool?.name || activeTab, metricsList, currencySymbol),
    [tool?.name, activeTab, metricsList, currencySymbol],
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl">
        {(
          [
            ['solar-panel-calculator', '☀️ Solar ROI'],
            ['battery-backup-calculator', '🔋 Battery Backup'],
            ['ups-calculator', '🔌 UPS Size'],
            ['inverter-calculator', '⚡ Inverter Cap.'],
            ['power-consumption-calculator', '📉 Power Usage'],
            ['kw-to-hp-converter', '⚙️ kW ⇄ HP'],
            ['energy-cost-calculator', '💵 Energy Cost'],
            ['ev-charging-cost-calculator', '🚗 EV Charging'],
            ['mileage-calculator', '⛽ Mileage'],
            ['trip-cost-calculator', '🗺️ Trip Fuel'],
            ['car-loan-calculator', '🚘 Car Loan'],
            ['bike-loan-calculator', '🏍️ Bike Loan'],
            ['vehicle-depreciation-calculator', '📉 Depreciation'],
            ['ev-savings-calculator', '🌳 EV vs Gas'],
            ['road-trip-planner-calculator', '🎒 Road Trip'],
            ['fuel-efficiency-converter', '📏 MPG ⇄ L/100km'],
            ['car-affordability-calculator', '💰 Car Budget'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            id={`tab-btn-${tab}`}
            type="button"
            onClick={() => {
              triggerNavigationProgress('Opening...');
              router.push('/tools/' + tab);
            }}
            className={`py-2 px-1.5 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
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
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3">
            Calculator Inputs
          </h3>

          <div className="space-y-4">
            {/* Fuel Efficiency Converter (Fixed Source Selector + No Currency Symbol!) */}
            {activeTab === 'fuel-efficiency-converter' && (
              <>
                <div>
                  <label htmlFor="fuel-unit-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Source Fuel Economy Unit
                  </label>
                  <select
                    id="fuel-unit-select"
                    value={fuelUnit}
                    onChange={(e) => setFuelUnit(e.target.value as FuelEfficiencyUnit)}
                    className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2"
                  >
                    <option value="us_mpg">US Miles per Gallon (US MPG)</option>
                    <option value="uk_mpg">UK Imperial MPG</option>
                    <option value="km_l">Kilometers per Liter (km/L)</option>
                    <option value="l_100km">Liters per 100 km (L/100km)</option>
                  </select>
                </div>
                <RangeNumberField
                  id="eff-value-input"
                  label="Input Fuel Economy"
                  value={fuelEfficiencyVal}
                  onChange={setFuelEfficiencyVal}
                  min={0.5}
                  sliderMax={100}
                  step={0.5}
                  suffix={fuelUnit === 'km_l' ? 'km/L' : fuelUnit === 'l_100km' ? 'L/100km' : 'MPG'}
                />
              </>
            )}

            {/* Car Affordability (APR, Term, Tax, Trade-In, 20/4/10 Income!) */}
            {activeTab === 'car-affordability-calculator' && (
              <>
                <RangeNumberField
                  id="monthly-budget-input"
                  label={`Max Monthly Car Payment (${currencySymbol})`}
                  value={monthlyBudget}
                  onChange={setMonthlyBudget}
                  min={10}
                  sliderMax={100000}
                  step={100}
                  prefix={currencySymbol}
                  hint="Type any currency budget (USD $450 or INR ₹25,000)"
                />
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="budget-downpayment-input" label="Down Payment" value={downPayment} onChange={setDownPayment} min={0} sliderMax={500000} step={500} prefix={currencySymbol} />
                  <RangeNumberField id="budget-tradein-input" label="Trade-In Value" value={tradeInValue} onChange={setTradeInValue} min={0} sliderMax={500000} step={500} prefix={currencySymbol} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="budget-apr-input" label="Loan APR (%)" value={loanInterest} onChange={setLoanInterest} min={0} max={30} sliderMax={20} step={0.1} suffix="%" />
                  <RangeNumberField id="budget-term-input" label="Loan Term (Years)" value={loanTermYears} onChange={setLoanTermYears} min={1} max={8} sliderMax={8} step={1} suffix="yr" allowDecimal={false} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="budget-tax-input" label="Sales Tax / RTO (%)" value={taxAndRtoPct} onChange={setTaxAndRtoPct} min={0} max={30} sliderMax={25} step={0.5} suffix="%" />
                  <RangeNumberField id="budget-income-input" label="Monthly Gross Income" value={monthlyIncome} onChange={setMonthlyIncome} min={0} sliderMax={500000} step={500} prefix={currencySymbol} hint="For 20/4/10 check" />
                </div>
              </>
            )}

            {/* Car / Bike Loan & Depreciation */}
            {['car-loan-calculator', 'bike-loan-calculator', 'vehicle-depreciation-calculator'].includes(activeTab) && (
              <>
                <RangeNumberField
                  id="vehicle-price-input"
                  label={`${activeTab === 'bike-loan-calculator' ? 'Two-Wheeler' : 'Vehicle'} Base Price (${currencySymbol})`}
                  value={vehiclePrice}
                  onChange={setVehiclePrice}
                  min={500}
                  sliderMax={activeTab === 'bike-loan-calculator' ? 500000 : 2500000}
                  step={1000}
                  prefix={currencySymbol}
                />
                {activeTab !== 'vehicle-depreciation-calculator' ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="downpayment-input" label="Down Payment" value={downPayment} onChange={setDownPayment} min={0} sliderMax={vehiclePrice} step={500} prefix={currencySymbol} />
                      <RangeNumberField id="loan-tax-input" label="Tax / RTO / Ins. (%)" value={taxAndRtoPct} onChange={setTaxAndRtoPct} min={0} max={35} sliderMax={25} step={0.5} suffix="%" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="loan-interest-input" label="Interest Rate (%)" value={loanInterest} onChange={setLoanInterest} min={0} max={30} sliderMax={20} step={0.1} suffix="%" />
                      <RangeNumberField id="loan-term-input" label="Tenure (Years)" value={loanTermYears} onChange={setLoanTermYears} min={1} max={10} sliderMax={8} step={1} suffix="yr" allowDecimal={false} />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {(['sedan', 'suv', 'luxury', 'ev'] as const).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setDepClass(preset);
                            setYr1DropPct(CLASS_DEPRECIATION[preset].yr1);
                            setAnnualDropPct(CLASS_DEPRECIATION[preset].annual);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer ${
                            depClass === preset ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {preset} ({CLASS_DEPRECIATION[preset].yr1}%/{CLASS_DEPRECIATION[preset].annual}%)
                        </button>
                      ))}
                    </div>
                    <RangeNumberField id="vehicle-age-input" label="Ownership Horizon (Years)" value={vehicleAge} onChange={setVehicleAge} min={1} max={20} sliderMax={15} step={1} suffix="yr" allowDecimal={false} />
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="dep-yr1-input" label="Year-1 Drop (%)" value={yr1DropPct} onChange={(v) => { setDepClass('custom'); setYr1DropPct(v); }} min={0} max={50} sliderMax={40} suffix="%" />
                      <RangeNumberField id="dep-annual-input" label="Annual Rate (%)" value={annualDropPct} onChange={(v) => { setDepClass('custom'); setAnnualDropPct(v); }} min={0} max={40} sliderMax={35} suffix="%" />
                    </div>
                    <RangeNumberField id="dep-miles-input" label="Annual Mileage (km / mi)" value={annualDistance} onChange={setAnnualDistance} min={1000} sliderMax={60000} step={1000} allowDecimal={false} />
                  </>
                )}
              </>
            )}

            {/* Power / Battery / UPS / Inverter / Energy Cost */}
            {['battery-backup-calculator', 'ups-calculator', 'inverter-calculator', 'power-consumption-calculator', 'energy-cost-calculator'].includes(activeTab) && (
              <>
                <RangeNumberField
                  id="load-watts-input"
                  label="Electrical Load (Watts)"
                  value={loadWatts}
                  onChange={setLoadWatts}
                  min={1}
                  sliderMax={15000}
                  step={25}
                  suffix="W"
                  presets={[
                    { label: 'Wi-Fi + Laptop (120W)', value: 120 },
                    { label: 'Home Essential (500W)', value: 500 },
                    { label: 'Gaming PC (750W)', value: 750 },
                  ]}
                />
                {['battery-backup-calculator', 'ups-calculator', 'inverter-calculator'].includes(activeTab) && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="battery-ah-input" label="Battery Capacity (Ah)" value={batteryAh} onChange={setBatteryAh} min={5} sliderMax={400} step={5} suffix="Ah" />
                      <RangeNumberField id="battery-count-input" label="Battery Count" value={batteryCount} onChange={setBatteryCount} min={1} max={24} sliderMax={8} step={1} allowDecimal={false} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="voltage-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">System Voltage</label>
                        <select id="voltage-input" value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2">
                          <option value={12}>12 V (Single)</option>
                          <option value={24}>24 V (Dual)</option>
                          <option value={48}>48 V (Heavy)</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="chemistry-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Chemistry (DoD)</label>
                        <select id="chemistry-select" value={chemistry} onChange={(e) => setChemistry(e.target.value as BatteryChemistry)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2">
                          <option value="lead_acid">Lead-Acid / Tubular (55%)</option>
                          <option value="lifepo4">LiFePO4 Lithium (85%)</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}
                {['ups-calculator', 'inverter-calculator'].includes(activeTab) && (
                  <div className="grid grid-cols-2 gap-3">
                    <RangeNumberField id="power-factor-input" label="Power Factor" value={powerFactor} onChange={setPowerFactor} min={0.5} max={1.0} sliderMax={1.0} step={0.05} />
                    <RangeNumberField id="inv-eff-input" label="Inverter Efficiency (%)" value={inverterEffPct} onChange={setInverterEffPct} min={60} max={98} sliderMax={98} step={1} suffix="%" />
                  </div>
                )}
                {activeTab === 'inverter-calculator' && (
                  <RangeNumberField id="target-backup-hours" label="Desired Backup Target (Hours)" value={targetBackupHours} onChange={setTargetBackupHours} min={0.5} max={24} sliderMax={12} step={0.5} suffix="hrs" />
                )}
                {['power-consumption-calculator', 'energy-cost-calculator'].includes(activeTab) && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="hours-per-day-input" label="Usage Hours / Day" value={hoursPerDay} onChange={setHoursPerDay} min={0.5} max={24} sliderMax={24} step={0.5} suffix="h" />
                      <RangeNumberField id="appliance-count-input" label="Number of Units" value={applianceCount} onChange={setApplianceCount} min={1} max={100} sliderMax={20} step={1} allowDecimal={false} />
                    </div>
                    <RangeNumberField id="power-elec-rate-input" label={`Electricity Tariff (${currencySymbol}/kWh)`} value={elecRate} onChange={setElecRate} min={0.01} sliderMax={50} step={0.05} prefix={currencySymbol} />
                  </>
                )}
              </>
            )}

            {/* Solar Panel */}
            {activeTab === 'solar-panel-calculator' && (
              <>
                <RangeNumberField id="solar-bill-input" label={`Avg Monthly Electricity Bill (${currencySymbol})`} value={solarBill} onChange={setSolarBill} min={10} sliderMax={25000} step={10} prefix={currencySymbol} />
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="solar-rate-input" label={`Electricity Rate (${currencySymbol}/kWh)`} value={elecRate} onChange={setElecRate} min={0.01} sliderMax={50} step={0.05} prefix={currencySymbol} />
                  <RangeNumberField id="solar-sun-input" label="Peak Sun Hours / Day" value={peakSunHours} onChange={setPeakSunHours} min={1} max={10} sliderMax={8} step={0.1} suffix="h" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <RangeNumberField id="solar-panel-w" label="Panel (W)" value={panelWatts} onChange={setPanelWatts} min={100} max={800} sliderMax={700} step={50} suffix="W" />
                  <RangeNumberField id="solar-cost-kw" label={`Cost / kW`} value={costPerKw} onChange={setCostPerKw} min={300} sliderMax={100000} step={100} prefix={currencySymbol} />
                  <RangeNumberField id="solar-subsidy" label="Subsidy %" value={subsidyPct} onChange={setSubsidyPct} min={0} max={80} sliderMax={60} suffix="%" />
                </div>
              </>
            )}

            {/* kW to HP */}
            {activeTab === 'kw-to-hp-converter' && (
              <RangeNumberField
                id="kw-value-input"
                label="Power Input (Kilowatts)"
                value={kwValue}
                onChange={setKwValue}
                min={0.1}
                sliderMax={1000}
                step={0.5}
                suffix="kW"
                presets={[
                  { label: '7.4 kW', value: 7.4 },
                  { label: '100 kW', value: 100 },
                  { label: '250 kW', value: 250 },
                ]}
              />
            )}

            {/* EV Charging */}
            {activeTab === 'ev-charging-cost-calculator' && (
              <>
                <RangeNumberField id="ev-battery-input" label="EV Battery Capacity (kWh)" value={evBatterySize} onChange={setEvBatterySize} min={10} sliderMax={200} step={1} suffix="kWh" presets={[{ label: 'Nexon 45kWh', value: 45 }, { label: 'Model 3 60kWh', value: 60 }, { label: 'Model Y 75kWh', value: 75 }]} />
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="ev-start-soc" label="Start SoC (%)" value={evStartSoc} onChange={setEvStartSoc} min={0} max={99} sliderMax={99} suffix="%" />
                  <RangeNumberField id="ev-target-soc" label="Target SoC (%)" value={evTargetSoc} onChange={setEvTargetSoc} min={1} max={100} sliderMax={100} suffix="%" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <RangeNumberField id="ev-charger-kw" label="Charger kW" value={evChargerKw} onChange={setEvChargerKw} min={1.5} max={350} sliderMax={150} step={0.1} suffix="kW" />
                  <RangeNumberField id="elec-rate-input" label={`Rate/${currencySymbol}`} value={elecRate} onChange={setElecRate} min={0.01} sliderMax={50} step={0.05} prefix={currencySymbol} />
                  <RangeNumberField id="ev-eff-pct" label="Eff. %" value={evEfficiencyPct} onChange={setEvEfficiencyPct} min={65} max={99} sliderMax={99} suffix="%" />
                </div>
                <RangeNumberField id="ev-range-input" label="Full Charge Rated Range (km / mi)" value={evRange} onChange={setEvRange} min={50} sliderMax={900} step={10} />
              </>
            )}

            {/* Mileage / Trip Cost / Road Trip */}
            {['mileage-calculator', 'trip-cost-calculator', 'road-trip-planner-calculator'].includes(activeTab) && (
              <>
                <RangeNumberField id="trip-distance-input" label="One-Way Distance (km / miles)" value={tripDistance} onChange={setTripDistance} min={1} sliderMax={5000} step={5} />
                {activeTab === 'mileage-calculator' ? (
                  <>
                    <RangeNumberField id="fuel-used-input" label="Fuel Consumed (L / gal)" value={fuelUsed} onChange={setFuelUsed} min={0.5} sliderMax={250} step={0.5} />
                    <RangeNumberField id="fuel-price-input" label={`Fuel Price (${currencySymbol}/L or gal)`} value={fuelPrice} onChange={setFuelPrice} min={0.1} sliderMax={200} step={0.5} prefix={currencySymbol} />
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <RangeNumberField id="vehicle-mileage-input" label="Vehicle Economy" value={vehicleMileage} onChange={setVehicleMileage} min={1} sliderMax={80} step={0.5} suffix="km/L / MPG" />
                      <RangeNumberField id="fuel-price-input" label={`Fuel Price (${currencySymbol})`} value={fuelPrice} onChange={setFuelPrice} min={0.1} sliderMax={200} step={0.5} prefix={currencySymbol} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input type="checkbox" checked={roundTrip} onChange={(e) => setRoundTrip(e.target.checked)} className="rounded accent-indigo-600" />
                        Round-Trip (2× Distance)
                      </label>
                      <RangeNumberField id="trip-travelers-input" label="Travelers" value={travelers} onChange={setTravelers} min={1} max={20} sliderMax={10} allowDecimal={false} />
                    </div>
                    {activeTab === 'road-trip-planner-calculator' && (
                      <div className="grid grid-cols-3 gap-2">
                        <RangeNumberField id="trip-nights-input" label="Nights" value={tripNights} onChange={setTripNights} min={0} max={60} sliderMax={14} allowDecimal={false} />
                        <RangeNumberField id="trip-hotel-input" label="Hotel/Night" value={hotelRate} onChange={setHotelRate} min={0} sliderMax={20000} step={10} prefix={currencySymbol} />
                        <RangeNumberField id="trip-food-input" label="Food & Tolls/Day" value={dailyFoodTolls} onChange={setDailyFoodTolls} min={0} sliderMax={10000} step={5} prefix={currencySymbol} />
                      </div>
                    )}
                  </>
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
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Calculation Output</span>
                {metricsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerDownload(buildMetricsCsvBlob(metricsList, currencySymbol), `${activeTab}-report.csv`)}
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

              {/* Year-by-Year Resale Schedule for Vehicle Depreciation */}
              {activeTab === 'vehicle-depreciation-calculator' && 'schedule' in computed && (() => {
                const depRes = computed as ReturnType<typeof calculateVehicleDepreciation>;
                return (
                  <div className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 max-h-48 overflow-y-auto text-[11px]">
                    <div className="font-bold text-slate-700 dark:text-slate-200 mb-2">Year-by-Year Depreciation Schedule</div>
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-400">
                          <th className="py-1">Year</th>
                          <th className="py-1 text-right">Resale Value</th>
                          <th className="py-1 text-right">Annual Loss</th>
                          <th className="py-1 text-right">Retained</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {depRes.schedule.map((pt) => (
                          <tr key={pt.year}>
                            <td className="py-1 font-mono">{pt.label}</td>
                            <td className="py-1 text-right font-bold">{currencySymbol}{pt.remainingValue.toLocaleString(numberLocale(currencySymbol))}</td>
                            <td className="py-1 text-right text-rose-600">-{currencySymbol}{pt.annualLoss.toLocaleString(numberLocale(currencySymbol))}</td>
                            <td className="py-1 text-right">{pt.retainedPct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {/* Loan Principal vs Interest Visual Bar */}
              {['car-loan-calculator', 'bike-loan-calculator'].includes(activeTab) && 'totalPayment' in computed && (() => {
                const vLoanRes = computed as ReturnType<typeof calculateVehicleLoan>;
                if (vLoanRes.totalPayment <= 0) return null;
                return (
                  <div className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2 text-[11px]">
                    <div className="flex justify-between font-bold text-slate-600 dark:text-slate-300">
                      <span>Principal vs Interest Split</span>
                      <span>{((vLoanRes.principal / vLoanRes.totalPayment) * 100).toFixed(0)}% / {((vLoanRes.totalInterest / vLoanRes.totalPayment) * 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-3.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                      <div className="bg-indigo-600 h-full" style={{ width: `${(vLoanRes.principal / vLoanRes.totalPayment) * 100}%` }} />
                      <div className="bg-amber-500 h-full" style={{ width: `${(vLoanRes.totalInterest / vLoanRes.totalPayment) * 100}%` }} />
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex justify-between items-center border-t border-indigo-100/60 dark:border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => {
                  setFuelEfficiencyVal(30);
                  setVehiclePrice(32000);
                  setDownPayment(6000);
                  setLoanInterest(6.5);
                  setLoadWatts(500);
                  setElecRate(0.18);
                  setEvStartSoc(20);
                  setEvTargetSoc(80);
                  setSolarBill(180);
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
