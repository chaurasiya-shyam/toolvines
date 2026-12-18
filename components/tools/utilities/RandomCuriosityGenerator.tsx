'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Calendar, Shuffle, ArrowRight, Info, Heart, Share2, Award, ExternalLink, RotateCcw } from 'lucide-react';
import { trackCalculate, trackToolView } from '@/lib/analytics';

interface Fact {
  id: number;
  text: string;
  category: 'Science' | 'Tech' | 'Finance' | 'Space' | 'History' | 'Health';
  isTrue: boolean;
  explanation: string;
  toolHref?: string;
  toolLabel?: string;
}

const CURIOSITIES: Fact[] = [
  // Finance (4)
  {
    id: 1,
    text: "Compound interest has an accelerating growth curve: at 10% annually, your money doubles roughly every 7.2 years (the Rule of 72).",
    category: 'Finance',
    isTrue: true,
    explanation: 'Dividing 72 by the annual return percentage approximates doubling time.',
    toolHref: '/tools/compound-interest-calculator',
    toolLabel: 'Try Compound Interest Calculator',
  },
  {
    id: 2,
    text: "Investing 10,000 monthly for 30 years at a 12% annual return yields over 3.5 crore (total contribution 36 lakh).",
    category: 'Finance',
    isTrue: true,
    explanation: 'Consistent long-horizon SIP compounding turns linear contributions into exponential wealth.',
    toolHref: '/tools/sip-calculator',
    toolLabel: 'Try SIP Calculator',
  },
  {
    id: 3,
    text: "An APR and an APY of 12% produce the exact same balance after one year of monthly compounding.",
    category: 'Finance',
    isTrue: false,
    explanation: 'APR ignores intra-year compounding; 12% nominal APR compounded monthly equals 12.68% effective APY.',
    toolHref: '/tools/emi-calculator',
    toolLabel: 'Open Loan EMI Calculator',
  },
  {
    id: 4,
    text: "Paying just one extra mortgage installment each year can shave years off a 20-year home loan.",
    category: 'Finance',
    isTrue: true,
    explanation: 'Extra principal payments directly reduce future interest accrual on every remaining installment.',
    toolHref: '/tools/mortgage-calculator',
    toolLabel: 'Try Mortgage Calculator',
  },
  // Space (4)
  {
    id: 5,
    text: "Light from the Sun takes approximately 8 hours to reach Earth.",
    category: 'Space',
    isTrue: false,
    explanation: 'Sunlight crosses 1 AU (~149.6 million km) in roughly 8 minutes and 20 seconds (about 499 seconds).',
    toolHref: '/categories/space-astronomy-tools',
    toolLabel: 'Explore Space Calculators',
  },
  {
    id: 6,
    text: "A sidereal day on Venus (243 Earth days) is longer than a Venusian year (225 Earth days).",
    category: 'Space',
    isTrue: true,
    explanation: 'Venus rotates backward very slowly on its axis relative to its orbital period around the Sun.',
    toolHref: '/tools/solar-system-explorer',
    toolLabel: 'Open Solar System Explorer',
  },
  {
    id: 7,
    text: "Neutron stars can pack the mass of the Sun into a sphere only ~20 km across.",
    category: 'Space',
    isTrue: true,
    explanation: 'A single teaspoon of neutron star matter would weigh hundreds of millions of tons on Earth.',
    toolHref: '/tools/what-if-gravity-doubled',
    toolLabel: 'Simulate Gravity',
  },
  {
    id: 8,
    text: "Sound waves can travel smoothly through the vacuum of interstellar space.",
    category: 'Space',
    isTrue: false,
    explanation: 'Mechanical sound needs a medium (gas, liquid, or solid) to propagate; near-vacuum space carries electromagnetic waves, not audible sound.',
    toolHref: '/tools/speed-converter',
    toolLabel: 'Open Speed Converter',
  },
  // Tech (4)
  {
    id: 9,
    text: "1 Kibibyte (KiB) equals 1,024 bytes, whereas 1 Kilobyte (KB) in SI decimal storage equals 1,000 bytes.",
    category: 'Tech',
    isTrue: true,
    explanation: 'IEC standardized KiB/MiB/GiB for powers of 1024 to distinguish OS binary memory from drive manufacturer decimal gigabytes.',
    toolHref: '/tools/data-storage-converter',
    toolLabel: 'Try Data Storage Converter',
  },
  {
    id: 10,
    text: "The first computer bug was a physical moth found in a relay of Harvard's Mark II computer in 1947.",
    category: 'Tech',
    isTrue: true,
    explanation: "Grace Hopper's engineering team taped the moth into their logbook labeled 'First actual case of bug being found'.",
    toolHref: '/tools/regex-tester',
    toolLabel: 'Try Regex Tester',
  },
  {
    id: 11,
    text: "Standard 32-bit signed Unix timestamps will wrap back to 1901 in January 2038.",
    category: 'Tech',
    isTrue: true,
    explanation: 'At 03:14:07 UTC on 19 January 2038, 2^31 - 1 seconds since 1970 overflows 32-bit signed integers.',
    toolHref: '/tools/unix-timestamp-converter',
    toolLabel: 'Open Unix Timestamp Converter',
  },
  {
    id: 12,
    text: "Base64 encoding encrypts your text so nobody can decode it without a secret key.",
    category: 'Tech',
    isTrue: false,
    explanation: 'Base64 is a reversible text encoding scheme, not encryption — anyone can decode it without a key.',
    toolHref: '/tools/aes-encryption-decryption',
    toolLabel: 'Try Real AES Encryption',
  },
  // Science (4)
  {
    id: 13,
    text: "Liquid water reaches its maximum density at ~4 °C and expands upon freezing, causing ice to float.",
    category: 'Science',
    isTrue: true,
    explanation: 'Hydrogen bonds form an open crystalline lattice in solid ice, lowering its density below liquid water.',
    toolHref: '/tools/temperature-converter',
    toolLabel: 'Try Temperature Converter',
  },
  {
    id: 14,
    text: "Sound travels faster in open air than underwater in the ocean.",
    category: 'Science',
    isTrue: false,
    explanation: 'Sound travels around 1,480 m/s in seawater — roughly 4.3 times faster than the ~343 m/s speed in air.',
    toolHref: '/tools/frequency-converter',
    toolLabel: 'Try Frequency Converter',
  },
  {
    id: 15,
    text: "At -40°, the Celsius and Fahrenheit temperature scales read the exact same number.",
    category: 'Science',
    isTrue: true,
    explanation: 'Solving C = (F - 32) * 5/9 for C = F gives -40 °C = -40 °F.',
    toolHref: '/tools/temperature-converter',
    toolLabel: 'Verify -40° in Temperature Converter',
  },
  {
    id: 16,
    text: "A single bar (100 kPa) is almost equal to Earth's standard sea-level atmospheric pressure (101.325 kPa).",
    category: 'Science',
    isTrue: true,
    explanation: '1 atm equals 1.01325 bar or 14.696 psi.',
    toolHref: '/tools/pressure-converter',
    toolLabel: 'Try Pressure Converter',
  },
  // History (4)
  {
    id: 17,
    text: "Cleopatra lived closer in time to the 1969 Apollo 11 Moon landing than to the building of the Great Pyramid of Giza.",
    category: 'History',
    isTrue: true,
    explanation: 'Giza (~2560 BCE) predated Cleopatra (~30 BCE) by ~2,530 years, whereas 1969 CE was ~1,999 years after.',
    toolHref: '/tools/time-duration-calculator',
    toolLabel: 'Calculate Historic Spans',
  },
  {
    id: 18,
    text: "Oxford University began teaching centuries before the Aztec Empire founded Tenochtitlan.",
    category: 'History',
    isTrue: true,
    explanation: 'Teaching existed at Oxford by 1096 CE, while Tenochtitlan was founded around 1325 CE.',
    toolHref: '/tools/leap-year-checker',
    toolLabel: 'Check Historical Leap Years',
  },
  {
    id: 19,
    text: "The Gregorian calendar adds a leap day every single year divisible by 4, including years 1900 and 2100.",
    category: 'History',
    isTrue: false,
    explanation: 'Century years divisible by 100 are skipped unless also divisible by 400 — 1900 and 2100 are NOT leap years.',
    toolHref: '/tools/leap-year-checker',
    toolLabel: 'Test 1900 & 2000 in Leap Year Checker',
  },
  {
    id: 20,
    text: "The Islamic Hijri lunar year is about 11 days shorter than the Gregorian solar year.",
    category: 'History',
    isTrue: true,
    explanation: '12 lunar months total ~354.37 days, shifting Islamic months smoothly across seasons every ~33 years.',
    toolHref: '/tools/hijri-gregorian-converter',
    toolLabel: 'Convert Hijri & Gregorian Dates',
  },
  // Health (4)
  {
    id: 21,
    text: "Natural honey's low moisture and acidic pH let sealed jars remain edible for thousands of years.",
    category: 'Health',
    isTrue: true,
    explanation: 'Its low water activity and hydrogen peroxide activity inhibit bacterial spoilage almost indefinitely.',
    toolHref: '/tools/calorie-calculator',
    toolLabel: 'Check Daily Nutrition Needs',
  },
  {
    id: 22,
    text: "Adults lose more than half their body heat strictly through the top of their head.",
    category: 'Health',
    isTrue: false,
    explanation: 'Heat loss scales roughly with exposed surface area (~7-10% for the head when otherwise unclothed, not 50%+).',
    toolHref: '/tools/bmi-calculator',
    toolLabel: 'Check Health Metrics',
  },
  {
    id: 23,
    text: "Traveling east across time zones usually causes harder jet lag adjustment than traveling west by the same hours.",
    category: 'Health',
    isTrue: true,
    explanation: 'Human circadian clocks naturally run slightly longer than 24 hours, making phase delays (westbound) easier than advances.',
    toolHref: '/tools/flight-jetlag-optimizer',
    toolLabel: 'Plan Flight Recovery',
  },
  {
    id: 24,
    text: "Resting skeletal muscle burns roughly the same calories per kilogram as intense endurance exercise.",
    category: 'Health',
    isTrue: false,
    explanation: 'Resting muscle burns ~13 kcal/kg/day while intense movement raises total daily expenditure dramatically.',
    toolHref: '/tools/bmr-calculator',
    toolLabel: 'Calculate BMR & Daily Burn',
  },
];

const LS_FAV_KEY = 'tv_curiosity_favorites';

function getDailyFactSeed(): number {
  const now = new Date();
  const key = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  return key % CURIOSITIES.length;
}

export default function RandomCuriosityGenerator() {
  const dailyIndex = useMemo(() => getDailyFactSeed(), []);
  const [activeTab, setActiveTab] = useState<'all' | 'Science' | 'Tech' | 'Finance' | 'Space' | 'History' | 'Health' | 'favorites'>('all');
  const [curiosityIndex, setCuriosityIndex] = useState(() => dailyIndex);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [shareCopied, setShareCopied] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);

  // Quiz state
  const [quizMode, setQuizMode] = useState(false);
  const [quizAnswered, setQuizAnswered] = useState(false);
  const [userGuess, setUserGuess] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(LS_FAV_KEY);
        if (saved) {
          setFavorites(JSON.parse(saved));
        }
        trackToolView('random-curiosity-generator', 'Random Curiosity Generator');
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const toggleFavorite = (id: number) => {
    const next = favorites.includes(id)
      ? favorites.filter((f) => f !== id)
      : [...favorites, id];
    setFavorites(next);
    try {
      localStorage.setItem(LS_FAV_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const filteredFacts = useMemo(() => {
    if (activeTab === 'all') return CURIOSITIES;
    if (activeTab === 'favorites') {
      return CURIOSITIES.filter((c) => favorites.includes(c.id));
    }
    return CURIOSITIES.filter((c) => c.category === activeTab);
  }, [activeTab, favorites]);

  const currentPos = filteredFacts.length > 0 ? curiosityIndex % filteredFacts.length : 0;
  const currentFact = filteredFacts.length > 0 ? filteredFacts[currentPos] : null;
  const isFactOfTheDay = activeTab === 'all' && currentFact?.id === CURIOSITIES[dailyIndex]?.id;

  const handleNext = () => {
    setCuriosityIndex((prev) => prev + 1);
    setAnimationKey((prev) => prev + 1);
    setQuizAnswered(false);
    setUserGuess(null);
  };

  const handleShuffle = () => {
    if (filteredFacts.length <= 1) return;
    let nextIdx = Math.floor(Math.random() * filteredFacts.length);
    if (nextIdx === currentPos) {
      nextIdx = (currentPos + 1) % filteredFacts.length;
    }
    setCuriosityIndex(nextIdx);
    setAnimationKey((prev) => prev + 1);
    setQuizAnswered(false);
    setUserGuess(null);
  };

  const handleQuizGuess = (guess: boolean) => {
    if (quizAnswered || !currentFact) return;
    setUserGuess(guess);
    setQuizAnswered(true);
    setAnsweredCount((c) => c + 1);
    const isCorrect = currentFact.isTrue === guess;
    if (isCorrect) setScore((s) => s + 1);
    trackCalculate('random-curiosity-generator', {
      mode: 'quiz',
      fact_id: currentFact.id,
      correct: isCorrect,
    });
  };

  const handleShare = () => {
    if (!currentFact) return;
    const shareText = `"${currentFact.text}" — Explore more on ToolVines!`;
    navigator.clipboard.writeText(shareText).then(() => {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex overflow-x-auto gap-1.5 p-1 bg-slate-100 rounded-xl select-none">
        {(['all', 'Science', 'Tech', 'Finance', 'Space', 'History', 'Health', 'favorites'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setActiveTab(tab);
              setCuriosityIndex(tab === 'all' ? dailyIndex : 0);
              setQuizAnswered(false);
              setUserGuess(null);
            }}
            className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === tab ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab === 'all' ? 'All' : tab === 'favorites' ? `Favorites (${favorites.length})` : tab}
          </button>
        ))}
      </div>

      <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1">
        <button
          type="button"
          onClick={() => {
            setQuizMode(false);
            setQuizAnswered(false);
          }}
          className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            !quizMode ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Discovery Deck ({filteredFacts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setQuizMode(true);
            setQuizAnswered(false);
            setUserGuess(null);
          }}
          className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            quizMode ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>Myth vs. Fact Quiz</span>
        </button>
      </div>

      <div className="relative rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm overflow-hidden min-h-[300px] flex flex-col justify-between">
        {filteredFacts.length === 0 ? (
          <div className="text-center py-12 space-y-2 text-slate-400">
            <Heart className="h-10 w-10 mx-auto text-slate-200" />
            <p className="text-sm font-semibold">No favorites saved yet!</p>
            <p className="text-xs">Tap the heart icon on any card to save it here.</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${animationKey}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="flex-grow flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-full px-2.5 py-0.5 uppercase tracking-widest">
                      {currentFact?.category} · {currentPos + 1}/{filteredFacts.length}
                    </span>
                    {isFactOfTheDay && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                        <Calendar className="h-3 w-3" /> Today&apos;s Pick
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {quizMode && (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                          <Award className="h-3 w-3" /> {score}/{answeredCount}
                        </span>
                        {answeredCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setScore(0);
                              setAnsweredCount(0);
                              setQuizAnswered(false);
                              setUserGuess(null);
                            }}
                            aria-label="Reset quiz score"
                            className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => currentFact && toggleFavorite(currentFact.id)}
                      className={`p-1.5 rounded-full border transition-all cursor-pointer ${
                        currentFact && favorites.includes(currentFact.id)
                          ? 'border-red-200 bg-red-50 text-red-500'
                          : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-red-500'
                      }`}
                      title="Save to favorites"
                      aria-label="Save to favorites"
                      aria-pressed={Boolean(currentFact && favorites.includes(currentFact.id))}
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-base sm:text-lg font-bold text-slate-800 leading-relaxed">
                  &ldquo;{currentFact?.text}&rdquo;
                </p>

                {!quizMode && currentFact?.explanation && (
                  <p className="mt-3 text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-3">
                    {currentFact.explanation}
                  </p>
                )}

                {currentFact?.toolHref && (
                  <div className="mt-3">
                    <Link
                      href={currentFact.toolHref}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                    >
                      <span>{currentFact.toolLabel || 'Open Related Tool'}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}

                {quizMode && !quizAnswered && (
                  <div className="mt-5 flex gap-3">
                    <button
                      type="button"
                      onClick={() => handleQuizGuess(true)}
                      aria-pressed={userGuess === true}
                      className="flex-1 py-2 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 shadow-sm transition-all cursor-pointer"
                    >
                      True
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuizGuess(false)}
                      aria-pressed={userGuess === false}
                      className="flex-1 py-2 rounded-xl bg-rose-600 text-white font-bold text-sm hover:bg-rose-700 shadow-sm transition-all cursor-pointer"
                    >
                      False (Myth)
                    </button>
                  </div>
                )}

                {quizMode && quizAnswered && currentFact && (
                  <div
                    className={`mt-5 rounded-xl border p-4 text-xs ${
                      userGuess === currentFact.isTrue
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-800'
                    }`}
                  >
                    <p className="font-bold text-sm mb-1">
                      {userGuess === currentFact.isTrue ? 'Correct!' : 'Incorrect!'}
                    </p>
                    <p className="mb-1">
                      The statement is <strong>{currentFact.isTrue ? 'TRUE' : 'FALSE'}</strong>.
                    </p>
                    <p className="text-slate-600">{currentFact.explanation}</p>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4 flex flex-wrap justify-between items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{shareCopied ? 'Fact Copied!' : 'Copy Fact'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShuffle}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Shuffle className="h-3.5 w-3.5" /> Random
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next Fact</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
          <Info className="h-4 w-4 text-indigo-500" />
          <span>Interactive Knowledge &amp; Tool Hub</span>
        </h4>
        <p className="text-xs text-slate-600 leading-relaxed">
          24 verified facts and common myths across Science, Tech, Finance, Space, History, and Health — each paired with a live ToolVines calculator so you can test the math yourself.
        </p>
      </div>
    </div>
  );
}
