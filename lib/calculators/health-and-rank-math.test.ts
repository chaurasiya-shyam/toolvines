import { describe, expect, it } from 'vitest';
import {
  calculatePregnancyWeekDetails,
  calculateProteinIntake,
  parseLocalIsoDate,
} from './health-pregnancy-math';
import {
  estimatePercentileFromRawScore,
  predictExamRank,
} from './education-rank-math';

describe('calculateProteinIntake', () => {
  it('computes goal bands, calories, meals, and food equivalents', () => {
    const res = calculateProteinIntake({
      weightKg: 75,
      goal: 'muscle_gain',
      mealsPerDay: 4,
      useLeanMass: false,
      bodyFatPct: 18,
    });
    expect(res.valid).toBe(true);
    expect(res.effectiveMassKg).toBe(75);
    expect(res.minGrams).toBe(135);
    expect(res.targetGrams).toBe(150);
    expect(res.maxGrams).toBe(165);
    expect(res.gramsPerMeal).toBe(38);
    expect(res.proteinCalories).toBe(600);
    expect(res.foodEquivalents.eggs).toBe(24);
  });

  it('adjusts via lean body mass when useLeanMass is enabled', () => {
    const res = calculateProteinIntake({
      weightKg: 100,
      goal: 'fat_loss',
      mealsPerDay: 4,
      useLeanMass: true,
      bodyFatPct: 30,
    });
    expect(res.valid).toBe(true);
    expect(res.effectiveMassKg).toBe(70);
    // 70 * 1.8 * 1.15 = 144.9 -> 145
    expect(res.targetGrams).toBe(145);
  });

  it('rejects unrealistic body weights outside 20..350 kg', () => {
    expect(
      calculateProteinIntake({
        weightKg: 10,
        goal: 'general',
        mealsPerDay: 3,
        useLeanMass: false,
        bodyFatPct: 15,
      }).valid
    ).toBe(false);
    expect(
      calculateProteinIntake({
        weightKg: 500,
        goal: 'general',
        mealsPerDay: 3,
        useLeanMass: false,
        bodyFatPct: 15,
      }).valid
    ).toBe(false);
  });
});

describe('calculatePregnancyWeekDetails', () => {
  it('validates local ISO dates strictly without rollover', () => {
    expect(parseLocalIsoDate('2026-02-30')).toBeNull();
    expect(parseLocalIsoDate('2026-01-15')).not.toBeNull();
  });

  it('calculates LMP gestational age, trimester, milestone, and due date', () => {
    const now = new Date(2026, 5, 10, 14, 0, 0); // June 10, 2026
    const lmp = new Date(2026, 5, 10);
    lmp.setDate(lmp.getDate() - 140); // exactly 20w 0d ago
    const iso = `${lmp.getFullYear()}-${String(lmp.getMonth() + 1).padStart(2, '0')}-${String(lmp.getDate()).padStart(2, '0')}`;

    const res = calculatePregnancyWeekDetails({
      referenceDate: iso,
      method: 'lmp',
      cycleLengthDays: 28,
      nowDate: now,
    });

    expect(res.valid).toBe(true);
    expect(res.weeks).toBe(20);
    expect(res.days).toBe(0);
    expect(res.totalDays).toBe(140);
    expect(res.daysRemaining).toBe(140);
    expect(res.trimester).toBe(2);
    expect(res.progressPct).toBe(50);
    expect(res.milestone.fruit).toContain('Banana');
    expect(res.warning).toBeUndefined();
  });

  it('handles IVF Day-5 transfer and future reference date warning', () => {
    const now = new Date(2026, 6, 1, 9, 0, 0);
    const ivf = calculatePregnancyWeekDetails({
      referenceDate: '2026-06-12',
      method: 'ivf_day5',
      cycleLengthDays: 28,
      nowDate: now,
    });
    // 19 days elapsed since Jun 12 + 19 IVF offset = 38 days = 5w 3d
    expect(ivf.valid).toBe(true);
    expect(ivf.weeks).toBe(5);
    expect(ivf.days).toBe(3);
    expect(ivf.trimester).toBe(1);

    const future = calculatePregnancyWeekDetails({
      referenceDate: '2026-08-01',
      method: 'lmp',
      cycleLengthDays: 28,
      nowDate: now,
    });
    expect(future.valid).toBe(true);
    expect(future.warning).toContain('future');
  });
});

describe('predictExamRank', () => {
  it('interpolates JEE Main raw scores into realistic percentiles and ranks', () => {
    const pct = estimatePercentileFromRawScore('jee_main', 210);
    expect(pct).toBeCloseTo(99.65, 2);

    const res = predictExamRank({
      exam: 'jee_main',
      inputMode: 'score',
      rawScore: 210,
      manualPercentile: 99,
      totalCandidates: 1000000,
    });
    expect(res.valid).toBe(true);
    expect(res.estimatedRank).toBe(3500);
    expect(res.optimisticRank).toBe(3080);
    expect(res.conservativeRank).toBe(3920);
    expect(res.tierLabel).toContain('Top 1%');
  });

  it('rejects out-of-bounds scores, percentiles, and zero candidates', () => {
    expect(
      predictExamRank({
        exam: 'neet_ug',
        inputMode: 'score',
        rawScore: 750,
        manualPercentile: 90,
        totalCandidates: 2000000,
      }).valid
    ).toBe(false);

    expect(
      predictExamRank({
        exam: 'gate',
        inputMode: 'percentile',
        rawScore: 50,
        manualPercentile: 105,
        totalCandidates: 800000,
      }).valid
    ).toBe(false);

    expect(
      predictExamRank({
        exam: 'cat',
        inputMode: 'percentile',
        rawScore: 50,
        manualPercentile: 95,
        totalCandidates: 0,
      }).valid
    ).toBe(false);
  });
});
