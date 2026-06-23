import { ToolStudioConfig } from './types';
import { marriageBiodataTemplates } from './templates/marriage-biodata';
import { resumeTemplates } from './templates/resume-builder';

const BIODATA_FORM_SCHEMA = [
  {
    id: 'personal',
    title: 'Personal Profile / व्यक्तिगत विवरण',
    fields: [
      { id: 'name', label: 'Full Name / पूरा नाम', type: 'text', bindKey: 'personal.name', placeholder: 'Rajesh Kumar Sharma' },
      { id: 'dob', label: 'Date of Birth / जन्म तिथि', type: 'date', bindKey: 'personal.dob' },
      { id: 'tob', label: 'Time of Birth / जन्म समय', type: 'text', bindKey: 'personal.tob', placeholder: 'e.g. 08:45 AM' },
      { id: 'pob', label: 'Place of Birth / जन्म स्थान', type: 'text', bindKey: 'personal.pob', placeholder: 'Jaipur, Rajasthan' },
      { id: 'height', label: 'Height / लंबाई', type: 'text', bindKey: 'personal.height', placeholder: "e.g. 5'11\" (180 cm)" },
      { id: 'complexion', label: 'Complexion / रंग', type: 'text', bindKey: 'personal.complexion', placeholder: 'e.g. Fair / गेहूंआ' },
      { id: 'rashi', label: 'Rashi / राशि', type: 'text', bindKey: 'personal.rashi', placeholder: 'e.g. Mithun (Gemini)' },
      { id: 'gothra', label: 'Gothra / गोत्र', type: 'text', bindKey: 'personal.gothra', placeholder: 'e.g. Bhargava' },
      { id: 'photo', label: 'Candidate Photo / फोटो अपलोड', type: 'image', bindKey: 'photoUrl' }
    ]
  },
  {
    id: 'astro',
    title: 'Religious & Astro Details / धार्मिक एवं ज्योतिष',
    fields: [
      { id: 'header', label: 'Header Text / धार्मिक श्लोक', type: 'select', bindKey: 'religious.header', options: [
        '|| श्री गणेशाय नमः ||',
        '🕉️ ॐ नमः शिवाय 🕉️',
        '🚩 जय श्री राम 🚩',
        '🌺 राधे राधे 🌺',
        '🙏 जय श्री कृष्ण 🙏',
        '🔱 हर हर महादेव 🔱',
        '🪔 शुभ विवाह 🪔'
      ], defaultValue: '|| श्री गणेशाय नमः ||' }
    ]
  },
  {
    id: 'education',
    title: 'Education & Career / शिक्षा एवं व्यवसाय',
    fields: [
      { id: 'education', label: 'Education / शिक्षा', type: 'text', bindKey: 'personal.education', placeholder: 'B.Tech in Computer Science from IIT Delhi' },
      { id: 'occupation', label: 'Occupation / व्यवसाय', type: 'text', bindKey: 'personal.occupation', placeholder: 'Senior Software Engineer at Amazon' },
      { id: 'income', label: 'Annual Income / वार्षिक आय', type: 'text', bindKey: 'personal.income', placeholder: '₹24 Lakhs per annum' }
    ]
  },
  {
    id: 'family',
    title: 'Family Details / पारिवारिक विवरण',
    fields: [
      { id: 'fatherName', label: "Father's Name / पिता का नाम", type: 'text', bindKey: 'personal.fatherName', placeholder: 'Mr. Devendra Sharma' },
      { id: 'fatherOccupation', label: "Father's Occ / पिता का व्यवसाय", type: 'text', bindKey: 'personal.fatherOccupation', placeholder: 'Retired Government Bank Manager' },
      { id: 'motherName', label: "Mother's Name / माता का नाम", type: 'text', bindKey: 'personal.motherName', placeholder: 'Mrs. Sunita Sharma' },
      { id: 'brothers', label: 'Brothers / भाई', type: 'text', bindKey: 'personal.brothers', placeholder: '1 Younger Brother (Completing MBA)' },
      { id: 'sisters', label: 'Sisters / बहनें', type: 'text', bindKey: 'personal.sisters', placeholder: 'None' },
      { id: 'familyType', label: 'Family Values / परिवार का प्रकार', type: 'text', bindKey: 'personal.familyType', placeholder: 'Nuclear Family (Moderate Values)' },
      { id: 'nativePlace', label: 'Native Place / मूल निवास स्थान', type: 'text', bindKey: 'personal.nativePlace', placeholder: 'Ajmer, Rajasthan' }
    ]
  },
  {
    id: 'contact',
    title: 'Contact & Address / संपर्क एवं पता',
    fields: [
      { id: 'phone', label: 'Phone / मोबाइल नंबर', type: 'text', bindKey: 'personal.phone', placeholder: '+91 98765 43210' },
      { id: 'email', label: 'Email Address / ईमेल आईडी', type: 'text', bindKey: 'personal.email', placeholder: 'rajesh.sharma@example.com' },
      { id: 'address', label: 'Residential Address / रहने का पता', type: 'textarea', bindKey: 'personal.address', placeholder: 'H-402, Shanti Vihar, Malviya Nagar, Jaipur, RJ' }
    ]
  }
] as any[];

const BIODATA_DEFAULT_DATA = {
  'personal.name': 'Rajesh Kumar Sharma',
  'personal.dob': '1995-10-15',
  'personal.tob': '08:45 AM',
  'personal.pob': 'Jaipur, Rajasthan',
  'personal.height': '5\'11" (180 cm)',
  'personal.complexion': 'Fair / गोरा रंग',
  'personal.rashi': 'Mithun (Gemini)',
  'personal.gothra': 'Bhargava',
  'religious.header': '|| श्री गणेशाय नमः ||',
  'personal.education': 'B.Tech in Computer Science from IIT Delhi',
  'personal.occupation': 'Senior Software Engineer at Amazon',
  'personal.income': '₹24 Lakhs per annum',
  'personal.fatherName': 'Mr. Devendra Sharma',
  'personal.fatherOccupation': 'Retired Government Bank Manager',
  'personal.motherName': 'Mrs. Sunita Sharma',
  'personal.brothers': '1 Younger Brother (Completing MBA)',
  'personal.sisters': 'None',
  'personal.familyType': 'Nuclear Family (Moderate Values)',
  'personal.nativePlace': 'Ajmer, Rajasthan',
  'personal.phone': '+91 98765 43210',
  'personal.email': 'rajesh.sharma@example.com',
  'personal.address': 'H-402, Shanti Vihar, Malviya Nagar, Jaipur, Rajasthan',
  'photoUrl': ''
};

const RESUME_FORM_SCHEMA = [
  {
    id: 'personal',
    title: 'Personal Info',
    fields: [
      { id: 'name', label: 'Full Name', type: 'text', bindKey: 'personal.name', placeholder: 'John Doe' },
      { id: 'title', label: 'Professional Title', type: 'text', bindKey: 'personal.title', placeholder: 'Senior Software Engineer' },
      { id: 'contactLine', label: 'Contact Header (Single Column)', type: 'text', bindKey: 'personal.contactLine', placeholder: 'john.doe@email.com  |  +1 (555) 123-4567  |  San Francisco, CA' }
    ]
  },
  {
    id: 'summary',
    title: 'Professional Summary',
    fields: [
      { id: 'text', label: 'Profile Summary', type: 'textarea', bindKey: 'resume.summary.text', placeholder: 'Highly motivated developer...' }
    ]
  },
  {
    id: 'experience',
    title: 'Work Experience',
    fields: [
      { id: 'details', label: 'Experience Details', type: 'textarea', bindKey: 'resume.experience.details', placeholder: 'Job Title | Company | Dates\n• Accomplishment 1...' }
    ]
  },
  {
    id: 'projects',
    title: 'Featured Projects',
    fields: [
      { id: 'details', label: 'Projects Details', type: 'textarea', bindKey: 'resume.projects.details', placeholder: 'Project Title | Dates\nDescription of project...' }
    ]
  },
  {
    id: 'sidebar',
    title: 'Sidebar Sections (Two Column layout)',
    fields: [
      { id: 'contact', label: 'Sidebar Contact Details', type: 'textarea', bindKey: 'resume.sidebar_contact', placeholder: '✉ john.doe@email.com\n☎ +1 (555) 123-4567' },
      { id: 'skills', label: 'Sidebar Core Skills', type: 'textarea', bindKey: 'resume.sidebar_skills', placeholder: '• React\n• Node.js\n• TypeScript' },
      { id: 'education', label: 'Sidebar Education', type: 'textarea', bindKey: 'resume.sidebar_education', placeholder: 'Stanford University\nMS in Computer Science' },
      { id: 'languages', label: 'Sidebar Languages', type: 'textarea', bindKey: 'resume.sidebar_languages', placeholder: '• English (Fluent)' }
    ]
  }
] as any[];

const RESUME_DEFAULT_DATA = {
  'personal.name': 'JOHN DOE',
  'personal.title': 'Senior Software Architect',
  'personal.contactLine': 'john.doe@email.com  |  +1 (555) 123-4567  |  San Francisco, CA  |  github.com/johndoe',
  'resume.summary.text': 'Highly motivated and experienced Software Engineer with 8+ years of expertise in full-stack web applications design, development, and cloud solutions architectures. Proven track record of leading development teams to deliver secure, resilient, and performant digital products.',
  'resume.experience.details': 'Lead Software Architect | Global Tech Solutions Inc. | 2021 - Present\n• Directed the architectural design of a core microservices infrastructure handling 20M+ requests daily, improving response times by 35%.\n• Mentored 8 junior developers and introduced automated testing frameworks, cutting build pipeline failures by 50%.\n\nSoftware Engineer | Innovate Corp | 2018 - 2021\n• Architected and shipped a client-side offline visual engine, boosting engagement metrics by 25% across key user segments.\n• Optimized database query paths and indexes, cutting server latency costs by 15%.',
  'resume.projects.details': 'ToolVines Studio - Unified Drawing Workspace (2026)\nDesigned and deployed a state-of-the-art interactive editor mapping Konva elements and drag transforms, rendering layouts watermark-free.\n\nATS Intelligence Checker (2025)\nBuilt an AI-assisted keyword extraction and match scoring system analyzing cover letters and resume formats against target descriptions.',
  'resume.sidebar_contact': '✉ john.doe@email.com\n☎ +1 (555) 123-4567\n📍 San Francisco, CA\n🔗 linkedin.com/in/johndoe\n🖥 github.com/johndoe',
  'resume.sidebar_skills': '• JavaScript / TypeScript\n• React / Next.js\n• Node.js / Express\n• Konva Canvas Editor\n• Amazon Web Services\n• Docker & Kubernetes\n• CI/CD Pipelines\n• Git Version Control\n• Python & Data Science\n• Go Backend Dev',
  'resume.sidebar_education': 'Stanford University\nMS in Computer Science\n(2016 - 2018)\n\nUC Berkeley\nBS in Engineering\n(2012 - 2016)',
  'resume.sidebar_languages': '• English (Fluent)\n• Hindi (Bilingual)\n• Spanish (Conversational)'
};

export const studioRegistry: Record<string, ToolStudioConfig> = {
  'biodata-maker': {
    toolId: 'biodata-maker',
    formSchema: BIODATA_FORM_SCHEMA,
    templates: marriageBiodataTemplates,
    defaultData: BIODATA_DEFAULT_DATA,
    aiConfig: {
      promptTemplate: 'Generate a short text for marriage biodata based on: {inputs}',
      fieldsToGenerate: [
        { fieldId: 'personal.aboutMe', prompt: 'Write a warm personal summary and expectations for marriage biodata. Language: {lang}' }
      ]
    }
  },
  'resume-builder': {
    toolId: 'resume-builder',
    formSchema: RESUME_FORM_SCHEMA,
    templates: resumeTemplates,
    defaultData: RESUME_DEFAULT_DATA,
    aiConfig: {
      promptTemplate: 'Generate professional resume bullet points or summary based on: {inputs}',
      fieldsToGenerate: [
        { fieldId: 'resume.summary.text', prompt: 'Write a professional summary matching this resume data.' },
        { fieldId: 'resume.experience.details', prompt: 'Draft ATS-friendly work achievement bullet points for these roles.' }
      ]
    }
  }
};

export function getStudioConfig(toolId: string): ToolStudioConfig | null {
  return studioRegistry[toolId] || null;
}

import { CanvasElement } from './types';
import { getAdjustedBiodataElements } from './templates/marriage-biodata';
import { getAdjustedResumeElements } from './templates/resume-builder';

export function getAdjustedElements(
  toolId: string,
  elements: CanvasElement[],
  formData: Record<string, any>,
  width: number,
  height: number
): CanvasElement[] {
  if (toolId === 'biodata-maker') {
    return getAdjustedBiodataElements(elements, formData, width <= 650, height);
  }
  if (toolId === 'resume-builder') {
    return getAdjustedResumeElements(elements, formData, height);
  }
  return elements;
}
