'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import Link from 'next/link';

type EducationTab = 'gpa' | 'cgpa' | 'percentage' | 'grade' | 'attendance';

const TAB_ROUTES: Record<EducationTab, string> = {
  gpa: '/tools/gpa-calculator',
  cgpa: '/tools/cgpa-calculator',
  percentage: '/tools/percentage-calculator',
  grade: '/tools/grade-calculator',
  attendance: '/tools/attendance-calculator',
};

interface GpaRow {
  id: string;
  course: string;
  grade: string; // A, B, C etc.
  credits: number;
}

interface CgpaRow {
  id: string;
  semester: string;
  gpa: number;
  credits: number;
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
    return 'gpa';
  });

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    if (tool.id === 'gpa-calculator') setActiveTab('gpa');
    else if (tool.id === 'cgpa-calculator') setActiveTab('cgpa');
    else if (tool.id === 'percentage-calculator') setActiveTab('percentage');
    else if (tool.id === 'grade-calculator') setActiveTab('grade');
    else if (tool.id === 'attendance-calculator') setActiveTab('attendance');
  }

  // GPA Calculator State
  const [gpaRows, setGpaRows] = useState<GpaRow[]>([
    { id: '1', course: 'Course 1', grade: 'A', credits: 3 },
    { id: '2', course: 'Course 2', grade: 'B+', credits: 4 },
    { id: '3', course: 'Course 3', grade: 'A-', credits: 3 },
  ]);

  // CGPA Calculator State
  const [cgpaRows, setCgpaRows] = useState<CgpaRow[]>([
    { id: '1', semester: 'Semester 1', gpa: 8.5, credits: 20 },
    { id: '2', semester: 'Semester 2', gpa: 9.0, credits: 22 },
  ]);
  const [cgpaScale, setCgpaScale] = useState<number>(10);
  const [conversionFormula, setConversionFormula] = useState<'cbse' | 'mumbai' | 'custom'>('cbse');
  const [customMultiplier, setCustomMultiplier] = useState<number>(9.5);

  // Percentage Calculator State
  const [pctType, setPctType] = useState<'of' | 'what' | 'change'>('of');
  const [pctValA, setPctValA] = useState<number>(15);
  const [pctValB, setPctValB] = useState<number>(200);

  // Grade Calculator State
  const [currentGrade, setCurrentGrade] = useState<number>(80);
  const [targetGrade, setTargetGrade] = useState<number>(85);
  const [finalWeight, setFinalWeight] = useState<number>(20);

  // Attendance Calculator State
  const [totalClasses, setTotalClasses] = useState<number>(40);
  const [attendedClasses, setAttendedClasses] = useState<number>(30);
  const [targetAttendance, setTargetAttendance] = useState<number>(75);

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
      percentage = cgpa * 7.1 + 12; // Mumbai university reference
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
      // What is A% of B?
      answer = (pctValA * pctValB) / 100;
    } else if (pctType === 'what') {
      // A is what % of B?
      answer = pctValB > 0 ? (pctValA / pctValB) * 100 : 0;
    } else {
      // % change from A to B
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
      // Calculate consecutive classes to attend to reach target
      // (Attended + X) / (Total + X) = Target
      // Attended + X = Target*Total + Target*X
      // X*(1 - Target) = Target*Total - Attended
      // X = (Target*Total - Attended) / (1 - Target)
      const needed = Math.ceil((target * totalClasses - attendedClasses) / (1 - target));
      return {
        percentage: parseFloat(currentPct.toFixed(1)),
        status: 'short',
        classes: Math.max(0, needed),
      };
    } else {
      // Calculate classes you can miss without falling below target
      // Attended / (Total + X) = Target
      // Attended = Target*Total + Target*X
      // Target*X = Attended - Target*Total
      // X = (Attended - Target*Total) / Target
      const miss = Math.floor((attendedClasses - target * totalClasses) / target);
      return {
        percentage: parseFloat(currentPct.toFixed(1)),
        status: 'safe',
        classes: Math.max(0, miss),
      };
    }
  }, [totalClasses, attendedClasses, targetAttendance]);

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

  return (
    <div className="space-y-6">
      {/* Tabs list */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['gpa', '🎓 GPA Calculator'],
            ['cgpa', '🏫 CGPA Calculator'],
            ['percentage', '✖️ Percentage'],
            ['grade', '📝 Grade Plan'],
            ['attendance', '🙋 Attendance'],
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
        {/* Left Input Box */}
        <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Configure Details
          </h3>

          {/* GPA Form */}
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
                        type="number"
                        min="1"
                        max="6"
                        value={row.credits}
                        aria-label={`Credits ${row.id}`}
                        onChange={(e) => updateGpaRow(row.id, 'credits', Number(e.target.value))}
                        className="tv-input"
                      />
                    </div>
                    <div className="col-span-1 text-center">
                      <button
                        onClick={() => removeGpaRow(row.id)}
                        className="text-red-500 hover:text-red-700 font-bold"
                        title="Remove row"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={addGpaRow}
                className="w-full py-2 border border-dashed border-indigo-300 rounded-xl text-indigo-600 hover:bg-indigo-50/50 text-xs font-semibold"
              >
                + Add Course Row
              </button>
            </div>
          )}

          {/* CGPA Form */}
          {activeTab === 'cgpa' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1" htmlFor="cgpa-scale-select">
                    CGPA Scale
                  </label>
                  <select
                    id="cgpa-scale-select"
                    value={cgpaScale}
                    onChange={(e) => setCgpaScale(Number(e.target.value))}
                    className="tv-input"
                  >
                    <option value="10">10-Point Scale</option>
                    <option value="4">4-Point Scale</option>
                    <option value="5">5-Point Scale</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1" htmlFor="conv-formula-select">
                    Conversion Formula
                  </label>
                  <select
                    id="conv-formula-select"
                    value={conversionFormula}
                    onChange={(e) => setConversionFormula(e.target.value as any)}
                    className="tv-input"
                  >
                    <option value="cbse">CBSE (CGPA × 9.5)</option>
                    <option value="mumbai">Mumbai Uni (CGPA × 7.1 + 12)</option>
                    <option value="custom">Custom Multiplier</option>
                  </select>
                </div>
              </div>

              {conversionFormula === 'custom' && (
                <div>
                  <label className="tv-label" htmlFor="custom-multiplier-input">Multiplier factor</label>
                  <input
                    id="custom-multiplier-input"
                    type="number"
                    step="0.01"
                    value={customMultiplier}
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
                        type="number"
                        step="0.01"
                        min="0"
                        max={cgpaScale}
                        value={row.gpa}
                        aria-label={`Semester GPA ${row.id}`}
                        onChange={(e) => updateCgpaRow(row.id, 'gpa', Number(e.target.value))}
                        className="tv-input"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="1"
                        value={row.credits}
                        aria-label={`Semester Credits ${row.id}`}
                        onChange={(e) => updateCgpaRow(row.id, 'credits', Number(e.target.value))}
                        className="tv-input"
                      />
                    </div>
                    <div className="col-span-1 text-center">
                      <button
                        onClick={() => removeCgpaRow(row.id)}
                        className="text-red-500 hover:text-red-700 font-bold"
                        title="Remove row"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={addCgpaRow}
                className="w-full py-2 border border-dashed border-indigo-300 rounded-xl text-indigo-600 hover:bg-indigo-50/50 text-xs font-semibold"
              >
                + Add Semester Row
              </button>
            </div>
          )}

          {/* Percentage Form */}
          {activeTab === 'percentage' && (
            <div className="space-y-4">
              <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold gap-1">
                <button
                  onClick={() => setPctType('of')}
                  className={`flex-1 py-2 rounded-lg ${
                    pctType === 'of' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  What is X% of Y?
                </button>
                <button
                  onClick={() => setPctType('what')}
                  className={`flex-1 py-2 rounded-lg ${
                    pctType === 'what' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  X is what % of Y?
                </button>
                <button
                  onClick={() => setPctType('change')}
                  className={`flex-1 py-2 rounded-lg ${
                    pctType === 'change' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  % Increase/Decrease
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="pct-val-a-input">
                    Value X {pctType === 'of' ? '(%)' : ''}
                  </label>
                  <input
                    id="pct-val-a-input"
                    type="number"
                    value={pctValA}
                    onChange={(e) => setPctValA(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="pct-val-b-input">Value Y</label>
                  <input
                    id="pct-val-b-input"
                    type="number"
                    value={pctValB}
                    onChange={(e) => setPctValB(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Grade Form */}
          {activeTab === 'grade' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Current Class Grade</span>
                  <span className="text-indigo-600 font-bold">{currentGrade} %</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={currentGrade}
                  onChange={(e) => setCurrentGrade(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Target Class Grade</span>
                  <span className="text-indigo-600 font-bold">{targetGrade} %</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Final Exam Weight</span>
                  <span className="text-indigo-600 font-bold">{finalWeight} %</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="95"
                  value={finalWeight}
                  onChange={(e) => setFinalWeight(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>
            </div>
          )}

          {/* Attendance Form */}
          {activeTab === 'attendance' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="total-classes-input">Total Classes Held</label>
                  <input
                    id="total-classes-input"
                    type="number"
                    min="1"
                    value={totalClasses}
                    onChange={(e) => setTotalClasses(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="attended-classes-input">Classes Attended</label>
                  <input
                    id="attended-classes-input"
                    type="number"
                    min="0"
                    max={totalClasses}
                    value={attendedClasses}
                    onChange={(e) => setAttendedClasses(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Target Attendance Goal</span>
                  <span className="text-indigo-600 font-bold">{targetAttendance} %</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={targetAttendance}
                  onChange={(e) => setTargetAttendance(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>
            </div>
          )}
        </div>

        {/* Right Output Box */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs">
            {activeTab === 'gpa' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Calculated GPA
                  </span>
                  <span className="text-6xl font-black text-indigo-700">
                    {gpaResult.gpa}
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs">
                  <span className="text-slate-500 block">Total Course Credits:</span>
                  <span className="text-sm font-bold text-slate-800">{gpaResult.totalCredits}</span>
                </div>
              </div>
            )}

            {activeTab === 'cgpa' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Cumulative CGPA
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {cgpaResult.cgpa} <span className="text-sm text-slate-400 font-normal">/ {cgpaScale}</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Equivalent Percentage</span>
                    <span className="text-sm font-bold text-emerald-700">
                      {cgpaResult.percentage} %
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Total Credits</span>
                    <span className="text-sm font-bold text-slate-800">
                      {cgpaResult.totalCredits}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'percentage' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Resulting Value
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
                    Required Final Exam Grade
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {gradeResult > 100 ? (
                      <span className="text-red-500 text-3xl font-black">Impossible ({gradeResult}%)</span>
                    ) : gradeResult < 0 ? (
                      <span className="text-emerald-600 text-3xl font-black">Guaranteed (0%)</span>
                    ) : (
                      `${gradeResult} %`
                    )}
                  </span>
                </div>
                <div className="border-t border-indigo-100 pt-4 text-xs text-slate-500 leading-relaxed">
                  {gradeResult > 100
                    ? `⚠️ Even with a perfect 100% on the final exam, you will not reach the target ${targetGrade}% grade.`
                    : `💡 Securing at least ${Math.max(0, gradeResult)}% on the final exam (which is weighted at ${finalWeight}% of the class) guarantees an overall grade of ${targetGrade}%.`}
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

            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
