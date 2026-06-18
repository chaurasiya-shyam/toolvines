'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { callOpenAi, checkServerAiStatus } from '@/lib/ai-service';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type AiTab =
  | 'commit-message-generator' | 'readme-generator' | 'user-story-generator' | 'sql-query-generator'
  | 'bash-command-generator' | 'excel-formula-generator' | 'meta-description-generator' | 'blog-title-generator'
  | 'email-generator' | 'meeting-notes-summarizer' | 'prompt-generator' | 'prompt-refiner'
  | 'ai-email-writer' | 'ai-resume-builder' | 'ai-cover-letter-generator' | 'ai-action-item-extractor'
  | 'ai-job-description-generator' | 'ai-sop-generator' | 'ai-documentation-generator';

const systemPrompts: Record<AiTab, string> = {
  'commit-message-generator': 'You are a professional git commit message generator. Generate a clean, conventional commit message based on the user\'s input code changes/details.',
  'readme-generator': 'You are a software documentation assistant. Generate a professional markdown README based on the project title, keywords, and key details provided.',
  'user-story-generator': 'You are an Agile Product Owner. Generate structured agile user stories with Gherkin-style Acceptance Criteria (Given/When/Then) based on the feature description.',
  'sql-query-generator': 'You are an expert database administrator. Translate the user\'s natural language request into a clean SQL query (using MySQL/PostgreSQL best practices).',
  'bash-command-generator': 'You are a Linux shell expert. Translate the user\'s request into a clean bash command or script with brief inline explanations.',
  'excel-formula-generator': 'You are a spreadsheet expert. Generate clean Excel / Google Sheets formulas for the user\'s request.',
  'meta-description-generator': 'You are an SEO expert. Write an optimized SEO meta description (keep it under 160 characters) based on the user\'s topic and keywords.',
  'blog-title-generator': 'You are a content marketer. Generate 5 catchy, click-worthy, SEO-optimized blog titles based on the user\'s topic and keywords.',
  'email-generator': 'You are a professional business writer. Draft a polished, structured email based on the user\'s topic and details.',
  'meeting-notes-summarizer': 'You are an administrative assistant. Summarize meeting transcripts into clean bulleted notes, highlighting key decisions, objectives, and Action Items.',
  'prompt-generator': 'You are a prompt engineering expert. Generate a highly structured, effective prompt (including roles, instructions, and output format) based on the user\'s requirements.',
  'prompt-refiner': 'You are a prompt optimizer. Refine the user\'s raw prompt into a structured, highly clear, and optimized version.',
  'ai-email-writer': 'You are a professional business writer. Draft a polished, structured email based on the user\'s topic and details.',
  'ai-resume-builder': 'You are a professional career coach. Write 3-4 high-impact resume achievement bullet points (using active verbs and metrics if possible) based on the candidate\'s achievements.',
  'ai-cover-letter-generator': 'You are a career consultant. Write a professional, personalized cover letter based on the candidate\'s achievements, job title, and details.',
  'ai-action-item-extractor': 'You are a project manager. Extract all action items, owners, and due dates from the text. Format them as a clean Markdown table with columns: Task, Owner, Priority, Timeline.',
  'ai-job-description-generator': 'You are a recruiting specialist. Write a comprehensive job description (including roles, responsibilities, and requirements) based on the title and skills.',
  'ai-sop-generator': 'You are a operations manager. Write a detailed Standard Operating Procedure (SOP) with objectives and numbered step-by-step procedures.',
  'ai-documentation-generator': 'You are a senior engineer. Generate professional inline code documentation/docstrings (e.g. JSDoc/Docstring format) for the provided code snippet.',
};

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
  const [error, setError] = useState<string>('');

  // OpenAI API Key settings — read localStorage once via lazy initializer (SSR-safe)
  const [apiKey, setApiKey] = useState(() =>
    typeof window !== 'undefined' ? (localStorage.getItem('toolvines_openai_api_key') ?? '') : ''
  );
  const [isServerActive, setIsServerActive] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  // Only the async server-status probe goes in an effect (setState in .then() is allowed)
  useEffect(() => {
    checkServerAiStatus().then((active) => {
      setIsServerActive(active);
    });
  }, []);

  const effectiveApiKey = apiKey || process.env.NEXT_PUBLIC_OPENAI_API_KEY || '';
  const hasAiSupport = Boolean(effectiveApiKey || isServerActive);

  const saveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('toolvines_openai_api_key', key);
  };

  const generateOutput = async () => {
    setIsGenerating(true);
    setError('');
    setGeneratedOutput('');

    if (hasAiSupport) {
      try {
        const sysPrompt = systemPrompts[activeTab] || 'You are a helpful AI assistant.';
        const usrPrompt = `Project/Topic Title: ${inputTitle}\nKeywords: ${inputKeywords}\nDetails/Objectives:\n${inputText}`;
        const result = await callOpenAi({
          apiKey: effectiveApiKey || undefined, // Fallback to server proxy if empty
          systemPrompt: sysPrompt,
          userPrompt: usrPrompt,
        });
        setGeneratedOutput(result);
      } catch (err: any) {
        setError(err?.message || 'AI generation failed. Please check your API key or network connection.');
      } finally {
        setIsGenerating(false);
      }
    } else {
      // Offline fallback mock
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
    }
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
              setError('');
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

      {/* API Key Panel */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">API Settings</span>
            {apiKey ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                ● OpenAI Active (My Key)
              </span>
            ) : isServerActive ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                ● OpenAI Active (Secure Server)
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                ○ Demo Workflow Mode
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowApiKeyInput(!showApiKeyInput)}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            {showApiKeyInput ? 'Hide Settings' : 'Configure Custom Key'}
          </button>
        </div>

        {showApiKeyInput && (
          <div className="mt-3 space-y-2 border-t border-slate-200/60 pt-3">
            <p className="text-xs text-slate-500">
              Provide your own OpenAI API key if you want to override the server defaults. Your key is stored securely in your browser.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="sk-proj-..."
                value={apiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                className="tv-input max-w-md bg-white"
              />
              {apiKey && (
                <button
                  type="button"
                  onClick={() => saveApiKey('')}
                  className="rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-rose-600 hover:bg-slate-55"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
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
                  disabled={isGenerating}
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
                  disabled={isGenerating}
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
                disabled={isGenerating}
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
              ) : error ? (
                <div className="mt-3">
                  <StatusBadge type="error">{error}</StatusBadge>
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
              {generatedOutput && !isGenerating && <CopyBtn value={generatedOutput} />}
            </div>
          </div>
        </div>
      </div>
      {generatedOutput && !isGenerating && (
        <StatusBadge type={hasAiSupport ? 'success' : 'info'}>
          {hasAiSupport
            ? `Real AI response generated via ${apiKey ? 'your client-side API Key' : 'secure server-side API Key'}.`
            : 'AI-style output generated locally for demo workflow.'}
        </StatusBadge>
      )}
    </div>
  );
}
