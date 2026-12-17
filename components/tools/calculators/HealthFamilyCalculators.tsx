'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { LocalDateInput } from '@/components/tools/shared/LocalDateInput';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { triggerNavigationProgress } from '@/components/navigation-progress';
import {
  calculatePregnancyWeekDetails,
  calculateProteinIntake,
  parseLocalIsoDate,
  PROTEIN_GOALS,
  type PregnancyDateMethod,
  type ProteinGoal,
} from '@/lib/calculators/health-pregnancy-math';

type HealthTab =
  | 'calorie'
  | 'bmr'
  | 'body-fat'
  | 'ideal-weight'
  | 'pregnancy-due-date'
  | 'pregnancy-week'
  | 'ovulation'
  | 'water-intake'
  | 'protein-intake';

const TAB_ROUTES: Record<HealthTab, string> = {
  calorie: 'calorie-calculator',
  bmr: 'bmr-calculator',
  'body-fat': 'body-fat-calculator',
  'ideal-weight': 'ideal-weight-calculator',
  'pregnancy-due-date': 'pregnancy-due-date-calculator',
  'pregnancy-week': 'pregnancy-week-calculator',
  ovulation: 'ovulation-calculator',
  'water-intake': 'water-intake-calculator',
  'protein-intake': 'protein-intake-calculator',
};

function resolveInitialTab(toolId?: string): HealthTab {
  if (!toolId) return 'calorie';
  const entry = Object.entries(TAB_ROUTES).find(([, route]) => route === toolId);
  return entry ? (entry[0] as HealthTab) : 'calorie';
}

export default function HealthFamilyCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<HealthTab>(() => resolveInitialTab(tool?.id));
  const router = useRouter();

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(resolveInitialTab(tool.id));
  }

  // Common Profile Settings
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState<number>(30);
  const [weight, setWeight] = useState<number>(70);
  const [height, setHeight] = useState<number>(175);
  const [activity, setActivity] = useState<number>(1.375);
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');

  // Body Fat Inputs
  const [neck, setNeck] = useState<number>(38);
  const [waist, setWaist] = useState<number>(85);
  const [hip, setHip] = useState<number>(92);

  // Protein Intake Inputs
  const [proteinGoal, setProteinGoal] = useState<ProteinGoal>('muscle_gain');
  const [mealsPerDay, setMealsPerDay] = useState<number>(4);
  const [useLeanMass, setUseLeanMass] = useState<boolean>(false);
  const [bodyFatInputPct, setBodyFatInputPct] = useState<number>(18);

  // Pregnancy / Ovulation Inputs (default 14 weeks ago for informative initial display)
  const [lmpDate, setLmpDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 98);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  });
  const [pregnancyMethod, setPregnancyMethod] = useState<PregnancyDateMethod>('lmp');
  const [cycleLength, setCycleLength] = useState<number>(28);
  const [lutealPhase, setLutealPhase] = useState<number>(14);

  // Water Intake Inputs
  const [exerciseTime, setExerciseTime] = useState<number>(30);
  const [climate, setClimate] = useState<'cold' | 'temperate' | 'hot'>('temperate');

  // Synchronized unit switcher that converts live values cleanly
  const handleUnitChange = (target: 'metric' | 'imperial') => {
    if (target === unitSystem) return;
    if (target === 'imperial') {
      setWeight(parseFloat((weight * 2.20462262).toFixed(1)));
      setHeight(parseFloat((height / 2.54).toFixed(1)));
      setNeck(parseFloat((neck / 2.54).toFixed(1)));
      setWaist(parseFloat((waist / 2.54).toFixed(1)));
      setHip(parseFloat((hip / 2.54).toFixed(1)));
    } else {
      setWeight(parseFloat((weight * 0.45359237).toFixed(1)));
      setHeight(parseFloat((height * 2.54).toFixed(1)));
      setNeck(parseFloat((neck * 2.54).toFixed(1)));
      setWaist(parseFloat((waist * 2.54).toFixed(1)));
      setHip(parseFloat((hip * 2.54).toFixed(1)));
    }
    setUnitSystem(target);
  };

  const weightKg = unitSystem === 'metric' ? weight : weight * 0.45359237;
  const heightCm = unitSystem === 'metric' ? height : height * 2.54;
  const neckCm = unitSystem === 'metric' ? neck : neck * 2.54;
  const waistCm = unitSystem === 'metric' ? waist : waist * 2.54;
  const hipCm = unitSystem === 'metric' ? hip : hip * 2.54;

  // 1. Calorie (Mifflin-St Jeor TDEE + Balanced Macro Target)
  const calorieResults = useMemo(() => {
    const safeW = Math.max(20, weightKg);
    const safeH = Math.max(100, heightCm);
    const safeAge = Math.max(10, Math.min(110, age));
    const baseBmr =
      gender === 'male'
        ? 10 * safeW + 6.25 * safeH - 5 * safeAge + 5
        : 10 * safeW + 6.25 * safeH - 5 * safeAge - 161;
    const tdee = Math.round(baseBmr * activity);
    return {
      bmr: Math.round(baseBmr),
      tdee,
      mildLoss: Math.max(1200, Math.round(tdee - 250)),
      loss: Math.max(1200, Math.round(tdee - 500)),
      gain: Math.round(tdee + 500),
      macros: {
        proteinG: Math.round((tdee * 0.3) / 4),
        carbsG: Math.round((tdee * 0.4) / 4),
        fatsG: Math.round((tdee * 0.3) / 9),
      },
    };
  }, [gender, age, weightKg, heightCm, activity]);

  // 2. BMR + 5 Activity TDEE tiers + Katch-McArdle lean mass BMR
  const bmrResults = useMemo(() => {
    const safeW = Math.max(20, weightKg);
    const safeH = Math.max(100, heightCm);
    const safeAge = Math.max(10, Math.min(110, age));
    const mifflin =
      gender === 'male'
        ? 10 * safeW + 6.25 * safeH - 5 * safeAge + 5
        : 10 * safeW + 6.25 * safeH - 5 * safeAge - 161;
    const harris =
      gender === 'male'
        ? 13.397 * safeW + 4.799 * safeH - 5.677 * safeAge + 88.362
        : 9.247 * safeW + 3.098 * safeH - 4.33 * safeAge + 447.593;
    const safeBf = Math.min(60, Math.max(3, bodyFatInputPct));
    const leanMassKg = safeW * (1 - safeBf / 100);
    const katch = 370 + 21.6 * leanMassKg;
    return {
      mifflin: Math.round(mifflin),
      harris: Math.round(harris),
      katch: Math.round(katch),
    };
  }, [gender, age, weightKg, heightCm, bodyFatInputPct]);

  // 3. Body Fat (US Navy)
  const bodyFatResults = useMemo(() => {
    const valid = gender === 'male' ? waistCm > neckCm : waistCm + hipCm > neckCm;
    let bf = 0;
    if (valid && heightCm > 0) {
      if (gender === 'male') {
        bf = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
      } else {
        bf = 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450;
      }
    }
    bf = Math.max(2, Math.min(60, Number.isFinite(bf) ? bf : 15));
    const fatMassKg = (bf / 100) * weightKg;
    const leanMassKg = weightKg - fatMassKg;
    const dispMult = unitSystem === 'metric' ? 1 : 2.20462262;
    let category = 'Average';
    if (gender === 'male') {
      if (bf < 6) category = 'Essential fat';
      else if (bf < 14) category = 'Athletes';
      else if (bf < 18) category = 'Fitness';
      else if (bf < 25) category = 'Average';
      else category = 'Obese';
    } else {
      if (bf < 14) category = 'Essential fat';
      else if (bf < 21) category = 'Athletes';
      else if (bf < 25) category = 'Fitness';
      else if (bf < 32) category = 'Average';
      else category = 'Obese';
    }
    return {
      valid,
      percentage: parseFloat(bf.toFixed(1)),
      fatMass: parseFloat((fatMassKg * dispMult).toFixed(1)),
      leanMass: parseFloat((leanMassKg * dispMult).toFixed(1)),
      category,
    };
  }, [gender, weightKg, heightCm, neckCm, waistCm, hipCm, unitSystem]);

  // 4. Ideal Body Weight (Returns lbs cleanly in Imperial!)
  const idealWeightResults = useMemo(() => {
    const heightIn = heightCm / 2.54;
    const inchesOver5Ft = Math.max(0, heightIn - 60);
    const under5Ft = heightIn < 60;
    const devineKg = gender === 'male' ? 50.0 + 2.3 * inchesOver5Ft : 45.5 + 2.3 * inchesOver5Ft;
    const robinsonKg = gender === 'male' ? 52.0 + 1.9 * inchesOver5Ft : 49.0 + 1.7 * inchesOver5Ft;
    const millerKg = gender === 'male' ? 56.2 + 1.41 * inchesOver5Ft : 53.1 + 1.36 * inchesOver5Ft;
    const minNormalKg = 18.5 * Math.pow(heightCm / 100, 2);
    const maxNormalKg = 24.9 * Math.pow(heightCm / 100, 2);
    const factor = unitSystem === 'metric' ? 1 : 2.20462262;
    const unit = unitSystem === 'metric' ? 'kg' : 'lbs';

    return {
      under5Ft,
      unit,
      devine: Math.round(devineKg * factor),
      robinson: Math.round(robinsonKg * factor),
      miller: Math.round(millerKg * factor),
      normalRange: `${Math.round(minNormalKg * factor)}–${Math.round(maxNormalKg * factor)} ${unit}`,
    };
  }, [gender, heightCm, unitSystem]);

  // 5. Pregnancy Due Date & Pregnancy Week Tracker (Unified accurate local-date math)
  const pregnancyDetails = useMemo(
    () =>
      calculatePregnancyWeekDetails({
        referenceDate: lmpDate,
        method: pregnancyMethod,
        cycleLengthDays: cycleLength,
      }),
    [lmpDate, pregnancyMethod, cycleLength],
  );

  // 6. Ovulation Tracker (Auto-advances past dates to upcoming cycle)
  const ovulationResults = useMemo(() => {
    const lmp = parseLocalIsoDate(lmpDate);
    if (!lmp) return { valid: false, fertileStart: 'N/A', fertileEnd: 'N/A', ovulationDay: 'Invalid Date', nextPeriod: 'N/A' };
    const today = new Date();
    const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const cycleStart = new Date(lmp.getTime());
    const safeCycle = Math.max(20, cycleLength);
    let safeNextPeriod = new Date(cycleStart.getTime());
    safeNextPeriod.setDate(safeNextPeriod.getDate() + safeCycle);
    while (safeNextPeriod.getTime() < todayMid.getTime()) {
      safeNextPeriod = new Date(safeNextPeriod.getTime() + safeCycle * 86400000);
    }
    const ovulation = new Date(safeNextPeriod.getTime() - Math.min(safeCycle - 5, lutealPhase) * 86400000);
    const fertileStart = new Date(ovulation.getTime() - 5 * 86400000);
    const fertileEnd = new Date(ovulation.getTime() + 1 * 86400000);

    return {
      valid: lutealPhase < cycleLength,
      ovulationDay: ovulation.toDateString(),
      fertileStart: fertileStart.toDateString(),
      fertileEnd: fertileEnd.toDateString(),
      nextPeriod: safeNextPeriod.toDateString(),
    };
  }, [lmpDate, cycleLength, lutealPhase]);

  // 7. Water Intake (Clamped >0, no dead inputs)
  const waterResults = useMemo(() => {
    const weightLbs = Math.max(20, weightKg) * 2.20462262;
    let baseOz = weightLbs * 0.5 + (Math.max(0, exerciseTime) / 30) * 12;
    if (climate === 'hot') baseOz += 16;
    else if (climate === 'cold') baseOz = Math.max(32, baseOz - 6);
    const safeOz = Math.max(32, baseOz);
    const liters = safeOz * 0.0295735;
    return {
      oz: Math.round(safeOz),
      liters: parseFloat(liters.toFixed(1)),
      cups: Math.round(safeOz / 8),
    };
  }, [weightKg, exerciseTime, climate]);

  // 8. Daily Protein Intake (Fixed!)
  const proteinResults = useMemo(
    () =>
      calculateProteinIntake({
        weightKg,
        goal: proteinGoal,
        mealsPerDay,
        useLeanMass,
        bodyFatPct: bodyFatInputPct,
      }),
    [weightKg, proteinGoal, mealsPerDay, useLeanMass, bodyFatInputPct],
  );

  const isDateOnlyTab = activeTab === 'pregnancy-due-date' || activeTab === 'pregnancy-week' || activeTab === 'ovulation';
  const isWaterTab = activeTab === 'water-intake';
  const isProteinTab = activeTab === 'protein-intake';

  const copyText = useMemo(() => {
    switch (activeTab) {
      case 'calorie':
        return `Calorie Target (TDEE)\nBMR: ${calorieResults.bmr} kcal\nMaintenance TDEE: ${calorieResults.tdee} kcal\nWeight Loss: ${calorieResults.loss} kcal\nWeight Gain: ${calorieResults.gain} kcal`;
      case 'bmr':
        return `BMR Calculator\nMifflin-St Jeor: ${bmrResults.mifflin} kcal/day\nHarris-Benedict: ${bmrResults.harris} kcal/day`;
      case 'body-fat':
        return `Body Fat Analysis\nBody Fat: ${bodyFatResults.percentage}% (${bodyFatResults.category})\nLean Mass: ${bodyFatResults.leanMass} ${unitSystem === 'metric' ? 'kg' : 'lbs'}\nFat Mass: ${bodyFatResults.fatMass} ${unitSystem === 'metric' ? 'kg' : 'lbs'}`;
      case 'ideal-weight':
        return `Ideal Body Weight\nDevine: ${idealWeightResults.devine} ${idealWeightResults.unit}\nRobinson: ${idealWeightResults.robinson} ${idealWeightResults.unit}\nMiller: ${idealWeightResults.miller} ${idealWeightResults.unit}\nNormal BMI Range: ${idealWeightResults.normalRange}`;
      case 'pregnancy-due-date':
        return `Pregnancy Due Date\nEstimated Due Date: ${pregnancyDetails.dueDateStr}\nGestational Age: ${pregnancyDetails.weeks}w ${pregnancyDetails.days}d (Trimester ${pregnancyDetails.trimester})`;
      case 'pregnancy-week':
        return `Pregnancy Week Tracker\nCurrent Stage: ${pregnancyDetails.weeks} Weeks, ${pregnancyDetails.days} Days (Trimester ${pregnancyDetails.trimester})\nBaby Size: ${pregnancyDetails.milestone.fruit} (${pregnancyDetails.milestone.lengthCm}, ${pregnancyDetails.milestone.weightG})\nEstimated Due Date: ${pregnancyDetails.dueDateStr}`;
      case 'ovulation':
        return `Ovulation Tracker\nNext Ovulation: ${ovulationResults.ovulationDay}\nFertile Window: ${ovulationResults.fertileStart} to ${ovulationResults.fertileEnd}`;
      case 'water-intake':
        return `Daily Hydration Target\nRecommended: ${waterResults.liters} Liters/day (${waterResults.oz} fl oz / ~${waterResults.cups} cups)`;
      case 'protein-intake':
        return `Daily Protein Target (${PROTEIN_GOALS[proteinGoal].label})\nRecommended Target: ${proteinResults.targetGrams}g/day (Range: ${proteinResults.minGrams}–${proteinResults.maxGrams}g)\nPer Meal (${mealsPerDay} meals): ${proteinResults.gramsPerMeal}g`;
    }
  }, [
    activeTab,
    calorieResults,
    bmrResults,
    bodyFatResults,
    idealWeightResults,
    pregnancyDetails,
    ovulationResults,
    waterResults,
    proteinResults,
    proteinGoal,
    mealsPerDay,
    unitSystem,
  ]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl">
        {(
          [
            ['calorie', '🔥 Calorie'],
            ['bmr', '💓 BMR'],
            ['body-fat', '📏 Body Fat'],
            ['ideal-weight', '⚖️ Ideal Wt'],
            ['protein-intake', '🥩 Protein'],
            ['pregnancy-due-date', '👶 Due Date'],
            ['pregnancy-week', '🤰 Preg. Week'],
            ['ovulation', '📅 Fertile'],
            ['water-intake', '💧 Hydration'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              triggerNavigationProgress('Opening...');
              router.push('/tools/' + TAB_ROUTES[tab]);
            }}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === tab
                ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">Configure Inputs</h3>
            {!isDateOnlyTab && (
              <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => handleUnitChange('metric')}
                  className={`px-2 py-1 rounded-md cursor-pointer ${
                    unitSystem === 'metric' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Metric
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitChange('imperial')}
                  className={`px-2 py-1 rounded-md cursor-pointer ${
                    unitSystem === 'imperial' ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Imperial
                </button>
              </div>
            )}
          </div>

          {!isDateOnlyTab && (
            <div className="space-y-4">
              {/* Weight (Primary input on Protein & Water so presets work cleanly!) */}
              {activeTab !== 'ideal-weight' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <label htmlFor="health-weight-input">Body Weight ({unitSystem === 'metric' ? 'kg' : 'lbs'})</label>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                      {weight} {unitSystem === 'metric' ? 'kg' : 'lbs'}
                    </span>
                  </div>
                  <input
                    id="health-weight-slider"
                    aria-label="Body weight slider"
                    type="range"
                    min={unitSystem === 'metric' ? 30 : 66}
                    max={unitSystem === 'metric' ? 200 : 440}
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600"
                  />
                  <input
                    id="health-weight-input"
                    type="number"
                    min={20}
                    max={500}
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value))}
                    className="tv-input mt-2"
                  />
                </div>
              )}

              {/* Gender (Hidden on Water & Protein where not clinically primary) */}
              {!isWaterTab && !isProteinTab && (
                <div>
                  <span className="text-xs font-semibold text-slate-500 block mb-1.5">Gender</span>
                  <div className="flex gap-4">
                    <label htmlFor="gender-male" className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                      <input id="gender-male" type="radio" name="gender" checked={gender === 'male'} onChange={() => setGender('male')} className="text-indigo-600" />
                      Male
                    </label>
                    <label htmlFor="gender-female" className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                      <input id="gender-female" type="radio" name="gender" checked={gender === 'female'} onChange={() => setGender('female')} className="text-indigo-600" />
                      Female
                    </label>
                  </div>
                </div>
              )}

              {/* Age */}
              {!isWaterTab && !isProteinTab && activeTab !== 'ideal-weight' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <label htmlFor="health-age-input">Age (Years)</label>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">{age} Years</span>
                  </div>
                  <input id="health-age-slider" aria-label="Age slider" type="range" min="10" max="100" value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full mt-2 accent-indigo-600" />
                  <input id="health-age-input" type="number" min={10} max={110} value={age} onChange={(e) => setAge(Number(e.target.value))} className="tv-input mt-2" />
                </div>
              )}

              {/* Height (Hidden on Water & Protein where it has no effect!) */}
              {!isWaterTab && !isProteinTab && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <label htmlFor="health-height-input">Height ({unitSystem === 'metric' ? 'cm' : 'inches'})</label>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                      {height} {unitSystem === 'metric' ? 'cm' : 'in'}
                    </span>
                  </div>
                  <input
                    id="health-height-slider"
                    aria-label="Height slider"
                    type="range"
                    min={unitSystem === 'metric' ? 100 : 39}
                    max={unitSystem === 'metric' ? 220 : 86}
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600"
                  />
                  <input id="health-height-input" type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} className="tv-input mt-2" />
                </div>
              )}
            </div>
          )}

          {/* Protein Intake Specific Inputs */}
          {isProteinTab && (
            <div className="space-y-4">
              <div>
                <label htmlFor="protein-goal-select" className="text-xs font-semibold text-slate-500 block mb-1.5">
                  Fitness & Physique Goal
                </label>
                <select
                  id="protein-goal-select"
                  value={proteinGoal}
                  onChange={(e) => setProteinGoal(e.target.value as ProteinGoal)}
                  className="tv-input"
                >
                  {Object.entries(PROTEIN_GOALS).map(([key, spec]) => (
                    <option key={key} value={key}>{spec.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  <label htmlFor="protein-meals-select">Daily Meals Split</label>
                  <span>{mealsPerDay} meals / day</span>
                </div>
                <select id="protein-meals-select" value={mealsPerDay} onChange={(e) => setMealsPerDay(Number(e.target.value))} className="tv-input">
                  <option value={3}>3 Main Meals</option>
                  <option value={4}>4 Meals / Shakes</option>
                  <option value={5}>5 High-Frequency Meals</option>
                </select>
              </div>
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={useLeanMass} onChange={(e) => setUseLeanMass(e.target.checked)} className="rounded accent-indigo-600" />
                  Calculate from Lean Body Mass (Requires Body Fat %)
                </label>
                {useLeanMass && (
                  <div>
                    <label htmlFor="protein-bf-input" className="block text-xs font-semibold text-slate-500 mb-1">Estimated Body Fat (%)</label>
                    <input id="protein-bf-input" type="number" min={3} max={60} value={bodyFatInputPct} onChange={(e) => setBodyFatInputPct(Number(e.target.value))} className="tv-input" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Calorie activity */}
          {activeTab === 'calorie' && (
            <div>
              <label className="text-xs font-semibold text-slate-500 block mb-1.5" htmlFor="activity-select">Activity Level</label>
              <select id="activity-select" value={activity} onChange={(e) => setActivity(Number(e.target.value))} className="tv-input">
                <option value="1.2">Sedentary (Little to no exercise)</option>
                <option value="1.375">Lightly Active (1–3 days/week)</option>
                <option value="1.55">Moderately Active (3–5 days/week)</option>
                <option value="1.725">Very Active (6–7 days/week)</option>
                <option value="1.9">Athlete / Heavy Physical Work</option>
              </select>
            </div>
          )}

          {/* Body fat measurements */}
          {activeTab === 'body-fat' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <label htmlFor="bf-neck-input">Neck ({unitSystem === 'metric' ? 'cm' : 'in'})</label>
                  <span>{neck}</span>
                </div>
                <input id="bf-neck-input" type="number" step="0.5" value={neck} onChange={(e) => setNeck(Number(e.target.value))} className="tv-input mt-1" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <label htmlFor="bf-waist-input">Waist ({unitSystem === 'metric' ? 'cm' : 'in'})</label>
                  <span>{waist}</span>
                </div>
                <input id="bf-waist-input" type="number" step="0.5" value={waist} onChange={(e) => setWaist(Number(e.target.value))} className="tv-input mt-1" />
              </div>
              {gender === 'female' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <label htmlFor="bf-hip-input">Hip ({unitSystem === 'metric' ? 'cm' : 'in'})</label>
                    <span>{hip}</span>
                  </div>
                  <input id="bf-hip-input" type="number" step="0.5" value={hip} onChange={(e) => setHip(Number(e.target.value))} className="tv-input mt-1" />
                </div>
              )}
              {!bodyFatResults.valid && <StatusBadge type="error">Waist must exceed neck circumference for US Navy body-fat formula.</StatusBadge>}
            </div>
          )}

          {/* Pregnancy Due Date / Pregnancy Week / Ovulation */}
          {isDateOnlyTab && (
            <div className="space-y-4">
              {(activeTab === 'pregnancy-due-date' || activeTab === 'pregnancy-week') && (
                <div>
                  <label htmlFor="preg-method-select" className="text-xs font-semibold text-slate-500 block mb-1.5">
                    Calculation Reference Method
                  </label>
                  <select
                    id="preg-method-select"
                    value={pregnancyMethod}
                    onChange={(e) => setPregnancyMethod(e.target.value as PregnancyDateMethod)}
                    className="tv-input"
                  >
                    <option value="lmp">First Day of Last Menstrual Period (LMP)</option>
                    <option value="conception">Conception Date</option>
                    <option value="ivf_day5">IVF Embryo Transfer (Day-5 Blastocyst)</option>
                    <option value="ivf_day3">IVF Embryo Transfer (Day-3 Transfer)</option>
                  </select>
                </div>
              )}
              <LocalDateInput
                value={lmpDate}
                onChange={setLmpDate}
                label={
                  pregnancyMethod === 'lmp' || activeTab === 'ovulation'
                    ? 'First Day of Last Menstrual Period (LMP)'
                    : pregnancyMethod === 'conception'
                      ? 'Conception Date'
                      : 'IVF Transfer Date'
                }
                id="lmp-date"
              />
              {(pregnancyMethod === 'lmp' || activeTab === 'ovulation') && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <label htmlFor="cycle-len-slider">Average Cycle Length (Days)</label>
                    <span className="text-indigo-600 font-bold">{cycleLength} Days</span>
                  </div>
                  <input id="cycle-len-slider" type="range" min="20" max="45" value={cycleLength} onChange={(e) => setCycleLength(Number(e.target.value))} className="w-full mt-2 accent-indigo-600" />
                </div>
              )}
              {activeTab === 'ovulation' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <label htmlFor="luteal-slider">Luteal Phase Duration (Days)</label>
                    <span className="text-indigo-600 font-bold">{lutealPhase} Days</span>
                  </div>
                  <input id="luteal-slider" type="range" min="10" max="20" value={lutealPhase} onChange={(e) => setLutealPhase(Number(e.target.value))} className="w-full mt-2 accent-indigo-600" />
                </div>
              )}
            </div>
          )}

          {/* Water specific */}
          {isWaterTab && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <label htmlFor="water-ex-slider">Daily Exercise Time (Minutes)</label>
                  <span className="text-indigo-600 font-bold">{exerciseTime} Mins</span>
                </div>
                <input id="water-ex-slider" type="range" min="0" max="180" step="5" value={exerciseTime} onChange={(e) => setExerciseTime(Number(e.target.value))} className="w-full mt-2 accent-indigo-600" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1.5" htmlFor="climate-select">Climate Type</label>
                <select id="climate-select" value={climate} onChange={(e) => setClimate(e.target.value as 'cold' | 'temperate' | 'hot')} className="tv-input">
                  <option value="cold">Cold Climate</option>
                  <option value="temperate">Temperate Climate</option>
                  <option value="hot">Hot / Dry Climate (+0.5L)</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-slate-900 dark:to-indigo-950/30 p-6 shadow-xs">
            {activeTab === 'protein-intake' && (
              <div className="space-y-4">
                {proteinResults.warning && <StatusBadge type="error">{proteinResults.warning}</StatusBadge>}
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">Optimal Daily Protein Target</span>
                  <span className="text-5xl font-black text-indigo-700 dark:text-indigo-300">
                    {proteinResults.targetGrams} <span className="text-lg font-medium">g / day</span>
                  </span>
                  <p className="text-xs text-slate-500 mt-1">
                    Recommended Range: <strong>{proteinResults.minGrams}–{proteinResults.maxGrams} g/day</strong> ({proteinResults.proteinCalories} kcal · {proteinResults.gramsPerKg} g/kg · {proteinResults.gramsPerLb} g/lb)
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-indigo-100 dark:border-slate-800 pt-4 text-xs">
                  <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-indigo-100 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Per Meal ({mealsPerDay}×/day)</span>
                    <span className="text-lg font-black text-emerald-600">{proteinResults.gramsPerMeal} g / meal</span>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-indigo-100 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Reference Weight Base</span>
                    <span className="text-lg font-black text-slate-800 dark:text-slate-100">{proteinResults.effectiveMassKg} kg {useLeanMass ? '(LBM)' : ''}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 p-3.5 border border-indigo-100 dark:border-slate-800 text-xs space-y-1.5">
                  <span className="font-bold text-slate-700 dark:text-slate-200 block">Daily Whole-Food Equivalents (~{proteinResults.targetGrams}g):</span>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <span>🐔 Chicken Breast: <strong>{proteinResults.foodEquivalents.chickenBreastG} g</strong></span>
                    <span>🧀 Paneer / Tofu: <strong>{proteinResults.foodEquivalents.paneerOrTofuG} g</strong></span>
                    <span>🥚 Whole Eggs: <strong>{proteinResults.foodEquivalents.eggs} eggs</strong></span>
                    <span>🥤 Whey Isolate: <strong>{proteinResults.foodEquivalents.wheyScoops} scoops</strong></span>
                  </div>
                </div>
              </div>
            )}

            {(activeTab === 'pregnancy-week' || activeTab === 'pregnancy-due-date') && (
              <div className="space-y-4">
                {pregnancyDetails.warning && <StatusBadge type="error">{pregnancyDetails.warning}</StatusBadge>}
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    {activeTab === 'pregnancy-week' ? 'Current Gestational Age' : 'Estimated Due Date'}
                  </span>
                  <span className="text-4xl font-black text-indigo-700 dark:text-indigo-300 block mt-1">
                    {activeTab === 'pregnancy-week'
                      ? `${pregnancyDetails.weeks} Weeks, ${pregnancyDetails.days} Days`
                      : pregnancyDetails.dueDateStr}
                  </span>
                  <span className="text-xs text-slate-500 mt-1 block">
                    Trimester {pregnancyDetails.trimester} · {pregnancyDetails.daysRemaining} Days Remaining · Due {pregnancyDetails.dueDateStr}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <span>40-Week Pregnancy Journey</span>
                    <span>{pregnancyDetails.progressPct}%</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-pink-500 to-indigo-600 rounded-full transition-all" style={{ width: `${pregnancyDetails.progressPct}%` }} />
                  </div>
                </div>

                {/* Baby Size & Weekly Development Card */}
                <div className="rounded-xl bg-white dark:bg-slate-900 p-4 border border-indigo-100 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase text-pink-600 tracking-wider">Week {pregnancyDetails.weeks} Fetal Milestone</span>
                    <span className="px-2 py-0.5 rounded bg-pink-50 dark:bg-pink-950/40 text-pink-700 dark:text-pink-300 font-bold">
                      Size: {pregnancyDetails.milestone.fruit}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <span>📏 Est. Length: <strong>{pregnancyDetails.milestone.lengthCm}</strong></span>
                    <span>⚖️ Est. Weight: <strong>{pregnancyDetails.milestone.weightG}</strong></span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">{pregnancyDetails.milestone.highlight}</p>
                </div>
              </div>
            )}

            {activeTab === 'calorie' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">Maintenance Energy Needs (TDEE)</span>
                  <span className="text-5xl font-black text-indigo-700 dark:text-indigo-300">{calorieResults.tdee} <span className="text-lg font-medium">kcal/day</span></span>
                </div>
                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 dark:border-slate-800 pt-4 text-xs">
                  <div><span className="block text-slate-500">BMR</span><strong className="text-sm">{calorieResults.bmr} kcal</strong></div>
                  <div><span className="block text-slate-500">Mild Loss (-250)</span><strong className="text-sm">{calorieResults.mildLoss} kcal</strong></div>
                  <div><span className="block text-slate-500">Fat Loss (-500)</span><strong className="text-sm">{calorieResults.loss} kcal</strong></div>
                  <div><span className="block text-slate-500">Muscle Gain (+500)</span><strong className="text-sm">{calorieResults.gain} kcal</strong></div>
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 p-3 border border-indigo-100 dark:border-slate-800 text-xs">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1.5">Balanced Daily Macro Targets (30P / 40C / 30F)</span>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 p-2">
                      <span className="text-[10px] text-emerald-700 block">Protein</span>
                      <strong className="text-sm text-emerald-800 dark:text-emerald-300">{calorieResults.macros.proteinG}g</strong>
                    </div>
                    <div className="rounded-lg bg-indigo-50 dark:bg-indigo-950/30 p-2">
                      <span className="text-[10px] text-indigo-700 block">Carbs</span>
                      <strong className="text-sm text-indigo-800 dark:text-indigo-300">{calorieResults.macros.carbsG}g</strong>
                    </div>
                    <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 p-2">
                      <span className="text-[10px] text-amber-700 block">Fats</span>
                      <strong className="text-sm text-amber-800 dark:text-amber-300">{calorieResults.macros.fatsG}g</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'bmr' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">Basal Metabolic Rate (Mifflin-St Jeor)</span>
                  <span className="text-5xl font-black text-indigo-700 dark:text-indigo-300">{bmrResults.mifflin} <span className="text-lg font-medium">kcal/day</span></span>
                </div>
                <div className="border-t border-indigo-100 dark:border-slate-800 pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between"><span>Revised Harris-Benedict:</span><strong>{bmrResults.harris} kcal</strong></div>
                  <div className="flex justify-between"><span>Katch-McArdle (at {bodyFatInputPct}% BF):</span><strong>{bmrResults.katch} kcal</strong></div>
                  {[
                    ['Sedentary (×1.2)', 1.2],
                    ['Lightly Active (×1.375)', 1.375],
                    ['Moderately Active (×1.55)', 1.55],
                    ['Very Active (×1.725)', 1.725],
                    ['Athlete / Heavy Work (×1.9)', 1.9],
                  ].map(([lbl, mult]) => (
                    <div key={lbl as string} className="flex justify-between text-slate-500"><span>{lbl}</span><strong>{Math.round(bmrResults.mifflin * (mult as number))} kcal</strong></div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'body-fat' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">Body Fat %</span>
                    <span className="text-5xl font-black text-indigo-700 dark:text-indigo-300">{bodyFatResults.percentage}%</span>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-black text-xs">{bodyFatResults.category}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs border-t border-indigo-100 dark:border-slate-800 pt-3">
                  <div><span className="block text-slate-500">Lean Mass</span><strong>{bodyFatResults.leanMass} {unitSystem === 'metric' ? 'kg' : 'lbs'}</strong></div>
                  <div><span className="block text-slate-500">Fat Mass</span><strong>{bodyFatResults.fatMass} {unitSystem === 'metric' ? 'kg' : 'lbs'}</strong></div>
                </div>
              </div>
            )}

            {activeTab === 'ideal-weight' && (
              <div className="space-y-4">
                {idealWeightResults.under5Ft && <StatusBadge type="info">Heights below 5 ft (60 in) clamp Devine/Robinson baselines to the 5 ft minimum.</StatusBadge>}
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">Ideal Body Weight (Devine)</span>
                  <span className="text-5xl font-black text-indigo-700 dark:text-indigo-300">{idealWeightResults.devine} <span className="text-lg font-medium">{idealWeightResults.unit}</span></span>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t border-indigo-100 dark:border-slate-800 pt-3 text-xs">
                  <div><span className="block text-slate-500">Robinson</span><strong>{idealWeightResults.robinson} {idealWeightResults.unit}</strong></div>
                  <div><span className="block text-slate-500">Miller</span><strong>{idealWeightResults.miller} {idealWeightResults.unit}</strong></div>
                  <div className="col-span-2"><span className="block text-slate-500">Healthy BMI Weight Range</span><strong className="text-emerald-600">{idealWeightResults.normalRange}</strong></div>
                </div>
              </div>
            )}

            {activeTab === 'ovulation' && (
              <div className="space-y-4">
                {!ovulationResults.valid && <StatusBadge type="error">Cycle length must exceed luteal phase duration.</StatusBadge>}
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">Next Projected Ovulation Day</span>
                  <span className="text-3xl font-black text-indigo-700 dark:text-indigo-300">{ovulationResults.ovulationDay}</span>
                </div>
                <div className="border-t border-indigo-100 dark:border-slate-800 pt-3 text-xs space-y-2">
                  <div><span className="block text-slate-500">Peak Fertile Window (6 Days)</span><strong className="text-emerald-600">{ovulationResults.fertileStart} — {ovulationResults.fertileEnd}</strong></div>
                  <div><span className="block text-slate-500">Next Expected Period</span><strong>{ovulationResults.nextPeriod}</strong></div>
                </div>
              </div>
            )}

            {isWaterTab && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">Recommended Daily Hydration</span>
                  <span className="text-5xl font-black text-indigo-700 dark:text-indigo-300">{waterResults.liters} <span className="text-lg font-medium">Liters/day</span></span>
                </div>
                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 dark:border-slate-800 pt-3 text-xs">
                  <div><span className="block text-slate-500">Fluid Ounces</span><strong>{waterResults.oz} fl oz</strong></div>
                  <div><span className="block text-slate-500">Glasses (8 oz)</span><strong>~ {waterResults.cups} Cups</strong></div>
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end border-t border-indigo-100/50 dark:border-slate-800 pt-4">
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
