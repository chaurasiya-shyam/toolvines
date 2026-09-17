'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol } from '@/lib/currency-detection';
import { triggerNavigationProgress } from '@/components/navigation-progress';

type VehicleEnergyTab =
  | 'solar-panel-calculator' | 'battery-backup-calculator' | 'ups-calculator' | 'inverter-calculator'
  | 'power-consumption-calculator' | 'kw-to-hp-converter' | 'energy-cost-calculator' | 'ev-charging-cost-calculator'
  | 'mileage-calculator' | 'trip-cost-calculator' | 'car-loan-calculator' | 'bike-loan-calculator'
  | 'vehicle-depreciation-calculator' | 'ev-savings-calculator' | 'road-trip-planner-calculator'
  | 'fuel-efficiency-converter' | 'car-affordability-calculator';

export default function VehicleEnergyCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<VehicleEnergyTab>(() => {
    if (!tool?.id) return 'solar-panel-calculator';
    return tool.id as VehicleEnergyTab;
  });

  const router = useRouter();

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as VehicleEnergyTab);
  }

  const [currencySymbol, setCurrencySymbol] = useState('₹');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Common Inputs
  const [loadWatts, setLoadWatts] = useState<number>(500);
  const [hoursPerDay, setHoursPerDay] = useState<number>(6);
  const [batteryAh, setBatteryAh] = useState<number>(150);
  const [voltage, setVoltage] = useState<number>(12);
  const [powerFactor, setPowerFactor] = useState<number>(0.8);
  const [solarBill, setSolarBill] = useState<number>(150); // monthly bill in $
  const [elecRate, setElecRate] = useState<number>(0.15); // $/kWh

  const [kwValue, setKwValue] = useState<number>(10);
  const [hpValue, setHpValue] = useState<number>(13.4);

  const [tripDistance, setTripDistance] = useState<number>(100); // km or miles
  const [fuelUsed, setFuelUsed] = useState<number>(8); // liters or gallons
  const [fuelPrice, setFuelPrice] = useState<number>(1.2); // per unit
  const [vehicleMileage, setVehicleMileage] = useState<number>(15); // km/L or MPG
  
  const [vehiclePrice, setVehiclePrice] = useState<number>(25000);
  const [downPayment, setDownPayment] = useState<number>(5000);
  const [loanInterest, setLoanInterest] = useState<number>(5.5);
  const [loanTermYears, setLoanTermYears] = useState<number>(5);
  const [vehicleAge, setVehicleAge] = useState<number>(3); // years

  const [monthlyBudget, setMonthlyBudget] = useState<number>(400); // for affordability
  const [evBatterySize, setEvBatterySize] = useState<number>(60); // kWh
  const [evRange, setEvRange] = useState<number>(350); // km or miles
  const [annualDistance, setAnnualDistance] = useState<number>(15000); // km or miles

  // Calculations
  const results = useMemo(() => {
    switch (activeTab) {
      case 'solar-panel-calculator': {
        const dailyKwh = (solarBill / elecRate) / 30;
        const peakSunHours = 4.5;
        const capacityNeededKw = parseFloat((dailyKwh / peakSunHours * 1.25).toFixed(2)); // 25% system losses
        const panelWattage = 400;
        const panelsNeeded = Math.ceil((capacityNeededKw * 1000) / panelWattage);
        const estimatedCost = Math.round(capacityNeededKw * 2800); // $2800 per kW avg
        const paybackYears = parseFloat((estimatedCost / (solarBill * 12)).toFixed(1));
        return {
          dailyKwhNeeded: parseFloat(dailyKwh.toFixed(1)),
          systemSizeNeededKw: capacityNeededKw,
          panelsNeeded: panelsNeeded,
          estimatedSystemCost: estimatedCost,
          paybackPeriodYears: paybackYears,
        };
      }
      case 'battery-backup-calculator': {
        // Backup time (hours) = (Capacity (Ah) * Voltage (V) * Inverter Efficiency (typically 85%)) / Load (Watts)
        const efficiency = 0.85;
        const backupHours = parseFloat(((batteryAh * voltage * efficiency) / loadWatts).toFixed(2));
        return {
          totalCapacityWh: batteryAh * voltage,
          inverterEfficiencyPct: 85,
          estimatedBackupTimeHours: isFinite(backupHours) ? backupHours : 0,
        };
      }
      case 'ups-calculator': {
        // UPS Size (VA) = Load / Power Factor * Safety Factor (1.2)
        const baseVa = loadWatts / powerFactor;
        const recommendedVa = Math.ceil(baseVa * 1.2);
        // Backup time at full load (assuming standard 12V 9Ah battery inside typical small UPS)
        const standardUpsWh = 12 * 9 * 0.7; // 70% efficiency for UPS inverter
        const backupMinutes = parseFloat(((standardUpsWh / loadWatts) * 60).toFixed(1));
        return {
          minimumUpsCapacityVa: Math.ceil(baseVa),
          recommendedUpsCapacityVa: recommendedVa,
          backupMinutesAtFullLoad: isFinite(backupMinutes) ? backupMinutes : 0,
        };
      }
      case 'inverter-calculator': {
        // Inverter capacity (VA) = Peak load / Power factor. Peak load is typical load * 1.25
        const peakLoad = loadWatts * 1.25;
        const inverterVa = Math.ceil(peakLoad / powerFactor);
        const batterySizeAh = Math.ceil((loadWatts * 4) / (voltage * 0.8)); // for 4 hours backup, 80% discharge
        return {
          minimumInverterCapacityVa: inverterVa,
          recommendedBatteryCapacityAh: batterySizeAh,
          recommendedBatteryVoltageV: voltage,
        };
      }
      case 'power-consumption-calculator': {
        const dailyKwh = (loadWatts * hoursPerDay) / 1000;
        const monthlyKwh = dailyKwh * 30;
        const yearlyKwh = dailyKwh * 365;
        const monthlyCost = monthlyKwh * elecRate;
        return {
          dailyPowerConsumptionKwh: dailyKwh,
          monthlyPowerConsumptionKwh: monthlyKwh,
          yearlyPowerConsumptionKwh: yearlyKwh,
          estimatedMonthlyCost: parseFloat(monthlyCost.toFixed(2)),
        };
      }
      case 'kw-to-hp-converter': {
        // 1 kW = 1.34102 HP, 1 HP = 0.7457 kW
        return {
          hpOutput: parseFloat((kwValue * 1.34102).toFixed(2)),
          kwOutput: parseFloat((hpValue * 0.7457).toFixed(2)),
        };
      }
      case 'energy-cost-calculator': {
        const kwh = (loadWatts * hoursPerDay) / 1000;
        const daily = kwh * elecRate;
        const monthly = daily * 30;
        const annual = daily * 365;
        return {
          energyConsumptionPerDayKwh: kwh,
          costPerDay: parseFloat(daily.toFixed(2)),
          costPerMonth: parseFloat(monthly.toFixed(2)),
          costPerYear: parseFloat(annual.toFixed(2)),
        };
      }
      case 'ev-charging-cost-calculator': {
        const chargeNeededPct = 80; // assume charging from 20% to 100%
        const energyAddedKwh = evBatterySize * (chargeNeededPct / 100);
        const chargeCost = energyAddedKwh * elecRate;
        const chargeTimeHours = parseFloat((evBatterySize / 7.4).toFixed(1)); // typical 7.4 kW Level 2 charger
        return {
          energyToChargeKwh: energyAddedKwh,
          chargingCost: parseFloat(chargeCost.toFixed(2)),
          level2ChargingTimeHours: chargeTimeHours,
        };
      }
      case 'mileage-calculator': {
        // Mileage = Distance / Fuel
        const mileage = parseFloat((tripDistance / fuelUsed).toFixed(2));
        return {
          calculatedMileage: isFinite(mileage) ? mileage : 0,
          unit: 'km/L or Miles/Gallon',
        };
      }
      case 'trip-cost-calculator': {
        // Fuel Needed = Distance / Mileage
        const fuelNeeded = tripDistance / vehicleMileage;
        const tripCost = fuelNeeded * fuelPrice;
        return {
          fuelNeededUnits: parseFloat(fuelNeeded.toFixed(2)),
          totalTripFuelCost: parseFloat(tripCost.toFixed(2)),
        };
      }
      case 'car-loan-calculator':
      case 'bike-loan-calculator': {
        const principal = vehiclePrice - downPayment;
        const r = loanInterest / 12 / 100;
        const n = loanTermYears * 12;
        if (principal <= 0) return { monthlyEmi: 0, totalInterest: 0, totalPayment: 0 };
        if (r === 0) return { monthlyEmi: parseFloat((principal / n).toFixed(2)), totalInterest: 0, totalPayment: principal };
        
        const emi = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        const totalPayment = emi * n;
        const totalInterest = totalPayment - principal;
        return {
          monthlyEmi: parseFloat(emi.toFixed(2)),
          totalInterestPaid: Math.round(totalInterest),
          totalPaymentAmount: Math.round(totalPayment),
        };
      }
      case 'vehicle-depreciation-calculator': {
        // Standard rate of 15% per year
        const depRate = 0.15;
        const finalVal = vehiclePrice * Math.pow(1 - depRate, vehicleAge);
        const lostVal = vehiclePrice - finalVal;
        return {
          depreciatedValue: Math.round(finalVal),
          totalValueLost: Math.round(lostVal),
          remainingValuePct: parseFloat(( (finalVal / vehiclePrice) * 100 ).toFixed(1)),
        };
      }
      case 'ev-savings-calculator': {
        // Gas running cost per unit distance
        const iceCostPerUnit = fuelPrice / vehicleMileage; // $/mile or $/km
        // EV running cost = BatterySize / Range * ElecRate
        const evCostPerUnit = (evBatterySize / evRange) * elecRate;
        const annualIceCost = annualDistance * iceCostPerUnit;
        const annualEvCost = annualDistance * evCostPerUnit;
        const annualSavings = annualIceCost - annualEvCost;
        return {
          gasCostPerMileOrKm: parseFloat(iceCostPerUnit.toFixed(4)),
          evCostPerMileOrKm: parseFloat(evCostPerUnit.toFixed(4)),
          annualGasCost: Math.round(annualIceCost),
          annualEvCost: Math.round(annualEvCost),
          netAnnualSavings: Math.round(annualSavings),
        };
      }
      case 'road-trip-planner-calculator': {
        const fuelNeeded = tripDistance / vehicleMileage;
        const tripFuelCost = fuelNeeded * fuelPrice;
        const lodgingCost = 100; // default standard overnight lodging
        const tollsAndFood = 50; // estimate
        return {
          tripFuelCost: parseFloat(tripFuelCost.toFixed(2)),
          estimatedExtraCosts: lodgingCost + tollsAndFood,
          totalEstimatedTripCost: parseFloat((tripFuelCost + lodgingCost + tollsAndFood).toFixed(2)),
        };
      }
      case 'fuel-efficiency-converter': {
        // converts MPG to L/100km and vice versa
        // MPG = 235.215 / (L/100km)
        const l100km = parseFloat((235.215 / vehicleMileage).toFixed(2));
        const kml = parseFloat((vehicleMileage * 0.4251437).toFixed(2)); // MPG to km/L
        return {
          equivalentLitersPer100Km: isFinite(l100km) ? l100km : 0,
          equivalentKilometersPerLiter: kml,
        };
      }
      case 'car-affordability-calculator': {
        // Rule: 10% down, EMI shouldn't exceed monthly budget
        const interestRate = 6.0;
        const term = 60; // 5 years
        const r = interestRate / 12 / 100;
        // EMI = (P * r * (1+r)^n) / ((1+r)^n - 1)
        // P = EMI * ((1+r)^n - 1) / (r * (1+r)^n)
        const p = (monthlyBudget * (Math.pow(1 + r, term) - 1)) / (r * Math.pow(1 + r, term));
        const maxCarPrice = p + downPayment;
        return {
          maximumAffordableLoanAmount: Math.round(p),
          estimatedMaxVehiclePrice: Math.round(maxCarPrice),
          downPaymentNeeded: downPayment,
        };
      }
      default:
        return {};
    }
  }, [
    activeTab,
    loadWatts,
    hoursPerDay,
    batteryAh,
    voltage,
    powerFactor,
    solarBill,
    elecRate,
    kwValue,
    hpValue,
    tripDistance,
    fuelUsed,
    fuelPrice,
    vehicleMileage,
    vehiclePrice,
    downPayment,
    loanInterest,
    loanTermYears,
    vehicleAge,
    monthlyBudget,
    evBatterySize,
    evRange,
    annualDistance,
  ]);

  const copyText = useMemo(() => {
    return `Tool: ${activeTab}\nResults: ${JSON.stringify(results, null, 2)}`;
  }, [activeTab, results]);

  return (
    <div className="space-y-6">
      {/* Tabs Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['solar-panel-calculator', '☀️ Solar ROI'],
            ['battery-backup-calculator', '🔋 Battery Backup'],
            ['ups-calculator', '🔌 UPS Size'],
            ['inverter-calculator', '⚡ Inverter capacity'],
            ['power-consumption-calculator', '📉 Power Usage'],
            ['kw-to-hp-converter', '⚙️ kW ⇄ HP'],
            ['energy-cost-calculator', '💵 Energy Cost'],
            ['ev-charging-cost-calculator', '🚗 EV Charge Cost'],
            ['mileage-calculator', '⛽ Mileage Calc'],
            ['trip-cost-calculator', '🗺️ Trip Fuel'],
            ['car-loan-calculator', '🚘 Car Loan EMI'],
            ['bike-loan-calculator', '🏍️ Bike Loan EMI'],
            ['vehicle-depreciation-calculator', '📉 Depreciation'],
            ['ev-savings-calculator', '🌳 EV vs Gas Savings'],
            ['road-trip-planner-calculator', '🎒 Road Trip Plan'],
            ['fuel-efficiency-converter', '📏 MPG ⇄ L/100km'],
            ['car-affordability-calculator', '💰 Car Budget'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            id={`tab-btn-${tab}`}
            onClick={() => {
              triggerNavigationProgress('Opening...');
              router.push('/tools/' + tab);
            }}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Calculator Inputs
          </h3>

          <div className="space-y-4">
            {/* Battery Backup / UPS / Inverter / Power / Energy Cost */}
            {['battery-backup-calculator', 'ups-calculator', 'inverter-calculator', 'power-consumption-calculator', 'energy-cost-calculator'].includes(activeTab) && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="load-watts-input">Load (Watts)</label>
                    <span>{loadWatts} W</span>
                  </div>
                  <input
                    id="load-watts-input"
                    type="range"
                    min="10"
                    max="10000"
                    step="50"
                    value={loadWatts}
                    onChange={(e) => setLoadWatts(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                {['battery-backup-calculator', 'inverter-calculator'].includes(activeTab) && (
                  <>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="battery-ah-input">Battery Capacity (Ah)</label>
                        <span>{batteryAh} Ah</span>
                      </div>
                      <input
                        id="battery-ah-input"
                        type="range"
                        min="20"
                        max="300"
                        step="5"
                        value={batteryAh}
                        onChange={(e) => setBatteryAh(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="voltage-input">System Voltage (V)</label>
                        <span>{voltage} V</span>
                      </div>
                      <select
                        id="voltage-input"
                        value={voltage}
                        onChange={(e) => setVoltage(Number(e.target.value))}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2 focus:outline-indigo-500"
                      >
                        <option value={12}>12 V</option>
                        <option value={24}>24 V</option>
                        <option value={48}>48 V</option>
                      </select>
                    </div>
                  </>
                )}

                {['ups-calculator', 'inverter-calculator'].includes(activeTab) && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="power-factor-input">Power Factor</label>
                      <span>{powerFactor}</span>
                    </div>
                    <input
                      id="power-factor-input"
                      type="range"
                      min="0.5"
                      max="1.0"
                      step="0.05"
                      value={powerFactor}
                      onChange={(e) => setPowerFactor(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                {['power-consumption-calculator', 'energy-cost-calculator'].includes(activeTab) && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="hours-per-day-input">Usage (Hours/Day)</label>
                      <span>{hoursPerDay} hours</span>
                    </div>
                    <input
                      id="hours-per-day-input"
                      type="range"
                      min="1"
                      max="24"
                      value={hoursPerDay}
                      onChange={(e) => setHoursPerDay(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}
              </>
            )}

            {/* Solar Panel */}
            {activeTab === 'solar-panel-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="solar-bill-input">Avg Monthly Electricity Bill</label>
                    <span>{currencySymbol}{solarBill}</span>
                  </div>
                  <input
                    id="solar-bill-input"
                    type="range"
                    min="10"
                    max="1000"
                    step="10"
                    value={solarBill}
                    onChange={(e) => setSolarBill(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="solar-rate-input">Electricity Rate ({currencySymbol}/kWh)</label>
                    <span>{currencySymbol}{elecRate}</span>
                  </div>
                  <input
                    id="solar-rate-input"
                    type="range"
                    min="0.05"
                    max="0.80"
                    step="0.01"
                    value={elecRate}
                    onChange={(e) => setElecRate(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* Energy Cost & EV Charging Cost Elec Rate */}
            {['energy-cost-calculator', 'ev-charging-cost-calculator', 'ev-savings-calculator'].includes(activeTab) && (
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                  <label htmlFor="elec-rate-input">Electricity Cost ({currencySymbol}/kWh)</label>
                  <span>{currencySymbol}{elecRate}</span>
                </div>
                <input
                  id="elec-rate-input"
                  type="range"
                  min="0.05"
                  max="0.80"
                  step="0.01"
                  value={elecRate}
                  onChange={(e) => setElecRate(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            )}

            {/* kw-to-hp-converter */}
            {activeTab === 'kw-to-hp-converter' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="kw-value-input">Power in Kilowatts (kW)</label>
                    <span>{kwValue} kW</span>
                  </div>
                  <input
                    id="kw-value-input"
                    type="range"
                    min="0.1"
                    max="1000"
                    step="1"
                    value={kwValue}
                    onChange={(e) => {
                      setKwValue(Number(e.target.value));
                      setHpValue(parseFloat((Number(e.target.value) * 1.34102).toFixed(2)));
                    }}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="hp-value-input">Power in Horsepower (HP)</label>
                    <span>{hpValue} HP</span>
                  </div>
                  <input
                    id="hp-value-input"
                    type="range"
                    min="0.1"
                    max="1350"
                    step="1"
                    value={hpValue}
                    onChange={(e) => {
                      setHpValue(Number(e.target.value));
                      setKwValue(parseFloat((Number(e.target.value) * 0.7457).toFixed(2)));
                    }}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* EV Charging Cost / EV Savings */}
            {['ev-charging-cost-calculator', 'ev-savings-calculator'].includes(activeTab) && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="ev-battery-input">EV Battery Capacity (kWh)</label>
                    <span>{evBatterySize} kWh</span>
                  </div>
                  <input
                    id="ev-battery-input"
                    type="range"
                    min="10"
                    max="150"
                    step="1"
                    value={evBatterySize}
                    onChange={(e) => setEvBatterySize(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                {activeTab === 'ev-savings-calculator' && (
                  <>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="ev-range-input">EV Range on Full Charge</label>
                        <span>{evRange} km/mi</span>
                      </div>
                      <input
                        id="ev-range-input"
                        type="range"
                        min="50"
                        max="800"
                        step="10"
                        value={evRange}
                        onChange={(e) => setEvRange(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="annual-dist-input">Annual Distance Driven</label>
                        <span>{annualDistance} km/mi</span>
                      </div>
                      <input
                        id="annual-dist-input"
                        type="range"
                        min="1000"
                        max="50000"
                        step="1000"
                        value={annualDistance}
                        onChange={(e) => setAnnualDistance(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </>
                )}
              </>
            )}

            {/* Mileage / Trip Cost / Fuel efficiency / Road Trip / EV savings gas inputs */}
            {['mileage-calculator', 'trip-cost-calculator', 'fuel-efficiency-converter', 'road-trip-planner-calculator', 'ev-savings-calculator'].includes(activeTab) && (
              <>
                {['mileage-calculator', 'trip-cost-calculator', 'road-trip-planner-calculator'].includes(activeTab) && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="trip-distance-input">Distance</label>
                      <span>{tripDistance} units</span>
                    </div>
                    <input
                      id="trip-distance-input"
                      type="range"
                      min="1"
                      max="5000"
                      step="10"
                      value={tripDistance}
                      onChange={(e) => setTripDistance(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                {activeTab === 'mileage-calculator' && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="fuel-used-input">Fuel Consumed</label>
                      <span>{fuelUsed} units</span>
                    </div>
                    <input
                      id="fuel-used-input"
                      type="range"
                      min="1"
                      max="200"
                      step="1"
                      value={fuelUsed}
                      onChange={(e) => setFuelUsed(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                {['trip-cost-calculator', 'road-trip-planner-calculator', 'ev-savings-calculator'].includes(activeTab) && (
                  <>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="vehicle-mileage-input">Vehicle Fuel Efficiency (MPG or km/L)</label>
                        <span>{vehicleMileage} MPG/kmL</span>
                      </div>
                      <input
                        id="vehicle-mileage-input"
                        type="range"
                        min="5"
                        max="80"
                        step="0.5"
                        value={vehicleMileage}
                        onChange={(e) => setVehicleMileage(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="fuel-price-input">Fuel Price per Unit</label>
                        <span>{currencySymbol}{fuelPrice}</span>
                      </div>
                      <input
                        id="fuel-price-input"
                        type="range"
                        min="0.5"
                        max="5.0"
                        step="0.05"
                        value={fuelPrice}
                        onChange={(e) => setFuelPrice(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </>
                )}
                {activeTab === 'fuel-efficiency-converter' && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="eff-value-input">Fuel Efficiency (MPG / km/L)</label>
                      <span>{vehicleMileage}</span>
                    </div>
                    <input
                      id="eff-value-input"
                      type="range"
                      min="1"
                      max="100"
                      step="0.5"
                      value={vehicleMileage}
                      onChange={(e) => setVehicleMileage(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}
              </>
            )}

            {/* Car & Bike Loans / Vehicle Depreciation / Car Budget */}
            {['car-loan-calculator', 'bike-loan-calculator', 'vehicle-depreciation-calculator', 'car-affordability-calculator'].includes(activeTab) && (
              <>
                {activeTab !== 'car-affordability-calculator' ? (
                  <>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="vehicle-price-input">Vehicle Price ({currencySymbol})</label>
                        <span>{currencySymbol}{vehiclePrice.toLocaleString()}</span>
                      </div>
                      <input
                        id="vehicle-price-input"
                        type="range"
                        min="1000"
                        max="150000"
                        step="1000"
                        value={vehiclePrice}
                        onChange={(e) => setVehiclePrice(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    {activeTab !== 'vehicle-depreciation-calculator' && (
                      <>
                        <div>
                          <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                            <label htmlFor="downpayment-input">Down Payment ({currencySymbol})</label>
                            <span>{currencySymbol}{downPayment.toLocaleString()}</span>
                          </div>
                          <input
                            id="downpayment-input"
                            type="range"
                            min="0"
                            max={vehiclePrice}
                            step="500"
                            value={downPayment}
                            onChange={(e) => setDownPayment(Number(e.target.value))}
                            className="w-full accent-indigo-600"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                            <label htmlFor="loan-interest-input">Interest Rate (%)</label>
                            <span>{loanInterest}%</span>
                          </div>
                          <input
                            id="loan-interest-input"
                            type="range"
                            min="0.1"
                            max="20"
                            step="0.1"
                            value={loanInterest}
                            onChange={(e) => setLoanInterest(Number(e.target.value))}
                            className="w-full accent-indigo-600"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                            <label htmlFor="loan-term-input">Loan Term (Years)</label>
                            <span>{loanTermYears} Years</span>
                          </div>
                          <input
                            id="loan-term-input"
                            type="range"
                            min="1"
                            max="8"
                            step="1"
                            value={loanTermYears}
                            onChange={(e) => setLoanTermYears(Number(e.target.value))}
                            className="w-full accent-indigo-600"
                          />
                        </div>
                      </>
                    )}
                    {activeTab === 'vehicle-depreciation-calculator' && (
                      <div>
                        <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                          <label htmlFor="vehicle-age-input">Vehicle Age (Years)</label>
                          <span>{vehicleAge} Years</span>
                        </div>
                        <input
                          id="vehicle-age-input"
                          type="range"
                          min="1"
                          max="15"
                          step="1"
                          value={vehicleAge}
                          onChange={(e) => setVehicleAge(Number(e.target.value))}
                          className="w-full accent-indigo-600"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="monthly-budget-input">Affordable Monthly Payment</label>
                        <span>{currencySymbol}{monthlyBudget} /month</span>
                      </div>
                      <input
                        id="monthly-budget-input"
                        type="range"
                        min="50"
                        max="3000"
                        step="50"
                        value={monthlyBudget}
                        onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                        <label htmlFor="budget-downpayment-input">Available Down Payment</label>
                        <span>{currencySymbol}{downPayment.toLocaleString()}</span>
                      </div>
                      <input
                        id="budget-downpayment-input"
                        type="range"
                        min="0"
                        max="50000"
                        step="500"
                        value={downPayment}
                        onChange={(e) => setDownPayment(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs h-full flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Calculation Output
              </span>

              <div className="mt-4 space-y-3 font-sans text-xs">
                {Object.entries(results).map(([key, val]) => (
                  <div key={key} className="flex justify-between border-b border-indigo-100/50 pb-2">
                    <span className="text-slate-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="font-bold text-slate-800">
                      {typeof val === 'number'
                        ? key.toLowerCase().includes('pct') || key.toLowerCase().includes('rate') || key.toLowerCase().includes('factor')
                          ? `${val}%`
                          : key.toLowerCase().includes('kwh') || key.toLowerCase().includes('hours') || key.toLowerCase().includes('minutes') || key.toLowerCase().includes('panels') || key.toLowerCase().includes('years') || key.toLowerCase().includes('capacity') || key.toLowerCase().includes('hp') || key.toLowerCase().includes('kw') || key.toLowerCase().includes('mileage') || key.toLowerCase().includes('units')
                            ? val.toLocaleString()
                            : `${currencySymbol}${val.toLocaleString()}`
                        : String(val)}
                    </span>
                  </div>
                ))}
              </div>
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
