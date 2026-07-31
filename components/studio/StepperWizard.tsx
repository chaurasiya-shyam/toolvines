import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { 
  Sparkles, ChevronLeft, ChevronRight, Check, ArrowRight,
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
  if (key.includes('name')) return <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('dob') || key.includes('date')) return <Calendar className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('tob') || key.includes('time')) return <Clock className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('pob') || key.includes('place') || key.includes('address') || key.includes('native')) return <MapPin className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('height')) return <Compass className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('complexion')) return <User className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  
  if (key.includes('rashi') || key.includes('gothra') || key.includes('nakshatra') || key.includes('gan') || key.includes('nadi')) return <Compass className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('manglik')) return <Heart className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('religious') || key.includes('header')) return <Sparkles className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  
  if (key.includes('education')) return <GraduationCap className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('occupation') || key.includes('job') || key.includes('work') || key.includes('experience')) return <Briefcase className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('income')) return <DollarSign className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  
  if (key.includes('relation') || key.includes('family')) return <Users className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('phone') || key.includes('mobile')) return <Phone className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('email')) return <Mail className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  
  if (key.includes('summary') || key.includes('profile')) return <FileText className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('skills')) return <Code className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  if (key.includes('languages')) return <Languages className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
  
  return <Info className="h-3.5 w-3.5 text-indigo-600 shrink-0" />;
}

function getSectionIcon(sectionId: string) {
  const id = sectionId.toLowerCase();
  if (id.includes('personal')) return <User className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (id.includes('astro') || id.includes('horoscope')) return <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (id.includes('education') || id.includes('career')) return <GraduationCap className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (id.includes('family')) return <Users className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (id.includes('contact')) return <Phone className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (id.includes('summary')) return <FileText className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (id.includes('experience')) return <Briefcase className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (id.includes('projects')) return <Code className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (id.includes('sidebar')) return <Users className="h-4 w-4 text-indigo-600 shrink-0" />;
  return <Info className="h-4 w-4 text-indigo-600 shrink-0" />;
}

const stepVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 30 : -30,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.28,
      ease: 'easeOut',
    },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -30 : 30,
    opacity: 0,
    scale: 0.98,
    transition: {
      duration: 0.22,
      ease: 'easeIn',
    },
  }),
};

const fieldVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.035,
      duration: 0.25,
      ease: 'easeOut',
    },
  }),
};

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
  const [direction, setDirection] = useState<number>(1);
  const prevIndexRef = useRef<number>(currentIndex);
  const contentContainerRef = useRef<HTMLDivElement>(null);

  const scrollToFirstInput = () => {
    setTimeout(() => {
      if (contentContainerRef.current) {
        const firstInput = contentContainerRef.current.querySelector(
          'input:not([type="hidden"]):not([type="file"]), textarea, select'
        ) as HTMLElement | null;
        if (firstInput) {
          firstInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
          try {
            firstInput.focus({ preventScroll: true });
          } catch (_) {}
          return;
        }
        contentContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 80);
  };

  useEffect(() => {
    if (currentIndex > prevIndexRef.current) {
      setDirection(1);
    } else if (currentIndex < prevIndexRef.current) {
      setDirection(-1);
    }
    prevIndexRef.current = currentIndex;

    scrollToFirstInput();
  }, [currentIndex]);

  const handleStepClick = (idx: number) => {
    onJumpToStep(idx);
    scrollToFirstInput();
  };

  const handleNextClick = () => {
    onNext();
    scrollToFirstInput();
  };

  const handleBackClick = () => {
    onBack();
    scrollToFirstInput();
  };

  const handleFieldFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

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

  return (
    <div className="flex flex-col h-full bg-white text-slate-900 rounded-3xl border border-slate-200/80 shadow-2xl overflow-hidden font-sans">
      {/* 1. WIZARD HEADER */}
      <div className="px-6 py-4 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between backdrop-blur-xs">
        <div>
          <span className="text-[10px] font-black uppercase text-indigo-600 tracking-wider flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-indigo-600" /> Step-by-Step Form
          </span>
          <h2 className="text-sm font-bold text-slate-900 mt-0.5">
            Step {currentIndex + 1} of {steps.length}: {currentStep?.title || ''}
          </h2>
        </div>
        <button
          onClick={onSwitchToFullEditor}
          className="text-xs font-bold text-slate-700 hover:text-indigo-600 transition flex items-center gap-1.5 cursor-pointer bg-white border border-slate-250 px-3.5 py-1.5 rounded-xl hover:bg-slate-50 shadow-xs"
        >
          <span>Skip to Preview & Editor</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 2. PROGRESS BAR & NAV DOTS WITH ANIMATION & SCROLL TOP */}
      <div className="px-6 py-4 bg-slate-50/40 border-b border-slate-200">
        <div className="flex items-center justify-between relative">
          {/* Background progress track */}
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1.5 bg-slate-200 z-0 rounded-full" />
          
          {/* Active animated progress fill bar */}
          <motion.div
            className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 bg-indigo-600 z-0 rounded-full"
            initial={false}
            animate={{ width: `${(currentIndex / Math.max(1, steps.length - 1)) * 100}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          />

          {steps.map((step, idx) => {
            const isActive = idx === currentIndex;
            const isCompleted = idx < currentIndex;
            const incompleteCount = getIncompleteCount(step);
            const isFullyFilled = incompleteCount === 0;

            const isClickable = idx <= currentIndex || idx === currentIndex + 1;

            return (
              <motion.button
                key={step.id}
                whileHover={isClickable ? { scale: 1.15 } : {}}
                whileTap={isClickable ? { scale: 0.95 } : {}}
                onClick={() => isClickable && handleStepClick(idx)}
                disabled={!isClickable}
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border text-xs font-bold transition-colors duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : isCompleted
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-600'
                    : 'bg-white border-slate-300 text-slate-400 disabled:opacity-40'
                }`}
                title={step.title}
                aria-label={`Step ${idx + 1}: ${step.title}`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeDotRing"
                    className="absolute -inset-1 rounded-full border-2 border-indigo-500/60"
                    transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  />
                )}

                {isCompleted && isFullyFilled ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <span>{idx + 1}</span>
                )}

                {/* Inline non-blocking incomplete counts */}
                {incompleteCount > 0 && !isActive && (
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[8px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border border-white shadow-xs">
                    {incompleteCount}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* 3. STEP CONTENT WITH FRAMER MOTION ANIMATIONS & AUTO-SCROLL */}
      <div 
        ref={contentContainerRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 bg-white scroll-smooth relative"
      >
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="space-y-6"
          >
            <div>
              <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-900">
                {getSectionIcon(currentStep?.id || '')}
                <span>{currentStep?.title}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Fill in the details below. Once completed, you can preview and customize your document layout.
              </p>
            </div>

            <div className="space-y-5">
              {currentStep?.fields.map((field, i) => {
                const val = formData[field.bindKey] ?? '';
                const isTranslating = translatingKeys[field.bindKey] ?? false;

                return (
                  <motion.div
                    key={field.id}
                    custom={i}
                    variants={fieldVariants}
                    initial="hidden"
                    animate="visible"
                    className="space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 flex-wrap min-w-0">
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
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 transition cursor-pointer disabled:opacity-50"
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
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:text-indigo-700 transition cursor-pointer bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-lg"
                          >
                            <Sparkles className="h-3 w-3 text-indigo-600" />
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
                        onFocus={handleFieldFocus}
                        placeholder={field.placeholder}
                        className="w-full text-xs font-sans rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 outline-hidden focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition text-slate-900 placeholder:text-slate-400 shadow-2xs"
                      />
                    ) : field.type === 'select' ? (
                      <select
                        value={val}
                        onChange={(e) => onChange(field.bindKey, e.target.value)}
                        onFocus={handleFieldFocus}
                        className="w-full text-xs rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 outline-hidden focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition text-slate-900 shadow-2xs"
                      >
                        {field.options?.map((opt) => (
                          <option className="bg-white text-slate-900" key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type}
                        value={val}
                        onChange={(e) => onChange(field.bindKey, e.target.value)}
                        onFocus={handleFieldFocus}
                        placeholder={field.placeholder}
                        className="w-full text-xs rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 outline-hidden focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition text-slate-900 placeholder:text-slate-400 shadow-2xs"
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 4. FOOTER CONTROLS */}
      <div className="px-6 py-4 bg-slate-50/90 border-t border-slate-200 flex items-center justify-between">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleBackClick}
          disabled={currentIndex === 0}
          className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 disabled:hover:bg-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-slate-300 shadow-xs"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleNextClick}
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
        >
          <span>{currentIndex === steps.length - 1 ? 'Generate Preview & Customizer ✨' : 'Next Step'}</span>
          <ChevronRight className="h-4 w-4" />
        </motion.button>
      </div>
    </div>
  );
}
