import { ToolStudioConfig } from './types';
import { marriageBiodataTemplates } from './templates/marriage-biodata';
import { resumeTemplates } from './templates/resume-builder';

const BIODATA_FORM_SCHEMA = [
  {
    id: 'personal',
    title: 'Personal Profile / व्यक्तिगत विवरण',
    fields: [
      { id: 'name', label: 'Full Name / पूरा नाम', type: 'text', bindKey: 'personal.name', placeholder: 'e.g. First Name Last Name' },
      { id: 'dob', label: 'Date of Birth / जन्म तिथि', type: 'date', bindKey: 'personal.dob' },
      { id: 'tob', label: 'Time of Birth / जन्म समय', type: 'text', bindKey: 'personal.tob', placeholder: 'e.g. 08:45 AM' },
      { id: 'pob', label: 'Place of Birth / जन्म स्थान', type: 'text', bindKey: 'personal.pob', placeholder: 'e.g. City, State' },
      { id: 'height', label: 'Height / लंबाई', type: 'text', bindKey: 'personal.height', placeholder: "e.g. 5'11\" (180 cm)" },
      { id: 'complexion', label: 'Complexion / रंग', type: 'text', bindKey: 'personal.complexion', placeholder: 'e.g. Fair / Wheatish' },
      { id: 'photo', label: 'Candidate Photo / मुख्य फोटो', type: 'image', bindKey: 'photoUrl' },
      { id: 'photo2', label: 'Additional Photo 1 / अतिरिक्त फोटो १', type: 'image', bindKey: 'photoUrl2' },
      { id: 'photo3', label: 'Additional Photo 2 / अतिरिक्त फोटो २', type: 'image', bindKey: 'photoUrl3' }
    ]
  },
  {
    id: 'astro',
    title: 'Horoscope Details / ज्योतिष एवं कुंडली विवरण',
    fields: [
      { id: 'header', label: 'Header Text / धार्मिक श्लोक', type: 'select', bindKey: 'religious.header', options: [
        '|| श्री गणेशाय नमः ||',
        '🕉️ ॐ नमः शिवाय 🕉️',
        '🚩 जय श्री राम 🚩',
        '🌺 राधे राधे 🌺',
        '🙏 जय श्री कृष्ण 🙏',
        '🔱 हर हर महादेव 🔱',
        '🪔 शुभ विवाह 🪔'
      ], defaultValue: '|| श्री गणेशाय नमः ||' },
      { id: 'rashi', label: 'Rashi / राशि', type: 'text', bindKey: 'personal.rashi', placeholder: 'e.g. Mithun (Gemini)' },
      { id: 'gothra', label: 'Gothra / गोत्र', type: 'text', bindKey: 'personal.gothra', placeholder: 'e.g. Gothra Name' },
      { id: 'nakshatra', label: 'Nakshatra / नक्षत्र', type: 'text', bindKey: 'personal.nakshatra', placeholder: 'e.g. Nakshatra Name' },
      { id: 'manglik', label: 'Manglik Status / मांगलिक स्थिति', type: 'select', bindKey: 'personal.manglik', options: ['No / नहीं', 'Yes / हाँ', 'Partial / आंशिक', "Don't Know / पता नहीं"], defaultValue: 'No / नहीं' },
      { id: 'gan', label: 'Gan / गण', type: 'text', bindKey: 'personal.gan', placeholder: 'e.g. Dev Gan' },
      { id: 'nadi', label: 'Nadi / नाड़ी', type: 'text', bindKey: 'personal.nadi', placeholder: 'e.g. Madhya Nadi' }
    ]
  },
  {
    id: 'education',
    title: 'Education & Career / शिक्षा एवं व्यवसाय',
    fields: [
      { id: 'education', label: 'Education / शिक्षा', type: 'text', bindKey: 'personal.education', placeholder: 'e.g. B.Tech in Computer Science' },
      { id: 'occupation', label: 'Occupation / व्यवसाय', type: 'text', bindKey: 'personal.occupation', placeholder: 'e.g. Senior Software Engineer' },
      { id: 'income', label: 'Annual Income / वार्षिक आय', type: 'text', bindKey: 'personal.income', placeholder: 'e.g. Annual Salary / Business Income' }
    ]
  },
  {
    id: 'family',
    title: 'Family Members / पारिवारिक सदस्य (Relation Grid)',
    fields: [
      { id: 'rel1_role', label: 'Relation 1 Role / संबंध १', type: 'text', bindKey: 'personal.relation1_role', placeholder: 'e.g. Father / पिता' },
      { id: 'rel1_name', label: 'Relation 1 Name / नाम', type: 'text', bindKey: 'personal.relation1_name', placeholder: 'e.g. Father Name' },
      { id: 'rel1_occ', label: 'Relation 1 Occupation / व्यवसाय', type: 'text', bindKey: 'personal.relation1_occ', placeholder: 'e.g. Occupation' },
      
      { id: 'rel2_role', label: 'Relation 2 Role / संबंध २', type: 'text', bindKey: 'personal.relation2_role', placeholder: 'e.g. Mother / माता' },
      { id: 'rel2_name', label: 'Relation 2 Name / नाम', type: 'text', bindKey: 'personal.relation2_name', placeholder: 'e.g. Mother Name' },
      { id: 'rel2_occ', label: 'Relation 2 Occupation / व्यवसाय', type: 'text', bindKey: 'personal.relation2_occ', placeholder: 'e.g. Homemaker / Profession' },

      { id: 'rel3_role', label: 'Relation 3 Role / संबंध ३', type: 'text', bindKey: 'personal.relation3_role', placeholder: 'e.g. Brother / भाई' },
      { id: 'rel3_name', label: 'Relation 3 Name / नाम', type: 'text', bindKey: 'personal.relation3_name', placeholder: 'e.g. Brother Name' },
      { id: 'rel3_occ', label: 'Relation 3 Occupation / व्यवसाय', type: 'text', bindKey: 'personal.relation3_occ', placeholder: 'e.g. Occupation' },

      { id: 'rel4_role', label: 'Relation 4 Role / संबंध ४', type: 'text', bindKey: 'personal.relation4_role', placeholder: 'e.g. Sister / बहन' },
      { id: 'rel4_name', label: 'Relation 4 Name / नाम', type: 'text', bindKey: 'personal.relation4_name', placeholder: 'e.g. Sister Name' },
      { id: 'rel4_occ', label: 'Relation 4 Occupation / व्यवसाय', type: 'text', bindKey: 'personal.relation4_occ', placeholder: 'e.g. Occupation / Studying' },

      { id: 'rel5_role', label: 'Relation 5 Role / संबंध ५', type: 'text', bindKey: 'personal.relation5_role', placeholder: 'e.g. Relative / संबंध' },
      { id: 'rel5_name', label: 'Relation 5 Name / नाम', type: 'text', bindKey: 'personal.relation5_name', placeholder: 'e.g. Relative Name' },
      { id: 'rel5_occ', label: 'Relation 5 Occupation / व्यवसाय', type: 'text', bindKey: 'personal.relation5_occ', placeholder: 'e.g. Occupation' },

      { id: 'familyType', label: 'Family Values / परिवार का प्रकार', type: 'text', bindKey: 'personal.familyType', placeholder: 'e.g. Nuclear Family' },
      { id: 'nativePlace', label: 'Native Place / मूल निवास स्थान', type: 'text', bindKey: 'personal.nativePlace', placeholder: 'e.g. City, State' }
    ]
  },
  {
    id: 'contact',
    title: 'Contact & Address / संपर्क एवं पता',
    fields: [
      { id: 'phone', label: 'Phone / मोबाइल नंबर', type: 'text', bindKey: 'personal.phone', placeholder: 'e.g. +91 98765 43210' },
      { id: 'email', label: 'Email Address / ईमेल आईडी', type: 'text', bindKey: 'personal.email', placeholder: 'e.g. email@example.com' },
      { id: 'address', label: 'Residential Address / रहने का पता', type: 'textarea', bindKey: 'personal.address', placeholder: 'e.g. Street Address, Area, City, State' },
      { id: 'whatsapp', label: 'WhatsApp Number / व्हाट्सएप', type: 'text', bindKey: 'personal.whatsapp', placeholder: 'e.g. +91 98765 43210' },
      { id: 'instagram', label: 'Instagram / सोशल मीडिया', type: 'text', bindKey: 'personal.instagram', placeholder: 'e.g. @username' }
    ]
  },
  {
    id: 'aboutme',
    title: 'About Me / मेरे बारे में',
    fields: [
      { id: 'aboutMe', label: 'Personal Note / व्यक्तिगत परिचय', type: 'textarea', bindKey: 'personal.aboutMe', placeholder: 'e.g. I am a warm, family-oriented person who values traditions while embracing modern outlook...' }
    ]
  }
] as any[];

const BIODATA_DEFAULT_DATA = {
  'personal.name': 'Priya Sharma',
  'personal.dob': '12 March 1998',
  'personal.tob': '08:45 AM',
  'personal.pob': 'Jaipur, Rajasthan',
  'personal.height': "5'5\" (165 cm)",
  'personal.complexion': 'Fair',
  'personal.rashi': 'Mithun (Gemini)',
  'personal.gothra': 'Kashyap',
  'personal.nakshatra': 'Ardra',
  'personal.manglik': 'No / नहीं',
  'personal.gan': 'Dev Gan',
  'personal.nadi': 'Madhya Nadi',
  'religious.header': '|| श्री गणेशाय नमः ||',
  'personal.education': 'B.Tech in Computer Science, NIT Jaipur',
  'personal.occupation': 'Software Engineer, Infosys',
  'personal.income': '₹8 LPA',
  'personal.relation1_role': 'Father / पिता',
  'personal.relation1_name': 'Rajesh Sharma',
  'personal.relation1_occ': 'Govt. Officer (Retired)',
  'personal.relation2_role': 'Mother / माता',
  'personal.relation2_name': 'Sunita Sharma',
  'personal.relation2_occ': 'Homemaker',
  'personal.relation3_role': 'Brother / भाई',
  'personal.relation3_name': 'Amit Sharma',
  'personal.relation3_occ': 'MBA, Private Sector',
  'personal.relation4_role': 'Sister / बहन',
  'personal.relation4_name': '',
  'personal.relation4_occ': '',
  'personal.relation5_role': '',
  'personal.relation5_name': '',
  'personal.relation5_occ': '',
  'personal.familyType': 'Joint Family / संयुक्त परिवार',
  'personal.nativePlace': 'Jaipur, Rajasthan',
  'personal.phone': '+91 98765 43210',
  'personal.email': 'priya.sharma@email.com',
  'personal.address': '12, Shanti Nagar, Malviya Nagar, Jaipur - 302017',
  'personal.whatsapp': '+91 98765 43210',
  'personal.instagram': '@priya_sharma',
  'personal.aboutMe': 'I am a warm, family-oriented person who values traditions while embracing a modern outlook. I enjoy reading, cooking, and traveling. I am looking for a life partner who is caring, respectful, and values family bonds.',
  'photoUrl': '',
  'photoUrl2': '',
  'photoUrl3': ''
};

const RESUME_FORM_SCHEMA = [
  {
    id: 'personal',
    title: 'Personal Info',
    fields: [
      { id: 'name', label: 'Full Name', type: 'text', bindKey: 'personal.name', placeholder: 'e.g. First Name Last Name' },
      { id: 'title', label: 'Professional Title', type: 'text', bindKey: 'personal.title', placeholder: 'e.g. Senior Software Engineer' },
      { id: 'contactLine', label: 'Contact Header (Single Column)', type: 'text', bindKey: 'personal.contactLine', placeholder: 'e.g. email@example.com  |  +1 (555) 000-0000  |  City, Country' }
    ]
  },
  {
    id: 'summary',
    title: 'Professional Summary',
    fields: [
      { id: 'text', label: 'Profile Summary', type: 'textarea', bindKey: 'resume.summary.text', placeholder: 'e.g. Highly motivated professional...' }
    ]
  },
  {
    id: 'experience',
    title: 'Work Experience',
    fields: [
      { id: 'details', label: 'Experience Details', type: 'textarea', bindKey: 'resume.experience.details', placeholder: 'e.g. Job Title | Company | Dates\n• Accomplishment 1...' }
    ]
  },
  {
    id: 'projects',
    title: 'Featured Projects',
    fields: [
      { id: 'details', label: 'Projects Details', type: 'textarea', bindKey: 'resume.projects.details', placeholder: 'e.g. Project Title | Dates\nDescription of project...' }
    ]
  },
  {
    id: 'certifications',
    title: 'Certifications & Awards',
    fields: [
      { id: 'certs', label: 'Certifications & Awards', type: 'textarea', bindKey: 'resume.certifications', placeholder: 'e.g. AWS Certified Solutions Architect (2023)\nGoogle Cloud Professional (2022)\nEmployee of the Year — Innovate Corp (2021)' }
    ]
  },
  {
    id: 'sidebar',
    title: 'Sidebar Sections (Two Column layout)',
    fields: [
      { id: 'contact', label: 'Sidebar Contact Details', type: 'textarea', bindKey: 'resume.sidebar_contact', placeholder: 'e.g. ✉ email@example.com\n☎ +1 (555) 000-0000' },
      { id: 'skills', label: 'Sidebar Core Skills', type: 'textarea', bindKey: 'resume.sidebar_skills', placeholder: 'e.g. • React\n• Node.js\n• TypeScript' },
      { id: 'education', label: 'Sidebar Education', type: 'textarea', bindKey: 'resume.sidebar_education', placeholder: 'e.g. Stanford University\nMS in Computer Science' },
      { id: 'languages', label: 'Sidebar Languages', type: 'textarea', bindKey: 'resume.sidebar_languages', placeholder: 'e.g. • English (Fluent)' }
    ]
  }
] as any[];

const RESUME_DEFAULT_DATA = {
  'personal.name': 'Alex Johnson',
  'personal.title': 'Senior Full-Stack Engineer',
  'personal.contactLine': 'alex.johnson@email.com  |  +1 (555) 123-4567  |  San Francisco, CA  |  linkedin.com/in/alexjohnson',
  'resume.summary.text': 'Highly motivated Senior Full-Stack Engineer with 7+ years of experience building scalable web applications, cloud-native services, and developer tools. Proven track record of delivering performant, secure products and leading cross-functional engineering teams.',
  'resume.experience.details': 'Senior Software Engineer | TechCorp Inc. | 2021 - Present\n• Architected a microservices platform handling 15M+ API calls/day, reducing latency by 40%.\n• Led a team of 6 engineers in delivering a real-time analytics dashboard adopted by 200+ enterprise clients.\n\nSoftware Engineer | StartupXYZ | 2018 - 2021\n• Built a responsive React + Node.js SaaS application from the ground up, onboarding 10,000+ users in year one.\n• Reduced CI/CD pipeline failures by 60% by implementing automated testing frameworks.',
  'resume.projects.details': 'Open Source CLI Tool — GitHub (2023)\nBuilt a developer productivity CLI with 2,000+ GitHub stars for automating boilerplate generation.\n\nReal-Time Collaboration Editor (2022)\nDesigned a WebSocket-based collaborative editor with conflict resolution using operational transforms.',
  'resume.sidebar_contact': '✉ alex.johnson@email.com\n☎ +1 (555) 123-4567\n📍 San Francisco, CA\n🔗 linkedin.com/in/alexjohnson\n🖥 github.com/alexjohnson',
  'resume.sidebar_skills': '• JavaScript / TypeScript\n• React / Next.js\n• Node.js / Express\n• Python\n• AWS (EC2, S3, Lambda)\n• Docker & Kubernetes\n• PostgreSQL / MongoDB\n• CI/CD Pipelines\n• Git & GitHub',
  'resume.sidebar_education': 'Stanford University\nMS in Computer Science\n(2016 - 2018)\n\nUC Berkeley\nBS in Software Engineering\n(2012 - 2016)',
  'resume.sidebar_languages': '• English (Native)\n• Spanish (Conversational)',
  'resume.certifications': ''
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
