'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Calendar, Shuffle, ArrowRight, Info, Heart, Share2, Award } from 'lucide-react';
import { trackCalculate, trackToolView } from '@/lib/analytics';

interface Fact {
  id: number;
  text: string;
  category: 'Science' | 'Tech' | 'Finance' | 'Space' | 'History' | 'Health';
  isTrue?: boolean; // For Quiz Mode
  explanation?: string; // For Quiz Mode
}

const CURIOSITIES: Fact[] = [
  {
    id: 1,
    text: "Albert Einstein famously called compound interest the 'eighth wonder of the world.' He said, 'He who understands it, earns it... he who doesn't, pays it.'",
    category: 'Finance',
    isTrue: true,
    explanation: "Einstein indeed credited compounding interest with massive power, though the exact quote's attribution is sometimes debated, it remains his signature quote on money."
  },
  {
    id: 2,
    text: "If you invest ₹10,000 monthly for 30 years at an average 12% annual return rate, your final wealth grows to over ₹3.5 Crore.",
    category: 'Finance',
    isTrue: true,
    explanation: "Through the power of compounding, SIP investments over 30 years balloon significantly. Total input is ₹36L, wealth gain is over ₹3.1Cr!"
  },
  {
    id: 3,
    text: "Light from the Sun takes exactly 8 hours to reach Earth.",
    category: 'Space',
    isTrue: false,
    explanation: "It actually takes about 8 minutes and 20 seconds (500 seconds) for sunlight to travel the distance to Earth."
  },
  {
    id: 4,
    text: "Running an electric vehicle is usually 70-80% cheaper per kilometer compared to a traditional petrol vehicle.",
    category: 'Tech',
    isTrue: true,
    explanation: "Electricity rates per unit are dramatically cheaper than fossil fuels per liter, leading to massive long-term operating cost reductions."
  },
  {
    id: 5,
    text: "Water expands when it freezes, which is why ice floats.",
    category: 'Science',
    isTrue: true,
    explanation: "Water is one of the few substances that is less dense as a solid than as a liquid, because of hydrogen bonding geometries."
  },
  {
    id: 6,
    text: "The first computer bug was a real moth trapped in a relay of the Harvard Mark II computer in 1947.",
    category: 'Tech',
    isTrue: true,
    explanation: "Grace Hopper's team taped the moth into the logbook, labeling it the first actual case of a 'bug' being found."
  },
  {
    id: 7,
    text: "A day on Venus is longer than a year on Venus.",
    category: 'Space',
    isTrue: true,
    explanation: "Venus takes 243 Earth days to rotate once on its axis, but only 225 Earth days to complete one orbit around the Sun."
  },
  {
    id: 8,
    text: "Cleopatra lived closer in time to the Moon landing than to the construction of the Great Pyramid of Giza.",
    category: 'History',
    isTrue: true,
    explanation: "The pyramids were built around 2560 BC, Cleopatra lived around 30 BC (approx 2500 years later), and Apollo 11 landed in 1969 AD (2000 years later)."
  },
  {
    id: 9,
    text: "Honey never spoils. You can eat 3,000-year-old honey found in Egyptian tombs.",
    category: 'Health',
    isTrue: true,
    explanation: "Honey has low moisture content and high acidity, making it an extremely hostile environment for bacteria and spoilage organisms."
  },
  {
    id: 10,
    text: "Sound travels faster in air than in water.",
    category: 'Science',
    isTrue: false,
    explanation: "Sound actually travels about 4.3 times faster in water than in air because water molecules are packed tighter together."
  },
];

const LS_FAV_KEY = 'tv_curiosity_favorites';

export default function RandomCuriosityGenerator() {
  const [activeTab, setActiveTab] = useState<'all' | 'Science' | 'Tech' | 'Finance' | 'Space' | 'History' | 'Health' | 'favorites'>('all');
  const [curiosityIndex, setCuriosityIndex] = useState(0);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [shareCopied, setShareCopied] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  // Quiz game state
  const [quizMode, setQuizMode] = useState(false);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [userGuess, setUserGuess] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);

  // Load favorites on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LS_FAV_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFavorites(parsed);
      }
      trackToolView('random-curiosity-generator', 'Random Curiosity Generator');
    } catch {}
  }, []);


  const toggleFavorite = (id: number) => {
    const next = favorites.includes(id)
      ? favorites.filter(f => f !== id)
      : [...favorites, id];
    setFavorites(next);
    try {
      localStorage.setItem(LS_FAV_KEY, JSON.stringify(next));
    } catch {}
  };

  const filteredFacts = useMemo(() => {
    if (activeTab === 'all') return CURIOSITIES;
    if (activeTab === 'favorites') {
      return CURIOSITIES.filter(c => favorites.includes(c.id));
    }
    return CURIOSITIES.filter(c => c.category === activeTab);
  }, [activeTab, favorites]);

  const currentFact = useMemo(() => {
    if (filteredFacts.length === 0) return null;
    return filteredFacts[curiosityIndex % filteredFacts.length];
  }, [filteredFacts, curiosityIndex]);

  const handleNext = () => {
    setCuriosityIndex(prev => prev + 1);
    setAnimationKey(prev => prev + 1);
    setQuizAnswered(false);
    setUserGuess(null);
  };

  const handleQuizGuess = (guess: boolean) => {
    if (quizAnswered || !currentFact) return;
    setUserGuess(guess);
    setQuizAnswered(true);
    const isCorrect = currentFact.isTrue === guess;
    if (isCorrect) {
      setScore(s => s + 1);
    }
    trackCalculate('random-curiosity-generator', {
      mode: 'quiz',
      fact_id: currentFact.id,
      correct: isCorrect,
    });
  };

  const handleShare = () => {
    if (!currentFact) return;
    const shareText = `"${currentFact.text}" - Read more amazing facts on ToolVines!`;
    navigator.clipboard.writeText(shareText).then(() => {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Category selector */}
      <div className="flex overflow-x-auto gap-1.5 p-1 bg-slate-100 rounded-xl select-none scrollbar-none">
        {(['all', 'Science', 'Tech', 'Finance', 'Space', 'History', 'Health', 'favorites'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setCuriosityIndex(0);
              setQuizAnswered(false);
              setUserGuess(null);
            }}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab === 'all' ? '🌐 All' : tab === 'favorites' ? '⭐ Favorites' : tab}
          </button>
        ))}
      </div>

      {/* Main control toggle: Fact Reader vs Quiz Mode */}
      <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1">
        <button
          onClick={() => { setQuizMode(false); setQuizAnswered(false); }}
          className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
            !quizMode ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          📖 Fact Browser
        </button>
        <button
          onClick={() => { setQuizMode(true); setQuizAnswered(false); }}
          className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
            quizMode ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          🎮 True or False Quiz
        </button>
      </div>

      {/* Fact/Quiz Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm min-h-[220px] flex flex-col justify-between">
        <div className="absolute top-0 right-0 h-32 w-32 bg-gradient-to-br from-indigo-500/15 to-purple-500/10 rounded-full blur-2xl pointer-events-none" />

        {filteredFacts.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <p className="text-sm font-semibold">No favorites saved yet.</p>
            <p className="text-xs">Click the heart icon on any fact to save it here!</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={animationKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="flex-grow flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    {currentFact?.category} Fact
                  </span>
                  <div className="flex items-center gap-2">
                    {quizMode && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                        <Award className="h-3 w-3" /> Score: {score}
                      </span>
                    )}
                    <button
                      onClick={() => currentFact && toggleFavorite(currentFact.id)}
                      className={`p-1 rounded-full border transition-all ${
                        currentFact && favorites.includes(currentFact.id)
                          ? 'border-red-200 bg-red-50 text-red-500'
                          : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-red-500'
                      }`}
                      title="Save to favorites"
                      aria-label="Save to favorites"
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-base sm:text-lg font-bold text-slate-800 leading-relaxed">
                  &ldquo;{currentFact?.text}&rdquo;
                </p>

                {quizMode && !quizAnswered && (
                  <div className="mt-5 flex gap-3">
                    <button
                      onClick={() => handleQuizGuess(true)}
                      className="flex-1 py-2 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 shadow-sm transition-all"
                    >
                      ✓ True
                    </button>
                    <button
                      onClick={() => handleQuizGuess(false)}
                      className="flex-1 py-2 rounded-xl bg-rose-600 text-white font-bold text-sm hover:bg-rose-700 shadow-sm transition-all"
                    >
                      ✗ False
                    </button>
                  </div>
                )}

                {quizMode && quizAnswered && currentFact && (
                  <div className={`mt-5 rounded-xl border p-4 text-xs ${
                    userGuess === currentFact.isTrue
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-rose-200 bg-rose-50 text-rose-800'
                  }`}>
                    <p className="font-bold text-sm mb-1">
                      {userGuess === currentFact.isTrue ? '🎉 Correct!' : '😢 Incorrect!'}
                    </p>
                    <p className="mb-2">The statement is <strong>{currentFact.isTrue ? 'TRUE' : 'FALSE'}</strong>.</p>
                    <p className="italic text-slate-600">{currentFact.explanation}</p>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4 flex justify-between items-center">
                <button
                  onClick={handleShare}
                  className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{shareCopied ? 'Link Copied!' : 'Share'}</span>
                </button>

                <button
                  onClick={handleNext}
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-all flex items-center gap-1"
                >
                  <span>Next Fact</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <Info className="h-4 w-4 text-indigo-500" />
          <span>Curiosity and Calculations Hub</span>
        </h4>
        <p className="text-xs text-slate-600 leading-relaxed">
          The Random Curiosity Generator acts as a cross-linking hub for our tools catalog. 
          Use this hub daily to discover new tools, understand interesting numbers, and model your own custom scenarios!
        </p>
      </div>
    </div>
  );
}
