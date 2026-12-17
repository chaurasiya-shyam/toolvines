export type ExamPreset = 'custom' | 'jee_main' | 'neet_ug' | 'gate' | 'cat';

export interface ExamConfig {
  label: string;
  maxMarks: number;
  defaultCandidates: number;
  scoreLabel: string;
}

export const EXAM_PRESETS: Record<ExamPreset, ExamConfig> = {
  custom: { label: 'Custom Direct Percentile / Score', maxMarks: 100, defaultCandidates: 150000, scoreLabel: 'Score (%) / Raw Mark' },
  jee_main: { label: 'JEE Main B.E./B.Tech (300 Marks)', maxMarks: 300, defaultCandidates: 1400000, scoreLabel: 'Expected JEE Score (out of 300)' },
  neet_ug: { label: 'NEET UG Medical (720 Marks)', maxMarks: 720, defaultCandidates: 2350000, scoreLabel: 'Expected NEET Score (out of 720)' },
  gate: { label: 'GATE Engineering (100 Marks)', maxMarks: 100, defaultCandidates: 820000, scoreLabel: 'Expected GATE Marks (out of 100)' },
  cat: { label: 'CAT MBA Entrance (198 Marks)', maxMarks: 198, defaultCandidates: 330000, scoreLabel: 'Expected CAT Scaled Score (out of 198)' },
};

// Realistic monotonically increasing raw-score-to-percentile interpolation anchors
const EXAM_CURVES: Record<Exclude<ExamPreset, 'custom'>, Array<[number, number]>> = {
  jee_main: [[0, 5], [40, 62], [75, 84], [105, 92.5], [135, 96.5], [170, 98.7], [210, 99.65], [250, 99.94], [300, 100]],
  neet_ug: [[0, 2], [150, 52], [280, 74], [420, 88], [520, 95.5], [600, 98.6], [650, 99.55], [690, 99.92], [720, 100]],
  gate: [[0, 10], [25, 78], [35, 90], [45, 95.5], [58, 98.4], [70, 99.5], [82, 99.9], [100, 100]],
  cat: [[0, 8], [30, 65], [50, 85], [68, 94], [85, 97.8], [105, 99.3], [130, 99.85], [198, 100]],
};

export function normalizeExamPreset(exam: string): ExamPreset {
  return exam in EXAM_PRESETS ? (exam as ExamPreset) : 'custom';
}

export function estimatePercentileFromRawScore(exam: ExamPreset, rawScore: number): number {
  const safeExam = normalizeExamPreset(exam);
  const cfg = EXAM_PRESETS[safeExam];
  const clamped = Math.max(0, Math.min(cfg.maxMarks, rawScore));
  if (safeExam === 'custom') {
    return parseFloat(clamped.toFixed(2));
  }
  const curve = EXAM_CURVES[safeExam];
  for (let i = 0; i < curve.length - 1; i++) {
    const [x0, y0] = curve[i];
    const [x1, y1] = curve[i + 1];
    if (clamped >= x0 && clamped <= x1) {
      const t = (clamped - x0) / Math.max(0.001, x1 - x0);
      return parseFloat((y0 + t * (y1 - y0)).toFixed(3));
    }
  }
  return 100;
}

export interface RankPredictionResult {
  valid: boolean;
  warning?: string;
  effectivePercentile: number;
  estimatedRank: number;
  optimisticRank: number;
  conservativeRank: number;
  tierLabel: string;
}

export function predictExamRank(params: {
  exam: ExamPreset;
  inputMode: 'score' | 'percentile';
  rawScore: number;
  manualPercentile: number;
  totalCandidates: number;
}): RankPredictionResult {
  const candidates = Math.round(params.totalCandidates);
  if (!Number.isFinite(candidates) || candidates < 1) {
    return {
      valid: false,
      warning: 'Total Candidates must be at least 1.',
      effectivePercentile: 0,
      estimatedRank: 1,
      optimisticRank: 1,
      conservativeRank: 1,
      tierLabel: 'Invalid Input',
    };
  }

  const safeExam = normalizeExamPreset(params.exam);
  const maxScore = EXAM_PRESETS[safeExam].maxMarks;
  if (params.inputMode === 'score' && (params.rawScore < 0 || params.rawScore > maxScore)) {
    return {
      valid: false,
      warning: `Raw score for ${EXAM_PRESETS[safeExam].label} must be between 0 and ${maxScore}.`,
      effectivePercentile: 0,
      estimatedRank: 1,
      optimisticRank: 1,
      conservativeRank: 1,
      tierLabel: 'Out of Bounds',
    };
  }

  if (params.inputMode === 'percentile' && (params.manualPercentile < 0 || params.manualPercentile > 100)) {
    return {
      valid: false,
      warning: 'Expected Percentile must be between 0 and 100.',
      effectivePercentile: Math.max(0, Math.min(100, params.manualPercentile)),
      estimatedRank: 1,
      optimisticRank: 1,
      conservativeRank: 1,
      tierLabel: 'Out of Bounds',
    };
  }

  const effPct =
    params.inputMode === 'score'
      ? estimatePercentileFromRawScore(safeExam, params.rawScore)
      : params.manualPercentile;

  const exactRank = Math.max(1, Math.round(((100 - effPct) / 100) * candidates));
  const spread = Math.max(1, Math.round(exactRank * 0.12));
  const optimisticRank = Math.max(1, exactRank - spread);
  const conservativeRank = Math.min(candidates, exactRank + spread);

  const tierLabel =
    effPct >= 99
      ? '🏆 Elite Top 1% Band'
      : effPct >= 95
        ? '🎯 Top 5% Competitive Cutoff'
        : effPct >= 85
          ? '✅ Above Qualifying Threshold'
          : '📘 Borderline / Category Cutoff Dependent';

  return {
    valid: true,
    effectivePercentile: effPct,
    estimatedRank: exactRank,
    optimisticRank,
    conservativeRank,
    tierLabel,
  };
}
