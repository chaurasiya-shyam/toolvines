'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Calendar, Shuffle, ArrowRight, Info, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { trackCalculate, trackToolView } from '@/lib/analytics';

interface Fact {
  id: number;
  text: string;
  category: string;
  toolId?: string;
  toolName?: string;
}

const FACTS: Fact[] = [
  {
    id: 1,
    text: "Albert Einstein famously called compound interest the 'eighth wonder of the world.' He said, 'He who understands it, earns it... he who doesn't, pays it.'",
    category: 'Finance',
    toolId: 'compound-interest-calculator',
    toolName: 'Compound Interest Simulator',
  },
  {
    id: 2,
    text: "If you invest ₹10,000 monthly for 30 years at an average 12% annual return rate, your final wealth grows to over ₹3.5 Crore, while your total investment was just ₹36 Lakhs!",
    category: 'Finance',
    toolId: 'sip-calculator',
    toolName: 'SIP Calculator',
  },
  {
    id: 3,
    text: "Renting a home and investing the saved down payment in the stock market can sometimes yield a higher long-term net worth than buying a house, depending on annual stock returns and property appreciation.",
    category: 'Property',
    toolId: 'rent-vs-buy-calculator',
    toolName: 'Rent vs Buy Simulator',
  },
  {
    id: 4,
    text: "Running an electric vehicle is usually 70-80% cheaper per kilometer compared to a traditional petrol vehicle, allowing most EV owners to recover the upfront premium in less than 4 years.",
    category: 'Vehicles',
    toolId: 'ev-savings-calculator',
    toolName: 'EV vs Petrol Simulator',
  },
  {
    id: 5,
    text: "The average human spends about 26 years of their life sleeping, which equates to roughly 9,500 days or 33% of a typical lifespan.",
    category: 'Life',
    toolId: 'life-timeline-simulator',
    toolName: 'Life Timeline Simulator',
  },
  {
    id: 6,
    text: "A 5% annual inflation rate will erode the purchasing power of your cash by half in just 14 years.",
    category: 'Finance',
    toolId: 'inflation-calculator',
    toolName: 'Inflation Calculator',
  },
  {
    id: 7,
    text: "Fixed deposits in banks compound interest quarterly, meaning you earn interest on interest four times a year, accelerating your savings.",
    category: 'Finance',
    toolId: 'fd-calculator',
    toolName: 'Fixed Deposit Calculator',
  },
  {
    id: 8,
    text: "A typical commuter spends over 250 hours a year just traveling to work. That's more than 10 full days of your life spent on the road.",
    category: 'Utilities',
    toolId: 'trip-cost-calculator',
    toolName: 'Road Trip Cost Calculator',
  },
  {
    id: 9,
    text: "Your body requires roughly 35ml of water per kilogram of body weight daily to remain fully hydrated under normal activity levels.",
    category: 'Health',
    toolId: 'water-intake-calculator',
    toolName: 'Water Intake Calculator',
  },
  {
    id: 10,
    text: "A standard web page image converted from PNG/JPEG to WebP format saves up to 30-40% of its file size with almost zero visible loss in quality.",
    category: 'Images',
    toolId: 'universal-image-converter',
    toolName: 'Universal Image Converter',
  },
];

export default function RandomCuriosityGenerator() {
  const [isMounted, setIsMounted] = useState(false);
  const [dailyMode, setDailyMode] = useState(true);
  const [currentFact, setCurrentFact] = useState<Fact | null>(null);
  const [animationKey, setAnimationKey] = useState(0);

  // Live Useless Facts state
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [liveFactText, setLiveFactText] = useState<string>('');
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  // Deterministic daily index based on date
  const dailyFact = useMemo(() => {
    if (typeof window === 'undefined') return FACTS[0];
    const daysSinceEpoch = Math.floor(new Date().getTime() / (1000 * 60 * 60 * 24));
    const index = daysSinceEpoch % FACTS.length;
    return FACTS[index];
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      setCurrentFact(dailyFact);
      trackToolView('random-curiosity-generator', 'Random Curiosity Generator');
    }, 0);
    return () => clearTimeout(timer);
  }, [dailyFact]);

  const fetchLiveFact = async () => {
    setLiveLoading(true);
    setLiveError(null);
    try {
      const res = await fetch('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en');
      if (!res.ok) throw new Error('API returned error status');
      const data = await res.json();
      if (data && data.text) {
        setLiveFactText(data.text);
      } else {
        throw new Error('Fact text field empty');
      }
    } catch (err: any) {
      setLiveError(err.message || 'Failed to connect to Useless Facts API');
      setLiveFactText('Useless Facts API is currently unavailable. Operating in internal catalog mode.');
    } finally {
      setLiveLoading(false);
      setAnimationKey((prev) => prev + 1);
    }
  };

  const handleGenerateRandom = () => {
    if (isLiveMode) {
      fetchLiveFact();
      return;
    }

    setIsLiveMode(false);
    setDailyMode(false);
    let nextFact = currentFact;
    // Ensure we pick a different fact
    while (nextFact?.id === currentFact?.id) {
      const randomIndex = Math.floor(Math.random() * FACTS.length);
      nextFact = FACTS[randomIndex];
    }
    
    setCurrentFact(nextFact);
    setAnimationKey((prev) => prev + 1);

    trackCalculate('random-curiosity-generator', {
      mode: 'random',
      fact_id: nextFact?.id,
    });
  };

  const handleToggleDaily = () => {
    setIsLiveMode(false);
    setDailyMode(true);
    setCurrentFact(dailyFact);
    setAnimationKey((prev) => prev + 1);

    trackCalculate('random-curiosity-generator', {
      mode: 'daily',
      fact_id: dailyFact.id,
    });
  };

  const handleToggleLive = () => {
    setIsLiveMode(true);
    setDailyMode(false);
    fetchLiveFact();
    
    trackCalculate('random-curiosity-generator', {
      mode: 'live',
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Mode Controls */}
      <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800/50">
        <button
          onClick={handleToggleDaily}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            dailyMode && !isLiveMode ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Today&apos;s Fact</span>
        </button>
        <button
          onClick={handleGenerateRandom}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            !dailyMode && !isLiveMode ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Shuffle className="h-3.5 w-3.5" />
          <span>Random Fact</span>
        </button>
        <button
          onClick={handleToggleLive}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            isLiveMode ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Global Live Fact</span>
        </button>
      </div>

      {/* Main Fact Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 min-h-[220px] flex flex-col justify-between">
        {/* Ambient glows */}
        <div className="absolute top-0 right-0 h-32 w-32 bg-gradient-to-br from-indigo-500/10 to-violet-500/10 rounded-full blur-2xl pointer-events-none" />

        <AnimatePresence mode="wait">
          {isMounted && (
            <motion.div
              key={animationKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="space-y-4 flex-grow flex flex-col justify-between"
            >
              {isLiveMode ? (
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block font-sans">
                      Live Global Trivia
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live API Connected
                    </span>
                  </div>

                  {liveLoading ? (
                    <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
                      <p className="text-xs font-mono">Fetching live trivia...</p>
                    </div>
                  ) : liveError ? (
                    <p className="mt-4 text-base sm:text-lg font-medium text-rose-500 dark:text-rose-400 leading-relaxed font-sans">
                      Error: {liveError}. Useless Facts API is currently unreachable.
                    </p>
                  ) : (
                    <p className="mt-4 text-base sm:text-lg font-medium text-slate-800 dark:text-slate-100 leading-relaxed font-sans">
                      &ldquo;{liveFactText}&rdquo;
                    </p>
                  )}

                  {!liveLoading && (
                    <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                          Miscellaneous Facts
                        </span>
                        <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                          Pulled in real-time from public useless facts archives.
                        </span>
                      </div>
                      <button
                        onClick={fetchLiveFact}
                        className="tv-btn-primary"
                      >
                        <span>Next Live Fact</span>
                        <Shuffle className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                currentFact && (
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block font-sans">
                        {currentFact.category} Fact
                      </span>
                      {dailyMode && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-bold text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400">
                          <Sparkles className="h-2.5 w-2.5" />
                          Deterministic Daily Fact
                        </span>
                      )}
                    </div>

                    <p className="mt-4 text-base sm:text-lg font-medium text-slate-800 dark:text-slate-100 leading-relaxed font-sans">
                      &ldquo;{currentFact.text}&rdquo;
                    </p>

                    {currentFact.toolId && currentFact.toolName && (
                      <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                            Calculate This Yourself
                          </span>
                          <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                            Simulate these calculations with your custom values.
                          </span>
                        </div>
                        <Link
                          href={`/tools/${currentFact.toolId}`}
                          className="tv-btn-primary"
                        >
                          <span>Try {currentFact.toolName}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                )
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Rationale and Internal SEO Content */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
          <Info className="h-4 w-4 text-indigo-500" />
          <span>Curiosity and Calculations Hub</span>
        </h4>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          The Random Curiosity Generator acts as a cross-linking hub for our tools catalog. 
          Did you know? Every curiosity fact is connected to a dedicated calculator or simulation tool on our site. 
          Use this hub daily to discover new tools, understand interesting numbers, and model your own custom scenarios!
        </p>
      </div>
    </div>
  );
}
