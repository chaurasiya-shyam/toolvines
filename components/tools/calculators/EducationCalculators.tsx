'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import Link from 'next/link';

type EducationTab =
  | 'gpa'
  | 'cgpa'
  | 'percentage'
  | 'grade'
  | 'attendance'
  | 'marks-percentage'
  | 'study-hours'
  | 'exam-score'
  | 'rank-predictor';

const TAB_ROUTES: Record<EducationTab, string> = {
  gpa: '/tools/gpa-calculator',
  cgpa: '/tools/cgpa-calculator',
  percentage: '/tools/percentage-calculator',
  grade: '/tools/grade-calculator',
  attendance: '/tools/attendance-calculator',
  'marks-percentage': '/tools/marks-percentage-calculator',
  'study-hours': '/tools/study-hours-calculator',
  'exam-score': '/tools/exam-score-predictor',
  'rank-predictor': '/tools/rank-predictor',
};

interface GpaRow {
  id: string;
  course: string;
  grade: string;
  credits: number;
}

interface CgpaRow {
  id: string;
  semester: string;
  gpa: number;
  credits: number;
}

interface MarksRow {
  id: string;
  subject: string;
  obtained: number;
  max: number;
  weight: number;
}

const GRADE_POINTS: Record<string, number> = {
  'A+': 4.0,
  'A': 4.0,
  'A-': 3.7,
  'B+': 3.3,
  'B': 3.0,
  'B-': 2.7,
  'C+': 2.3,
  'C': 2.0,
  'C-': 1.7,
  'D+': 1.3,
  'D': 1.0,
  'F': 0.0,
};

export default function EducationCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<EducationTab>(() => {
    if (!tool?.id) return 'gpa';
    if (tool.id === 'gpa-calculator') return 'gpa';
    if (tool.id === 'cgpa-calculator') return 'cgpa';
    if (tool.id === 'percentage-calculator') return 'percentage';
    if (tool.id === 'grade-calculator') return 'grade';
    if (tool.id === 'attendance-calculator') return 'attendance';
    if (tool.id === 'marks-percentage-calculator') return 'marks-percentage';
    if (tool.id === 'study-hours-calculator') return 'study-hours';
    if (tool.id === 'exam-score-predictor') return 'exam-score';
    if (tool.id === 'rank-predictor') return 'rank-predictor';
    return 'gpa';
  });

  useEffect(() => {
    if (tool?.id && tool.id !== prevToolId) {
      setPrevToolId(tool.id);
      if (tool.id === 'gpa-calculator') setActiveTab('gpa');
      else if (tool.id === 'cgpa-calculator') setActiveTab('cgpa');
      else if (tool.id === 'percentage-calculator') setActiveTab('percentage');
      else if (tool.id === 'grade-calculator') setActiveTab('grade');
      else if (tool.id === 'attendance-calculator') setActiveTab('attendance');
      else if (tool.id === 'marks-percentage-calculator') setActiveTab('marks-percentage');
      else if (tool.id === 'study-hours-calculator') setActiveTab('study-hours');
      else if (tool.id === 'exam-score-predictor') setActiveTab('exam-score');
      else if (tool.id === 'rank-predictor') setActiveTab('rank-predictor');
    }
  }, [tool?.id, prevToolId]);

  // GPA State
  const [gpaRows, setGpaRows] = useState<GpaRow[]>([
    { id: '1', course: 'Course 1', grade: 'A', credits: 3 },
    { id: '2', course: 'Course 2', grade: 'B+', credits: 4 },
    { id: '3', course: 'Course 3', grade: 'A-', credits: 3 },
  ]);

  // CGPA State
  const [cgpaRows, setCgpaRows] = useState<CgpaRow[]>([
    { id: '1', semester: 'Semester 1', gpa: 8.5, credits: 20 },
    { id: '2', semester: 'Semester 2', gpa: 9.0, credits: 22 },
  ]);
  const [cgpaScale, setCgpaScale] = useState<number>(10);
  const [conversionFormula, setConversionFormula] = useState<'cbse' | 'mumbai' | 'custom'>('cbse');
  const [customMultiplier, setCustomMultiplier] = useState<number>(9.5);

  // Percentage State
  const [pctType, setPctType] = useState<'of' | 'what' | 'change'>('of');
  const [pctValA, setPctValA] = useState<number>(15);
  const [pctValB, setPctValB] = useState<number>(200);

  // Grade State
  const [currentGrade, setCurrentGrade] = useState<number>(80);
  const [targetGrade, setTargetGrade] = useState<number>(85);
  const [finalWeight, setFinalWeight] = useState<number>(20);

  // Attendance State
  const [totalClasses, setTotalClasses] = useState<number>(40);
  const [attendedClasses, setAttendedClasses] = useState<number>(30);
  const [targetAttendance, setTargetAttendance] = useState<number>(75);

  // Marks Percentage State
  const [marksRows, setMarksRows] = useState<MarksRow[]>([
    { id: '1', subject: 'Mathematics', obtained: 85, max: 100, weight: 4 },
    { id: '2', subject: 'Science', obtained: 92, max: 100, weight: 4 },
    { id: '3', subject: 'English', obtained: 78, max: 100, weight: 2 },
  ]);
  const [passingThreshold, setPassingThreshold] = useState<number>(40);
  const [useWeighting, setUseWeighting] = useState<boolean>(false);

  // Study Hours State
  const [studyTarget, setStudyTarget] = useState<number>(4); // daily
  const [classHours, setClassHours] = useState<number>(15); // weekly
  const [sleepHours, setSleepHours] = useState<number>(8); // daily
  const [otherHours, setOtherHours] = useState<number>(3); // daily

  // Exam Score Predictor State
  const [currentMockScore, setCurrentMockScore] = useState<number>(75);
  const [studyHoursWeek, setStudyHoursWeek] = useState<number>(12);
  const [previousExamsAvg, setPreviousExamsAvg] = useState<number>(80);

  // Rank Predictor State
  const [entranceScore, setEntranceScore] = useState<number>(92);
  const [totalCandidates, setTotalCandidates] = useState<number>(150000);
  const [expectedPercentile, setExpectedPercentile] = useState<number>(95);

  // 1. Calculate GPA
  const gpaResult = useMemo(() => {
    let totalCredits = 0;
    let totalPoints = 0;
    for (const row of gpaRows) {
      const pts = GRADE_POINTS[row.grade] ?? 0;
      totalCredits += row.credits;
      totalPoints += pts * row.credits;
    }
    const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
    return {
      gpa: parseFloat(gpa.toFixed(2)),
      totalCredits,
    };
  }, [gpaRows]);

  // 2. Calculate CGPA & Percentage
  const cgpaResult = useMemo(() => {
    let totalCredits = 0;
    let totalPoints = 0;
    for (const row of cgpaRows) {
      totalCredits += row.credits;
      totalPoints += row.gpa * row.credits;
    }
    const cgpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

    let percentage = 0;
    if (conversionFormula === 'cbse') {
      percentage = cgpa * 9.5;
    } else if (conversionFormula === 'mumbai') {
      percentage = cgpa * 7.1 + 12;
    } else {
      percentage = cgpa * customMultiplier;
    }

    return {
      cgpa: parseFloat(cgpa.toFixed(2)),
      percentage: parseFloat(Math.min(100, Math.max(0, percentage)).toFixed(1)),
      totalCredits,
    };
  }, [cgpaRows, conversionFormula, customMultiplier]);

  // 3. Calculate Percentage tasks
  const percentageResult = useMemo(() => {
    let answer = 0;
    if (pctType === 'of') {
      answer = (pctValA * pctValB) / 100;
    } else if (pctType === 'what') {
      answer = pctValB > 0 ? (pctValA / pctValB) * 100 : 0;
    } else {
      answer = pctValA > 0 ? ((pctValB - pctValA) / pctValA) * 100 : 0;
    }
    return parseFloat(answer.toFixed(2));
  }, [pctType, pctValA, pctValB]);

  // 4. Calculate Final Grade needed
  const gradeResult = useMemo(() => {
    const w = finalWeight / 100;
    if (w <= 0 || w > 1) return 0;
    const required = (targetGrade - currentGrade * (1 - w)) / w;
    return parseFloat(required.toFixed(1));
  }, [currentGrade, targetGrade, finalWeight]);

  // 5. Calculate Attendance requirements
  const attendanceResult = useMemo(() => {
    if (totalClasses <= 0) return { percentage: 0, status: 'invalid', classes: 0 };
    const currentPct = (attendedClasses / totalClasses) * 100;
    const target = targetAttendance / 100;

    if (currentPct < targetAttendance) {
      const needed = Math.ceil((target * totalClasses - attendedClasses) / (1 - target));
      return {
        percentage: parseFloat(currentPct.toFixed(1)),
        status: 'short',
        classes: Math.max(0, needed),
      };
    } else {
      const miss = Math.floor((attendedClasses - target * totalClasses) / target);
      return {
        percentage: parseFloat(currentPct.toFixed(1)),
        status: 'safe',
        classes: Math.max(0, miss),
      };
    }
  }, [totalClasses, attendedClasses, targetAttendance]);

  // 6. Calculate Marks Percentage
  const marksResult = useMemo(() => {
    let sumObtained = 0;
    let sumMax = 0;
    let sumWeightedPct = 0;
    let sumWeight = 0;
    let passedSubjects = 0;
    let highestSubject = { name: '', score: -1 };
    let lowestSubject = { name: '', score: 101 };

    for (const row of marksRows) {
      const obtained = Number(row.obtained) || 0;
      const max = Number(row.max) || 100;
      const weight = Number(row.weight) || 1;
      const pct = max > 0 ? (obtained / max) * 100 : 0;

      sumObtained += obtained;
      sumMax += max;
      sumWeightedPct += pct * weight;
      sumWeight += weight;

      if (pct >= passingThreshold) {
        passedSubjects++;
      }

      if (pct > highestSubject.score) {
        highestSubject = { name: row.subject, score: pct };
      }
      if (pct < lowestSubject.score) {
        lowestSubject = { name: row.subject, score: pct };
      }
    }

    const simplePct = sumMax > 0 ? (sumObtained / sumMax) * 100 : 0;
    const weightedPct = sumWeight > 0 ? sumWeightedPct / sumWeight : 0;
    const finalPct = useWeighting ? weightedPct : simplePct;

    let grade = 'F';
    let division = 'Fail';
    if (finalPct >= 90) { grade = 'A+'; division = 'Distinction'; }
    else if (finalPct >= 80) { grade = 'A'; division = 'First Class with Distinction'; }
    else if (finalPct >= 60) { grade = 'B'; division = 'First Class'; }
    else if (finalPct >= 50) { grade = 'C'; division = 'Second Class'; }
    else if (finalPct >= passingThreshold) { grade = 'D'; division = 'Pass'; }

    return {
      percentage: parseFloat(finalPct.toFixed(1)),
      grade,
      division,
      sumObtained,
      sumMax,
      passedSubjects,
      totalSubjects: marksRows.length,
      highestSubject: highestSubject.score >= 0 ? highestSubject : null,
      lowestSubject: lowestSubject.score <= 100 ? lowestSubject : null,
    };
  }, [marksRows, passingThreshold, useWeighting]);

  // 7. Calculate Study Hours
  const studyHoursResult = useMemo(() => {
    const weeklyStudy = studyTarget * 7;
    const weeklySleep = sleepHours * 7;
    const weeklyOther = otherHours * 7;
    const allocated = weeklyStudy + weeklySleep + weeklyOther + classHours;
    const freeTime = Math.max(0, 168 - allocated);
    return {
      weeklyStudy,
      freeTime,
      totalAllocated: Math.min(168, allocated),
    };
  }, [studyTarget, classHours, sleepHours, otherHours]);

  // 8. Calculate predicted score
  const predictedScore = useMemo(() => {
    // Simple heuristic prediction
    // Baseline is previous avg, boosted/penalized by study hours and mock score
    const hoursFactor = Math.min(10, (studyHoursWeek - 10) * 0.5);
    const mockDifference = (currentMockScore - previousExamsAvg) * 0.4;
    const score = previousExamsAvg + hoursFactor + mockDifference;
    return parseFloat(Math.min(100, Math.max(0, score)).toFixed(1));
  }, [currentMockScore, studyHoursWeek, previousExamsAvg]);

  // 9. Predict student rank
  const predictedRank = useMemo(() => {
    const percentile = expectedPercentile;
    const total = totalCandidates;
    const rank = Math.round((1 - percentile / 100) * total);
    return Math.max(1, rank);
  }, [expectedPercentile, totalCandidates]);

  const copyText = useMemo(() => {
    switch (activeTab) {
      case 'gpa':
        return `GPA Calculation\nGPA: ${gpaResult.gpa}\nTotal Credits: ${gpaResult.totalCredits}`;
      case 'cgpa':
        return `CGPA Calculation\nCGPA: ${cgpaResult.cgpa} / ${cgpaScale}\nEquivalent Percentage: ${cgpaResult.percentage}%\nTotal Credits: ${cgpaResult.totalCredits}`;
      case 'percentage':
        if (pctType === 'of') return `${pctValA}% of ${pctValB} is ${percentageResult}`;
        if (pctType === 'what') return `${pctValA} is ${percentageResult}% of ${pctValB}`;
        return `Percentage change from ${pctValA} to ${pctValB} is ${percentageResult}%`;
      case 'grade':
        return `Grade Planning\nCurrent Grade: ${currentGrade}%\nTarget Grade: ${targetGrade}%\nWeight of Final Exam: ${finalWeight}%\nRequired Final Exam Score: ${gradeResult}%`;
      case 'attendance':
        return `Attendance Tracking\nCurrent Attendance: ${attendanceResult.percentage}%\nTarget: ${targetAttendance}%\nStatus: ${
          attendanceResult.status === 'short'
            ? `Need to attend ${attendanceResult.classes} more classes`
            : `Can safely miss ${attendanceResult.classes} classes`
        }`;
      case 'marks-percentage':
        return `Academic Marks Percentage\nObtained: ${marksResult.sumObtained}/${marksResult.sumMax} marks\nPercentage: ${marksResult.percentage}%\nGrade: ${marksResult.grade}\nDivision: ${marksResult.division}\nPassed: ${marksResult.passedSubjects}/${marksResult.totalSubjects} subjects`;
      case 'study-hours':
        return `Weekly Study Budget\nWeekly Study Target: ${studyHoursResult.weeklyStudy} hours\nRemaining Leisure Time: ${studyHoursResult.freeTime} hours`;
      case 'exam-score':
        return `Exam Score Prediction\nPredicted Score: ${predictedScore}% based on mock tests and study habits`;
      case 'rank-predictor':
        return `Entrance Exam Rank Prediction\nPredicted Rank: ${predictedRank} among ${totalCandidates} candidates`;
    }
  }, [
    activeTab,
    gpaResult,
    cgpaResult,
    cgpaScale,
    pctType,
    pctValA,
    pctValB,
    percentageResult,
    currentGrade,
    targetGrade,
    finalWeight,
    gradeResult,
    attendanceResult,
    targetAttendance,
    marksResult,
    studyHoursResult,
    predictedScore,
    predictedRank,
    totalCandidates,
  ]);

  const addGpaRow = () => {
    const id = (gpaRows.length + 1).toString();
    setGpaRows([...gpaRows, { id, course: `Course ${id}`, grade: 'A', credits: 3 }]);
  };

  const removeGpaRow = (id: string) => {
    setGpaRows(gpaRows.filter((r) => r.id !== id));
  };

  const updateGpaRow = (id: string, field: keyof GpaRow, value: any) => {
    setGpaRows(gpaRows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const addCgpaRow = () => {
    const id = (cgpaRows.length + 1).toString();
    setCgpaRows([...cgpaRows, { id, semester: `Semester ${id}`, gpa: 8.0, credits: 20 }]);
  };

  const removeCgpaRow = (id: string) => {
    setCgpaRows(cgpaRows.filter((r) => r.id !== id));
  };

  const updateCgpaRow = (id: string, field: keyof CgpaRow, value: any) => {
    setCgpaRows(cgpaRows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const addMarksRow = () => {
    const id = (marksRows.length + 1).toString();
    setMarksRows([...marksRows, { id, subject: `Subject ${id}`, obtained: 80, max: 100, weight: 3 }]);
  };

  const removeMarksRow = (id: string) => {
    setMarksRows(marksRows.filter((r) => r.id !== id));
  };

  const updateMarksRow = (id: string, field: keyof MarksRow, value: any) => {
    setMarksRows(marksRows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  return (
    <div className="space-y-6">
      {/* Tab bar header */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['gpa', '🎓 GPA'],
            ['cgpa', '🏫 CGPA'],
            ['percentage', '✖️ Pct'],
            ['grade', '📝 Grade'],
            ['attendance', '🙋 Attend'],
            ['marks-percentage', '📊 Marks'],
            ['study-hours', '⏱️ Study'],
            ['exam-score', '🔮 Predict'],
            ['rank-predictor', '🏆 Rank'],
          ] as const
        ).map(([tab, label]) => (
          <Link
            key={tab}
            href={TAB_ROUTES[tab]}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left inputs */}
        <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Configure Details
          </h3>

          {activeTab === 'gpa' && (
            <div className="space-y-4">
              <div className="max-h-[300px] overflow-y-auto space-y-3 pr-1">
                {gpaRows.map((row) => (
                  <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-6">
                      <input
                        type="text"
                        value={row.course}
                        aria-label={`Course Name ${row.id}`}
                        onChange={(e) => updateGpaRow(row.id, 'course', e.target.value)}
                        className="tv-input"
                      />
                    </div>
                    <div className="col-span-3">
                      <select
                        value={row.grade}
                        aria-label={`Grade ${row.id}`}
                        onChange={(e) => updateGpaRow(row.id, 'grade', e.target.value)}
                        className="tv-input"
                      >
                        {Object.keys(GRADE_POINTS).map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number" placeholder="0"
                        value={row.credits === 0 ? '' : row.credits}
                        aria-label={`Credits ${row.id}`}
                        onChange={(e) => updateGpaRow(row.id, 'credits', Number(e.target.value))}
                        className="tv-input"
                      />
                    </div>
                    <div className="col-span-1 text-center">
                      <button
                        type="button"
                        onClick={() => removeGpaRow(row.id)}
                        className="text-xs text-rose-500 hover:text-rose-700 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addGpaRow}
                className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                + Add Course Row
              </button>
            </div>
          )}

          {activeTab === 'cgpa' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label">GPA Scale</label>
                  <select
                    value={cgpaScale}
                    onChange={(e) => setCgpaScale(Number(e.target.value))}
                    className="tv-input"
                  >
                    <option value={10}>10 Point Scale</option>
                    <option value={4}>4 Point Scale</option>
                  </select>
                </div>
                <div>
                  <label className="tv-label">Conversion Formula</label>
                  <select
                    value={conversionFormula}
                    onChange={(e) =>
                      setConversionFormula(e.target.value as 'cbse' | 'mumbai' | 'custom')
                    }
                    className="tv-input"
                  >
                    <option value="cbse">CBSE (CGPA * 9.5)</option>
                    <option value="mumbai">Mumbai University (CGPA * 7.1 + 12)</option>
                    <option value="custom">Custom Multiplier</option>
                  </select>
                </div>
              </div>

              {conversionFormula === 'custom' && (
                <div>
                  <label className="tv-label">Custom Multiplier</label>
                  <input
                    type="number" placeholder="0"
                    step="0.1"
                    value={customMultiplier === 0 ? '' : customMultiplier}
                    onChange={(e) => setCustomMultiplier(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              )}

              <div className="max-h-[250px] overflow-y-auto space-y-3 pr-1">
                {cgpaRows.map((row) => (
                  <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-6">
                      <input
                        type="text"
                        value={row.semester}
                        aria-label={`Semester Name ${row.id}`}
                        onChange={(e) => updateCgpaRow(row.id, 'semester', e.target.value)}
                        className="tv-input"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number" placeholder="0"
                        step="0.01"
                        value={row.gpa === 0 ? '' : row.gpa}
                        aria-label={`GPA ${row.id}`}
                        onChange={(e) => updateCgpaRow(row.id, 'gpa', Number(e.target.value))}
                        className="tv-input"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number" placeholder="0"
                        value={row.credits === 0 ? '' : row.credits}
                        aria-label={`Credits ${row.id}`}
                        onChange={(e) => updateCgpaRow(row.id, 'credits', Number(e.target.value))}
                        className="tv-input"
                      />
                    </div>
                    <div className="col-span-1 text-center">
                      <button
                        type="button"
                        onClick={() => removeCgpaRow(row.id)}
                        className="text-xs text-rose-500 hover:text-rose-700 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addCgpaRow}
                className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                + Add Semester Row
              </button>
            </div>
          )}

          {activeTab === 'percentage' && (
            <div className="space-y-4">
              <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold gap-1">
                <button
                  type="button"
                  onClick={() => setPctType('of')}
                  className={`flex-1 py-2 rounded-lg text-center cursor-pointer transition-all ${
                    pctType === 'of'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  X% of Y
                </button>
                <button
                  type="button"
                  onClick={() => setPctType('what')}
                  className={`flex-1 py-2 rounded-lg text-center cursor-pointer transition-all ${
                    pctType === 'what'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  X is what % of Y
                </button>
                <button
                  type="button"
                  onClick={() => setPctType('change')}
                  className={`flex-1 py-2 rounded-lg text-center cursor-pointer transition-all ${
                    pctType === 'change'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  % Change
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label">Value X</label>
                  <input
                    type="number" placeholder="0"
                    value={pctValA === 0 ? '' : pctValA}
                    onChange={(e) => setPctValA(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Value Y</label>
                  <input
                    type="number" placeholder="0"
                    value={pctValB === 0 ? '' : pctValB}
                    onChange={(e) => setPctValB(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'grade' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="tv-label">Current Grade (%)</label>
                  <input
                    type="number" placeholder="0"
                    value={currentGrade === 0 ? '' : currentGrade}
                    onChange={(e) => setCurrentGrade(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Target Grade (%)</label>
                  <input
                    type="number" placeholder="0"
                    value={targetGrade === 0 ? '' : targetGrade}
                    onChange={(e) => setTargetGrade(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Final Exam Weight (%)</label>
                  <input
                    type="number" placeholder="0"
                    value={finalWeight === 0 ? '' : finalWeight}
                    onChange={(e) => setFinalWeight(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="tv-label">Total Classes</label>
                  <input
                    type="number" placeholder="0"
                    value={totalClasses === 0 ? '' : totalClasses}
                    onChange={(e) => setTotalClasses(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Attended Classes</label>
                  <input
                    type="number" placeholder="0"
                    value={attendedClasses === 0 ? '' : attendedClasses}
                    onChange={(e) => setAttendedClasses(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Target Attendance (%)</label>
                  <input
                    type="number" placeholder="0"
                    value={targetAttendance === 0 ? '' : targetAttendance}
                    onChange={(e) => setTargetAttendance(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'marks-percentage' && (
            <div className="space-y-4">
              {/* Calculator Settings */}
              <div className="grid gap-4 sm:grid-cols-2 p-4 bg-slate-50 rounded-xl border border-slate-155">
                <div>
                  <label className="tv-label">Calculation Mode</label>
                  <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 mt-1">
                    <button
                      type="button"
                      onClick={() => setUseWeighting(false)}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                        !useWeighting ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      Simple Average
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseWeighting(true)}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                        useWeighting ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      Weighted (Credits)
                    </button>
                  </div>
                </div>
                <div>
                  <label className="tv-label flex justify-between">
                    <span>Passing Marks Threshold</span>
                    <span className="font-mono font-bold text-indigo-600">{passingThreshold}%</span>
                  </label>
                  <input
                    type="range"
                    min="30"
                    max="100"
                    value={passingThreshold}
                    onChange={(e) => setPassingThreshold(Number(e.target.value))}
                    className="w-full mt-2 accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Table list of subjects */}
              <div className="space-y-3">
                <div className="grid grid-cols-12 gap-2 text-[10px] font-bold text-slate-500 font-mono uppercase px-1">
                  <div className="col-span-4">Subject</div>
                  <div className="col-span-2.5 text-center font-semibold">Obtained</div>
                  <div className="col-span-2.5 text-center font-semibold">Max Marks</div>
                  {useWeighting && <div className="col-span-2 text-center font-semibold">Weight</div>}
                  <div className={useWeighting ? 'col-span-1' : 'col-span-3'}></div>
                </div>

                <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
                  {marksRows.map((row) => (
                    <div key={row.id} className="grid grid-cols-12 gap-2 items-center bg-slate-50/40 p-1.5 rounded-lg border border-slate-100 hover:border-slate-200 transition-all">
                      <div className="col-span-4">
                        <input
                          type="text"
                          value={row.subject}
                          aria-label={`Subject Name ${row.id}`}
                          onChange={(e) => updateMarksRow(row.id, 'subject', e.target.value)}
                          className="tv-input bg-white h-9 text-xs"
                        />
                      </div>
                      <div className="col-span-2.5">
                        <input
                          type="number"
                          value={row.obtained === 0 ? '' : row.obtained}
                          aria-label={`Marks Obtained ${row.id}`}
                          onChange={(e) => updateMarksRow(row.id, 'obtained', Number(e.target.value))}
                          className="tv-input bg-white h-9 text-center text-xs"
                          placeholder="Obtained"
                        />
                      </div>
                      <div className="col-span-2.5">
                        <input
                          type="number"
                          value={row.max === 0 ? '' : row.max}
                          aria-label={`Max Marks ${row.id}`}
                          onChange={(e) => updateMarksRow(row.id, 'max', Number(e.target.value))}
                          className="tv-input bg-white h-9 text-center text-xs"
                          placeholder="Max"
                        />
                      </div>
                      {useWeighting && (
                        <div className="col-span-2">
                          <input
                            type="number"
                            value={row.weight === 0 ? '' : row.weight}
                            aria-label={`Weight ${row.id}`}
                            onChange={(e) => updateMarksRow(row.id, 'weight', Number(e.target.value))}
                            className="tv-input bg-white h-9 text-center text-xs"
                            placeholder="Weight"
                          />
                        </div>
                      )}
                      <div className={`text-center ${useWeighting ? 'col-span-1' : 'col-span-3 text-right pr-2'}`}>
                        <button
                          type="button"
                          onClick={() => removeMarksRow(row.id)}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 transition-all font-bold cursor-pointer"
                          title="Remove Subject"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={addMarksRow}
                className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                + Add Subject Row
              </button>
            </div>
          )}

          {activeTab === 'study-hours' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label">Daily Study Target (hours)</label>
                  <input
                    type="number" placeholder="0"
                    value={studyTarget === 0 ? '' : studyTarget}
                    onChange={(e) => setStudyTarget(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Weekly Class Hours</label>
                  <input
                    type="number" placeholder="0"
                    value={classHours === 0 ? '' : classHours}
                    onChange={(e) => setClassHours(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Daily Sleep Hours</label>
                  <input
                    type="number" placeholder="0"
                    value={sleepHours === 0 ? '' : sleepHours}
                    onChange={(e) => setSleepHours(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Daily Leisure/Other (hours)</label>
                  <input
                    type="number" placeholder="0"
                    value={otherHours === 0 ? '' : otherHours}
                    onChange={(e) => setOtherHours(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'exam-score' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="tv-label">Mock Test Score (%)</label>
                  <input
                    type="number" placeholder="0"
                    value={currentMockScore === 0 ? '' : currentMockScore}
                    onChange={(e) => setCurrentMockScore(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Weekly Study Hours</label>
                  <input
                    type="number" placeholder="0"
                    value={studyHoursWeek === 0 ? '' : studyHoursWeek}
                    onChange={(e) => setStudyHoursWeek(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Previous Exam Avg (%)</label>
                  <input
                    type="number" placeholder="0"
                    value={previousExamsAvg === 0 ? '' : previousExamsAvg}
                    onChange={(e) => setPreviousExamsAvg(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rank-predictor' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="tv-label">Entrance Score / raw mark</label>
                  <input
                    type="number" placeholder="0"
                    value={entranceScore === 0 ? '' : entranceScore}
                    onChange={(e) => setEntranceScore(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Expected Percentile</label>
                  <input
                    type="number" placeholder="0"
                    value={expectedPercentile === 0 ? '' : expectedPercentile}
                    onChange={(e) => setExpectedPercentile(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label">Total Candidates</label>
                  <input
                    type="number" placeholder="0"
                    value={totalCandidates === 0 ? '' : totalCandidates}
                    onChange={(e) => setTotalCandidates(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right output */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
            {activeTab === 'gpa' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Calculated GPA
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {gpaResult.gpa}
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs text-slate-500">
                  Based on {gpaResult.totalCredits} total credit hours.
                </div>
              </div>
            )}

            {activeTab === 'cgpa' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Cumulative CGPA
                  </span>
                  <span className="text-5xl font-black text-indigo-700 block">
                    {cgpaResult.cgpa} <span className="text-sm font-normal text-slate-400">/ {cgpaScale}</span>
                  </span>
                  <span className="mt-2 text-sm font-semibold text-slate-700 block">
                    Equivalent Percentage: {cgpaResult.percentage}%
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs text-slate-500">
                  Aggregate of semesters across {cgpaResult.totalCredits} credits.
                </div>
              </div>
            )}

            {activeTab === 'percentage' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Calculated Percentage
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {percentageResult}
                    {pctType === 'what' || pctType === 'change' ? '%' : ''}
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-[11px] text-slate-500 leading-relaxed">
                  {pctType === 'of' && `💡 ${pctValA}% of ${pctValB} is calculated as (${pctValA} / 100) * ${pctValB}.`}
                  {pctType === 'what' && `💡 ${pctValA} as a percentage of ${pctValB} is (${pctValA} / ${pctValB}) * 100.`}
                  {pctType === 'change' && `💡 The percentage change from ${pctValA} to ${pctValB} is ((${pctValB} - ${pctValA}) / ${pctValA}) * 100.`}
                </div>
              </div>
            )}

            {activeTab === 'grade' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Required Final Exam Score
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {gradeResult}%
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs text-slate-500 leading-relaxed">
                  To get a target class grade of {targetGrade}%, with final exam holding {finalWeight}% weight.
                </div>
              </div>
            )}

            {activeTab === 'attendance' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Current Attendance Ratio
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {attendanceResult.percentage} %
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs">
                  {attendanceResult.status === 'short' ? (
                    <div className="space-y-2">
                      <span className="block text-red-500 font-bold">⚠️ Below Target Attendance</span>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        You need to attend the next <strong>{attendanceResult.classes} classes</strong> consecutively without missing to bring your attendance ratio up to the required {targetAttendance}%.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <span className="block text-emerald-600 font-bold">✅ Target Attendance Maintained</span>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        You can safely miss the next <strong>{attendanceResult.classes} classes</strong> consecutively. Your attendance will remain at or above the target threshold of {targetAttendance}%.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'marks-percentage' && (
              <div className="space-y-5">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Aggregate Marks Score
                  </span>
                  <span className="text-5xl font-black text-indigo-700 block mt-1">
                    {marksResult.percentage}%
                  </span>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-indigo-100 h-2 rounded-full mt-3 overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full rounded-full transition-all duration-500" 
                      style={{ width: `${marksResult.percentage}%` }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center rounded-md bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                      Grade: {marksResult.grade}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-700">
                      {marksResult.division}
                    </span>
                  </div>
                </div>

                <div className="border-t border-indigo-100/70 pt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-white/60 p-2.5 rounded-lg border border-indigo-100/50">
                      <span className="text-slate-400 block font-mono text-[9px] uppercase">Total Obtained</span>
                      <span className="text-sm font-bold text-slate-700">{marksResult.sumObtained} / {marksResult.sumMax} marks</span>
                    </div>
                    <div className="bg-white/60 p-2.5 rounded-lg border border-indigo-100/50">
                      <span className="text-slate-400 block font-mono text-[9px] uppercase">Subjects Pass</span>
                      <span className={`text-sm font-bold ${marksResult.passedSubjects === marksResult.totalSubjects ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {marksResult.passedSubjects} / {marksResult.totalSubjects} passed
                      </span>
                    </div>
                  </div>

                  {marksResult.highestSubject && (
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100/40">
                        <span className="text-emerald-600 font-bold block font-mono text-[9px] uppercase">⭐ Top Subject</span>
                        <span className="text-xs text-slate-700 font-semibold truncate block mt-0.5" title={marksResult.highestSubject.name}>
                          {marksResult.highestSubject.name}
                        </span>
                        <span className="text-xs font-bold text-emerald-700">{marksResult.highestSubject.score.toFixed(1)}%</span>
                      </div>
                      {marksResult.lowestSubject && (
                        <div className="bg-amber-50/50 p-2.5 rounded-lg border border-amber-100/40">
                          <span className="text-amber-600 font-bold block font-mono text-[9px] uppercase">⚠️ Lowest Subject</span>
                          <span className="text-xs text-slate-700 font-semibold truncate block mt-0.5" title={marksResult.lowestSubject.name}>
                            {marksResult.lowestSubject.name}
                          </span>
                          <span className="text-xs font-bold text-amber-700">{marksResult.lowestSubject.score.toFixed(1)}%</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Individual Subject Breakdown List */}
                <div className="border-t border-indigo-100/70 pt-4">
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block mb-2.5">
                    Subject Performance
                  </span>
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {marksRows.map((row) => {
                      const obtained = Number(row.obtained) || 0;
                      const max = Number(row.max) || 100;
                      const pct = max > 0 ? (obtained / max) * 100 : 0;
                      const passed = pct >= passingThreshold;
                      return (
                        <div key={row.id} className="text-xs space-y-1.5 p-2 bg-white/40 rounded-lg border border-indigo-150">
                          <div className="flex justify-between items-center gap-2">
                            <span className="font-semibold text-slate-700 truncate max-w-[120px]">{row.subject}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[10px] text-slate-500">{obtained}/{max}</span>
                              <span className={`font-bold font-mono ${passed ? 'text-emerald-600' : 'text-rose-500'}`}>
                                {pct.toFixed(1)}%
                              </span>
                              <span className={`text-[8px] font-bold px-1 rounded ${passed ? 'bg-emerald-50 text-emerald-600 border border-emerald-100/50' : 'bg-rose-50 text-rose-500 border border-rose-100/50'}`}>
                                {passed ? 'Pass' : 'Fail'}
                              </span>
                            </div>
                          </div>
                          <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-300 ${passed ? 'bg-emerald-500' : 'bg-rose-500'}`} 
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'study-hours' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Weekly Study Allocation
                  </span>
                  <span className="text-5xl font-black text-indigo-700 block">
                    {studyHoursResult.weeklyStudy} <span className="text-xs font-normal text-slate-400">hours / week</span>
                  </span>
                  <span className="mt-2 text-sm font-semibold text-slate-700 block">
                    Leisure / Free time left: {studyHoursResult.freeTime} hours
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs text-slate-500 leading-relaxed">
                  Calculated against a 168-hour week schedule. Sleep and other activities take up {studyHoursResult.totalAllocated} hours.
                </div>
              </div>
            )}

            {activeTab === 'exam-score' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Predicted Final Score
                  </span>
                  <span className="text-5xl font-black text-indigo-700 block">
                    {predictedScore}%
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs text-slate-500 leading-relaxed">
                  Calculated based on study hours, mock results, and previous performance metrics.
                </div>
              </div>
            )}

            {activeTab === 'rank-predictor' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Estimated Entrance Rank
                  </span>
                  <span className="text-5xl font-black text-indigo-700 block">
                    # {predictedRank.toLocaleString()}
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs text-slate-500 leading-relaxed">
                  Based on expected percentile {expectedPercentile}% among {totalCandidates.toLocaleString()} total competing candidates.
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
