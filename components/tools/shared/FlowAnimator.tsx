'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Play, Pause, RotateCcw, Check } from 'lucide-react';
import { logEvent } from '@/lib/analytics';

export interface FlowStep {
  title: string;
  description: string;
  icon: React.ReactNode;
  visual: React.ReactNode;
}

interface FlowAnimatorProps {
  toolId: string;
  steps: FlowStep[];
  autoPlayDelay?: number; // millisecond delay between steps in autoplay mode
}

export default function FlowAnimator({ toolId, steps, autoPlayDelay = 3000 }: FlowAnimatorProps) {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hasCompleted, setHasCompleted] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  
  const autoPlayTimer = useRef<NodeJS.Timeout | null>(null);

  const effectiveDelay = Math.round(autoPlayDelay / speedMultiplier);

  // Stop auto play
  const stopAutoPlay = useCallback(() => {
    setIsPlaying(false);
    if (autoPlayTimer.current) {
      clearInterval(autoPlayTimer.current);
      autoPlayTimer.current = null;
    }
  }, []);

  const handleStepChange = useCallback((index: number) => {
    const targetIndex = Math.max(0, Math.min(steps.length - 1, index));
    setActiveStep(targetIndex);
    
    // Log step advanced event
    logEvent('step_advanced', {
      tool_id: toolId,
      step_number: targetIndex + 1,
      step_name: steps[targetIndex].title,
    });

    if (targetIndex === steps.length - 1 && !hasCompleted) {
      setHasCompleted(true);
      logEvent('tool_completed', {
        tool_id: toolId,
      });
    }
  }, [steps, toolId, hasCompleted]);

  const handleNext = useCallback(() => {
    if (activeStep < steps.length - 1) {
      handleStepChange(activeStep + 1);
    } else {
      stopAutoPlay();
    }
  }, [activeStep, steps.length, handleStepChange, stopAutoPlay]);

  const handlePrev = useCallback(() => {
    stopAutoPlay();
    if (activeStep > 0) {
      handleStepChange(activeStep - 1);
    }
  }, [activeStep, handleStepChange, stopAutoPlay]);

  const handleReset = useCallback(() => {
    stopAutoPlay();
    setActiveStep(0);
    setHasCompleted(false);
    logEvent('step_advanced', {
      tool_id: toolId,
      step_number: 1,
      step_name: steps[0].title,
    });
  }, [toolId, steps, stopAutoPlay]);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      stopAutoPlay();
    } else {
      setIsPlaying(true);
      // If we are at the end, start from beginning
      if (activeStep === steps.length - 1) {
        setActiveStep(0);
        handleStepChange(0);
      }
    }
  }, [isPlaying, activeStep, steps.length, stopAutoPlay, handleStepChange]);

  // Handle Autoplay timer
  useEffect(() => {
    if (isPlaying) {
      autoPlayTimer.current = setInterval(() => {
        setActiveStep((prevStep) => {
          const next = prevStep + 1;
          if (next >= steps.length) {
            stopAutoPlay();
            return prevStep;
          }
          // Log inside set state context
          logEvent('step_advanced', {
            tool_id: toolId,
            step_number: next + 1,
            step_name: steps[next].title,
          });
          if (next === steps.length - 1 && !hasCompleted) {
            setHasCompleted(true);
            logEvent('tool_completed', {
              tool_id: toolId,
            });
          }
          return next;
        });
      }, effectiveDelay);
    }
    return () => {
      if (autoPlayTimer.current) {
        clearInterval(autoPlayTimer.current);
      }
    };
  }, [isPlaying, steps, toolId, effectiveDelay, stopAutoPlay, hasCompleted]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Dynamic Connector Stepper */}
      <div className="rounded-2xl border border-slate-200 bg-white/70 backdrop-blur-md p-5 dark:border-slate-800 dark:bg-slate-900/70 shadow-sm">
        {/* Horizontal stepper for larger screens, vertical timeline on mobile */}
        <div className="hidden md:flex items-center justify-between relative px-8">
          {/* Connector Path behind nodes */}
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-100 dark:bg-slate-800 -translate-y-1/2 z-0 mx-16" />
          <motion.div 
            className="absolute top-1/2 left-0 h-0.5 bg-indigo-600 -translate-y-1/2 z-0 mx-16"
            initial={{ width: 0 }}
            animate={{ width: `${(activeStep / (steps.length - 1)) * 82}%` }}
            transition={{ ease: 'easeInOut' }}
          />

          {steps.map((step, idx) => {
            const isActive = idx === activeStep;
            const isCompleted = idx < activeStep;

            return (
              <button
                key={idx}
                onClick={() => {
                  stopAutoPlay();
                  handleStepChange(idx);
                }}
                className="relative z-10 flex flex-col items-center group focus:outline-none"
              >
                <motion.div
                  className={`h-10 w-10 rounded-full flex items-center justify-center border-2 transition-all ${
                    isActive
                      ? 'border-indigo-600 bg-white text-indigo-600 dark:bg-slate-900 shadow-md shadow-indigo-600/10'
                      : isCompleted
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-950'
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {isCompleted ? <Check className="h-4 w-4 stroke-[3]" /> : <span className="text-xs font-bold">{idx + 1}</span>}
                </motion.div>
                <span className={`mt-2 text-[10px] font-black uppercase tracking-wider transition-colors ${
                  isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                }`}>
                  {step.title.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mobile Stepper Dot Indicator */}
        <div className="flex md:hidden items-center justify-between px-2">
          <span className="text-xs font-bold text-slate-500">
            Step {activeStep + 1} of {steps.length}
          </span>
          <div className="flex items-center gap-1.5">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => {
                  stopAutoPlay();
                  handleStepChange(idx);
                }}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  idx === activeStep 
                    ? 'w-6 bg-indigo-600' 
                    : 'w-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300'
                }`}
                aria-label={`Go to step ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Content & Visual Canvas Pane */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Side: Dynamic Visual Display */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-sm min-h-[350px] sm:min-h-[400px] max-h-[560px] flex items-center justify-center p-6 relative overflow-hidden">
          {/* Subtle grid background */}
          <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-40 dark:bg-[radial-gradient(#334155_1px,transparent_1px)] pointer-events-none" />
          
          <div className="w-full h-full relative z-10 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="w-full h-full flex items-center justify-center"
              >
                {steps[activeStep].visual}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Right Side: Step Text Description & Player Control Bar */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm min-h-[320px]">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg text-indigo-600 dark:text-indigo-400">
                {steps[activeStep].icon}
              </div>
              <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block">
                Step {activeStep + 1} Visual Explainer
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="space-y-3"
              >
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                  {steps[activeStep].title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                  {steps[activeStep].description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Stepper Control Deck */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4 mt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleTogglePlay}
                  className={`flex items-center justify-center p-2.5 rounded-xl border text-xs font-bold transition-all shadow-sm ${
                    isPlaying 
                      ? 'bg-rose-50 border-rose-100 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/20 dark:border-rose-900/30 dark:text-rose-400' 
                      : 'bg-indigo-600 border-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-600/10'
                  }`}
                  title={isPlaying ? 'Pause Autoplay' : 'Autoplay Flow'}
                  aria-label={isPlaying ? 'Pause Autoplay' : 'Autoplay Flow'}
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                </button>

                <button
                  onClick={handleReset}
                  className="flex items-center justify-center p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 dark:border-slate-850 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  title="Reset Explainer"
                  aria-label="Reset Explainer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                {/* Speed Control */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5" title="Playback Speed">
                  {[{ label: '0.5×', val: 0.5 }, { label: '1×', val: 1 }, { label: '2×', val: 2 }].map(s => (
                    <button
                      key={s.val}
                      onClick={() => setSpeedMultiplier(s.val)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                        speedMultiplier === s.val
                          ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                          : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                      }`}
                      aria-label={`Set speed to ${s.label}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrev}
                  disabled={activeStep === 0}
                  className="flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600 disabled:opacity-40 disabled:hover:bg-transparent dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 transition-all"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Prev</span>
                </button>

                <button
                  onClick={handleNext}
                  disabled={activeStep === steps.length - 1}
                  className="tv-btn-primary disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* If completed, show nice callout */}
            {hasCompleted && activeStep === steps.length - 1 && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-3 dark:bg-emerald-950/20 dark:border-emerald-900/30 text-emerald-850 dark:text-emerald-400"
              >
                <div className="p-1 bg-emerald-500 rounded-full text-white">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </div>
                <div className="text-xs">
                  <span className="font-bold block">Explainer Completed!</span>
                  <span className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">You&apos;ve explored all the functional steps of this system.</span>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
