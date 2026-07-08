'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, FileText, Check, AlertTriangle, AlertCircle } from 'lucide-react';

interface ResumeImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCommit: (parsedData: Record<string, any>) => void;
  toastSuccess: (msg: string) => void;
  toastError: (msg: string) => void;
}

export default function ResumeImportModal({
  isOpen,
  onClose,
  onCommit,
  toastSuccess,
  toastError,
}: ResumeImportModalProps) {
  const [isParsing, setIsParsing] = useState(false);
  const [parseStep, setParseStep] = useState<'upload' | 'review' | 'fallback'>('upload');
  const [extractedText, setExtractedText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  
  // Staging state for parsed components
  const [stagingData, setStagingData] = useState({
    name: '',
    title: '',
    contact: '',
    summary: '',
    experience: '',
    projects: '',
    skills: '',
    education: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const loadScript = (src: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load script ${src}`));
      document.head.appendChild(script);
    });
  };

  const parseFile = async (file: File) => {
    setIsParsing(true);
    try {
      let text = '';
      if (file.name.endsWith('.txt')) {
        const reader = new FileReader();
        text = await new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsText(file);
        });
      } else if (file.name.endsWith('.docx')) {
        await loadScript('https://unpkg.com/mammoth@1.6.0/mammoth.browser.min.js');
        const arrayBuffer = await file.arrayBuffer();
        const result = await (window as any).mammoth.extractRawText({ arrayBuffer });
        text = result.value || '';
      } else if (file.name.endsWith('.pdf')) {
        await loadScript('https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.min.js');
        const pdfjsLib = (window as any).pdfjsLib;
        // eslint-disable-next-line react-hooks/immutability
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.worker.min.js';

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let pdfText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const strings = content.items.map((item: any) => item.str);
          pdfText += strings.join(' ') + '\n';
        }
        text = pdfText;
      } else {
        throw new Error('Unsupported format. Please upload PDF, DOCX, or TXT.');
      }

      if (!text.trim()) {
        throw new Error('No readable text found in the document.');
      }

      setExtractedText(text);
      runStructuralHeuristicParser(text);
    } catch (err: any) {
      toastError(err.message || 'File parsing failed.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await parseFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await parseFile(file);
    }
  };

  const runStructuralHeuristicParser = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    
    // Extractor Regexes
    const emailRegex = /[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/;
    const emailMatch = text.match(emailRegex);
    const email = emailMatch ? emailMatch[0] : '';

    const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/;
    const phoneMatch = text.match(phoneRegex);
    const phone = phoneMatch ? phoneMatch[0] : '';

    const nameCandidate = lines[0] || '';
    const titleCandidate = lines[1] && lines[1].length < 50 ? lines[1] : 'Professional Candidate';

    let contactLine = '';
    if (email) contactLine += `${email}  |  `;
    if (phone) contactLine += `${phone}  |  `;
    contactLine += 'City, State';

    let summary = '';
    let experience = '';
    let projects = '';
    let education = '';
    let skills = '';

    let currentSection = '';
    let parsedAnySection = false;

    lines.forEach(line => {
      const lower = line.toLowerCase();
      if (lower.includes('summary') || lower.includes('profile') || lower.includes('about me')) {
        currentSection = 'summary';
        parsedAnySection = true;
        return;
      }
      if (lower.includes('experience') || lower.includes('employment') || lower.includes('work history') || lower.includes('career history')) {
        currentSection = 'experience';
        parsedAnySection = true;
        return;
      }
      if (lower.includes('project') || lower.includes('featured work')) {
        currentSection = 'projects';
        parsedAnySection = true;
        return;
      }
      if (lower.includes('education') || lower.includes('academic qualifications')) {
        currentSection = 'education';
        parsedAnySection = true;
        return;
      }
      if (lower.includes('skill') || lower.includes('technologies') || lower.includes('expertise')) {
        currentSection = 'skills';
        parsedAnySection = true;
        return;
      }

      if (currentSection === 'summary') summary += line + '\n';
      else if (currentSection === 'experience') experience += line + '\n';
      else if (currentSection === 'projects') projects += line + '\n';
      else if (currentSection === 'education') education += line + '\n';
      else if (currentSection === 'skills') skills += line + '\n';
    });

    if (!summary && lines.length > 2) {
      summary = lines.slice(2, 5).join(' ');
    }

    // Set staging values
    setStagingData({
      name: nameCandidate,
      title: titleCandidate,
      contact: contactLine,
      summary: summary.trim(),
      experience: experience.trim(),
      projects: projects.trim(),
      skills: skills.trim(),
      education: education.trim()
    });

    // Check parser confidence
    if (!parsedAnySection) {
      // Graceful fallback to raw text clipboard mode
      setParseStep('fallback');
    } else {
      setParseStep('review');
    }
  };

  const handleCommit = () => {
    const formattedData = {
      'personal.name': stagingData.name,
      'personal.title': stagingData.title,
      'personal.contactLine': stagingData.contact,
      'resume.summary.text': stagingData.summary,
      'resume.experience.details': stagingData.experience,
      'resume.projects.details': stagingData.projects,
      'resume.sidebar_skills': stagingData.skills,
      'resume.sidebar_education': stagingData.education,
      'resume.sidebar_contact': `✉ ${stagingData.contact.split(' | ')[0] || 'email@domain.com'}\n☎ ${stagingData.contact.split(' | ')[1] || 'Phone'}`
    };

    onCommit(formattedData);
    toastSuccess('Resume imported and parsed successfully!');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-white">
        
        {/* MODAL HEADER */}
        <div className="px-6 py-4 bg-slate-950/60 border-b border-slate-850 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
              Import Document Content
            </h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-xl transition text-slate-400 hover:text-white cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* MODAL CONTENT */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          
          {/* STEP 1: FILE UPLOAD ZONE */}
          {parseStep === 'upload' && (
            <div className="space-y-4">
              <div 
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed p-10 rounded-2xl text-center space-y-3 cursor-pointer transition duration-200 ${
                  isDragging 
                    ? 'border-indigo-500 bg-indigo-950/30 text-indigo-300 ring-2 ring-indigo-500/20' 
                    : 'border-slate-800 hover:border-indigo-500/50 bg-slate-950/40 hover:bg-slate-950/70 text-slate-400'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf,.docx,.txt"
                  className="hidden"
                />
                
                {isParsing ? (
                  <div className="flex flex-col items-center space-y-2">
                    <div className="h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs font-bold text-slate-400">Parsing document structure...</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-center">
                      <Upload className={`h-8 w-8 transition ${isDragging ? 'text-indigo-300 scale-110' : 'text-indigo-400'}`} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-200">Drag and drop or click to upload resume</p>
                      <p className="text-[10px] text-slate-500 mt-1 font-semibold">Supports PDF, Word (.docx), or plain text (.txt) formats</p>
                    </div>
                  </>
                )}
              </div>

              <div className="p-4 bg-indigo-950/10 border border-indigo-900/20 rounded-xl text-[10px] text-slate-400 leading-relaxed font-semibold">
                🔒 <strong>Local processing guarantee:</strong> File extraction happens 100% locally in your browser sandbox. None of your document data is sent to external servers or APIs.
              </div>
            </div>
          )}

          {/* STEP 2: REVIEW Extracted Fields */}
          {parseStep === 'review' && (
            <div className="space-y-4">
              <div className="p-3 bg-indigo-950/10 border border-indigo-900/30 rounded-xl text-[10px] text-indigo-300 font-bold flex items-center gap-1.5 select-none">
                <Check className="h-4 w-4" />
                Parsed document structure successfully! Review and correct the bucketing below before committing to the editor.
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-500">Full Name</label>
                  <input
                    type="text"
                    value={stagingData.name}
                    onChange={(e) => setStagingData({ ...stagingData, name: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-3 py-2 outline-hidden"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-500">Professional Title</label>
                  <input
                    type="text"
                    value={stagingData.title}
                    onChange={(e) => setStagingData({ ...stagingData, title: e.target.value })}
                    className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-3 py-2 outline-hidden"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-500">Contact Details Line</label>
                <input
                  type="text"
                  value={stagingData.contact}
                  onChange={(e) => setStagingData({ ...stagingData, contact: e.target.value })}
                  className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-3 py-2 outline-hidden"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-500">Profile / Summary</label>
                <textarea
                  rows={2}
                  value={stagingData.summary}
                  onChange={(e) => setStagingData({ ...stagingData, summary: e.target.value })}
                  className="w-full text-xs font-sans rounded-xl border border-slate-850 bg-slate-950 px-3 py-2 outline-hidden"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase text-slate-500">Work Experience</label>
                <textarea
                  rows={4}
                  value={stagingData.experience}
                  onChange={(e) => setStagingData({ ...stagingData, experience: e.target.value })}
                  className="w-full text-xs font-sans rounded-xl border border-slate-850 bg-slate-950 px-3 py-2 outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-500">Core Skills</label>
                  <textarea
                    rows={3}
                    value={stagingData.skills}
                    onChange={(e) => setStagingData({ ...stagingData, skills: e.target.value })}
                    className="w-full text-xs font-sans rounded-xl border border-slate-850 bg-slate-950 px-3 py-2 outline-hidden"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-500">Education Details</label>
                  <textarea
                    rows={3}
                    value={stagingData.education}
                    onChange={(e) => setStagingData({ ...stagingData, education: e.target.value })}
                    className="w-full text-xs font-sans rounded-xl border border-slate-850 bg-slate-950 px-3 py-2 outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: FALLBACK LOW CONFIDENCE SCREEN */}
          {parseStep === 'fallback' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-950/10 border border-amber-900/30 rounded-xl text-[10px] text-amber-400 font-bold flex items-center gap-1.5 select-none">
                <AlertTriangle className="h-4 w-4" />
                No clean layout markers detected. Dux / text parsing density was low. Please review and copy-paste values from the raw text box below.
              </div>

              <div className="grid grid-cols-5 gap-4">
                <div className="col-span-3 space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-500">Extracted Raw Content</label>
                  <textarea
                    readOnly
                    rows={12}
                    value={extractedText}
                    className="w-full text-[10px] font-mono rounded-xl border border-slate-850 bg-slate-950 px-3 py-2 outline-hidden text-slate-400 select-all"
                  />
                </div>

                <div className="col-span-2 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-500">Name</label>
                    <input
                      type="text"
                      placeholder="Type name..."
                      value={stagingData.name}
                      onChange={(e) => setStagingData({ ...stagingData, name: e.target.value })}
                      className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-2 py-1.5 outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-500">Title</label>
                    <input
                      type="text"
                      placeholder="Type title..."
                      value={stagingData.title}
                      onChange={(e) => setStagingData({ ...stagingData, title: e.target.value })}
                      className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-2 py-1.5 outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-500">Skills Staging</label>
                    <textarea
                      rows={3}
                      placeholder="Paste skills list here..."
                      value={stagingData.skills}
                      onChange={(e) => setStagingData({ ...stagingData, skills: e.target.value })}
                      className="w-full text-xs font-sans rounded-xl border border-slate-850 bg-slate-950 px-2 py-1.5 outline-hidden"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-500">Summary Staging</label>
                    <textarea
                      rows={3}
                      placeholder="Paste summary here..."
                      value={stagingData.summary}
                      onChange={(e) => setStagingData({ ...stagingData, summary: e.target.value })}
                      className="w-full text-xs font-sans rounded-xl border border-slate-850 bg-slate-950 px-2 py-1.5 outline-hidden"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 bg-slate-950/60 border-t border-slate-850 flex items-center justify-between">
          <button
            onClick={() => {
              if (parseStep === 'review' || parseStep === 'fallback') {
                setParseStep('upload');
              } else {
                onClose();
              }
            }}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            {parseStep === 'upload' ? 'Cancel' : 'Back to Upload'}
          </button>

          {(parseStep === 'review' || parseStep === 'fallback') && (
            <button
              onClick={handleCommit}
              className="px-5 py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-950/20 border border-indigo-500/30 animate-pulse"
              style={{ animationDuration: '2s' }}
            >
              <Check className="h-4 w-4" />
              <span>Commit to Resume</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
