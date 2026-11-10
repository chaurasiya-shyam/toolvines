'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { LocalDateInput } from '@/components/tools/shared/LocalDateInput';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { triggerNavigationProgress } from '@/components/navigation-progress';

type HealthTab =
  | 'calorie'
  | 'bmr'
  | 'body-fat'
  | 'ideal-weight'
  | 'pregnancy-due-date'
  | 'ovulation'
  | 'water-intake';

const TAB_ROUTES: Record<HealthTab, string> = {
  calorie: 'calorie-calculator',
  bmr: 'bmr-calculator',
  'body-fat': 'body-fat-calculator',
  'ideal-weight': 'ideal-weight-calculator',
  'pregnancy-due-date': 'pregnancy-due-date-calculator',
  ovulation: 'ovulation-calculator',
  'water-intake': 'water-intake-calculator',
};

export default function HealthFamilyCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<HealthTab>(() => {
    if (!tool?.id) return 'calorie';
    if (tool.id === 'calorie-calculator') return 'calorie';
    if (tool.id === 'bmr-calculator') return 'bmr';
    if (tool.id === 'body-fat-calculator') return 'body-fat';
    if (tool.id === 'ideal-weight-calculator') return 'ideal-weight';
    if (tool.id === 'pregnancy-due-date-calculator') return 'pregnancy-due-date';
    if (tool.id === 'ovulation-calculator') return 'ovulation';
    if (tool.id === 'water-intake-calculator') return 'water-intake';
    return 'calorie';
  });

  const router = useRouter();

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    const foundTab = Object.keys(TAB_ROUTES).find(
      (key) => TAB_ROUTES[key as HealthTab] === tool.id
    ) as HealthTab | undefined;
    if (foundTab) {
      setActiveTab(foundTab);
    }
  }

  // Common User Profile Settings
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState<number>(30);
  const [weight, setWeight] = useState<number>(70); // kg
  const [height, setHeight] = useState<number>(175); // cm
  const [activity, setActivity] = useState<number>(1.2); // sedentary

  // Body Fat Specific Inputs
  const [neck, setNeck] = useState<number>(38); // cm
  const [waist, setWaist] = useState<number>(85); // cm
  const [hip, setHip] = useState<number>(90); // cm (female)

  // Pregnancy / Ovulation Inputs
  const [lmpDate, setLmpDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 60); // 60 days ago
    return d.toISOString().split('T')[0];
  });
  const [cycleLength, setCycleLength] = useState<number>(28);
  const [lutealPhase, setLutealPhase] = useState<number>(14);

  // Water Intake Inputs
  const [exerciseTime, setExerciseTime] = useState<number>(30); // mins
  const [climate, setClimate] = useState<'cold' | 'temperate' | 'hot'>('temperate');

  // Helper unit conversions
  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric');

  // Convert inputs if using imperial
  const weightKg = unitSystem === 'metric' ? weight : weight * 0.45359237;
  const heightCm = unitSystem === 'metric' ? height : height * 2.54;
  const neckCm = unitSystem === 'metric' ? neck : neck * 2.54;
  const waistCm = unitSystem === 'metric' ? waist : waist * 2.54;
  const hipCm = unitSystem === 'metric' ? hip : hip * 2.54;

  // 1. Calorie Calculator logic (Mifflin-St Jeor TDEE)
  const calorieResults = useMemo(() => {
    const baseBmr =
      gender === 'male'
        ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
        : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

    const tdee = baseBmr * activity;
    return {
      bmr: Math.round(baseBmr),
      tdee: Math.round(tdee),
      mildLoss: Math.round(tdee - 250),
      loss: Math.round(tdee - 500),
      gain: Math.round(tdee + 500),
    };
  }, [gender, age, weightKg, heightCm, activity]);

  // 2. BMR logic (Mifflin-St Jeor vs Harris-Benedict)
  const bmrResults = useMemo(() => {
    const mifflin =
      gender === 'male'
        ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
        : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

    const harris =
      gender === 'male'
        ? 13.397 * weightKg + 4.799 * heightCm - 5.677 * age + 88.362
        : 9.247 * weightKg + 3.098 * heightCm - 4.33 * age + 447.593;

    return {
      mifflin: Math.round(mifflin),
      harris: Math.round(harris),
    };
  }, [gender, age, weightKg, heightCm]);

  // 3. Body Fat logic (US Navy Method)
  const bodyFatResults = useMemo(() => {
    let bf = 0;
    if (gender === 'male') {
      const logWaistNeck = Math.log10(waistCm - neckCm);
      const logHeight = Math.log10(heightCm);
      if (waistCm > neckCm && logHeight > 0) {
        bf = 495 / (1.0324 - 0.19077 * logWaistNeck + 0.15456 * logHeight) - 450;
      }
    } else {
      const logWaistHipNeck = Math.log10(waistCm + hipCm - neckCm);
      const logHeight = Math.log10(heightCm);
      if (waistCm + hipCm > neckCm && logHeight > 0) {
        bf = 495 / (1.29579 - 0.35004 * logWaistHipNeck + 0.22100 * logHeight) - 450;
      }
    }

    bf = Math.max(2, Math.min(60, bf));
    const fatMass = (bf / 100) * weightKg;
    const leanMass = weightKg - fatMass;

    let category = 'Unknown';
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
      percentage: parseFloat(bf.toFixed(1)),
      fatMass: parseFloat(fatMass.toFixed(1)),
      leanMass: parseFloat(leanMass.toFixed(1)),
      category,
    };
  }, [gender, weightKg, heightCm, neckCm, waistCm, hipCm]);

  // 4. Ideal Body Weight (IBW)
  const idealWeightResults = useMemo(() => {
    const inchesOver5Ft = Math.max(0, heightCm / 2.54 - 60);

    const devine =
      gender === 'male'
        ? 50.0 + 2.3 * inchesOver5Ft
        : 45.5 + 2.3 * inchesOver5Ft;

    const robinson =
      gender === 'male'
        ? 52.0 + 1.9 * inchesOver5Ft
        : 49.0 + 1.7 * inchesOver5Ft;

    const miller =
      gender === 'male'
        ? 56.2 + 1.41 * inchesOver5Ft
        : 53.1 + 1.36 * inchesOver5Ft;

    const minNormal = 18.5 * Math.pow(heightCm / 100, 2);
    const maxNormal = 24.9 * Math.pow(heightCm / 100, 2);

    return {
      devine: Math.round(devine),
      robinson: Math.round(robinson),
      miller: Math.round(miller),
      normalRange: `${Math.round(minNormal)} - ${Math.round(maxNormal)}`,
    };
  }, [gender, heightCm]);

  // 5. Pregnancy Due Date
  const pregnancyResults = useMemo(() => {
    const lmp = new Date(lmpDate);
    if (isNaN(lmp.getTime())) {
      return { due: 'Invalid Date', weeks: 0, days: 0, trimester: 1 };
    }

    const due = new Date(lmp.getTime());
    due.setDate(due.getDate() + 280 + (cycleLength - 28));

    const today = new Date();
    const diffTime = today.getTime() - lmp.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const weeks = Math.floor(diffDays / 7);
    const remainingDays = diffDays % 7;

    let trimester = 1;
    if (weeks >= 28) trimester = 3;
    else if (weeks >= 13) trimester = 2;

    return {
      due: due.toDateString(),
      weeks: Math.max(0, weeks),
      days: Math.max(0, remainingDays),
      trimester,
    };
  }, [lmpDate, cycleLength]);

  // 6. Ovulation logic
  const ovulationResults = useMemo(() => {
    const lmp = new Date(lmpDate);
    if (isNaN(lmp.getTime())) {
      return { fertileStart: 'N/A', fertileEnd: 'N/A', ovulationDay: 'N/A' };
    }

    const nextPeriod = new Date(lmp.getTime());
    nextPeriod.setDate(nextPeriod.getDate() + cycleLength);

    const ovulation = new Date(nextPeriod.getTime());
    ovulation.setDate(ovulation.getDate() - lutealPhase);

    const fertileStart = new Date(ovulation.getTime());
    fertileStart.setDate(fertileStart.getDate() - 5);

    const fertileEnd = new Date(ovulation.getTime());
    fertileEnd.setDate(fertileEnd.getDate() + 1);

    return {
      ovulationDay: ovulation.toDateString(),
      fertileStart: fertileStart.toDateString(),
      fertileEnd: fertileEnd.toDateString(),
    };
  }, [lmpDate, cycleLength, lutealPhase]);

  // 7. Water Intake logic
  const waterResults = useMemo(() => {
    const weightLbs = weightKg * 2.20462262;
    let baseOz = weightLbs * 0.5;

    // Exercise modifier
    baseOz += (exerciseTime / 30) * 12;

    // Climate modifier
    if (climate === 'hot') baseOz += 16;
    else if (climate === 'cold') baseOz -= 8;

    const liters = baseOz * 0.0295735;
    const cups = baseOz / 8;

    return {
      oz: Math.round(baseOz),
      liters: parseFloat(liters.toFixed(1)),
      cups: Math.round(cups),
    };
  }, [weightKg, exerciseTime, climate]);

  const copyText = useMemo(() => {
    switch (activeTab) {
      case 'calorie':
        return `Calorie Target Estimation\nBMR: ${calorieResults.bmr} kcal/day\nTDEE: ${calorieResults.tdee} kcal/day\nWeight Loss: ${calorieResults.loss} kcal/day\nWeight Gain: ${calorieResults.gain} kcal/day`;
      case 'bmr':
        return `BMR (Basal Metabolic Rate)\nMifflin-St Jeor: ${bmrResults.mifflin} kcal/day\nHarris-Benedict: ${bmrResults.harris} kcal/day`;
      case 'body-fat':
        return `Body Fat Analysis\nBody Fat: ${bodyFatResults.percentage}%\nCategory: ${bodyFatResults.category}\nFat Mass: ${bodyFatResults.fatMass} kg\nLean Mass: ${bodyFatResults.leanMass} kg`;
      case 'ideal-weight':
        return `Ideal Body Weight (IBW)\nDevine Formula: ${idealWeightResults.devine} kg\nRobinson Formula: ${idealWeightResults.robinson} kg\nMiller Formula: ${idealWeightResults.miller} kg\nNormal BMI Range: ${idealWeightResults.normalRange} kg`;
      case 'pregnancy-due-date':
        return `Pregnancy Tracking\nEstimated Due Date: ${pregnancyResults.due}\nGestational Stage: ${pregnancyResults.weeks} Weeks and ${pregnancyResults.days} Days\nTrimester: ${pregnancyResults.trimester}`;
      case 'ovulation':
        return `Ovulation & Fertility Tracker\nEstimated Ovulation Date: ${ovulationResults.ovulationDay}\nFertile Window: ${ovulationResults.fertileStart} to ${ovulationResults.fertileEnd}`;
      case 'water-intake':
        return `Recommended Daily Hydration\nWater Intake: ${waterResults.liters} Liters / ${waterResults.oz} fl oz (~${waterResults.cups} cups)`;
    }
  }, [
    activeTab,
    calorieResults,
    bmrResults,
    bodyFatResults,
    idealWeightResults,
    pregnancyResults,
    ovulationResults,
    waterResults,
  ]);

  return (
    <div className="space-y-6">
      {/* Tab Selectors */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['calorie', '🔥 Calorie'],
            ['bmr', '💓 BMR'],
            ['body-fat', '📏 Body Fat'],
            ['ideal-weight', '🏃 Weight'],
            ['pregnancy-due-date', '👶 Due Date'],
            ['ovulation', '📅 Fertile'],
            ['water-intake', '💧 Hydration'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => {
              triggerNavigationProgress('Opening...');
              router.push('/tools/' + TAB_ROUTES[tab]);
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
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Configure Inputs
            </h3>
            <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
              <button
                onClick={() => setUnitSystem('metric')}
                className={`px-2 py-1 rounded-md ${
                  unitSystem === 'metric' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                Metric
              </button>
              <button
                onClick={() => setUnitSystem('imperial')}
                className={`px-2 py-1 rounded-md ${
                  unitSystem === 'imperial' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
                }`}
              >
                Imperial
              </button>
            </div>
          </div>

          {/* Conditional inputs */}
          {activeTab !== 'pregnancy-due-date' && activeTab !== 'ovulation' && (
            <div className="space-y-4">
              {/* Gender selector */}
              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1.5">Gender</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      checked={gender === 'male'}
                      onChange={() => setGender('male')}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    Male
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="gender"
                      checked={gender === 'female'}
                      onChange={() => setGender('female')}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    Female
                  </label>
                </div>
              </div>

              {/* Age */}
              {activeTab !== 'water-intake' && activeTab !== 'ideal-weight' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Age (Years)</span>
                    <span className="text-indigo-600 font-bold">{age} Years</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600"
                  />
                  <input
                    type="number" placeholder="0"
                    value={age === 0 ? '' : age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="tv-input mt-2"
                  />
                </div>
              )}

              {/* Height */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Height ({unitSystem === 'metric' ? 'cm' : 'inches'})</span>
                  <span className="text-indigo-600 font-bold">
                    {height} {unitSystem === 'metric' ? 'cm' : 'in'}
                  </span>
                </div>
                <input
                  type="range"
                  min={unitSystem === 'metric' ? "100" : "39"}
                  max={unitSystem === 'metric' ? "220" : "86"}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
                <input
                  type="number" placeholder="0"
                  value={height === 0 ? '' : height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="tv-input mt-2"
                />
              </div>

              {/* Weight */}
              {activeTab !== 'ideal-weight' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Weight ({unitSystem === 'metric' ? 'kg' : 'lbs'})</span>
                    <span className="text-indigo-600 font-bold">
                      {weight} {unitSystem === 'metric' ? 'kg' : 'lbs'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={unitSystem === 'metric' ? "30" : "66"}
                    max={unitSystem === 'metric' ? "200" : "440"}
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600"
                  />
                  <input
                    type="number" placeholder="0"
                    value={weight === 0 ? '' : weight}
                    onChange={(e) => setWeight(Number(e.target.value))}
                    className="tv-input mt-2"
                  />
                </div>
              )}
            </div>
          )}

          {/* Calorie specific */}
          {activeTab === 'calorie' && (
            <div>
              <label className="text-xs font-semibold text-slate-500 block mb-1.5" htmlFor="activity-select">
                Activity Level
              </label>
              <select
                id="activity-select"
                value={activity}
                onChange={(e) => setActivity(Number(e.target.value))}
                className="tv-input"
              >
                <option value="1.2">Sedentary (Little to no exercise)</option>
                <option value="1.375">Lightly Active (Light exercise 1-3 days/week)</option>
                <option value="1.55">Moderately Active (Moderate exercise 3-5 days/week)</option>
                <option value="1.725">Very Active (Hard exercise 6-7 days/week)</option>
                <option value="1.9">Extra Active (Very hard exercise, physical job)</option>
              </select>
            </div>
          )}

          {/* Body fat specific */}
          {activeTab === 'body-fat' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Neck Circumference ({unitSystem === 'metric' ? 'cm' : 'inches'})</span>
                  <span className="text-indigo-600 font-bold">{neck}</span>
                </div>
                <input
                  type="range"
                  min={unitSystem === 'metric' ? "25" : "10"}
                  max={unitSystem === 'metric' ? "60" : "24"}
                  value={neck}
                  onChange={(e) => setNeck(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Waist Circumference ({unitSystem === 'metric' ? 'cm' : 'inches'})</span>
                  <span className="text-indigo-600 font-bold">{waist}</span>
                </div>
                <input
                  type="range"
                  min={unitSystem === 'metric' ? "50" : "20"}
                  max={unitSystem === 'metric' ? "150" : "60"}
                  value={waist}
                  onChange={(e) => setWaist(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              {gender === 'female' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Hip Circumference ({unitSystem === 'metric' ? 'cm' : 'inches'})</span>
                    <span className="text-indigo-600 font-bold">{hip}</span>
                  </div>
                  <input
                    type="range"
                    min={unitSystem === 'metric' ? "60" : "24"}
                    max={unitSystem === 'metric' ? "160" : "63"}
                    value={hip}
                    onChange={(e) => setHip(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600"
                  />
                </div>
              )}
            </div>
          )}

          {/* Pregnancy & Ovulation specific */}
          {(activeTab === 'pregnancy-due-date' || activeTab === 'ovulation') && (
            <div className="space-y-4">
              <LocalDateInput
                value={lmpDate}
                onChange={setLmpDate}
                label="First Day of Last Menstrual Period (LMP)"
                id="lmp-date"
              />

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Average Cycle Length (Days)</span>
                  <span className="text-indigo-600 font-bold">{cycleLength} Days</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="45"
                  value={cycleLength}
                  onChange={(e) => setCycleLength(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              {activeTab === 'ovulation' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Luteal Phase Duration (Days)</span>
                    <span className="text-indigo-600 font-bold">{lutealPhase} Days</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="20"
                    value={lutealPhase}
                    onChange={(e) => setLutealPhase(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600"
                  />
                </div>
              )}
            </div>
          )}

          {/* Water specific */}
          {activeTab === 'water-intake' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Daily Exercise Time (Minutes)</span>
                  <span className="text-indigo-600 font-bold">{exerciseTime} Mins</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="180"
                  step="5"
                  value={exerciseTime}
                  onChange={(e) => setExerciseTime(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 block mb-1.5" htmlFor="climate-select">
                  Climate Type
                </label>
                <select
                  id="climate-select"
                  value={climate}
                  onChange={(e) => setClimate(e.target.value as any)}
                  className="tv-input"
                >
                  <option value="cold">Cold Climate</option>
                  <option value="temperate">Temperate Climate</option>
                  <option value="hot">Hot / Dry Climate (+0.5L / 16oz)</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs">
            {activeTab === 'calorie' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Maintenance Energy Needs (TDEE)
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {calorieResults.tdee} <span className="text-lg font-medium">kcal/day</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Basal Metabolic Rate</span>
                    <span className="text-sm font-bold text-slate-800">
                      {calorieResults.bmr} kcal
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Mild Weight Loss (-250 kcal)</span>
                    <span className="text-sm font-bold text-slate-800">
                      {calorieResults.mildLoss} kcal
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Weight Loss (-500 kcal)</span>
                    <span className="text-sm font-bold text-slate-800">
                      {calorieResults.loss} kcal
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Weight Gain (+500 kcal)</span>
                    <span className="text-sm font-bold text-slate-800">
                      {calorieResults.gain} kcal
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'bmr' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Basal Metabolic Rate (Mifflin)
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {bmrResults.mifflin} <span className="text-lg font-medium">kcal/day</span>
                  </span>
                </div>

                <div className="border-t border-indigo-100 pt-4 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Mifflin-St Jeor Formula:</span>
                    <span className="font-bold text-slate-800">{bmrResults.mifflin} kcal</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Harris-Benedict Formula:</span>
                    <span className="font-bold text-slate-800">{bmrResults.harris} kcal</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-2">
                    BMR represents the minimum amount of energy (calories) your body needs to
                    function at complete rest, supporting vital operations like breathing and circulation.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'body-fat' && (
              <div className="space-y-6">
                {/* Primary Fat % Display & Badge */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block">
                      Estimated Body Fat Percentage
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-5xl font-black text-indigo-700 dark:text-indigo-300">
                        {bodyFatResults.percentage}
                      </span>
                      <span className="text-xl font-black text-indigo-500">%</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-1">
                      Body Category
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-black text-xs">
                      {bodyFatResults.category}
                    </span>
                  </div>
                </div>

                {/* Visual Body Composition Split Bar */}
                <div className="space-y-2 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                      Lean Mass ({bodyFatResults.leanMass} kg / {(100 - bodyFatResults.percentage).toFixed(1)}%)
                    </span>
                    <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                      Fat Mass ({bodyFatResults.fatMass} kg / {bodyFatResults.percentage}%)
                    </span>
                  </div>

                  <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex shadow-inner">
                    <div
                      style={{ width: `${Math.max(5, Math.min(95, 100 - bodyFatResults.percentage))}%` }}
                      className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-500"
                    />
                    <div
                      style={{ width: `${Math.max(5, Math.min(95, bodyFatResults.percentage))}%` }}
                      className="bg-gradient-to-r from-amber-400 to-rose-500 h-full transition-all duration-500"
                    />
                  </div>
                </div>

                {/* Category Scale & Marker */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-700 dark:text-slate-300">
                    <span>Body Fat Category Scale ({gender === 'male' ? 'Men' : 'Women'})</span>
                    <span className="text-[10px] text-slate-400 font-medium">US Navy Method</span>
                  </div>

                  {/* Multi-segment Scale Bar */}
                  <div className="relative pt-6">
                    {/* Position Indicator Arrow */}
                    <div
                      className="absolute top-0 transition-all duration-500 -ml-3 flex flex-col items-center z-10"
                      style={{
                        left: `${Math.max(5, Math.min(95, (bodyFatResults.percentage / 45) * 100))}%`,
                      }}
                    >
                      <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-800 shadow-xs whitespace-nowrap">
                        {bodyFatResults.percentage}%
                      </span>
                      <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-indigo-600 dark:border-t-indigo-400 mt-0.5" />
                    </div>

                    <div className="grid grid-cols-5 gap-1 h-3.5 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 p-0.5">
                      <div className="bg-sky-400 rounded-l-lg h-full" title="Essential Fat" />
                      <div className="bg-emerald-500 h-full" title="Athletes" />
                      <div className="bg-teal-500 h-full" title="Fitness" />
                      <div className="bg-amber-500 h-full" title="Average" />
                      <div className="bg-rose-500 rounded-r-lg h-full" title="Obese" />
                    </div>

                    <div className="grid grid-cols-5 text-[10px] font-bold text-slate-400 text-center mt-1.5">
                      <span>Essential</span>
                      <span>Athletes</span>
                      <span>Fitness</span>
                      <span>Average</span>
                      <span>Obese</span>
                    </div>
                  </div>
                </div>

                {/* Recommendations Card */}
                <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/30 p-4 text-xs space-y-2">
                  <span className="font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                    💡 Recommendations for {bodyFatResults.category}:
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {bodyFatResults.category === 'Athletes' || bodyFatResults.category === 'Fitness'
                      ? 'Excellent body composition! Maintain your current muscle mass with balanced resistance training and adequate protein intake.'
                      : bodyFatResults.category === 'Average'
                      ? 'Healthy range! Focus on progressive strength training 3x/week and a slight calorie balance to improve muscle definition.'
                      : bodyFatResults.category === 'Essential fat'
                      ? 'Caution: Very low body fat levels can affect hormone balance. Ensure sufficient healthy fats (avocados, nuts, olive oil) in your nutrition plan.'
                      : 'Aim for a moderate 300-500 kcal deficit with daily walking and resistance exercises to preserve lean body mass while reducing fat.'}
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'ideal-weight' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Ideal Body Weight (Devine)
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {idealWeightResults.devine} <span className="text-lg font-medium">kg</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Robinson Formula</span>
                    <span className="text-sm font-bold text-slate-800">
                      {idealWeightResults.robinson} kg
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Miller Formula</span>
                    <span className="text-sm font-bold text-slate-800">
                      {idealWeightResults.miller} kg
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-slate-500 font-sans">Normal BMI Weight Range</span>
                    <span className="text-sm font-bold text-emerald-700">
                      {idealWeightResults.normalRange} kg
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'pregnancy-due-date' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Estimated Due Date
                  </span>
                  <span className="text-3xl font-black text-indigo-700">{pregnancyResults.due}</span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Gestational Age</span>
                    <span className="text-sm font-bold text-slate-800">
                      {pregnancyResults.weeks} Weeks, {pregnancyResults.days} Days
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Current Trimester</span>
                    <span className="text-sm font-bold text-indigo-700">
                      Trimester {pregnancyResults.trimester}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ovulation' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Estimated Next Ovulation Day
                  </span>
                  <span className="text-3xl font-black text-indigo-700">
                    {ovulationResults.ovulationDay}
                  </span>
                </div>

                <div className="border-t border-indigo-100 pt-4 text-xs space-y-2">
                  <div>
                    <span className="block text-slate-500 font-sans">Peak Fertile Window</span>
                    <span className="text-sm font-bold text-emerald-700">
                      {ovulationResults.fertileStart} — {ovulationResults.fertileEnd}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-2">
                    The fertile window includes the 5 days before ovulation and the day of ovulation
                    itself, which represents the phase with the highest likelihood of successful conception.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'water-intake' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Recommended Daily Hydration
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {waterResults.liters} <span className="text-lg font-medium">Liters/day</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Fluid Ounces</span>
                    <span className="text-sm font-bold text-slate-800">
                      {waterResults.oz} fl oz
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Cups equivalent (8 oz)</span>
                    <span className="text-sm font-bold text-slate-800">
                      ~ {waterResults.cups} Cups
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Copy Button */}
            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
