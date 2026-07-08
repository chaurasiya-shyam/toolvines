import React from 'react';
import { 
  Sparkles, ChevronLeft, ChevronRight, Check, AlertCircle, ArrowRight,
  User, Briefcase, GraduationCap, Calendar, Clock, MapPin, Compass,
  Users, Phone, Mail, Heart, FileText, Languages, Code, DollarSign, Info
} from 'lucide-react';
import { FormSection } from '@/lib/studio/types';
import PhotoCropper from './PhotoCropper';

interface StepperWizardProps {
  steps: FormSection[];
  currentIndex: number;
  formData: Record<string, any>;
  onChange: (key: string, value: any) => void;
  onNext: () => void;
  onBack: () => void;
  onJumpToStep: (index: number) => void;
  onSwitchToFullEditor: () => void;
  toolId: string;
  onAiGenerate?: (fieldId: string, label: string) => void;
  onTranslate?: (fieldId: string, value: string) => void;
  translatingKeys?: Record<string, boolean>;
}

function getFieldIcon(bindKey: string) {
  const key = bindKey.toLowerCase();
  if (key.includes('name')) return <User className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('dob') || key.includes('date')) return <Calendar className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('tob') || key.includes('time')) return <Clock className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('pob') || key.includes('place') || key.includes('address') || key.includes('native')) return <MapPin className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('height')) return <Compass className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('complexion')) return <User className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  if (key.includes('rashi') || key.includes('gothra') || key.includes('nakshatra') || key.includes('gan') || key.includes('nadi')) return <Compass className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('manglik')) return <Heart className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('religious') || key.includes('header')) return <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  if (key.includes('education')) return <GraduationCap className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('occupation') || key.includes('job') || key.includes('work') || key.includes('experience')) return <Briefcase className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('income')) return <DollarSign className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  if (key.includes('relation') || key.includes('family')) return <Users className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('phone') || key.includes('mobile')) return <Phone className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('email')) return <Mail className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  if (key.includes('summary') || key.includes('profile')) return <FileText className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('skills')) return <Code className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('languages')) return <Languages className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  return <Info className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
}

function getSectionIcon(sectionId: string) {
  const id = sectionId.toLowerCase();
  if (id.includes('personal')) return <User className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('astro') || id.includes('horoscope')) return <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('education') || id.includes('career')) return <GraduationCap className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('family')) return <Users className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('contact')) return <Phone className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('summary')) return <FileText className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('experience')) return <Briefcase className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('projects')) return <Code className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('sidebar')) return <Users className="h-4 w-4 text-indigo-400 shrink-0" />;
  return <Info className="h-4 w-4 text-indigo-400 shrink-0" />;
}

export default function StepperWizard({
  steps,
  currentIndex,
  formData,
  onChange,
  onNext,
  onBack,
  onJumpToStep,
  onSwitchToFullEditor,
  toolId,
  onAiGenerate,
  onTranslate,
  translatingKeys = {},
}: StepperWizardProps) {
  const currentStep = steps[currentIndex];

  const getIncompleteCount = (step: FormSection) => {
    let count = 0;
    step.fields.forEach(field => {
      const val = formData[field.bindKey];
      if (!val || (typeof val === 'string' && val.trim() === '')) {
        count++;
      }
    });
    return count;
  };

  const isStepComplete = (step: FormSection) => {
    return getIncompleteCount(step) === 0;
  };

  return (
    <div className="flex flex-col h-full bg-slate-955 text-white rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
      {/* 1. WIZARD HEADER */}
      <div className="px-6 py-4 bg-slate-900 border-b border-slate-850 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">Guided Setup</span>
          <h2 className="text-sm font-bold text-slate-100 mt-0.5">
            Step {currentIndex + 1} of {steps.length}
          </h2>
        </div>
        <button
          onClick={onSwitchToFullEditor}
          className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition flex items-center gap-1 cursor-pointer bg-indigo-950/40 border border-indigo-900/60 px-3 py-1.5 rounded-xl hover:bg-indigo-950/60"
        >
          <span>Switch to Full Editor</span>
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      {/* 2. PROGRESS BAR & NAV DOTS */}
      <div className="px-6 py-4 bg-slate-900/50 border-b border-slate-850">
        <div className="flex items-center justify-between relative">
          {/* Background progress line */}
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-0.5 bg-slate-850 z-0" />
          
          {/* Active progress color line */}
          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-indigo-500 transition-all duration-300 z-0"
            style={{ width: `${(currentIndex / Math.max(1, steps.length - 1)) * 100}%` }}
          />

          {steps.map((step, idx) => {
            const isActive = idx === currentIndex;
            const isCompleted = idx < currentIndex;
            const incompleteCount = getIncompleteCount(step);
            const isFullyFilled = incompleteCount === 0;

            // Clicking backward is freely allowed; clicking forward is allowed only if they've progressed past it or it is the next step
            const isClickable = idx <= currentIndex || idx === currentIndex + 1;

            return (
              <button
                key={step.id}
                onClick={() => isClickable && onJumpToStep(idx)}
                disabled={!isClickable}
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border text-xs font-bold transition duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-650 border-indigo-400 text-white ring-4 ring-indigo-500/20 shadow-md shadow-indigo-950/50 scale-110'
                    : isCompleted
                    ? 'bg-slate-900 border-indigo-500/50 text-indigo-400'
                    : 'bg-slate-950 border-slate-800 text-slate-500 disabled:opacity-40'
                }`}
                title={step.title}
              >
                {isCompleted && isFullyFilled ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <span>{idx + 1}</span>
                )}

                {/* Inline non-blocking incomplete counts */}
                {incompleteCount > 0 && !isActive && (
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-slate-950 text-[8px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border border-slate-955">
                    {incompleteCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. STEP TITLE AND CONTENT */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-100">
            {getSectionIcon(currentStep?.id || '')}
            <span>{currentStep?.title}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Fill in the details below. You can always edit them later or customize the design in the full editor.
          </p>
        </div>

        <div className="space-y-5">
          {currentStep?.fields.map((field) => {
            const val = formData[field.bindKey] ?? '';
            const isTranslating = translatingKeys[field.bindKey] ?? false;

            return (
              <div key={field.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 flex-wrap min-w-0">
                    {getFieldIcon(field.bindKey)}
                    <span className="break-words">{field.label}</span>
                  </label>
                  
                  <div className="flex items-center gap-2">
                    {/* Render Translation button for biodata-maker */}
                    {toolId === 'biodata-maker' && field.type !== 'image' && val && typeof val === 'string' && !val.includes(' / ') && (
                      <button
                        type="button"
                        onClick={() => onTranslate?.(field.bindKey, val)}
                        disabled={isTranslating}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-450 hover:text-emerald-350 transition cursor-pointer disabled:opacity-50"
                      >
                        {isTranslating ? 'Translating...' : 'Translate / अनुवाद'}
                      </button>
                    )}

                    {/* Render AI button for specific fields */}
                    {onAiGenerate && (
                      (toolId === 'biodata-maker' && field.id === 'aboutMe') ||
                      (toolId === 'resume-builder' && (field.id === 'text' || field.id === 'details'))
                    ) && (
                      <button
                        type="button"
                        onClick={() => onAiGenerate(field.bindKey, field.label)}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-455 hover:text-indigo-350 transition cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3 text-indigo-400" />
                        AI Write
                      </button>
                    )}
                  </div>
                </div>

                {field.type === 'image' ? (
                  <PhotoCropper
                    value={val}
                    onChange={(newVal) => onChange(field.bindKey, newVal)}
                    label={field.label}
                  />
                ) : field.type === 'textarea' ? (
                  <textarea
                    rows={4}
                    value={val}
                    onChange={(e) => onChange(field.bindKey, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full text-xs font-sans rounded-xl border border-slate-855 bg-slate-950 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-slate-900 transition text-slate-200"
                  />
                ) : field.type === 'select' ? (
                  <select
                    value={val}
                    onChange={(e) => onChange(field.bindKey, e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-slate-900 transition text-slate-200 scheme-dark"
                  >
                    {field.options?.map((opt) => (
                      <option className="bg-slate-950 text-slate-200" key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type}
                    value={val}
                    onChange={(e) => onChange(field.bindKey, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-slate-900 transition text-slate-200 scheme-dark"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. FOOTER CONTROLS */}
      <div className="px-6 py-4 bg-slate-900 border-t border-slate-850 flex items-center justify-between">
        <button
          onClick={onBack}
          disabled={currentIndex === 0}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 disabled:opacity-40 disabled:hover:bg-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-750"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <button
          onClick={onNext}
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-550 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-950/20 border border-indigo-500/30"
        >
          <span>{currentIndex === steps.length - 1 ? 'Finish & Edit Design' : 'Next'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
