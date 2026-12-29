export type ProteinGoal = 'sedentary' | 'general' | 'fat_loss' | 'muscle_gain' | 'athlete';
export type PregnancyDateMethod = 'lmp' | 'conception' | 'ivf_day5' | 'ivf_day3';

export interface ProteinGoalSpec {
  label: string;
  minGPerKg: number;
  targetGPerKg: number;
  maxGPerKg: number;
}

export const PROTEIN_GOALS: Record<ProteinGoal, ProteinGoalSpec> = {
  sedentary: { label: 'Sedentary Maintenance (0.8–1.0 g/kg)', minGPerKg: 0.8, targetGPerKg: 0.9, maxGPerKg: 1.0 },
  general: { label: 'Active / General Fitness (1.2–1.5 g/kg)', minGPerKg: 1.2, targetGPerKg: 1.35, maxGPerKg: 1.5 },
  fat_loss: { label: 'Fat Loss / Cutting (1.6–2.0 g/kg)', minGPerKg: 1.6, targetGPerKg: 1.8, maxGPerKg: 2.0 },
  muscle_gain: { label: 'Muscle Hypertrophy (1.8–2.2 g/kg)', minGPerKg: 1.8, targetGPerKg: 2.0, maxGPerKg: 2.2 },
  athlete: { label: 'Strength / Endurance Athlete (2.0–2.4 g/kg)', minGPerKg: 2.0, targetGPerKg: 2.2, maxGPerKg: 2.4 },
};

export interface ProteinIntakeResult {
  valid: boolean;
  warning?: string;
  effectiveMassKg: number;
  minGrams: number;
  targetGrams: number;
  maxGrams: number;
  gramsPerMeal: number;
  gramsPerKg: number;
  gramsPerLb: number;
  proteinCalories: number;
  foodEquivalents: {
    eggs: number;
    chickenBreastG: number;
    paneerOrTofuG: number;
    wheyScoops: number;
  };
}

export function calculateProteinIntake(params: {
  weightKg: number;
  goal: ProteinGoal;
  mealsPerDay: number;
  useLeanMass: boolean;
  bodyFatPct: number;
}): ProteinIntakeResult {
  const safeWeight = Math.max(0, params.weightKg);
  if (safeWeight < 20 || safeWeight > 350) {
    return {
      valid: false,
      warning: 'Enter a realistic body weight between 20 kg (44 lbs) and 350 kg (770 lbs).',
      effectiveMassKg: 0,
      minGrams: 0,
      targetGrams: 0,
      maxGrams: 0,
      gramsPerMeal: 0,
      gramsPerKg: 0,
      gramsPerLb: 0,
      proteinCalories: 0,
      foodEquivalents: { eggs: 0, chickenBreastG: 0, paneerOrTofuG: 0, wheyScoops: 0 },
    };
  }

  const bf = Math.max(3, Math.min(60, params.bodyFatPct));
  const effectiveMassKg = params.useLeanMass ? safeWeight * (1 - bf / 100) : safeWeight;
  const spec = PROTEIN_GOALS[params.goal];
  // Lean mass uses slightly higher multiplier relative to LBM (+12%) so targets stay comparable without underfeeding
  const lbmBoost = params.useLeanMass ? 1.15 : 1.0;

  const minGrams = Math.round(effectiveMassKg * spec.minGPerKg * lbmBoost);
  const targetGrams = Math.round(effectiveMassKg * spec.targetGPerKg * lbmBoost);
  const maxGrams = Math.round(effectiveMassKg * spec.maxGPerKg * lbmBoost);
  const safeMeals = Math.max(1, Math.min(8, Math.round(params.mealsPerDay)));

  return {
    valid: true,
    effectiveMassKg: parseFloat(effectiveMassKg.toFixed(1)),
    minGrams,
    targetGrams,
    maxGrams,
    gramsPerMeal: Math.round(targetGrams / safeMeals),
    gramsPerKg: parseFloat((targetGrams / safeWeight).toFixed(2)),
    gramsPerLb: parseFloat((targetGrams / (safeWeight * 2.20462)).toFixed(2)),
    proteinCalories: targetGrams * 4,
    foodEquivalents: {
      eggs: Math.ceil(targetGrams / 6.3),
      chickenBreastG: Math.round((targetGrams / 31) * 100),
      paneerOrTofuG: Math.round((targetGrams / 18) * 100),
      wheyScoops: parseFloat((targetGrams / 24).toFixed(1)),
    },
  };
}

export function parseLocalIsoDate(dateStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const yr = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const day = Number(m[3]);
  const d = new Date(yr, mo, day, 0, 0, 0, 0);
  if (d.getFullYear() !== yr || d.getMonth() !== mo || d.getDate() !== day) return null;
  return d;
}

export interface BabyMilestone {
  fruit: string;
  lengthCm: string;
  weightG: string;
  highlight: string;
}

const FETAL_MILESTONES: Array<{ minWeek: number; maxWeek: number; milestone: BabyMilestone }> = [
  { minWeek: 0, maxWeek: 4, milestone: { fruit: 'Poppy Seed', lengthCm: '0.1 cm', weightG: '< 1 g', highlight: 'Implantation & early neural plate formation begin.' } },
  { minWeek: 5, maxWeek: 6, milestone: { fruit: 'Lentil / Sweet Pea', lengthCm: '0.4–0.6 cm', weightG: '< 1 g', highlight: 'Early cardiac tube begins beating; limb buds appear.' } },
  { minWeek: 7, maxWeek: 8, milestone: { fruit: 'Raspberry', lengthCm: '1.3–1.6 cm', weightG: '1–2 g', highlight: 'Major organs & fingers begin forming rapidly.' } },
  { minWeek: 9, maxWeek: 10, milestone: { fruit: 'Strawberry / Olive', lengthCm: '2.5–3.5 cm', weightG: '4–5 g', highlight: 'Embryo transitions to fetus; first spontaneous movements.' } },
  { minWeek: 11, maxWeek: 13, milestone: { fruit: 'Lemon / Plum', lengthCm: '5.5–7.5 cm', weightG: '14–23 g', highlight: 'First trimester completes; vocal cords & kidneys active.' } },
  { minWeek: 14, maxWeek: 16, milestone: { fruit: 'Avocado', lengthCm: '9–12 cm', weightG: '45–100 g', highlight: 'Muscles strengthen; scalp hair patterns start emerging.' } },
  { minWeek: 17, maxWeek: 20, milestone: { fruit: 'Banana / Mango', lengthCm: '14–25 cm', weightG: '150–300 g', highlight: 'Mid-pregnancy anatomy scan milestone; kicks may be felt.' } },
  { minWeek: 21, maxWeek: 24, milestone: { fruit: 'Corn Ear / Papaya', lengthCm: '27–30 cm', weightG: '360–600 g', highlight: 'Inner ear balance develops; responds to loud external sounds.' } },
  { minWeek: 25, maxWeek: 27, milestone: { fruit: 'Cauliflower / Eggplant', lengthCm: '34–37 cm', weightG: '660–900 g', highlight: 'Lungs begin producing surfactant; second trimester finishes.' } },
  { minWeek: 28, maxWeek: 31, milestone: { fruit: 'Coconut / Pineapple', lengthCm: '38–41 cm', weightG: '1,000–1,500 g', highlight: 'Eyes open & detect light; rapid brain cortex growth.' } },
  { minWeek: 32, maxWeek: 35, milestone: { fruit: 'Squash / Honeydew Melon', lengthCm: '42–46 cm', weightG: '1,700–2,400 g', highlight: 'Baby gains fat stores and settles head-down frequently.' } },
  { minWeek: 36, maxWeek: 38, milestone: { fruit: 'Romaine Lettuce / Pumpkin', lengthCm: '47–49 cm', weightG: '2,600–3,100 g', highlight: 'Lungs mature and baby reaches early-term readiness.' } },
  { minWeek: 39, maxWeek: 45, milestone: { fruit: 'Watermelon', lengthCm: '50–52 cm', weightG: '3,200–3,600 g', highlight: 'Full term reached; antibodies continue transferring via placenta.' } },
];

export interface PregnancyWeekResult {
  valid: boolean;
  warning?: string;
  dueDateStr: string;
  conceptionDateStr: string;
  weeks: number;
  days: number;
  totalDays: number;
  daysRemaining: number;
  trimester: 1 | 2 | 3;
  progressPct: number;
  milestone: BabyMilestone;
}

export function calculatePregnancyWeekDetails(params: {
  referenceDate: string;
  method: PregnancyDateMethod;
  cycleLengthDays: number;
  nowDate?: Date;
}): PregnancyWeekResult {
  const ref = parseLocalIsoDate(params.referenceDate);
  if (!ref) {
    return {
      valid: false,
      warning: 'Select a valid calendar date in YYYY-MM-DD format.',
      dueDateStr: 'Choose a date',
      conceptionDateStr: 'Choose a date',
      weeks: 0,
      days: 0,
      totalDays: 0,
      daysRemaining: 280,
      trimester: 1,
      progressPct: 0,
      milestone: FETAL_MILESTONES[0].milestone,
    };
  }

  // Normalize to equivalent LMP date
  const cycleAdjust = params.method === 'lmp' ? params.cycleLengthDays - 28 : 0;
  const equivalentLmp = new Date(ref.getTime());
  if (params.method === 'conception') equivalentLmp.setDate(equivalentLmp.getDate() - 14);
  else if (params.method === 'ivf_day5') equivalentLmp.setDate(equivalentLmp.getDate() - 19);
  else if (params.method === 'ivf_day3') equivalentLmp.setDate(equivalentLmp.getDate() - 17);

  const dueDate = new Date(equivalentLmp.getTime());
  dueDate.setDate(dueDate.getDate() + 280 + cycleAdjust);

  const conception = new Date(equivalentLmp.getTime());
  conception.setDate(conception.getDate() + 14 + cycleAdjust);

  const baseToday = params.nowDate ? new Date(params.nowDate) : new Date();
  const todayMidnight = new Date(baseToday.getFullYear(), baseToday.getMonth(), baseToday.getDate(), 0, 0, 0, 0);

  const elapsedDays = Math.floor((todayMidnight.getTime() - equivalentLmp.getTime()) / 86400000);
  const clampedDays = Math.max(0, Math.min(300, elapsedDays));
  const weeks = Math.floor(clampedDays / 7);
  const days = clampedDays % 7;
  const daysRemaining = Math.max(0, Math.floor((dueDate.getTime() - todayMidnight.getTime()) / 86400000));
  const trimester: 1 | 2 | 3 = weeks >= 28 ? 3 : weeks >= 13 ? 2 : 1;
  const progressPct = Math.min(100, Math.max(0, Math.round((clampedDays / 280) * 100)));

  let warning: string | undefined;
  if (elapsedDays < 0) warning = 'Selected date is in the future. Choose a past LMP, conception, or IVF transfer date.';
  else if (weeks >= 42) warning = 'Calculated gestational age is 42+ weeks past due — verify your reference date.';

  const entry = FETAL_MILESTONES.find((m) => weeks >= m.minWeek && weeks <= m.maxWeek) || FETAL_MILESTONES[FETAL_MILESTONES.length - 1];

  return {
    valid: true,
    warning,
    dueDateStr: dueDate.toDateString(),
    conceptionDateStr: conception.toDateString(),
    weeks,
    days,
    totalDays: clampedDays,
    daysRemaining,
    trimester,
    progressPct,
    milestone: entry.milestone,
  };
}
