'use client';

import { useMemo, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { LocalDateInput } from '@/components/tools/shared/LocalDateInput';
import { Calendar, Clock, Heart, Moon, Sparkles, Award, Hourglass, CalendarDays, Flame, Activity, ChevronDown } from 'lucide-react';

interface ZodiacInfo {
  name: string;
  emoji: string;
  element: string;
  traits: string;
}

function getZodiac(month: number, day: number): ZodiacInfo {
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19))
    return { name: 'Aries', emoji: '♈', element: 'Fire', traits: 'Courageous, determined, confident, enthusiastic, optimistic, honest, passionate.' };
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20))
    return { name: 'Taurus', emoji: '♉', element: 'Earth', traits: 'Reliable, patient, practical, devoted, responsible, stable.' };
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20))
    return { name: 'Gemini', emoji: '♊', element: 'Air', traits: 'Gentle, affectionate, curious, adaptable, ability to learn quickly and exchange ideas.' };
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22))
    return { name: 'Cancer', emoji: '♋', element: 'Water', traits: 'Tenacious, highly imaginative, loyal, sympathetic, persuasive.' };
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22))
    return { name: 'Leo', emoji: '♌', element: 'Fire', traits: 'Creative, passionate, generous, warm-hearted, cheerful, humorous.' };
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22))
    return { name: 'Virgo', emoji: '♍', element: 'Earth', traits: 'Loyal, analytical, kind, hardworking, practical.' };
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22))
    return { name: 'Libra', emoji: '♎', element: 'Air', traits: 'Cooperative, diplomatic, gracious, fair-minded, social.' };
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21))
    return { name: 'Scorpio', emoji: '♏', element: 'Water', traits: 'Resourceful, brave, passionate, stubborn, a true friend.' };
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21))
    return { name: 'Sagittarius', emoji: '♐', element: 'Fire', traits: 'Generous, idealistic, great sense of humor.' };
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19))
    return { name: 'Capricorn', emoji: '♑', element: 'Earth', traits: 'Responsible, disciplined, self-control, good managers.' };
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18))
    return { name: 'Aquarius', emoji: '♒', element: 'Air', traits: 'Progressive, original, independent, humanitarian.' };
  return { name: 'Pisces', emoji: '♓', element: 'Water', traits: 'Compassionate, artistic, intuitive, gentle, wise, musical.' };
}

interface ChineseZodiacInfo {
  name: string;
  emoji: string;
  traits: string;
}

function getChineseZodiac(year: number): ChineseZodiacInfo {
  const animals = [
    { name: 'Rat', emoji: '🐀', traits: 'Quick-witted, resourceful, versatile, kind.' },
    { name: 'Ox', emoji: '🐂', traits: 'Diligent, dependable, strong, determined.' },
    { name: 'Tiger', emoji: '🐅', traits: 'Brave, confident, competitive, unpredictable.' },
    { name: 'Rabbit', emoji: '🐇', traits: 'Quiet, elegant, kind, responsible.' },
    { name: 'Dragon', emoji: '🐉', traits: 'Confident, intelligent, enthusiastic.' },
    { name: 'Snake', emoji: '🐍', traits: 'Enigmatic, intelligent, wise.' },
    { name: 'Horse', emoji: '🐎', traits: 'Animated, active, energetic.' },
    { name: 'Goat', emoji: '🐐', traits: 'Gentle, shy, stable, sympathetic.' },
    { name: 'Monkey', emoji: '🐒', traits: 'Sharp, smart, curious.' },
    { name: 'Rooster', emoji: '🐓', traits: 'Observant, hardworking, courageous.' },
    { name: 'Dog', emoji: '🐕', traits: 'Lovely, honest, prudent.' },
    { name: 'Pig', emoji: '🐖', traits: 'Compassionate, generous, diligent.' },
  ];
  return animals[(year - 4) % 12];
}

interface BirthstoneFlowerInfo {
  stone: string;
  flower: string;
}

function getBirthstoneAndFlower(month: number): BirthstoneFlowerInfo {
  const data: Record<number, BirthstoneFlowerInfo> = {
    1: { stone: 'Garnet', flower: 'Carnation' },
    2: { stone: 'Amethyst', flower: 'Violet' },
    3: { stone: 'Aquamarine', flower: 'Daffodil' },
    4: { stone: 'Diamond', flower: 'Daisy' },
    5: { stone: 'Emerald', flower: 'Lily of the Valley' },
    6: { stone: 'Pearl', flower: 'Rose' },
    7: { stone: 'Ruby', flower: 'Larkspur' },
    8: { stone: 'Peridot', flower: 'Gladiolus' },
    9: { stone: 'Sapphire', flower: 'Aster' },
    10: { stone: 'Opal', flower: 'Marigold' },
    11: { stone: 'Topaz', flower: 'Chrysanthemum' },
    12: { stone: 'Turquoise', flower: 'Narcissus' },
  };
  return data[month] || { stone: 'Unknown', flower: 'Unknown' };
}

const WEEKDAY_RHYMES: Record<string, string> = {
  'Monday': 'Fair of face — full of charm and natural beauty.',
  'Tuesday': 'Full of grace — elegant, polite, and well-mannered.',
  'Wednesday': 'Loving and giving — compassionate and generous.',
  'Thursday': 'Has far to go — ambitious, adventurous, and traveling.',
  'Friday': 'Loving and giving — affectionate, artistic, and social.',
  'Saturday': 'Works hard for a living — dedicated, reliable, and persistent.',
  'Sunday': 'Blithe and bonny, good and gay — happy, bright, and cheerful.'
};

import type { ToolRendererProps } from '@/components/tools/registry-types';

const AVG_LIFE_EXPECTANCY_YEARS = 73; // Global average per WHO

export default function AgeCalculator({ tool }: ToolRendererProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const todayStr = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const [dob, setDob] = useState(() => searchParams.get('dob') || '');
  const [dobError, setDobError] = useState('');
  const [birthTime, setBirthTime] = useState(() => searchParams.get('t') || '00:00');
  const [targetDate, setTargetDate] = useState(() => {
    const fromUrl = searchParams.get('on');
    if (fromUrl) return fromUrl;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [targetDateError, setTargetDateError] = useState('');
  const [expandedSections, setExpandedSections] = useState({
    countdown: true,
    breakdown: true,
    cosmic: false,
    astrology: false,
    upcoming: false,
  });

  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  // Sync a ticking clock if the target calculation date is today
  const isTargetToday = useMemo(() => {
    if (!targetDate) return false;
    return targetDate === todayStr;
  }, [targetDate, todayStr]);

  useEffect(() => {
    if (!isTargetToday) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCurrentTime(null);
      return;
    }
    
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentTime(new Date());

    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [isTargetToday]);

  // Sync URL params when inputs change (debounced)
  useEffect(() => {
    if (!dob) return;
    const params = new URLSearchParams();
    params.set('dob', dob);
    if (birthTime && birthTime !== '00:00') params.set('t', birthTime);
    if (targetDate && targetDate !== todayStr) params.set('on', targetDate);
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    router.replace(newUrl, { scroll: false });
  }, [dob, birthTime, targetDate]);

  const dobDate = useMemo(() => {
    if (!dob) return null;
    const [y, m, d] = dob.split('-').map(Number);
    const [h, min] = birthTime.split(':').map(Number);
    return new Date(y, m - 1, d, h || 0, min || 0, 0, 0);
  }, [dob, birthTime]);

  const targetDateObj = useMemo(() => {
    if (!targetDate) return null;
    if (isTargetToday && currentTime) {
      return currentTime;
    }
    const [y, m, d] = targetDate.split('-').map(Number);
    return new Date(y, m - 1, d, 23, 59, 59, 999);
  }, [targetDate, isTargetToday, currentTime]);

  const error = useMemo(() => {
    if (dobError) return dobError;
    if (targetDateError) return targetDateError;
    if (!dobDate || !targetDateObj) return '';
    if (dobDate > targetDateObj) {
      return 'Invalid date order: The calculation date is set before the date of birth. Please choose a calculation date that is equal to or after the date of birth.';
    }
    return '';
  }, [dobError, targetDateError, dobDate, targetDateObj]);

  const stats = useMemo(() => {
    if (!dobDate || !targetDateObj || dobDate > targetDateObj) {
      return null;
    }

    const start = new Date(dobDate);
    const end = new Date(targetDateObj);

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();
    let hours = end.getHours() - start.getHours();
    let minutes = end.getMinutes() - start.getMinutes();
    let seconds = end.getSeconds() - start.getSeconds();

    if (seconds < 0) {
      minutes -= 1;
      seconds += 60;
    }
    if (minutes < 0) {
      hours -= 1;
      minutes += 60;
    }
    if (hours < 0) {
      days -= 1;
      hours += 24;
    }
    if (days < 0) {
      months -= 1;
      const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const diffMs = end.getTime() - start.getTime();
    const totalSeconds = Math.floor(diffMs / 1000);
    const totalMinutes = Math.floor(totalSeconds / 60);
    const totalHours = Math.floor(totalMinutes / 60);
    const totalDays = Math.floor(totalHours / 24);
    const totalWeeks = Math.floor(totalDays / 7);
    const remainingDays = totalDays % 7;
    const totalMonths = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());

    // Next birthday countdown
    const currentYear = end.getFullYear();
    let nextBday = new Date(currentYear, start.getMonth(), start.getDate(), start.getHours(), start.getMinutes(), start.getSeconds());
    if (nextBday < end) {
      nextBday.setFullYear(currentYear + 1);
    }

    const isBirthdayToday = start.getMonth() === end.getMonth() && start.getDate() === end.getDate();

    const diffToBdayMs = nextBday.getTime() - end.getTime();
    const bdayTotalSecs = Math.max(0, Math.floor(diffToBdayMs / 1000));
    const bdayDays = Math.floor(bdayTotalSecs / (24 * 3600));
    const bdayHours = Math.floor((bdayTotalSecs % (24 * 3600)) / 3600);
    const bdayMins = Math.floor((bdayTotalSecs % 3600) / 60);
    const bdaySecs = bdayTotalSecs % 60;

    // Percentage of current birthday year elapsed
    const prevBday = new Date(nextBday);
    prevBday.setFullYear(nextBday.getFullYear() - 1);
    const totalYearMs = nextBday.getTime() - prevBday.getTime();
    const elapsedMs = end.getTime() - prevBday.getTime();
    const yearProgress = Math.max(0, Math.min(100, (elapsedMs / totalYearMs) * 100));

    // Astrology profiles
    const birthMonthIndex = start.getMonth() + 1;
    const birthDayIndex = start.getDate();
    const zodiac = getZodiac(birthMonthIndex, birthDayIndex);
    const chineseZodiac = getChineseZodiac(start.getFullYear());
    const birthstoneFlower = getBirthstoneAndFlower(birthMonthIndex);

    // Weekday details
    const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const weekdayBorn = weekdayNames[start.getDay()];
    const weekdayRhyme = WEEKDAY_RHYMES[weekdayBorn] || '';

    // Next birthday details
    const nextBdayWeekday = weekdayNames[nextBday.getDay()];

    // Milestone stats
    const heartbeats = totalDays * 115200; // 80 bpm average
    const breaths = totalDays * 23040; // 16 breaths/min average
    const sleepYears = (totalDays * 8) / 24 / 365.25; // 8 hours per day
    const meals = totalDays * 3;
    const lunarOrbits = totalDays / 27.32;

    return {
      years,
      months,
      days,
      hours,
      minutes,
      seconds,
      totalMonths,
      totalWeeks,
      remainingDays,
      totalDays,
      totalHours,
      totalMinutes,
      totalSeconds,
      nextBday,
      nextBdayWeekday,
      isBirthdayToday,
      yearProgress,
      zodiac,
      chineseZodiac,
      birthstoneFlower,
      weekdayBorn,
      weekdayRhyme,
      countdown: {
        days: bdayDays,
        hours: bdayHours,
        minutes: bdayMins,
        seconds: bdaySecs
      },
      milestones: {
        heartbeats,
        breaths,
        sleepYears,
        meals,
        lunarOrbits
      }
    };
  }, [dobDate, targetDateObj]);

  const upcomingBirthdays = useMemo(() => {
    if (!dobDate || !targetDateObj) return [];
    const birthdays = [];
    const currentYear = targetDateObj.getFullYear();
    const dobMonth = dobDate.getMonth();
    const dobDay = dobDate.getDate();

    let startYear = currentYear;
    const bdayThisYear = new Date(currentYear, dobMonth, dobDay);
    if (bdayThisYear < targetDateObj) {
      startYear = currentYear + 1;
    }

    const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    for (let i = 0; i < 10; i++) {
      const year = startYear + i;
      const bdayDate = new Date(year, dobMonth, dobDay);
      const ageAtBday = year - dobDate.getFullYear();
      birthdays.push({
        year,
        dateStr: bdayDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }),
        weekday: weekdayNames[bdayDate.getDay()],
        age: ageAtBday,
        daysUntil: Math.ceil((bdayDate.getTime() - targetDateObj.getTime()) / (1000 * 3600 * 24))
      });
    }
    return birthdays;
  }, [dobDate, targetDateObj]);

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
      {/* Controls Card */}
      <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2 dark:text-slate-100">
          <Calendar className="h-5 w-5 text-indigo-650 dark:text-indigo-400" />
          Birth details
        </h2>
        
        <div className="space-y-4">
          <LocalDateInput
            value={dob}
            onChange={setDob}
            label="Date of Birth"
            id="dob"
            max={todayStr}
            onError={setDobError}
          />

          <div>
            <label htmlFor="birth-time" className="tv-label text-slate-700 font-medium dark:text-slate-300">Birth Time (Optional)</label>
            <input
              type="time"
              id="birth-time"
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="tv-input mt-1.5 focus:border-indigo-500"
            />
          </div>

          <div>
            <LocalDateInput
              value={targetDate}
              onChange={setTargetDate}
              label="Calculate Age on Date"
              id="target-date"
              onError={setTargetDateError}
            />
            {isTargetToday && (
              <span className="mt-1 flex items-center gap-1.5 text-xs text-emerald-600 font-medium dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live clock tracking active
              </span>
            )}
          </div>
        </div>

        {error && (
          <div className="mt-4">
            <StatusBadge type="error">{error}</StatusBadge>
          </div>
        )}

        <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-xs text-slate-500 leading-relaxed space-y-2 dark:bg-slate-950/40 dark:border-slate-800 dark:text-slate-400">
          <p><strong>Did you know?</strong> Dates are processed in your local timezone to avoid the common timezone shifting errors seen on standard web calculators.</p>
          <p>Change the <strong>Calculate Age on Date</strong> field to verify your age at graduation, retirement, or any other past/future lifecycle event.</p>
        </div>
      </div>

      {/* Results / Dashboard Grid */}
      <div className="space-y-6">
        {!stats ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 border-dashed bg-slate-50/50 p-12 text-center h-[420px] dark:border-slate-800 dark:bg-slate-950/40">
            {error ? (
              <>
                <div className="h-16 w-16 rounded-full bg-red-50 flex items-center justify-center text-3xl mb-4 shadow-xs text-red-655 dark:bg-red-950/40">
                  ⚠️
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 dark:text-slate-100">Please check the date</h3>
                <p className="max-w-md text-sm leading-relaxed text-red-600 font-semibold dark:text-red-400">
                  {error}
                </p>
              </>
            ) : (
              <>
                <div className="h-16 w-16 rounded-full bg-indigo-50 flex items-center justify-center text-3xl mb-4 shadow-xs text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
                  🎂
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 dark:text-slate-100">Your age will show here</h3>
                <p className="max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  Enter your date of birth to see your exact age and next birthday.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            {/* Birthday Mode Overlay */}
            {stats.isBirthdayToday && (
              <div className="rounded-2xl border border-pink-200 bg-linear-to-r from-pink-50 via-indigo-50 to-indigo-50 p-5 shadow-xs relative overflow-hidden animate-fade-in dark:border-pink-900 dark:from-pink-950/40 dark:via-indigo-950/40 dark:to-indigo-950/40">
                <div className="absolute right-0 top-0 translate-x-3 -translate-y-3 opacity-20 text-7xl select-none">
                  🎉
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-2xl">🥳</div>
                  <div>
                    <h3 className="text-base font-bold text-pink-700 dark:text-pink-300">Happy Birthday!</h3>
                    <p className="text-xs text-purple-750 font-medium dark:text-purple-300">
                      Wishing you a fantastic day! You are officially completing your {stats.years}th year and starting year {stats.years + 1}!
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 1: Exact Age Profile (Always Visible) */}
            <div className="rounded-2xl border border-indigo-100 bg-linear-to-br from-indigo-50 via-white to-cyan-50 p-6 shadow-sm animate-fade-in dark:border-indigo-900 dark:from-indigo-950/40 dark:via-slate-900 dark:to-cyan-950/40">
              <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full uppercase tracking-wider dark:text-indigo-300 dark:bg-indigo-950/40">
                Your exact age
              </span>
              
              <div className="mt-5 grid grid-cols-3 gap-4 text-center">
                <div className="rounded-xl bg-white/70 backdrop-blur-xs p-4 border border-slate-100 shadow-xs dark:bg-slate-900 dark:border-slate-800">
                  <div className="text-3xl sm:text-4xl font-semibold text-indigo-700 tracking-tight leading-none dark:text-indigo-300">
                    {stats.years}
                  </div>
                  <div className="text-xs font-semibold text-slate-505 mt-2">Years</div>
                </div>
                
                <div className="rounded-xl bg-white/70 backdrop-blur-xs p-4 border border-slate-100 shadow-xs dark:bg-slate-900 dark:border-slate-800">
                  <div className="text-3xl sm:text-4xl font-semibold text-indigo-700 tracking-tight leading-none dark:text-indigo-300">
                    {stats.months}
                  </div>
                  <div className="text-xs font-semibold text-slate-505 mt-2">Months</div>
                </div>
                
                <div className="rounded-xl bg-white/70 backdrop-blur-xs p-4 border border-slate-100 shadow-xs dark:bg-slate-900 dark:border-slate-800">
                  <div className="text-3xl sm:text-4xl font-semibold text-indigo-700 tracking-tight leading-none dark:text-indigo-300">
                    {stats.days}
                  </div>
                  <div className="text-xs font-semibold text-slate-505 mt-2">Days</div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-slate-900 p-3 text-xs font-mono text-cyan-400 font-bold shadow-inner">
                <Clock className="h-4 w-4 text-cyan-400 animate-spin" style={{ animationDuration: '6s' }} />
                <span>
                  {stats.hours.toString().padStart(2, '0')}h : {stats.minutes.toString().padStart(2, '0')}m : {stats.seconds.toString().padStart(2, '0')}s
                </span>
              </div>
              
              <div className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Calculated for <span className="font-semibold text-slate-700 dark:text-slate-300">{targetDateObj?.toLocaleDateString(undefined, { dateStyle: 'long' })}</span>
              </div>

              {/* Life Progress Bar */}
              {(() => {
                const lifePct = Math.min(100, (stats.years / AVG_LIFE_EXPECTANCY_YEARS) * 100);
                const remaining = Math.max(0, AVG_LIFE_EXPECTANCY_YEARS - stats.years);
                const barColor =
                  lifePct < 33 ? 'from-emerald-400 to-teal-500' :
                  lifePct < 66 ? 'from-indigo-400 to-indigo-500' :
                  'from-amber-400 to-orange-500';
                return (
                  <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3 dark:bg-slate-950/40 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-600 flex items-center gap-1.5 dark:text-slate-400">
                        <Hourglass className="h-3.5 w-3.5 text-indigo-500" />
                        Life Progress
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{lifePct.toFixed(1)}% of avg. lifespan lived</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-700`}
                        style={{ width: `${lifePct}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                      <div className="rounded-lg bg-white border border-slate-100 p-2 dark:bg-slate-900 dark:border-slate-800">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{stats.years}</div>
                        <div className="text-slate-500 dark:text-slate-400">Years Lived</div>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-100 p-2 dark:bg-slate-900 dark:border-slate-800">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{remaining}</div>
                        <div className="text-slate-500 dark:text-slate-400">Yrs to avg. {AVG_LIFE_EXPECTANCY_YEARS}</div>
                      </div>
                      <div className="rounded-lg bg-white border border-slate-100 p-2 dark:bg-slate-900 dark:border-slate-800">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{(100 - lifePct).toFixed(1)}%</div>
                        <div className="text-slate-500 dark:text-slate-400">Remaining</div>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400 text-center">Based on global avg. life expectancy of {AVG_LIFE_EXPECTANCY_YEARS} yrs (WHO)</p>
                  </div>
                );
              })()}

              {/* Share URL button */}
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href).catch(() => {});
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition dark:text-indigo-400 dark:hover:text-indigo-300"
                  title="Copy shareable link with your DOB pre-filled"
                >
                  <Activity className="h-3.5 w-3.5" />
                  Copy shareable link
                </button>
              </div>
            </div>

            {/* SECTION 2: Birthday Countdown & Day You Were Born (Collapsible) */}
            <div className="rounded-2xl border border-slate-205 bg-white overflow-hidden shadow-xs dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setExpandedSections(prev => ({ ...prev, countdown: !prev.countdown }))}
                className={`w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-50 font-bold text-slate-800 transition-colors cursor-pointer text-left outline-none dark:bg-slate-950/40 dark:hover:bg-slate-800 dark:text-slate-200 ${
                  expandedSections.countdown ? 'border-b border-slate-205' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-indigo-650 dark:text-indigo-400" />
                  <span className="text-sm font-bold">Birthday Countdown & Birth Profile</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-slate-450 transition-transform duration-250 ${expandedSections.countdown ? 'rotate-180' : ''}`} />
              </button>

              {expandedSections.countdown && (
                <div className="p-5 space-y-6">
                  <div className="grid gap-6 sm:grid-cols-2">
                    {/* Countdown */}
                    <div className="rounded-xl border border-slate-150 p-4 bg-slate-50/30 flex flex-col justify-between dark:bg-slate-950/40 dark:border-slate-800">
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Birthday Countdown</h3>
                          <span className="text-[11px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full dark:bg-indigo-950/40 dark:text-indigo-400">
                            {stats.nextBdayWeekday}
                          </span>
                        </div>
                        
                        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                          <div className="bg-white rounded-lg border border-slate-100 p-2 shadow-2xs dark:bg-slate-900 dark:border-slate-800">
                            <div className="text-lg font-bold text-slate-850 dark:text-slate-200">{stats.countdown.days}</div>
                            <div className="text-[9px] font-semibold text-slate-550 dark:text-slate-400">Days</div>
                          </div>
                          <div className="bg-white rounded-lg border border-slate-100 p-2 shadow-2xs dark:bg-slate-900 dark:border-slate-800">
                            <div className="text-lg font-bold text-slate-850 dark:text-slate-200">{stats.countdown.hours}</div>
                            <div className="text-[9px] font-semibold text-slate-550 dark:text-slate-400">Hrs</div>
                          </div>
                          <div className="bg-white rounded-lg border border-slate-100 p-2 shadow-2xs dark:bg-slate-900 dark:border-slate-800">
                            <div className="text-lg font-bold text-slate-850 dark:text-slate-200">{stats.countdown.minutes}</div>
                            <div className="text-[9px] font-semibold text-slate-550 dark:text-slate-400">Min</div>
                          </div>
                          <div className="bg-white rounded-lg border border-slate-100 p-2 shadow-2xs dark:bg-slate-900 dark:border-slate-800">
                            <div className="text-lg font-bold text-slate-850 dark:text-slate-200">{stats.countdown.seconds}</div>
                            <div className="text-[9px] font-semibold text-slate-550 dark:text-slate-400">Sec</div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 space-y-2">
                        <div className="flex justify-between text-xs font-semibold text-slate-650 dark:text-slate-400">
                          <span>Year progress</span>
                          <span>{stats.yearProgress.toFixed(0)}%</span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden dark:bg-slate-800">
                          <div
                            className="h-full bg-indigo-600 transition-all duration-1000"
                            style={{ width: `${stats.yearProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Day Born profile */}
                    <div className="rounded-xl border border-slate-150 p-4 bg-slate-50/30 flex flex-col justify-between dark:bg-slate-950/40 dark:border-slate-800">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Day You Were Born</h3>
                        <div className="mt-3 flex items-center gap-3">
                          <div className="h-11 w-11 rounded-xl bg-purple-50 flex items-center justify-center text-xl font-bold text-purple-700 shrink-0 dark:bg-purple-950/40 dark:text-purple-300">
                            {stats.weekdayBorn[0]}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-855">Born on a {stats.weekdayBorn}</p>
                            <p className="text-xs text-slate-505 leading-snug mt-0.5">
                              {stats.weekdayRhyme}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <Award className="h-4 w-4 text-amber-500 shrink-0" />
                        <span>
                          Your next birthday falls on a <strong className="text-slate-700 dark:text-slate-300">{stats.nextBdayWeekday}</strong>, celebrating your <strong className="text-slate-700 dark:text-slate-300">{stats.years + 1}</strong> years.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 3: Detailed Lifetime Units (Collapsible) */}
            <div className="rounded-2xl border border-slate-205 bg-white overflow-hidden shadow-xs dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setExpandedSections(prev => ({ ...prev, breakdown: !prev.breakdown }))}
                className={`w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-50 font-bold text-slate-800 transition-colors cursor-pointer text-left outline-none dark:bg-slate-950/40 dark:hover:bg-slate-800 dark:text-slate-200 ${
                  expandedSections.breakdown ? 'border-b border-slate-205' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <Hourglass className="h-5 w-5 text-indigo-650 dark:text-indigo-400" />
                  <span className="text-sm font-bold">Your age in other units</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-slate-450 transition-transform duration-250 ${expandedSections.breakdown ? 'rotate-180' : ''}`} />
              </button>

              {expandedSections.breakdown && (
                <div className="p-5">
                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                    {[
                      { label: 'Total Months', value: stats.totalMonths.toLocaleString('en-US'), suffix: 'months lived', color: 'border-cyan-150 bg-cyan-50/40 text-cyan-800 dark:border-cyan-900 dark:bg-cyan-950/40 dark:text-cyan-300' },
                      { label: 'Total Weeks', value: `${stats.totalWeeks.toLocaleString('en-US')} weeks`, suffix: `${stats.remainingDays} days remaining`, color: 'border-indigo-150 bg-indigo-50/40 text-indigo-800 dark:bg-indigo-950/40 dark:border-indigo-900 dark:text-indigo-300' },
                      { label: 'Total Days', value: stats.totalDays.toLocaleString('en-US'), suffix: 'days since birth', color: 'border-violet-150 bg-violet-50/40 text-violet-800 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300' },
                      { label: 'Total Hours', value: stats.totalHours.toLocaleString('en-US'), suffix: 'hours compiled', color: 'border-emerald-150 bg-emerald-50/40 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900' },
                      { label: 'Total Minutes', value: stats.totalMinutes.toLocaleString('en-US'), suffix: 'minutes of life', color: 'border-amber-150 bg-amber-50/40 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-900' },
                      { label: 'Total Seconds', value: stats.totalSeconds.toLocaleString('en-US'), suffix: 'seconds ticked (live)', color: 'border-pink-150 bg-pink-50/40 text-pink-800 animate-pulse dark:border-pink-900 dark:bg-pink-950/40 dark:text-pink-300' },
                    ].map((item, index) => (
                      <div key={index} className={`rounded-xl border p-4 shadow-2xs flex flex-col justify-between bg-white dark:bg-slate-900 ${item.color}`}>
                        <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{item.label}</p>
                        <div className="mt-3">
                          <p className="text-xl font-semibold tracking-tight leading-none">{item.value}</p>
                          <p className="text-[11px] font-medium opacity-70 mt-1.5">{item.suffix}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 4: Cosmic & Lifespan Statistics (Collapsible) */}
            <div className="rounded-2xl border border-slate-205 bg-white overflow-hidden shadow-xs dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setExpandedSections(prev => ({ ...prev, cosmic: !prev.cosmic }))}
                className={`w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-50 font-bold text-slate-800 transition-colors cursor-pointer text-left outline-none dark:bg-slate-950/40 dark:hover:bg-slate-800 dark:text-slate-200 ${
                  expandedSections.cosmic ? 'border-b border-slate-205' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-indigo-650 dark:text-indigo-400" />
                  <span className="text-sm font-bold">Cosmic & Lifespan Statistics</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-slate-450 transition-transform duration-250 ${expandedSections.cosmic ? 'rotate-180' : ''}`} />
              </button>

              {expandedSections.cosmic && (
                <div className="p-5 space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                      <Heart className="h-5 w-5 text-rose-500 mt-0.5 shrink-0 animate-pulse" />
                      <div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Estimated Heartbeats</p>
                        <p className="text-base font-semibold text-slate-855 mt-1">{stats.milestones.heartbeats.toLocaleString('en-US')}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Based on a baseline average resting rate of 80 BPM</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                      <Activity className="h-5 w-5 text-cyan-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Estimated Breaths Taken</p>
                        <p className="text-base font-semibold text-slate-855 mt-1">{stats.milestones.breaths.toLocaleString('en-US')}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Based on average of 16 breaths per minute</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                      <Moon className="h-5 w-5 text-indigo-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Time Spent Sleeping</p>
                        <p className="text-base font-semibold text-slate-855 mt-1">{stats.milestones.sleepYears.toFixed(1)} Years</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Assuming healthy average of 8 sleep hours per day</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                      <Flame className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Meals Consumed</p>
                        <p className="text-base font-semibold text-slate-855 mt-1">{stats.milestones.meals.toLocaleString('en-US')}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Assuming average 3 standard meals daily</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-linear-to-r from-indigo-50 to-indigo-50 border border-purple-100 dark:from-indigo-950/40 dark:to-indigo-950/40 dark:border-purple-900">
                    <span className="text-xl shrink-0">🌙</span>
                    <div className="text-xs leading-relaxed text-purple-900 font-medium dark:text-purple-300">
                      Since your birth, the Moon completed approximately <strong className="text-indigo-700 dark:text-indigo-300">{stats.milestones.lunarOrbits.toFixed(1)}</strong> full orbits around the Earth!
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 5: Astrology & Birth Tokens (Collapsible) */}
            <div className="rounded-2xl border border-slate-205 bg-white overflow-hidden shadow-xs dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setExpandedSections(prev => ({ ...prev, astrology: !prev.astrology }))}
                className={`w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-50 font-bold text-slate-800 transition-colors cursor-pointer text-left outline-none dark:bg-slate-950/40 dark:hover:bg-slate-800 dark:text-slate-200 ${
                  expandedSections.astrology ? 'border-b border-slate-205' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-650 dark:text-indigo-400" />
                  <span className="text-sm font-bold">Astrology & Birth Tokens</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-slate-450 transition-transform duration-250 ${expandedSections.astrology ? 'rotate-180' : ''}`} />
              </button>

              {expandedSections.astrology && (
                <div className="p-5 space-y-6">
                  <div className="grid gap-6 sm:grid-cols-2">
                    {/* Zodiac */}
                    <div className="rounded-xl border border-slate-150 p-4 bg-slate-50/30 flex flex-col justify-between dark:bg-slate-950/40 dark:border-slate-800">
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Sun Sign (Western)</h3>
                          <span className="h-7 w-7 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-sm font-bold border border-amber-200 shrink-0 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-400">
                            {stats.zodiac.emoji}
                          </span>
                        </div>
                        <div className="mt-3">
                          <h4 className="text-base font-bold text-slate-855">{stats.zodiac.name}</h4>
                          <p className="text-xs text-slate-505 mt-1">Element: <strong>{stats.zodiac.element}</strong></p>
                          <p className="text-xs text-slate-655 leading-relaxed mt-2.5 bg-white border border-slate-100 p-3 rounded-lg font-medium italic dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
                            &ldquo;{stats.zodiac.traits}&rdquo;
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Chinese Zodiac */}
                    <div className="rounded-xl border border-slate-150 p-4 bg-slate-50/30 flex flex-col justify-between dark:bg-slate-950/40 dark:border-slate-800">
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Chinese Zodiac</h3>
                          <span className="text-lg shrink-0">
                            {stats.chineseZodiac.emoji}
                          </span>
                        </div>
                        <div className="mt-3">
                          <h4 className="text-base font-bold text-slate-855">{stats.chineseZodiac.name}</h4>
                          <p className="text-xs text-slate-505 mt-1">Shengxiao Cycle</p>
                          <p className="text-xs text-slate-655 leading-relaxed mt-2.5 bg-white border border-slate-100 p-3 rounded-lg font-medium dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
                            <strong>Key Traits:</strong> {stats.chineseZodiac.traits}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Birth Month Tokens */}
                    <div className="rounded-xl border border-slate-150 p-4 bg-slate-50/30 sm:col-span-2 dark:bg-slate-950/40 dark:border-slate-800">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Birth Month Tokens</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-100 shadow-2xs dark:bg-slate-900 dark:border-slate-800">
                          <span className="text-xl">💎</span>
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Birthstone</p>
                            <p className="text-sm font-semibold text-slate-855 mt-0.5">{stats.birthstoneFlower.stone}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-100 shadow-2xs dark:bg-slate-900 dark:border-slate-800">
                          <span className="text-xl">🌸</span>
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Birth Flower</p>
                            <p className="text-sm font-semibold text-slate-855 mt-0.5">{stats.birthstoneFlower.flower}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 6: Next 10 Birthdays (Collapsible) */}
            <div className="rounded-2xl border border-slate-205 bg-white overflow-hidden shadow-xs dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setExpandedSections(prev => ({ ...prev, upcoming: !prev.upcoming }))}
                className={`w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-50 font-bold text-slate-800 transition-colors cursor-pointer text-left outline-none dark:bg-slate-950/40 dark:hover:bg-slate-800 dark:text-slate-200 ${
                  expandedSections.upcoming ? 'border-b border-slate-205' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-indigo-650 dark:text-indigo-400" />
                  <span className="text-sm font-bold">Upcoming Birthdays (Next 10 Years)</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-slate-450 transition-transform duration-250 ${expandedSections.upcoming ? 'rotate-180' : ''}`} />
              </button>

              {expandedSections.upcoming && (
                <div className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 bg-slate-50/50 font-bold uppercase tracking-wider text-[10px] dark:border-slate-800 dark:bg-slate-950/40">
                          <th className="px-5 py-3">Year</th>
                          <th className="px-5 py-3">Date</th>
                          <th className="px-5 py-3">Weekday</th>
                          <th className="px-5 py-3">Age reached</th>
                          <th className="px-5 py-3 text-right">Days left</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700 font-medium dark:text-slate-300">
                        {upcomingBirthdays.map((item, index) => (
                          <tr key={index} className="hover:bg-slate-50/30 transition-colors dark:hover:bg-slate-800">
                            <td className="px-5 py-3.5 font-bold text-indigo-750 dark:text-indigo-300">{item.year}</td>
                            <td className="px-5 py-3.5 text-slate-800 dark:text-slate-200">{item.dateStr}</td>
                            <td className="px-5 py-3.5">{item.weekday}</td>
                            <td className="px-5 py-3.5 font-bold">{item.age} years old</td>
                            <td className="px-5 py-3.5 text-right text-slate-500 font-semibold dark:text-slate-400">
                              {item.daysUntil === 0 ? (
                                <span className="text-pink-655 font-semibold animate-pulse">Today! 🎉</span>
                              ) : (
                                `In ${item.daysUntil.toLocaleString('en-US')} days`
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
