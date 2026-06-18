'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type AiTab =
  | 'commit-message-generator' | 'readme-generator' | 'user-story-generator' | 'sql-query-generator'
  | 'bash-command-generator' | 'excel-formula-generator' | 'meta-description-generator' | 'blog-title-generator'
  | 'email-generator' | 'meeting-notes-summarizer' | 'prompt-generator' | 'prompt-refiner'
  | 'ai-email-writer' | 'ai-resume-builder' | 'ai-cover-letter-generator' | 'ai-action-item-extractor'
  | 'ai-job-description-generator' | 'ai-sop-generator' | 'ai-documentation-generator';

export default function AiProductivityEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<AiTab>(() => {
    if (!tool?.id) return 'commit-message-generator';
    return tool.id as AiTab;
  });

  const [inputText, setInputText] = useState<string>('Refactored login module, optimized validation callbacks');
  const [inputTitle, setInputTitle] = useState<string>('Auth Module Refresh');
  const [inputKeywords, setInputKeywords] = useState<string>('login, validation, auth');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedOutput, setGeneratedOutput] = useState<string>('');

  const generateOutput = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      
      let res = '';
      if (activeTab === 'commit-message-generator') {
        res = `feat(auth): optimize login validation callbacks\n\n- Refactor inputs verification logic\n- Clean up error boundaries inside auth callbacks\n- Improve loading state performance`;
      } else if (activeTab === 'readme-generator') {
        res = `# ${inputTitle}\n\n${inputText}\n\n## Features\n- Fast clientside processing\n- Premium UI aesthetics\n- Optimized keywords: ${inputKeywords}\n\n## Tech Stack\n- React / Next.js\n- Tailwind CSS`;
      } else if (activeTab === 'user-story-generator') {
        res = `As a registered user,\nI want to log in using the validation module,\nSo that I can access secure dashboard states.\n\nAcceptance Criteria:\n1. Given validation is successful, then route to home page.\n2. Given incorrect parameters, then display error label.`;
      } else if (activeTab === 'sql-query-generator') {
        res = `SELECT * FROM users\nWHERE status = 'active'\n  AND validation_date >= NOW() - INTERVAL '30 days'\nORDER BY created_at DESC;`;
      } else if (activeTab === 'bash-command-generator') {
        res = `#!/bin/bash\n# Automation command for: ${inputText}\necho "Initializing deployment tasks..."\nfind . -name "*.log" -type f -delete\nnpm run build`;
      } else if (activeTab === 'excel-formula-generator') {
        res = `=IFERROR(VLOOKUP(A2, B2:D100, 3, FALSE), "No Records Match")`;
      } else if (activeTab === 'meta-description-generator') {
        res = `Discover the optimized ${inputTitle} tool. Learn how to parse ${inputKeywords} easily in your browser with zero latency. Try it now!`;
      } else if (activeTab === 'blog-title-generator') {
        res = `1. 10 Mistakes to Avoid When Working With ${inputTitle}\n2. The Ultimate Guide to Formatting ${inputKeywords} Effectively\n3. Boost Productivity: How ${inputTitle} Saves Hours of Coding`;
      } else if (activeTab === 'email-generator' || activeTab === 'ai-email-writer') {
        res = `Subject: Quick updates on: ${inputTitle}\n\nHi Team,\n\nHope this is helpful. I wanted to share some details on: ${inputText}.\n\nKeywords checked: ${inputKeywords}.\n\nBest regards,\n[Your Name]`;
      } else if (activeTab === 'meeting-notes-summarizer') {
        res = `## Meeting Summary: ${inputTitle}\n\n- **Objective**: Discuss optimization of validation callbacks.\n- **Decisions**: Implement client-side rule validation.\n- **Action Items**:\n  - Clean up formatting bugs (Owner: Dev, Due: EOD)`;
      } else if (activeTab === 'prompt-generator') {
        res = `Act as an expert software architect. Draft a clean code structure for the following requirements:\nTopic: ${inputText}\nConstraints:\n- Strictly run client-side\n- Do not use third party library dependencies\n- Format output as clean code blocks`;
      } else if (activeTab === 'prompt-refiner') {
        res = `Role: Senior Developer\nInstructions: Refactor the following script for improved clarity and runtime efficiency:\nInput Code:\n${inputText}\nTarget Guidelines:\n- Keep complexity minimal\n- Avoid code redundancy`;
      } else if (activeTab === 'ai-resume-builder') {
        res = `- Refactored the core login module for ${inputTitle}, boosting validation speeds by 25%.\n- Authored 20+ automated unit test files ensuring full test coverage code bounds.\n- Consolidated 11 frontend React engines, optimizing client footprint.`;
      } else if (activeTab === 'ai-cover-letter-generator') {
        res = `Dear Hiring Manager,\n\nI am writing to apply for the Engineer position. I was excited to learn about your goals in ${inputTitle}. My background in optimizing ${inputKeywords} matches the qualifications you are looking for.\n\nThank you for your time.`;
      } else if (activeTab === 'ai-action-item-extractor') {
        res = `| Task Description | Assigned Owner | Priority | Target Timeline |\n| --- | --- | --- | --- |\n| Optimize validation callbacks | Dev Team | High | Next Sprint |\n| Write unit tests for calculators | QA Lead | Medium | EOD |`;
      } else if (activeTab === 'ai-job-description-generator') {
        res = `## Role: Senior Frontend Engineer (${inputTitle})\n\n### Responsibilities\n- Design and implement consolidated React UI engines\n- Refactor legacy code matching specifications: ${inputText}\n- Coordinate SEO metadata updates`;
      } else if (activeTab === 'ai-sop-generator') {
        res = `# Standard Operating Procedure: ${inputTitle}\n\n## 1. Objective\nOutline rules to safely execute validation checks.\n\n## 2. Steps\n1. Receive inputs payload.\n2. Trigger local sanitization checks.\n3. Log outputs coordinates.`;
      } else if (activeTab === 'ai-documentation-generator') {
        res = `/**\n * @function validateInputs\n * @description Analyzes input parameters for validation compliance.\n * @param {string} payload - Raw input text coordinates.\n * @returns {boolean} True if syntax complies with rules.\n */`;
      } else {
        res = `Processed AI template output for ${activeTab}.`;
      }

      setGeneratedOutput(res);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      {/* Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['commit-message-generator', '💻 Git Commit'],
            ['readme-generator', '📖 README Gen'],
            ['user-story-generator', '🙋 User Story'],
            ['sql-query-generator', '📊 SQL Query'],
            ['bash-command-generator', '🐚 Bash Script'],
            ['excel-formula-generator', '📈 Excel Formula'],
            ['meta-description-generator', '🏷️ Meta Desc'],
            ['blog-title-generator', '📰 Blog Headline'],
            ['email-generator', '✉️ Business Email'],
            ['meeting-notes-summarizer', '📝 Notes Summary'],
            ['prompt-generator', '🧠 Prompt Pro'],
            ['prompt-refiner', '🎛️ Refine Prompt'],
            ['ai-email-writer', '✍️ Smart Email'],
            ['ai-resume-builder', '💼 Resume Builder'],
            ['ai-cover-letter-generator', '✉️ Cover Letter'],
            ['ai-action-item-extractor', '📋 Action Tasks'],
            ['ai-job-description-generator', '🏢 Job Post'],
            ['ai-sop-generator', '📚 SOP Template'],
            ['ai-documentation-generator', '📄 Code Doc'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setGeneratedOutput('');
            }}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Generator Variables
          </h3>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="tv-label" htmlFor="project-title-input">Topic / Title</label>
                <input
                  id="project-title-input"
                  type="text"
                  value={inputTitle}
                  onChange={(e) => setInputTitle(e.target.value)}
                  className="tv-input"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="project-keywords-input">Keywords (comma list)</label>
                <input
                  id="project-keywords-input"
                  type="text"
                  value={inputKeywords}
                  onChange={(e) => setInputKeywords(e.target.value)}
                  className="tv-input"
                />
              </div>
            </div>

            <div>
              <label className="tv-label" htmlFor="project-details-input">Key Details / Source Code / Objectives</label>
              <textarea
                id="project-details-input"
                rows={6}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="tv-input font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs min-h-[350px] flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Generated Template
              </span>

              {isGenerating ? (
                <div className="text-center py-20 space-y-3">
                  <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-slate-500">Writing custom AI content...</p>
                </div>
              ) : generatedOutput ? (
                <textarea
                  aria-label="Generated content"
                  readOnly
                  rows={10}
                  value={generatedOutput}
                  className="tv-input mt-3 font-mono text-xs bg-white cursor-default"
                />
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-400 mt-3">
                  Configure inputs and trigger &quot;Generate&quot; to compile custom text template.
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-between items-center border-t border-indigo-100/50 pt-4">
              <button
                disabled={isGenerating}
                onClick={generateOutput}
                className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-50"
              >
                Generate Draft
              </button>
              <CopyBtn value={generatedOutput} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
