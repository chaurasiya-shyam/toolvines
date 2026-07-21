import { CanvasElement, StudioTemplate } from '../types';

const RESUME_THEMES = [
  // ATS FRIENDLY (6 templates)
  { id: 'ats-classic', name: 'ATS Classic', category: 'ATS Friendly', font: 'Times New Roman', colors: { bg: '#FFFFFF', primary: '#000000', text: '#333333', line: '#000000' }, layout: 'single-column' },
  { id: 'ats-modern', name: 'ATS Modern', category: 'ATS Friendly', font: 'Arial', colors: { bg: '#FFFFFF', primary: '#111111', text: '#444444', line: '#444444' }, layout: 'single-column' },
  { id: 'ats-executive', name: 'ATS Executive', category: 'ATS Friendly', font: 'Georgia', colors: { bg: '#FFFFFF', primary: '#0F1E36', text: '#2D3748', line: '#0F1E36' }, layout: 'single-column' },
  { id: 'ats-finance', name: 'ATS Finance', category: 'ATS Friendly', font: 'Times New Roman', colors: { bg: '#FFFFFF', primary: '#1B365D', text: '#2B2B2B', line: '#1B365D' }, layout: 'single-column' },
  { id: 'ats-analyst', name: 'ATS Analyst', category: 'ATS Friendly', font: 'Arial', colors: { bg: '#FFFFFF', primary: '#2D3748', text: '#4A5568', line: '#2D3748' }, layout: 'single-column' },
  { id: 'ats-simple', name: 'ATS Simple', category: 'ATS Friendly', font: 'Courier New', colors: { bg: '#FFFFFF', primary: '#000000', text: '#222222', line: '#000000' }, layout: 'single-column' },

  // DEVELOPER (7 templates)
  { id: 'software-engineer', name: 'Software Engineer', category: 'Developer', font: 'Helvetica', colors: { bg: '#FAFAFA', primary: '#0B66C3', text: '#2E2E2E', line: '#E2E8F0', sidebarBg: '#F1F5F9' }, layout: 'two-column' },
  { id: 'full-stack-developer', name: 'Full Stack Developer', category: 'Developer', font: 'Arial', colors: { bg: '#FFFFFF', primary: '#0284C7', text: '#1E293B', line: '#E2E8F0', sidebarBg: '#F8FAFC' }, layout: 'two-column' },
  { id: 'backend-engineer', name: 'Backend Engineer', category: 'Developer', font: 'Consolas', colors: { bg: '#FAFAFA', primary: '#16A34A', text: '#1F2937', line: '#E5E7EB', sidebarBg: '#F3F4F6' }, layout: 'two-column' },
  { id: 'frontend-engineer', name: 'Frontend Engineer', category: 'Developer', font: 'Helvetica', colors: { bg: '#FFFFFF', primary: '#7C3AED', text: '#1F2937', line: '#F3F4F6', sidebarBg: '#FAF5FF' }, layout: 'two-column' },
  { id: 'cloud-architect', name: 'Cloud Architect', category: 'Developer', font: 'Arial', colors: { bg: '#FAFAFA', primary: '#0369A1', text: '#1F2937', line: '#E5E7EB', sidebarBg: '#F0F9FF' }, layout: 'two-column' },
  { id: 'devops-engineer', name: 'DevOps Engineer', category: 'Developer', font: 'Consolas', colors: { bg: '#FFFFFF', primary: '#EA580C', text: '#111827', line: '#F3F4F6', sidebarBg: '#FFF7ED' }, layout: 'two-column' },
  { id: 'data-scientist', name: 'Data Scientist', category: 'Developer', font: 'Georgia', colors: { bg: '#FAFAFA', primary: '#0D9488', text: '#111827', line: '#E5E7EB', sidebarBg: '#F0FDFA' }, layout: 'two-column' },

  // BUSINESS (6 templates)
  { id: 'consultant', name: 'Consultant', category: 'Business', font: 'Georgia', colors: { bg: '#FFFFFF', primary: '#1E3A8A', text: '#374151', line: '#1E3A8A' }, layout: 'single-column' },
  { id: 'manager', name: 'Manager', category: 'Business', font: 'Times New Roman', colors: { bg: '#FFFFFF', primary: '#7F1D1D', text: '#1F2937', line: '#7F1D1D' }, layout: 'single-column' },
  { id: 'analyst', name: 'Analyst', category: 'Business', font: 'Arial', colors: { bg: '#FFFFFF', primary: '#0369A1', text: '#1F2937', line: '#0369A1' }, layout: 'single-column' },
  { id: 'corporate-recruiter', name: 'Corporate Recruiter', category: 'Business', font: 'Helvetica', colors: { bg: '#FFFFFF', primary: '#0F766E', text: '#1F2937', line: '#0F766E' }, layout: 'single-column' },
  { id: 'hr-business-partner', name: 'HR Business Partner', category: 'Business', font: 'Georgia', colors: { bg: '#FFFFFF', primary: '#B45309', text: '#1F2937', line: '#B45309' }, layout: 'single-column' },
  { id: 'sales-executive', name: 'Sales Executive', category: 'Business', font: 'Arial', colors: { bg: '#FFFFFF', primary: '#BE123C', text: '#1F2937', line: '#BE123C' }, layout: 'single-column' },

  // CREATIVE (6 templates)
  { id: 'uiux-designer', name: 'UI/UX Designer', category: 'Creative', font: 'Helvetica', colors: { bg: '#FDFDFD', primary: '#EC4899', text: '#1F2937', line: '#F3F4F6', sidebarBg: '#FFF1F2' }, layout: 'two-column' },
  { id: 'graphic-designer', name: 'Graphic Designer', category: 'Creative', font: 'Arial', colors: { bg: '#FFFFFF', primary: '#F59E0B', text: '#1E293B', line: '#E2E8F0', sidebarBg: '#FFFBEB' }, layout: 'two-column' },
  { id: 'content-creator', name: 'Content Creator', category: 'Creative', font: 'Helvetica', colors: { bg: '#FDFDFD', primary: '#F43F5E', text: '#1E293B', line: '#F3F4F6', sidebarBg: '#FFF1F2' }, layout: 'two-column' },
  { id: 'marketing-coordinator', name: 'Marketing Coordinator', category: 'Creative', font: 'Georgia', colors: { bg: '#FFFFFF', primary: '#06B6D4', text: '#1E293B', line: '#E2E8F0', sidebarBg: '#ECFEFF' }, layout: 'two-column' },
  { id: 'creative-director', name: 'Creative Director', category: 'Creative', font: 'Arial', colors: { bg: '#FFFFFF', primary: '#6366F1', text: '#1E293B', line: '#E2E8F0', sidebarBg: '#EEF2FF' }, layout: 'two-column' },
  { id: 'copywriter', name: 'Copywriter', category: 'Creative', font: 'Georgia', colors: { bg: '#FFFFFF', primary: '#84CC16', text: '#1E293B', line: '#E2E8F0', sidebarBg: '#F7FEE7' }, layout: 'two-column' },

  // EXECUTIVE (5 templates)
  { id: 'director', name: 'Director', category: 'Executive', font: 'Georgia', colors: { bg: '#FFFFFF', primary: '#0F1E36', text: '#2D3748', line: '#D4AF37' }, layout: 'single-column' },
  { id: 'vp-operations', name: 'VP of Operations', category: 'Executive', font: 'Times New Roman', colors: { bg: '#FFFFFF', primary: '#1C3144', text: '#2D3748', line: '#AF9150' }, layout: 'single-column' },
  { id: 'leadership-chief-of-staff', name: 'Chief of Staff', category: 'Executive', font: 'Georgia', colors: { bg: '#FFFFFF', primary: '#2D3142', text: '#2D3748', line: '#B0A8A4' }, layout: 'single-column' },
  { id: 'executive-board-member', name: 'Board Member', category: 'Executive', font: 'Times New Roman', colors: { bg: '#FFFFFF', primary: '#2C3539', text: '#2B2B2B', line: '#A48050' }, layout: 'single-column' },
  { id: 'general-manager', name: 'General Manager', category: 'Executive', font: 'Arial', colors: { bg: '#FFFFFF', primary: '#343A40', text: '#2D3748', line: '#868E96' }, layout: 'single-column' }
] as const;

export function buildResumeElements(theme: typeof RESUME_THEMES[number]): CanvasElement[] {
  const width = 800;
  const height = 1100;
  
  const elements: CanvasElement[] = [];

  // Background
  elements.push({
    id: 'background',
    type: 'shape',
    name: 'Background',
    locked: true,
    styles: {
      x: 0,
      y: 0,
      width,
      height,
      fill: theme.colors.bg,
      shapeType: 'rect'
    }
  });

  if (theme.layout === 'single-column') {
    // ────────── SINGLE COLUMN LAYOUT ──────────
    // Header Section
    elements.push({
      id: 'candidate-name',
      type: 'text',
      name: 'Full Name',
      bindKey: 'personal.name',
      text: 'FIRSTNAME LASTNAME',
      styles: {
        x: 50,
        y: 50,
        width: width - 100,
        height: 35,
        fontSize: 26,
        fontWeight: 'bold',
        align: 'center',
        fill: theme.colors.primary,
        fontFamily: theme.font
      }
    });

    elements.push({
      id: 'candidate-title',
      type: 'text',
      name: 'Professional Title',
      bindKey: 'personal.title',
      text: 'Senior Software Architect',
      styles: {
        x: 50,
        y: 85,
        width: width - 100,
        height: 20,
        fontSize: 14,
        align: 'center',
        fill: theme.colors.text,
        fontFamily: theme.font,
        fontStyle: 'italic'
      }
    });

    // Contact Details Line
    elements.push({
      id: 'candidate-contact',
      type: 'text',
      name: 'Contact Information',
      bindKey: 'personal.contactLine',
      text: 'email@example.com  |  +1 (555) 000-0000  |  City, Country  |  github.com/user',
      styles: {
        x: 50,
        y: 110,
        width: width - 100,
        height: 20,
        fontSize: 10,
        align: 'center',
        fill: theme.colors.text,
        fontFamily: theme.font
      }
    });

    // Divider Line
    elements.push({
      id: 'header-divider',
      type: 'shape',
      name: 'Header Divider',
      styles: {
        x: 50,
        y: 135,
        width: width - 100,
        height: theme.category === 'Executive' ? 2 : 1,
        fill: theme.colors.line,
        shapeType: 'rect'
      }
    });

    // Resume sections
    const sections = [
      { title: 'PROFESSIONAL SUMMARY', y: 155, height: 80, bindKey: 'summary.text', text: 'Highly motivated and experienced Software Engineer with 8+ years of expertise in full-stack web applications design, development, and cloud solutions architectures. Proven track record of leading development teams to deliver secure, resilient, and performant digital products.' },
      { title: 'PROFESSIONAL EXPERIENCE', y: 255, height: 420, bindKey: 'experience.details', text: 'Lead Software Architect | Global Tech Solutions Inc. | 2021 - Present\n• Directed the architectural design of a core microservices infrastructure handling 20M+ requests daily, improving response times by 35%.\n• Mentored 8 junior developers and introduced automated testing frameworks, cutting build pipeline failures by 50%.\n\nSoftware Engineer | Innovate Corp | 2018 - 2021\n• Architected and shipped a client-side offline visual engine, boosting engagement metrics by 25% across key user segments.\n• Optimized database query paths and indexes, cutting server latency costs by 15%.' },
      { title: 'CORE PROJECTS', y: 695, height: 180, bindKey: 'projects.details', text: 'ToolVines Studio - Unified Drawing Workspace (2026)\nDesigned and deployed a state-of-the-art interactive editor mapping Konva elements and drag transforms, rendering layouts watermark-free.\n\nATS Intelligence Checker (2025)\nBuilt an AI-assisted keyword extraction and match scoring system analyzing cover letters and resume formats against target descriptions.' },
      { title: 'EDUCATION & SKILLS', y: 895, height: 140, bindKey: 'education_skills.details', text: 'Education:\nMaster of Science in Computer Science | Stanford University (2016 - 2018)\nBachelor of Science in Engineering | UC Berkeley (2012 - 2016)\n\nSkills:\nLanguages: JavaScript, TypeScript, Go, Python, SQL, HTML/CSS\nFrameworks & Libraries: React, Node.js, Next.js, Konva, TailwindCSS, Express\nCloud & Operations: AWS (S3, EC2, Lambda), Docker, CI/CD Pipelines, Git' },
      { title: 'CERTIFICATIONS & AWARDS', y: 1045, height: 100, bindKey: 'certifications', text: '• AWS Certified Solutions Architect (2023)\n• Google Cloud Professional Cloud Architect (2022)\n• Certified ScrumMaster (CSM) — Scrum Alliance (2021)' }
    ];

    sections.forEach((sec, idx) => {
      // Section title
      elements.push({
        id: `sec-title-${idx}`,
        type: 'text',
        name: `${sec.title} Header`,
        text: sec.title,
        styles: {
          x: 50,
          y: sec.y,
          width: width - 100,
          height: 20,
          fontSize: 12,
          fontWeight: 'bold',
          fill: theme.colors.primary,
          fontFamily: theme.font
        }
      });

      // Section underline
      elements.push({
        id: `sec-line-${idx}`,
        type: 'shape',
        name: `${sec.title} Divider`,
        styles: {
          x: 50,
          y: sec.y + 18,
          width: width - 100,
          height: 1,
          fill: theme.colors.line,
          shapeType: 'rect'
        }
      });

      // Section body text
      elements.push({
        id: `sec-val-${sec.bindKey}`,
        type: 'text',
        name: `${sec.title} Content`,
        bindKey: `resume.${sec.bindKey}`,
        text: sec.text,
        styles: {
          x: 50,
          y: sec.y + 28,
          width: width - 100,
          height: sec.height - 28,
          fontSize: 10,
          fill: theme.colors.text,
          fontFamily: theme.font,
          lineHeight: 1.4
        }
      });
    });

  } else {
    // ────────── TWO COLUMN LAYOUT ──────────
    // Sidebar background
    const sidebarWidth = 260;
    elements.push({
      id: 'sidebar-bg',
      type: 'shape',
      name: 'Sidebar Background',
      locked: true,
      styles: {
        x: 0,
        y: 0,
        width: sidebarWidth,
        height,
        fill: theme.colors.sidebarBg || '#F8FAFC',
        shapeType: 'rect'
      }
    });

    // Vertical Divider line
    elements.push({
      id: 'vertical-divider',
      type: 'shape',
      name: 'Vertical Divider',
      styles: {
        x: sidebarWidth,
        y: 0,
        width: 1,
        height,
        fill: theme.colors.line,
        shapeType: 'rect'
      }
    });

    // ─── LEFT COLUMN (Sidebar) ───
    // Contact Header
    elements.push({
      id: 'side-contact-hdr',
      type: 'text',
      name: 'Contact Header',
      text: 'CONTACT',
      styles: {
        x: 30,
        y: 60,
        width: sidebarWidth - 60,
        height: 20,
        fontSize: 12,
        fontWeight: 'bold',
        fill: theme.colors.primary,
        fontFamily: theme.font
      }
    });

    // Contact Details
    elements.push({
      id: 'side-contact-val',
      type: 'text',
      name: 'Contact Details',
      bindKey: 'resume.sidebar_contact',
      text: '✉ email@example.com\n☎ +1 (555) 000-0000\n📍 City, Country\n🔗 linkedin.com/in/user\n🖥 github.com/user',
      styles: {
        x: 30,
        y: 85,
        width: sidebarWidth - 60,
        height: 120,
        fontSize: 9,
        fill: theme.colors.text,
        fontFamily: theme.font,
        lineHeight: 1.5
      }
    });

    // Skills Header
    elements.push({
      id: 'side-skills-hdr',
      type: 'text',
      name: 'Skills Header',
      text: 'CORE SKILLS',
      styles: {
        x: 30,
        y: 220,
        width: sidebarWidth - 60,
        height: 20,
        fontSize: 12,
        fontWeight: 'bold',
        fill: theme.colors.primary,
        fontFamily: theme.font
      }
    });

    // Skills List
    elements.push({
      id: 'side-skills-val',
      type: 'text',
      name: 'Skills List',
      bindKey: 'resume.sidebar_skills',
      text: '• JavaScript / TypeScript\n• React / Next.js\n• Node.js / Express\n• Konva Canvas Editor\n• Amazon Web Services\n• Docker & Kubernetes\n• CI/CD Pipelines\n• Git Version Control\n• Python & Data Science\n• Go Backend Dev',
      styles: {
        x: 30,
        y: 245,
        width: sidebarWidth - 60,
        height: 220,
        fontSize: 9.5,
        fill: theme.colors.text,
        fontFamily: theme.font,
        lineHeight: 1.6
      }
    });

    // Education Header
    elements.push({
      id: 'side-edu-hdr',
      type: 'text',
      name: 'Education Header',
      text: 'EDUCATION',
      styles: {
        x: 30,
        y: 480,
        width: sidebarWidth - 60,
        height: 20,
        fontSize: 12,
        fontWeight: 'bold',
        fill: theme.colors.primary,
        fontFamily: theme.font
      }
    });

    // Education details
    elements.push({
      id: 'side-edu-val',
      type: 'text',
      name: 'Education List',
      bindKey: 'resume.sidebar_education',
      text: 'Stanford University\nMS in Computer Science\n(2016 - 2018)\n\nUC Berkeley\nBS in Engineering\n(2012 - 2016)',
      styles: {
        x: 30,
        y: 505,
        width: sidebarWidth - 60,
        height: 150,
        fontSize: 9,
        fill: theme.colors.text,
        fontFamily: theme.font,
        lineHeight: 1.4
      }
    });

    // Languages Header
    elements.push({
      id: 'side-lang-hdr',
      type: 'text',
      name: 'Languages Header',
      text: 'LANGUAGES',
      styles: {
        x: 30,
        y: 670,
        width: sidebarWidth - 60,
        height: 20,
        fontSize: 12,
        fontWeight: 'bold',
        fill: theme.colors.primary,
        fontFamily: theme.font
      }
    });

    // Languages details
    elements.push({
      id: 'side-lang-val',
      type: 'text',
      name: 'Languages List',
      bindKey: 'resume.sidebar_languages',
      text: '• English (Fluent)\n• Hindi (Bilingual)\n• Spanish (Conversational)',
      styles: {
        x: 30,
        y: 695,
        width: sidebarWidth - 60,
        height: 80,
        fontSize: 9,
        fill: theme.colors.text,
        fontFamily: theme.font,
        lineHeight: 1.4
      }
    });

    // ─── RIGHT COLUMN (Main Content) ───
    const rightColX = sidebarWidth + 35;
    const rightColWidth = width - rightColX - 35;

    // Candidate Name
    elements.push({
      id: 'candidate-name-twocol',
      type: 'text',
      name: 'Candidate Name',
      bindKey: 'personal.name',
      text: 'FIRSTNAME LASTNAME',
      styles: {
        x: rightColX,
        y: 60,
        width: rightColWidth,
        height: 40,
        fontSize: 32,
        fontWeight: 'bold',
        fill: theme.colors.primary,
        fontFamily: theme.font
      }
    });

    // Candidate Title
    elements.push({
      id: 'candidate-title-twocol',
      type: 'text',
      name: 'Candidate Title',
      bindKey: 'personal.title',
      text: 'Senior Software Architect',
      styles: {
        x: rightColX,
        y: 105,
        width: rightColWidth,
        height: 25,
        fontSize: 16,
        fill: theme.colors.primary,
        fontFamily: theme.font,
        fontStyle: 'italic',
        opacity: 0.8
      }
    });

    // Divider Line Right Column
    elements.push({
      id: 'right-header-divider',
      type: 'shape',
      name: 'Right Header Divider',
      styles: {
        x: rightColX,
        y: 135,
        width: rightColWidth,
        height: 1,
        fill: theme.colors.line,
        shapeType: 'rect'
      }
    });

    // Summary, Experience, Projects
    const mainSections = [
      { title: 'PROFESSIONAL SUMMARY', y: 155, height: 95, bindKey: 'summary.text', text: 'Highly motivated and experienced Software Engineer with 8+ years of expertise in full-stack web applications design, development, and cloud solutions architectures. Proven track record of leading development teams to deliver secure, resilient, and performant digital products.' },
      { title: 'WORK EXPERIENCE', y: 270, height: 420, bindKey: 'experience.details', text: 'Lead Software Architect | Global Tech Solutions Inc. | 2021 - Present\n• Directed the architectural design of a core microservices infrastructure handling 20M+ requests daily, improving response times by 35%.\n• Mentored 8 junior developers and introduced automated testing frameworks, cutting build pipeline failures by 50%.\n\nSoftware Engineer | Innovate Corp | 2018 - 2021\n• Architected and shipped a client-side offline visual engine, boosting engagement metrics by 25% across key user segments.\n• Optimized database query paths and indexes, cutting server latency costs by 15%.' },
      { title: 'FEATURED PROJECTS', y: 710, height: 200, bindKey: 'projects.details', text: 'ToolVines Studio - Reusable Editor Engine (2026)\nDesigned and deployed a state-of-the-art interactive editor mapping Konva elements, enabling zoom, pan, distribution, and layering overlays.\n\nATS Intelligence Checker (2025)\nBuilt an AI-assisted keyword extraction and match scoring system analyzing cover letters and resume formats against target descriptions.' },
      { title: 'CERTIFICATIONS & AWARDS', y: 935, height: 100, bindKey: 'certifications', text: '• AWS Certified Solutions Architect (2023)\n• Google Cloud Professional Cloud Architect (2022)' }
    ];

    mainSections.forEach((sec, idx) => {
      // Section header
      elements.push({
        id: `main-sec-title-${idx}`,
        type: 'text',
        name: `Main Section ${idx} Header`,
        text: sec.title,
        styles: {
          x: rightColX,
          y: sec.y,
          width: rightColWidth,
          height: 20,
          fontSize: 12,
          fontWeight: 'bold',
          fill: theme.colors.primary,
          fontFamily: theme.font
        }
      });

      // Section divider line
      elements.push({
        id: `main-sec-line-${idx}`,
        type: 'shape',
        name: `Main Section ${idx} Line`,
        styles: {
          x: rightColX,
          y: sec.y + 18,
          width: rightColWidth,
          height: 1,
          fill: theme.colors.line,
          shapeType: 'rect'
        }
      });

      // Section body content
      elements.push({
        id: `main-sec-val-${sec.bindKey}`,
        type: 'text',
        name: `Main Section ${idx} Content`,
        bindKey: `resume.${sec.bindKey}`,
        text: sec.text,
        styles: {
          x: rightColX,
          y: sec.y + 28,
          width: rightColWidth,
          height: sec.height - 28,
          fontSize: 10,
          fill: theme.colors.text,
          fontFamily: theme.font,
          lineHeight: 1.4
        }
      });
    });
  }

  return elements;
}

function estimateTextHeight(text: string, width: number, fontSize: number, lineHeight: number = 1.4): number {
  if (!text) return 0;
  const lines = text.split('\n');
  let totalLines = 0;
  const charWidth = fontSize * 0.52;
  const charsPerLine = Math.max(10, Math.floor(width / charWidth));

  lines.forEach(line => {
    if (line.length === 0) {
      totalLines += 1;
    } else {
      totalLines += Math.ceil(line.length / charsPerLine);
    }
  });

  return totalLines * fontSize * lineHeight;
}

export function getAdjustedResumeElements(
  elements: CanvasElement[],
  formData: Record<string, any>,
  templateHeight: number
): CanvasElement[] {
  const hasResume = elements.some(el => el.id === 'candidate-name' || el.id === 'candidate-name-twocol');
  if (!hasResume) return elements;

  const adjusted = elements.map(el => {
    if (el.id === 'background' || el.id === 'sidebar-bg' || el.id === 'vertical-divider') {
      return {
        ...el,
        styles: {
          ...el.styles,
          height: templateHeight
        }
      };
    }
    return { ...el, styles: { ...el.styles } };
  });
  const isTwoColumn = adjusted.some(el => el.id === 'sidebar-bg');

  if (isTwoColumn) {
    const sidebarWidth = 260;
    const rightColX = sidebarWidth + 35;
    const rightColWidth = 800 - rightColX - 35;

    const sidebarSecs = [
      { id: 'contact', titleHdrId: 'side-contact-hdr', valId: 'side-contact-val', bindKey: 'resume.sidebar_contact', fontSize: 9, lineHeight: 1.5 },
      { id: 'skills', titleHdrId: 'side-skills-hdr', valId: 'side-skills-val', bindKey: 'resume.sidebar_skills', fontSize: 9.5, lineHeight: 1.6 },
      { id: 'education', titleHdrId: 'side-edu-hdr', valId: 'side-edu-val', bindKey: 'resume.sidebar_education', fontSize: 9, lineHeight: 1.4 },
      { id: 'languages', titleHdrId: 'side-lang-hdr', valId: 'side-lang-val', bindKey: 'resume.sidebar_languages', fontSize: 9, lineHeight: 1.4 }
    ];

    let currentSideY = 60;
    sidebarSecs.forEach(sec => {
      const text = formData[sec.bindKey] || '';
      const visible = text.trim() !== '';

      const hdrEl = adjusted.find(el => el.id === sec.titleHdrId);
      const valEl = adjusted.find(el => el.id === sec.valId);

      if (!visible) {
        if (hdrEl) hdrEl.visible = false;
        if (valEl) valEl.visible = false;
        return;
      }

      if (hdrEl) {
        hdrEl.visible = true;
        if (!hdrEl.isDragged) hdrEl.styles.y = currentSideY;
      }
      if (valEl) {
        valEl.visible = true;
        if (!valEl.isDragged) valEl.styles.y = currentSideY + 25;
        valEl.text = text;
        const textHeight = estimateTextHeight(text, sidebarWidth - 60, sec.fontSize, sec.lineHeight);
        if (!valEl.isDragged) valEl.styles.height = textHeight;
        currentSideY += 25 + textHeight + 30;
      }
    });

    const mainSecs = [
      { idx: 0, bindKey: 'resume.summary.text', titleId: 'main-sec-title-0', lineId: 'main-sec-line-0', valId: 'main-sec-val-summary.text' },
      { idx: 1, bindKey: 'resume.experience.details', titleId: 'main-sec-title-1', lineId: 'main-sec-line-1', valId: 'main-sec-val-experience.details' },
      { idx: 2, bindKey: 'resume.projects.details', titleId: 'main-sec-title-2', lineId: 'main-sec-line-2', valId: 'main-sec-val-projects.details' },
      { idx: 3, bindKey: 'resume.certifications', titleId: 'main-sec-title-3', lineId: 'main-sec-line-3', valId: 'main-sec-val-certifications' }
    ];

    let currentMainY = 155;
    mainSecs.forEach(sec => {
      const text = formData[sec.bindKey] || '';
      const visible = text.trim() !== '';

      const titleEl = adjusted.find(el => el.id === sec.titleId);
      const lineEl = adjusted.find(el => el.id === sec.lineId);
      const valEl = adjusted.find(el => el.id === sec.valId);

      if (!visible) {
        if (titleEl) titleEl.visible = false;
        if (lineEl) lineEl.visible = false;
        if (valEl) valEl.visible = false;
        return;
      }

      if (titleEl) {
        titleEl.visible = true;
        if (!titleEl.isDragged) titleEl.styles.y = currentMainY;
      }
      if (lineEl) {
        lineEl.visible = true;
        if (!lineEl.isDragged) lineEl.styles.y = currentMainY + 18;
      }
      if (valEl) {
        valEl.visible = true;
        if (!valEl.isDragged) valEl.styles.y = currentMainY + 28;
        valEl.text = text;
        const textHeight = estimateTextHeight(text, rightColWidth, 10, 1.4);
        if (!valEl.isDragged) valEl.styles.height = textHeight;
        currentMainY += 28 + textHeight + 25;
      }
    });

  } else {
    const contentWidth = 800 - 100;
    const sections = [
      { idx: 0, bindKey: 'resume.summary.text', titleId: 'sec-title-0', lineId: 'sec-line-0', valId: 'sec-val-summary.text' },
      { idx: 1, bindKey: 'resume.experience.details', titleId: 'sec-title-1', lineId: 'sec-line-1', valId: 'sec-val-experience.details' },
      { idx: 2, bindKey: 'resume.projects.details', titleId: 'sec-title-2', lineId: 'sec-line-2', valId: 'sec-val-projects.details' },
      { idx: 3, bindKey: 'resume.education_skills.details', titleId: 'sec-title-3', lineId: 'sec-line-3', valId: 'sec-val-education_skills.details' },
      { idx: 4, bindKey: 'resume.certifications', titleId: 'sec-title-4', lineId: 'sec-line-4', valId: 'sec-val-certifications' }
    ];

    let currentY = 155;
    sections.forEach(sec => {
      let text = '';
      if (sec.idx === 3) {
        const userDirect = formData['resume.education_skills.details'] || '';
        if (userDirect.trim()) {
          text = userDirect;
        } else {
          const edu = formData['resume.sidebar_education'] || '';
          const skills = formData['resume.sidebar_skills'] || '';
          if (edu) text += `Education:\n${edu.trim()}\n\n`;
          if (skills) text += `Skills:\n${skills.trim()}`;
        }
      } else {
        text = formData[sec.bindKey] || '';
      }

      const visible = text.trim() !== '';

      const titleEl = adjusted.find(el => el.id === sec.titleId);
      const lineEl = adjusted.find(el => el.id === sec.lineId);
      const valEl = adjusted.find(el => el.id === sec.valId);

      if (!visible) {
        if (titleEl) titleEl.visible = false;
        if (lineEl) lineEl.visible = false;
        if (valEl) valEl.visible = false;
        return;
      }

      if (titleEl) {
        titleEl.visible = true;
        if (!titleEl.isDragged) titleEl.styles.y = currentY;
      }
      if (lineEl) {
        lineEl.visible = true;
        if (!lineEl.isDragged) lineEl.styles.y = currentY + 18;
      }
      if (valEl) {
        valEl.visible = true;
        if (!valEl.isDragged) valEl.styles.y = currentY + 28;
        valEl.text = text;
        const textHeight = estimateTextHeight(text, contentWidth, 10, 1.4);
        if (!valEl.isDragged) valEl.styles.height = textHeight;
        currentY += 28 + textHeight + 25;
      }
    });
  }

  return adjusted;
}

export const resumeTemplates: StudioTemplate[] = RESUME_THEMES.map(theme => {
  return {
    id: theme.id,
    name: theme.name,
    category: theme.category,
    width: 800,
    height: 1100,
    elements: buildResumeElements(theme)
  };
});
