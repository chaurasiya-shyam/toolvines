'use client';

import { useMemo, useState, useRef, useEffect } from 'react';
import { sanitizeUserText, TEXT_LIMITS } from '@/lib/validation';
import {
  FileText,
  Copy,
  Trash2,
  Upload,
  Download,
  Volume2,
  VolumeX,
  Target,
  Sparkles,
  BarChart3,
  BookOpen,
  Clock,
  Zap,
  CheckCircle2,
  Search,
  RotateCcw,
} from 'lucide-react';
import { copyText } from '@/lib/clipboard';

// Common English Stop Words for Keyword Density Filtering
const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren\'t', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'can\'t', 'cannot',
  'could', 'couldn\'t', 'did', 'didn\'t', 'do', 'does', 'doesn\'t', 'doing', 'don\'t', 'down', 'during', 'each',
  'few', 'for', 'from', 'further', 'had', 'hadn\'t', 'has', 'hasn\'t', 'have', 'haven\'t', 'having', 'he', 'he\'d',
  'he\'ll', 'he\'s', 'her', 'here', 'here\'s', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'how\'s', 'i',
  'i\'d', 'i\'ll', 'i\'m', 'i\'ve', 'if', 'in', 'into', 'is', 'isn\'t', 'it', 'it\'s', 'its', 'itself', 'let\'s',
  'me', 'more', 'most', 'mustn\'t', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or',
  'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'shan\'t', 'she', 'she\'d', 'she\'ll',
  'she\'s', 'should', 'shouldn\'t', 'so', 'some', 'such', 'than', 'that', 'that\'s', 'the', 'their', 'theirs',
  'them', 'themselves', 'then', 'there', 'there\'s', 'these', 'they', 'they\'d', 'they\'ll', 'they\'re', 'they\'ve',
  'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'wasn\'t', 'we', 'we\'d', 'we\'ll',
  'we\'re', 'we\'ve', 'were', 'weren\'t', 'what', 'what\'s', 'when', 'when\'s', 'where', 'where\'s', 'which', 'while',
  'who', 'who\'s', 'whom', 'why', 'why\'s', 'with', 'won\'t', 'would', 'wouldn\'t', 'you', 'you\'d', 'you\'ll',
  'you\'re', 'you\'ve', 'your', 'yours', 'yourself', 'yourselves'
]);

export default function WordCounter() {
  const [input, setInput] = useState('');
  const [targetWordCount, setTargetWordCount] = useState<number>(500);
  const [densityTab, setDensityTab] = useState<'1' | '2' | '3'>('1');
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helper for Flesch-Kincaid Syllable Count
  const countSyllablesInWord = (word: string): number => {
    word = word.toLowerCase().trim();
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]es|ed|e)$/i, '');
    word = word.replace(/^y/i, '');
    const matches = word.match(/[aeiouy]{1,2}/gi);
    return matches ? matches.length : 1;
  };

  // Comprehensive Live Text Analytics Computation
  const analytics = useMemo(() => {
    const rawText = input;
    const trimmed = rawText.trim();

    // Word Extraction
    const wordsArray = trimmed ? trimmed.split(/\s+/).filter((w) => w.length > 0) : [];
    const wordCount = wordsArray.length;

    // Character Counts
    const charCount = rawText.length;
    const charNoSpaces = rawText.replace(/\s/g, '').length;

    // Sentences & Paragraphs & Lines
    const sentencesArray = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0) : [];
    const sentenceCount = sentencesArray.length;

    const paragraphsArray = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 0) : [];
    const paragraphCount = paragraphsArray.length;

    const lineCount = rawText ? rawText.split('\n').length : 0;

    // Lexical Diversity & Unique Words
    const cleanWordTokens = wordsArray.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean);
    const uniqueWordsSet = new Set(cleanWordTokens);
    const uniqueWordCount = uniqueWordsSet.size;
    const lexicalDiversity = wordCount > 0 ? Math.round((uniqueWordCount / wordCount) * 100) : 0;

    // Reading & Speaking & Typing Time
    const wpmReading = 200;
    const wpmSpeaking = 140;
    const wpmHandwriting = 40;

    const readingSecTotal = Math.ceil((wordCount / wpmReading) * 60);
    const readingMin = Math.floor(readingSecTotal / 60);
    const readingSec = readingSecTotal % 60;

    const speakingSecTotal = Math.ceil((wordCount / wpmSpeaking) * 60);
    const speakingMin = Math.floor(speakingSecTotal / 60);
    const speakingSec = speakingSecTotal % 60;

    const handwritingMin = Math.ceil(wordCount / wpmHandwriting);

    // Longest Word & Average Lengths
    let longestWord = '';
    let totalWordCharLength = 0;
    let totalSyllables = 0;

    cleanWordTokens.forEach((w) => {
      if (w.length > longestWord.length) longestWord = w;
      totalWordCharLength += w.length;
      totalSyllables += countSyllablesInWord(w);
    });

    const avgWordLength = wordCount > 0 ? (totalWordCharLength / wordCount).toFixed(1) : '0';
    const avgSentenceLength = sentenceCount > 0 ? (wordCount / sentenceCount).toFixed(1) : '0';

    // Flesch Reading Ease & Flesch-Kincaid Grade Level
    let fleschScore = 100;
    let gradeLevelStr = 'Easy (N/A)';

    if (wordCount > 0 && sentenceCount > 0) {
      const score = 206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (totalSyllables / wordCount);
      fleschScore = Math.max(0, Math.min(100, Math.round(score)));

      if (fleschScore >= 90) gradeLevelStr = '5th Grade (Very Easy)';
      else if (fleschScore >= 80) gradeLevelStr = '6th Grade (Easy)';
      else if (fleschScore >= 70) gradeLevelStr = '7th Grade (Fairly Easy)';
      else if (fleschScore >= 60) gradeLevelStr = '8th-9th Grade (Standard)';
      else if (fleschScore >= 50) gradeLevelStr = '10th-12th Grade (Fairly Difficult)';
      else if (fleschScore >= 30) gradeLevelStr = 'College Level (Difficult)';
      else gradeLevelStr = 'Graduate Level (Very Hard)';
    }

    // Keyword Frequency Analysis (1-gram, 2-gram, 3-gram)
    const getNGrams = (n: number) => {
      const map: Record<string, number> = {};
      if (cleanWordTokens.length < n) return [];

      for (let i = 0; i <= cleanWordTokens.length - n; i++) {
        const slice = cleanWordTokens.slice(i, i + n);
        // Skip if 1-gram is a stop word or length < 2
        if (n === 1 && (STOP_WORDS.has(slice[0]) || slice[0].length < 2)) continue;
        const phrase = slice.join(' ');
        map[phrase] = (map[phrase] || 0) + 1;
      }

      return Object.entries(map)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([phrase, count]) => ({
          phrase,
          count,
          percentage: wordCount > 0 ? ((count * n) / wordCount * 100).toFixed(1) : '0',
        }));
    };

    const nGrams1 = getNGrams(1);
    const nGrams2 = getNGrams(2);
    const nGrams3 = getNGrams(3);

    return {
      wordCount,
      charCount,
      charNoSpaces,
      sentenceCount,
      paragraphCount,
      lineCount,
      uniqueWordCount,
      lexicalDiversity,
      readingMin,
      readingSec,
      speakingMin,
      speakingSec,
      handwritingMin,
      longestWord: longestWord || 'N/A',
      avgWordLength,
      avgSentenceLength,
      fleschScore,
      gradeLevelStr,
      nGrams1,
      nGrams2,
      nGrams3,
    };
  }, [input]);

  // Target Progress Percentage
  const targetProgress = useMemo(() => {
    if (!targetWordCount || targetWordCount <= 0) return 0;
    return Math.min(100, Math.round((analytics.wordCount / targetWordCount) * 100));
  }, [analytics.wordCount, targetWordCount]);

  // Handlers
  const handleCopy = async () => {
    if (!input) return;
    if (!(await copyText(input))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    setInput('');
    setIsSpeaking(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the picker so the same file can be chosen again.
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) setInput(sanitizeUserText(text, TEXT_LIMITS.maxInputChars));
    };
    reader.readAsText(file);
  };

  const handleDownload = () => {
    if (!input) return;
    const blob = new Blob([input], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'document-text.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  // Case Transformation Utilities
  const transformCase = (type: 'upper' | 'lower' | 'title' | 'sentence' | 'strip') => {
    if (!input) return;
    let result = input;
    if (type === 'upper') {
      result = input.toUpperCase();
    } else if (type === 'lower') {
      result = input.toLowerCase();
    } else if (type === 'title') {
      result = input.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
    } else if (type === 'sentence') {
      result = input.toLowerCase().replace(/(^\s*|\.\s*)([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase());
    } else if (type === 'strip') {
      result = input.replace(/[^\w\s]/gi, '').replace(/\s+/g, ' ');
    }
    setInput(result);
  };

  // Search & Replace
  const handleSearchReplace = () => {
    if (!searchTerm || !input) return;
    const regex = new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    setInput(input.replace(regex, replaceTerm));
  };

  // Text-To-Speech Synthesizer
  const toggleSpeech = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      if (!input.trim()) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(input);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* KPI Stats Grid Header */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
        {/* Words */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 shadow-xs text-center">
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Words</span>
          <span className="mt-1 block text-2xl font-black text-indigo-600 dark:text-indigo-400">{analytics.wordCount}</span>
          <span className="mt-0.5 block text-[9px] font-bold text-slate-500 dark:text-slate-400">{analytics.uniqueWordCount} unique</span>
        </div>

        {/* Characters */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 shadow-xs text-center">
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Characters</span>
          <span className="mt-1 block text-2xl font-black text-cyan-600 dark:text-cyan-400">{analytics.charCount}</span>
          <span className="mt-0.5 block text-[9px] font-bold text-slate-500 dark:text-slate-400">{analytics.charNoSpaces} no spaces</span>
        </div>

        {/* Sentences */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 shadow-xs text-center">
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Sentences</span>
          <span className="mt-1 block text-2xl font-black text-emerald-600 dark:text-emerald-400">{analytics.sentenceCount}</span>
          <span className="mt-0.5 block text-[9px] font-bold text-slate-500 dark:text-slate-400">Avg {analytics.avgSentenceLength} w/s</span>
        </div>

        {/* Paragraphs */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 shadow-xs text-center">
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Paragraphs</span>
          <span className="mt-1 block text-2xl font-black text-amber-600 dark:text-amber-400">{analytics.paragraphCount}</span>
          <span className="mt-0.5 block text-[9px] font-bold text-slate-500 dark:text-slate-400">{analytics.lineCount} lines</span>
        </div>

        {/* Reading Time */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 shadow-xs text-center">
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Read Time</span>
          <span className="mt-1 block text-lg font-black text-purple-600 dark:text-purple-400">
            {analytics.readingMin}m {analytics.readingSec}s
          </span>
          <span className="mt-0.5 block text-[9px] font-bold text-slate-500 dark:text-slate-400">@ 200 WPM</span>
        </div>

        {/* Speaking Time */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 shadow-xs text-center">
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Speak Time</span>
          <span className="mt-1 block text-lg font-black text-pink-600 dark:text-pink-400">
            {analytics.speakingMin}m {analytics.speakingSec}s
          </span>
          <span className="mt-0.5 block text-[9px] font-bold text-slate-500 dark:text-slate-400">@ 140 WPM</span>
        </div>

        {/* Readability Score */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 shadow-xs text-center">
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Readability</span>
          <span className="mt-1 block text-xl font-black text-indigo-600 dark:text-indigo-400">{analytics.fleschScore}/100</span>
          <span className="mt-0.5 block text-[9px] font-bold text-slate-500 dark:text-slate-400 truncate">{analytics.gradeLevelStr.split(' ')[0]}</span>
        </div>

        {/* Lexical Diversity */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-3.5 shadow-xs text-center">
          <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">Diversity</span>
          <span className="mt-1 block text-2xl font-black text-teal-600 dark:text-teal-400">{analytics.lexicalDiversity}%</span>
          <span className="mt-0.5 block text-[9px] font-bold text-slate-500 dark:text-slate-400">unique ratio</span>
        </div>
      </div>

      {/* Target Word Count Goal Progress Ring & Controls Bar */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shrink-0">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                Target Word Count Goal
                {targetProgress >= 100 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 px-2 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" /> Goal Met!
                  </span>
                )}
              </span>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {analytics.wordCount} of {targetWordCount} words written ({targetProgress}%)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">Goal:</span>
            {[250, 500, 1000, 2000].map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => setTargetWordCount(goal)}
                className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-extrabold transition-all cursor-pointer ${
                  targetWordCount === goal
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {goal}w
              </button>
            ))}
            <input aria-label="Target word count"
              type="number"
              min="1"
              value={targetWordCount === 0 ? '' : targetWordCount}
              onChange={(e) => {
                const raw = e.target.value;
                setTargetWordCount(raw === '' ? 0 : Math.max(0, parseInt(raw, 10) || 0));
              }}
              onBlur={() => {
                if (!targetWordCount || targetWordCount < 1) {
                  setTargetWordCount(500);
                }
              }}
              placeholder="500"
              className="w-16 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-xs font-bold text-slate-800 dark:text-slate-200 text-center"
            />
          </div>
        </div>

        {/* Real-Time Progress Bar */}
        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full transition-all duration-300 ${
              targetProgress >= 100
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500'
            }`}
            style={{ width: `${targetProgress}%` }}
          />
        </div>
      </div>

      {/* Main Workspace: Left Editor & Right Advanced Analytics */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editor Column (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* File Upload Hidden Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.text"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 min-h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750 transition cursor-pointer"
                title="Upload Text File"
              >
                <Upload className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Upload
              </button>

              <button
                type="button"
                onClick={handleCopy}
                disabled={!input}
                className="inline-flex items-center gap-1.5 min-h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750 disabled:opacity-50 transition cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                {copied ? 'Copied!' : 'Copy'}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!input}
                className="inline-flex items-center gap-1.5 min-h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750 disabled:opacity-50 transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Export
              </button>

              <button
                type="button"
                onClick={toggleSpeech}
                disabled={!input}
                className={`inline-flex items-center gap-1.5 min-h-8 rounded-xl border px-3 py-1 text-xs font-extrabold transition cursor-pointer ${
                  isSpeaking
                    ? 'border-red-300 bg-red-50 text-red-600 animate-pulse'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />}
                {isSpeaking ? 'Stop Audio' : 'Listen'}
              </button>

              <button
                type="button"
                onClick={() => setShowSearch(!showSearch)}
                className="inline-flex items-center gap-1.5 min-h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1 text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750 transition cursor-pointer"
              >
                <Search className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                Find & Replace
              </button>
            </div>

            <button
              type="button"
              onClick={handleClear}
              disabled={!input}
              className="inline-flex items-center gap-1.5 min-h-8 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 px-3 py-1 text-xs font-extrabold text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 disabled:opacity-40 transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>

          {/* Optional Search & Replace Bar */}
          {showSearch && (
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20">
              <input aria-label="Find text"
                type="text"
                placeholder="Find text..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-bold text-slate-800 dark:text-slate-200"
              />
              <input aria-label="Replacement text"
                type="text"
                placeholder="Replace with..."
                value={replaceTerm}
                onChange={(e) => setReplaceTerm(e.target.value)}
                className="flex-1 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-bold text-slate-800 dark:text-slate-200"
              />
              <button
                type="button"
                onClick={handleSearchReplace}
                className="h-9 px-4 rounded-xl bg-amber-600 text-white font-extrabold text-xs shadow-xs hover:bg-amber-500 transition cursor-pointer shrink-0"
              >
                Replace All
              </button>
            </div>
          )}

          {/* Quick Case Converter Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 mr-1">Case:</span>
            {[
              { label: 'Title Case', type: 'title' as const },
              { label: 'UPPERCASE', type: 'upper' as const },
              { label: 'lowercase', type: 'lower' as const },
              { label: 'Sentence case', type: 'sentence' as const },
              { label: 'Clean Symbols', type: 'strip' as const },
            ].map((c) => (
              <button
                key={c.type}
                type="button"
                onClick={() => transformCase(c.type)}
                disabled={!input}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 px-2.5 py-1 text-[11px] font-extrabold text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 disabled:opacity-40 transition cursor-pointer"
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Textarea Editor */}
          <div className="relative rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-4 shadow-md focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
            <textarea
              value={input}
              onChange={(e) => setInput(sanitizeUserText(e.target.value, TEXT_LIMITS.maxInputChars))}
              maxLength={TEXT_LIMITS.maxInputChars}
              rows={14}
              className="w-full resize-y bg-transparent text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium focus:outline-none"
              placeholder="Paste or write your text here to get instant live word count, keyword density, reading level, and speaking time breakdown..."
            />

            <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <span>{TEXT_LIMITS.maxInputChars.toLocaleString('en-US')} max characters limit</span>
              <span>{input.length.toLocaleString('en-US')} / {TEXT_LIMITS.maxInputChars.toLocaleString('en-US')}</span>
            </div>
          </div>
        </div>

        {/* Right Analytics Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Keyword Density Card */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Keyword Density & Frequency
              </h3>

              {/* Phrase Length Tabs */}
              <div className="flex rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 p-0.5">
                {(['1', '2', '3'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDensityTab(t)}
                    className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded-lg transition-all cursor-pointer ${
                      densityTab === t
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {t} W
                  </button>
                ))}
              </div>
            </div>

            {/* Keyword Density List */}
            {(() => {
              const activeList =
                densityTab === '1'
                  ? analytics.nGrams1
                  : densityTab === '2'
                  ? analytics.nGrams2
                  : analytics.nGrams3;

              if (activeList.length === 0) {
                return (
                  <div className="py-8 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
                    Type or paste text above to see keyword density frequency analysis.
                  </div>
                );
              }

              const maxCount = activeList[0].count;

              return (
                <div className="space-y-2.5">
                  {activeList.map((item) => (
                    <div key={item.phrase} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-800 dark:text-slate-200 truncate max-w-[180px]" title={item.phrase}>
                          {item.phrase}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-extrabold text-[11px]">
                          {item.count} ({item.percentage}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, (item.count / maxCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Text Structure & Readability Details Card */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 shadow-md space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              Detailed Text Insights
            </h3>

            <div className="space-y-2.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400">Reading Level Score:</span>
                <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{analytics.fleschScore} ({analytics.gradeLevelStr})</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400">Average Word Length:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{analytics.avgWordLength} characters</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400">Average Sentence Length:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{analytics.avgSentenceLength} words</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/60">
                <span className="text-slate-500 dark:text-slate-400">Longest Word:</span>
                <span className="font-extrabold text-indigo-600 dark:text-indigo-400 truncate max-w-[150px]">{analytics.longestWord}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500 dark:text-slate-400">Estimated Handwriting Time:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{analytics.handwritingMin} minutes</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
