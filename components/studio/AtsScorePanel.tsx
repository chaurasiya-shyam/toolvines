'use client';

import React, { useState, useMemo } from 'react';
import { Sparkles, FileText, CheckCircle2, AlertTriangle, AlertCircle, HelpCircle, Plus } from 'lucide-react';
import { CanvasElement } from '@/lib/studio/types';

interface AtsScorePanelProps {
  formData: Record<string, any>;
  elements: CanvasElement[];
  onChange: (key: string, value: any) => void;
}

export default function AtsScorePanel({ formData, elements, onChange }: AtsScorePanelProps) {
  const [jobDescription, setJobDescription] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tv-ats-job-desc') || '';
    }
    return '';
  });

  const handleJdChange = (text: string) => {
    setJobDescription(text);
    if (typeof window !== 'undefined') {
      localStorage.setItem('tv-ats-job-desc', text);
    }
  };

  const atsAnalysis = useMemo(() => {
    const resumeText = Object.values(formData)
      .map(v => String(v || ''))
      .join(' ')
      .toLowerCase();

    const stopWords = new Set([
      'the', 'is', 'and', 'to', 'in', 'of', 'for', 'with', 'a', 'an', 'on', 'at', 'by', 'from',
      'this', 'that', 'it', 'your', 'our', 'us', 'we', 'they', 'them', 'are', 'be', 'as', 'or',
      'about', 'how', 'which', 'who', 'whose', 'whom', 'can', 'will', 'would', 'should', 'could',
      'has', 'have', 'had', 'do', 'does', 'did', 'but', 'not', 'so', 'then', 'than', 'into', 'for', 'with'
    ]);

    // Parse Job Description Keywords
    const jdWords = jobDescription
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 3 && !stopWords.has(w));

    const keywordFreq: Record<string, number> = {};
    jdWords.forEach(w => {
      keywordFreq[w] = (keywordFreq[w] || 0) + 1;
    });

    const sortedKeywords = Object.entries(keywordFreq)
      .sort((a, b) => b[1] - a[1])
      .map(entry => entry[0])
      .slice(0, 15);

    const matched: string[] = [];
    const missing: string[] = [];

    sortedKeywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'i');
      if (regex.test(resumeText)) {
        matched.push(kw);
      } else {
        missing.push(kw);
      }
    });

    // Structural checklist checks
    const hasTwoColumn = elements.some(el => el.id === 'sidebar-bg');
    const hasPhoto = !!formData['photoUrl'] || elements.some(el => el.id === 'candidate-photo');
    
    // Check for standard headers on canvas
    const canvasHeaders = elements
      .filter(el => el.type === 'text' && el.visible !== false)
      .map(el => (el.text || '').toLowerCase());
      
    const hasExperienceHeader = canvasHeaders.some(h => h.includes('experience') || h.includes('work') || h.includes('history'));
    const hasEducationHeader = canvasHeaders.some(h => h.includes('education') || h.includes('academic'));
    const hasSkillsHeader = canvasHeaders.some(h => h.includes('skills') || h.includes('expertise') || h.includes('core'));

    // Scoring calculation
    let parseabilityScore = 40; // Base score
    if (hasTwoColumn) parseabilityScore -= 10; // Warning: 2-column layout can parse out of order
    if (hasPhoto) parseabilityScore -= 5;     // Warning: Photos are parsed incorrectly by some ATS engines
    if (hasExperienceHeader) parseabilityScore += 10;
    if (hasEducationHeader) parseabilityScore += 10;
    if (hasSkillsHeader) parseabilityScore += 10;

    let keywordScore = 0;
    if (sortedKeywords.length > 0) {
      keywordScore = Math.round((matched.length / sortedKeywords.length) * 30);
    } else {
      keywordScore = 15; // default buffer if no JD is pasted
    }

    const totalScore = Math.min(100, Math.max(0, parseabilityScore + keywordScore));

    return {
      score: totalScore,
      matched,
      missing,
      checks: {
        hasTwoColumn,
        hasPhoto,
        hasExperienceHeader,
        hasEducationHeader,
        hasSkillsHeader
      },
      keywordsCount: sortedKeywords.length
    };
  }, [formData, jobDescription, elements]);

  // Insert a missing keyword into the resume core skills input field
  const handleInsertKeyword = (keyword: string) => {
    const skillsKey = 'resume.sidebar_skills';
    const currentSkills = formData[skillsKey] || '';
    const cleanWord = keyword.charAt(0).toUpperCase() + keyword.slice(1);
    
    let updatedSkills = '';
    if (!currentSkills.trim()) {
      updatedSkills = `• ${cleanWord}`;
    } else {
      updatedSkills = `${currentSkills.trim()}\n• ${cleanWord}`;
    }
    onChange(skillsKey, updatedSkills);
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200 text-white">
      {/* 1. SCORE HEADER CARD */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-3 relative overflow-hidden">
        <div className="absolute top-2 right-2 text-slate-650" title="This is a client-side structural parseability audit.">
          <HelpCircle className="h-4 w-4" />
        </div>
        <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
          Structural Compatibility Score
        </div>
        
        <div className="flex items-center justify-center gap-1.5">
          <span className={`text-4xl font-black ${
            atsAnalysis.score >= 80 ? 'text-emerald-400' : atsAnalysis.score >= 50 ? 'text-amber-400' : 'text-rose-450'
          }`}>
            {atsAnalysis.score}
          </span>
          <span className="text-slate-500 font-bold text-lg">/ 100</span>
        </div>

        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all duration-500 ${
              atsAnalysis.score >= 80 ? 'bg-emerald-500' : atsAnalysis.score >= 50 ? 'bg-amber-500' : 'bg-rose-500'
            }`}
            style={{ width: `${atsAnalysis.score}%` }}
          />
        </div>

        <p className="text-[10px] text-slate-400 font-medium px-4">
          {atsAnalysis.score >= 80 
            ? 'Excellent! Strong section headers and keyword alignment.' 
            : atsAnalysis.score >= 50 
            ? 'Good compatibility, but could be improved with better keyword density.' 
            : 'Low score. Ensure critical headings are clear and match the job post keywords.'}
        </p>
      </div>

      {/* 2. JOB DESCRIPTION INPUT */}
      <div className="space-y-2">
        <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-1">
          <FileText className="h-3.5 w-3.5 text-indigo-400" />
          Job Description Matcher
        </h3>
        <textarea
          rows={4}
          value={jobDescription}
          onChange={(e) => handleJdChange(e.target.value)}
          placeholder="Paste the target job description here to check matching skills & resume keyword density..."
          className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 text-slate-150 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 transition font-sans"
        />
      </div>

      {/* 3. PARSEABILITY static audit checklist */}
      <div className="space-y-2">
        <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider">
          ATS Layout Parseability Audit
        </h3>
        <div className="space-y-2">
          {/* Section Headers Check */}
          <div className="p-3 bg-slate-900/50 border border-slate-850 rounded-xl space-y-2">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Required Heading Anchors</div>
            <div className="grid grid-cols-3 gap-2 text-[9px] font-bold">
              <div className={`p-1.5 rounded-lg flex items-center justify-between border ${
                atsAnalysis.checks.hasExperienceHeader ? 'border-emerald-950/20 bg-emerald-950/10 text-emerald-400' : 'border-rose-950/20 bg-rose-950/10 text-rose-450'
              }`}>
                <span>Experience</span>
                <span>{atsAnalysis.checks.hasExperienceHeader ? '✔' : '✘'}</span>
              </div>
              <div className={`p-1.5 rounded-lg flex items-center justify-between border ${
                atsAnalysis.checks.hasEducationHeader ? 'border-emerald-950/20 bg-emerald-950/10 text-emerald-400' : 'border-rose-950/20 bg-rose-950/10 text-rose-450'
              }`}>
                <span>Education</span>
                <span>{atsAnalysis.checks.hasEducationHeader ? '✔' : '✘'}</span>
              </div>
              <div className={`p-1.5 rounded-lg flex items-center justify-between border ${
                atsAnalysis.checks.hasSkillsHeader ? 'border-emerald-950/20 bg-emerald-950/10 text-emerald-400' : 'border-rose-950/20 bg-rose-950/10 text-rose-450'
              }`}>
                <span>Skills</span>
                <span>{atsAnalysis.checks.hasSkillsHeader ? '✔' : '✘'}</span>
              </div>
            </div>
          </div>

          {/* Warnings List */}
          {(atsAnalysis.checks.hasTwoColumn || atsAnalysis.checks.hasPhoto) && (
            <div className="p-3 bg-amber-950/10 border border-amber-900/25 rounded-xl space-y-1.5">
              <div className="text-[9px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> Layout Warnings
              </div>
              {atsAnalysis.checks.hasTwoColumn && (
                <p className="text-[10px] text-slate-400 leading-normal">
                  • <strong>Two-Column Layout</strong>: Multi-column elements may parse out of chronological order in older ATS parsers. Consider single-column formats for cold online applications.
                </p>
              )}
              {atsAnalysis.checks.hasPhoto && (
                <p className="text-[10px] text-slate-400 leading-normal">
                  • <strong>Profile Photo Uploaded</strong>: Many corporate filters automatically exclude resumes with photos to ensure blind screening.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. KEYWORDS MATCHING PANEL */}
      <div className="space-y-2">
        <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider">
          Target Keywords ({atsAnalysis.matched.length} Matched)
        </h3>
        {atsAnalysis.keywordsCount > 0 ? (
          <div className="space-y-3">
            {atsAnalysis.matched.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {atsAnalysis.matched.map(kw => (
                  <span key={kw} className="px-2 py-0.5 bg-emerald-950/30 border border-emerald-900/40 text-emerald-400 rounded-lg text-[10px] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    {kw}
                  </span>
                ))}
              </div>
            )}
            
            {atsAnalysis.missing.length > 0 ? (
              <div className="space-y-1.5">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider block">Missing Keywords (Click to add to skills):</span>
                <div className="flex flex-wrap gap-1.5">
                  {atsAnalysis.missing.map(kw => (
                    <button
                      key={kw}
                      onClick={() => handleInsertKeyword(kw)}
                      className="px-2.5 py-0.5 bg-rose-950/25 hover:bg-rose-950/50 border border-rose-900/30 hover:border-rose-900/60 text-rose-400 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition cursor-pointer"
                      title="Click to insert into core skills"
                    >
                      <Plus className="h-3 w-3" />
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-2.5 bg-emerald-950/20 border border-emerald-900/30 rounded-xl text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Excellent! All identified job keywords are present in your resume.
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 bg-slate-900/30 border border-slate-850 rounded-xl text-center text-xs text-slate-500 font-medium italic select-none">
            Paste a job description above to evaluate keyword density matches.
          </div>
        )}
      </div>

      {/* 5. DISCLAIMER */}
      <div className="p-3 bg-slate-900 border border-slate-850 rounded-xl text-[9px] text-slate-550 leading-relaxed font-semibold">
        <strong>Privacy Disclaimer:</strong> All processing is done locally in your browser sandbox. Copy scans are non-binding & we do not guarantee exact score parity with specific corporate screening filters.
      </div>
    </div>
  );
}
