import { CanvasElement, StudioTemplate } from '../types';

interface ThemeConfig {
  id: string;
  name: string;
  category: 'Traditional' | 'Modern' | 'Family-Oriented' | 'Mobile Friendly';
  bg: string;
  border: string;
  primaryText: string;
  secondaryText: string;
  accent: string;
  fontFamily: string;
  borderWidth: number;
  symbol: string;
  isMobile?: boolean;
}

const BIODATA_THEMES: ThemeConfig[] = [
  // TRADITIONAL
  { id: 'ganesha-premium', name: 'Ganesha Premium', category: 'Traditional', bg: '#FFFDF0', border: '#B8336A', primaryText: '#5C1A37', secondaryText: '#300D1E', accent: '#D4AF37', fontFamily: 'Georgia', borderWidth: 6, symbol: 'ganesha' },
  { id: 'royal-indian', name: 'Royal Indian', category: 'Traditional', bg: '#FDF7E7', border: '#800020', primaryText: '#800020', secondaryText: '#7B3F00', accent: '#D4AF37', fontFamily: 'Georgia', borderWidth: 6, symbol: '🌺' },
  { id: 'hindu-traditional', name: 'Hindu Traditional', category: 'Traditional', bg: '#FFF5EE', border: '#E2583E', primaryText: '#D9381E', secondaryText: '#4A3B32', accent: '#FF8C00', fontFamily: 'Garamond', borderWidth: 5, symbol: '🕉️' },
  { id: 'premium-wedding-card', name: 'Premium Wedding Card', category: 'Traditional', bg: '#FFF8DC', border: '#8B0000', primaryText: '#8B0000', secondaryText: '#4E3629', accent: '#C5A059', fontFamily: 'Times New Roman', borderWidth: 7, symbol: '🪔' },
  { id: 'sanskrit-theme', name: 'Sanskrit Theme', category: 'Traditional', bg: '#FCF5E5', border: '#A0522D', primaryText: '#8B4513', secondaryText: '#3E2723', accent: '#CD853F', fontFamily: 'Georgia', borderWidth: 4, symbol: '🔱' },
  { id: 'golden-mandala', name: 'Golden Mandala', category: 'Traditional', bg: '#FFFDF6', border: '#B8860B', primaryText: '#996515', secondaryText: '#5A4D41', accent: '#FFD700', fontFamily: 'Times New Roman', borderWidth: 6, symbol: '✨' },
  { id: 'temple-theme', name: 'Temple Theme', category: 'Traditional', bg: '#FFF9E6', border: '#CD5C5C', primaryText: '#B22222', secondaryText: '#4B3621', accent: '#E5A93C', fontFamily: 'Georgia', borderWidth: 5, symbol: '🚩' },
  { id: 'traditional-saffron', name: 'Traditional Saffron', category: 'Traditional', bg: '#FFF5EB', border: '#FF6F00', primaryText: '#E65100', secondaryText: '#3E2723', accent: '#FFB300', fontFamily: 'Garamond', borderWidth: 5, symbol: '🕉️' },
  { id: 'shubh-vivah-maroon', name: 'Shubh Vivah Maroon', category: 'Traditional', bg: '#FFFBF7', border: '#700010', primaryText: '#700010', secondaryText: '#4E2F2F', accent: '#C59B27', fontFamily: 'Times New Roman', borderWidth: 6, symbol: '🪔' },
  { id: 'golden-floral', name: 'Golden Floral', category: 'Traditional', bg: '#FFFDF9', border: '#AA7C11', primaryText: '#8B6508', secondaryText: '#554433', accent: '#ECC360', fontFamily: 'Georgia', borderWidth: 5, symbol: '🌺' },
  { id: 'classic-crimson', name: 'Classic Crimson', category: 'Traditional', bg: '#FFF4F4', border: '#990000', primaryText: '#990000', secondaryText: '#4A2A2A', accent: '#D4AF37', fontFamily: 'Times New Roman', borderWidth: 6, symbol: '✨' },
  
  // MODERN
  { id: 'elegant-white', name: 'Elegant White', category: 'Modern', bg: '#FFFFFF', border: '#1A1A1A', primaryText: '#1A1A1A', secondaryText: '#4A4A4A', accent: '#707070', fontFamily: 'Arial', borderWidth: 3, symbol: '💠' },
  { id: 'luxury-gold', name: 'Luxury Gold', category: 'Modern', bg: '#FAFAF7', border: '#D4AF37', primaryText: '#2C2C2C', secondaryText: '#5C5C5C', accent: '#D4AF37', fontFamily: 'Georgia', borderWidth: 4, symbol: '✨' },
  { id: 'premium-black', name: 'Premium Black', category: 'Modern', bg: '#1C1C1E', border: '#D4AF37', primaryText: '#FAFAFA', secondaryText: '#D1D1D6', accent: '#D4AF37', fontFamily: 'Helvetica', borderWidth: 4, symbol: '✦' },
  { id: 'corporate-style', name: 'Corporate Style', category: 'Modern', bg: '#F8F9FA', border: '#0F2C59', primaryText: '#0F2C59', secondaryText: '#343A40', accent: '#0056B3', fontFamily: 'Arial', borderWidth: 3, symbol: '🔷' },
  { id: 'modern-groom', name: 'Modern Groom', category: 'Modern', bg: '#F4F7F6', border: '#2B5B84', primaryText: '#1D3557', secondaryText: '#457B9D', accent: '#E63946', fontFamily: 'Helvetica', borderWidth: 3, symbol: '💼' },
  { id: 'modern-bride', name: 'Modern Bride', category: 'Modern', bg: '#FFF0F5', border: '#DB7093', primaryText: '#8B008B', secondaryText: '#C71585', accent: '#FF69B4', fontFamily: 'Georgia', borderWidth: 3, symbol: '🌸' },
  { id: 'minimalist-pearl', name: 'Minimalist Pearl', category: 'Modern', bg: '#FDFDFD', border: '#E0E0E0', primaryText: '#2D3748', secondaryText: '#718096', accent: '#4A5568', fontFamily: 'Arial', borderWidth: 2, symbol: '⚪' },
  { id: 'contemporary-slate', name: 'Contemporary Slate', category: 'Modern', bg: '#F7FAFC', border: '#4A5568', primaryText: '#1A202C', secondaryText: '#4A5568', accent: '#3182CE', fontFamily: 'Helvetica', borderWidth: 3, symbol: '❖' },
  { id: 'rose-gold-modern', name: 'Rose Gold Modern', category: 'Modern', bg: '#FFF9F9', border: '#B76E79', primaryText: '#3D2F31', secondaryText: '#70595C', accent: '#B76E79', fontFamily: 'Georgia', borderWidth: 4, symbol: '🌸' },
  { id: 'emerald-gold-modern', name: 'Emerald Gold Modern', category: 'Modern', bg: '#FAFDF9', border: '#0F5132', primaryText: '#0F5132', secondaryText: '#41464B', accent: '#C59B27', fontFamily: 'Georgia', borderWidth: 4, symbol: '🍃' },
 
  // FAMILY-ORIENTED
  { id: 'joint-family-layout', name: 'Joint Family Layout', category: 'Family-Oriented', bg: '#FFFEFA', border: '#5C3A21', primaryText: '#5C3A21', secondaryText: '#8B5A2B', accent: '#CD853F', fontFamily: 'Times New Roman', borderWidth: 5, symbol: '👨‍👩‍👧‍👦' },
  { id: 'traditional-family-profile', name: 'Traditional Family Profile', category: 'Family-Oriented', bg: '#FFFDF6', border: '#800020', primaryText: '#800020', secondaryText: '#4A3B32', accent: '#CD853F', fontFamily: 'Georgia', borderWidth: 5, symbol: '🌺' },
  { id: 'sanskar-theme', name: 'Sanskar Theme', category: 'Family-Oriented', bg: '#FFFDF2', border: '#B22222', primaryText: '#B22222', secondaryText: '#5C3A21', accent: '#D4AF37', fontFamily: 'Garamond', borderWidth: 5, symbol: '🙏' },
 
  // MOBILE FRIENDLY
  { id: 'whatsapp-biodata', name: 'WhatsApp Biodata', category: 'Mobile Friendly', bg: '#FDFCF7', border: '#128C7E', primaryText: '#075E54', secondaryText: '#4A4A4A', accent: '#128C7E', fontFamily: 'Arial', borderWidth: 4, symbol: '📱', isMobile: true },
  { id: 'matrimony-profile', name: 'Matrimony Profile', category: 'Mobile Friendly', bg: '#FFFFFF', border: '#E31B23', primaryText: '#B00020', secondaryText: '#3E3E3E', accent: '#E31B23', fontFamily: 'Helvetica', borderWidth: 4, symbol: '❤️', isMobile: true }
];

export function buildBiodataElements(theme: ThemeConfig): CanvasElement[] {
  const width = theme.isMobile ? 600 : 800;
  const height = theme.isMobile ? 1200 : 1100;
  const isDarkBg = theme.bg === '#1C1C1E';
  
  const elements: CanvasElement[] = [];

  // Background
  elements.push({
    id: 'background',
    type: 'shape',
    name: 'Background',
    locked: true,
    styles: { x: 0, y: 0, width, height, fill: theme.bg, shapeType: 'rect' }
  });

  // Border Outer
  elements.push({
    id: 'border-outer',
    type: 'shape',
    name: 'Outer Border',
    locked: true,
    styles: { x: 15, y: 15, width: width - 30, height: height - 30, stroke: theme.border, strokeWidth: theme.borderWidth, shapeType: 'rect' }
  });

  // Corner Decorations
  const corners = [
    { id: 'corner-tl', x: 25, y: 25 },
    { id: 'corner-tr', x: width - 35, y: 25 },
    { id: 'corner-bl', x: 25, y: height - 35 },
    { id: 'corner-br', x: width - 35, y: height - 35 }
  ];
  corners.forEach(c => {
    elements.push({
      id: c.id,
      type: 'shape',
      name: 'Corner Decor',
      locked: true,
      styles: { x: c.x, y: c.y, width: 10, height: 10, fill: theme.accent, shapeType: 'circle' }
    });
  });

  // Header Symbol
  elements.push({
    id: 'header-symbol',
    type: 'text',
    name: 'Header Symbol',
    text: theme.symbol,
    styles: { x: width / 2 - 20, y: 40, width: 40, height: 40, fontSize: 28, align: 'center', fontFamily: theme.fontFamily }
  });

  // Religious Header Option
  elements.push({
    id: 'religious-header',
    type: 'text',
    name: 'Religious Header',
    bindKey: 'religious.header',
    text: '|| श्री गणेशाय नमः ||',
    styles: { x: 50, y: 85, width: width - 100, height: 30, fontSize: 16, fontWeight: 'bold', align: 'center', fill: theme.primaryText, fontFamily: theme.fontFamily }
  });

  // Title "BIODATA"
  elements.push({
    id: 'biodata-title',
    type: 'text',
    name: 'Biodata Title',
    text: 'BIODATA',
    styles: { x: 50, y: 115, width: width - 100, height: 40, fontSize: 26, fontWeight: 'bold', align: 'center', fill: theme.primaryText, fontFamily: theme.fontFamily, letterSpacing: 4 }
  });

  // Divider Line
  elements.push({
    id: 'title-divider',
    type: 'shape',
    name: 'Title Divider',
    styles: { x: width / 2 - 100, y: 155, width: 200, height: 2, fill: theme.accent, shapeType: 'rect' }
  });

  // Photo 1 Slot (Main Photo Frame)
  elements.push({
    id: 'photo-frame-bg',
    type: 'shape',
    name: 'Photo Frame Border',
    styles: { x: width - 175, y: 175, width: 126, height: 166, fill: isDarkBg ? '#2C2C2E' : '#F2F2F7', stroke: theme.accent, strokeWidth: 2, shapeType: 'rect' }
  });

  elements.push({
    id: 'candidate-photo',
    type: 'image',
    name: 'Candidate Photo',
    bindKey: 'photoUrl',
    src: '',
    styles: { x: width - 172, y: 178, width: 120, height: 160 }
  });

  // Additional Photo Slots (Bottom Photo Grid)
  elements.push({
    id: 'photo-frame-bg-2',
    type: 'shape',
    name: 'Photo Frame 2 Border',
    styles: { x: width / 2 - 130, y: height - 220, width: 110, height: 140, fill: isDarkBg ? '#2C2C2E' : '#F2F2F7', stroke: theme.accent, strokeWidth: 1.5, shapeType: 'rect' }
  });
  elements.push({
    id: 'candidate-photo-2',
    type: 'image',
    name: 'Additional Photo 1',
    bindKey: 'photoUrl2',
    src: '',
    styles: { x: width / 2 - 127, y: height - 217, width: 104, height: 134 }
  });

  elements.push({
    id: 'photo-frame-bg-3',
    type: 'shape',
    name: 'Photo Frame 3 Border',
    styles: { x: width / 2 + 20, y: height - 220, width: 110, height: 140, fill: isDarkBg ? '#2C2C2E' : '#F2F2F7', stroke: theme.accent, strokeWidth: 1.5, shapeType: 'rect' }
  });
  elements.push({
    id: 'candidate-photo-3',
    type: 'image',
    name: 'Additional Photo 2',
    bindKey: 'photoUrl3',
    src: '',
    styles: { x: width / 2 + 23, y: height - 217, width: 104, height: 134 }
  });

  // Structural sections setup
  const sections = [
    { id: 'sec_personal', title: 'PERSONAL PROFILE / व्यक्तिगत विवरण', y: 175, fields: [
      { label: 'Name / नाम', bindKey: 'name' },
      { label: 'Date of Birth / जन्म तिथि', bindKey: 'dob' },
      { label: 'Time of Birth / जन्म समय', bindKey: 'tob' },
      { label: 'Place of Birth / जन्म स्थान', bindKey: 'pob' },
      { label: 'Height / लंबाई', bindKey: 'height' },
      { label: 'Complexion / रंग', bindKey: 'complexion' }
    ]},
    { id: 'sec_astro', title: 'HOROSCOPE DETAILS / कुंडली विवरण', y: 350, fields: [
      { label: 'Rashi / राशि', bindKey: 'rashi' },
      { label: 'Nakshatra / नक्षत्र', bindKey: 'nakshatra' },
      { label: 'Gothra / गोत्र', bindKey: 'gothra' },
      { label: 'Manglik / मांगलिक', bindKey: 'manglik' },
      { label: 'Gan / गण', bindKey: 'gan' },
      { label: 'Nadi / नाड़ी', bindKey: 'nadi' }
    ]},
    { id: 'sec_education', title: 'EDUCATION & PROFESSION / शिक्षा एवं व्यवसाय', y: 495, fields: [
      { label: 'Education / शिक्षा', bindKey: 'education' },
      { label: 'Occupation / व्यवसाय', bindKey: 'occupation' },
      { label: 'Annual Income / वार्षिक आय', bindKey: 'income' }
    ]},
    { id: 'sec_family', title: 'FAMILY DETAILS / पारिवारिक विवरण', y: 660, fields: [
      { label: 'Family Type / परिवार का प्रकार', bindKey: 'familyType' },
      { label: 'Native Place / मूल निवास स्थान', bindKey: 'nativePlace' }
    ], isRelationGrid: true },
    { id: 'sec_aboutme', title: 'ABOUT ME / मेरे बारे में', y: 840, fields: [
      { label: 'Personal Note / व्यक्तिगत परिचय', bindKey: 'aboutMe' }
    ]},
    { id: 'sec_contact', title: 'CONTACT DETAILS / संपर्क सूत्र', y: 920, fields: [
      { label: 'Contact Number / मोबाइल', bindKey: 'phone' },
      { label: 'Email Address / ईमेल', bindKey: 'email' },
      { label: 'Residential Address / पता', bindKey: 'address' },
      { label: 'WhatsApp / व्हाट्सएप', bindKey: 'whatsapp' },
      { label: 'Instagram / सोशल मीडिया', bindKey: 'instagram' }
    ]}
  ];

  sections.forEach((sec, sIdx) => {
    // Section Header Title
    elements.push({
      id: `sec-header-${sec.id}`,
      type: 'text',
      name: `Section Header: ${sec.title}`,
      text: sec.title,
      styles: { x: 50, y: sec.y, width: sec.id === 'sec_personal' ? width - 250 : width - 100, height: 25, fontSize: 13, fontWeight: 'bold', fill: theme.primaryText, fontFamily: theme.fontFamily }
    });

    // Section line
    elements.push({
      id: `sec-line-${sec.id}`,
      type: 'shape',
      name: `Section Line: ${sec.title}`,
      styles: { x: 50, y: sec.y + 18, width: sec.id === 'sec_personal' ? width - 250 : width - 100, height: 1, fill: theme.accent, shapeType: 'rect' }
    });

    if (sec.isRelationGrid) {
      // Draw Family Relations Table columns
      // Aligned rows for 5 standard relation roles
      const relationRows = [1, 2, 3, 4, 5];
      relationRows.forEach((rIdx, fIdx) => {
        const rowY = sec.y + 30 + fIdx * 25;
        
        elements.push({
          id: `rel-role-${rIdx}`,
          type: 'text',
          name: `Relation ${rIdx} Role`,
          bindKey: `personal.relation${rIdx}_role`,
          styles: { x: 50, y: rowY, width: 140, height: 20, fontSize: 11, fontWeight: 'bold', fill: theme.secondaryText, fontFamily: theme.fontFamily }
        });

        elements.push({
          id: `rel-name-${rIdx}`,
          type: 'text',
          name: `Relation ${rIdx} Name`,
          bindKey: `personal.relation${rIdx}_name`,
          styles: { x: 200, y: rowY, width: 230, height: 20, fontSize: 11, fill: isDarkBg ? '#FFFFFF' : '#1A1A1A', fontFamily: theme.fontFamily }
        });

        elements.push({
          id: `rel-occ-${rIdx}`,
          type: 'text',
          name: `Relation ${rIdx} Occupation`,
          bindKey: `personal.relation${rIdx}_occ`,
          styles: { x: 440, y: rowY, width: 310, height: 20, fontSize: 11, fill: theme.secondaryText, fontFamily: theme.fontFamily }
        });
      });

      // Render other family fields (Family Type, Native Place) below the grid
      const baseFamilyFieldsY = sec.y + 30 + 5 * 25 + 10;
      sec.fields.forEach((field, fIdx) => {
        const fieldY = baseFamilyFieldsY + fIdx * 25;
        elements.push({
          id: `field-lbl-${field.bindKey}`,
          type: 'text',
          name: `${field.label} Label`,
          text: field.label + ' :',
          styles: { x: 50, y: fieldY, width: 140, height: 20, fontSize: 11, fontWeight: 'bold', fill: theme.secondaryText, fontFamily: theme.fontFamily }
        });

        elements.push({
          id: `field-val-${field.bindKey}`,
          type: 'text',
          name: `${field.label} Value`,
          bindKey: `personal.${field.bindKey}`,
          styles: { x: 200, y: fieldY, width: width - 250, height: 20, fontSize: 11, fill: isDarkBg ? '#FFFFFF' : '#1A1A1A', fontFamily: theme.fontFamily }
        });
      });

    } else {
      // Normal Field Drawing
      let startY = sec.y + 30;
      sec.fields.forEach((field, fIdx) => {
        let xLabel = 50;
        let xVal = 200;
        let fieldY = startY + fIdx * 25;
        
        // personal details columns splitting
        if (sec.id === 'sec_personal' && !theme.isMobile) {
          if (fIdx >= 4) {
            xLabel = 350;
            xVal = 470;
            fieldY = startY + (fIdx - 4) * 25;
          }
        }

        elements.push({
          id: `field-lbl-${field.bindKey}`,
          type: 'text',
          name: `${field.label} Label`,
          text: field.label + ' :',
          styles: { x: xLabel, y: fieldY, width: xVal - xLabel - 10, height: 20, fontSize: 11, fontWeight: 'bold', fill: theme.secondaryText, fontFamily: theme.fontFamily }
        });

        elements.push({
          id: `field-val-${field.bindKey}`,
          type: 'text',
          name: `${field.label} Value`,
          bindKey: `personal.${field.bindKey}`,
          styles: { 
            x: xVal, 
            y: fieldY, 
            width: theme.isMobile ? width - xVal - 50 : (sec.id === 'sec_personal' && fIdx < 4 ? width - 180 - xVal - 15 : width - xVal - 50), 
            height: 20, 
            fontSize: 11, 
            fill: isDarkBg ? '#FFFFFF' : '#1A1A1A', 
            fontFamily: theme.fontFamily 
          }
        });
      });
    }
  });

  return elements;
}

export function getAdjustedBiodataElements(
  elements: CanvasElement[],
  formData: Record<string, any>,
  isMobile: boolean,
  templateHeight: number
): CanvasElement[] {
  const hasBiodataTitle = elements.some(el => el.id === 'biodata-title');
  if (!hasBiodataTitle) return elements;

  const adjusted = elements.map(el => ({ ...el, styles: { ...el.styles } }));

  const isFieldVisible = (bindKey: string) => {
    const val = formData[`personal.${bindKey}`];
    return val !== undefined && val !== null && val.toString().trim() !== '';
  };

  const hasPhoto = !!formData['photoUrl'];
  const hasPhoto2 = !!formData['photoUrl2'];
  const hasPhoto3 = !!formData['photoUrl3'];

  // Define dynamic Y positioning
  const sections = [
    { id: 'sec_personal', fields: ['name', 'dob', 'tob', 'pob', 'height', 'complexion'] },
    { id: 'sec_astro', fields: ['rashi', 'gothra', 'nakshatra', 'manglik', 'gan', 'nadi'] },
    { id: 'sec_education', fields: ['education', 'occupation', 'income'] },
    { id: 'sec_family', fields: ['relation1_name', 'relation2_name', 'relation3_name', 'familyType', 'nativePlace'], isRelationGrid: true },
    { id: 'sec_aboutme', fields: ['aboutMe'] },
    { id: 'sec_contact', fields: ['phone', 'email', 'address', 'whatsapp', 'instagram'] }
  ];

  const newYCoords: Record<string, number> = {};
  const visibleSections: boolean[] = [true, false, false, false, false, false];

  for (let sIdx = 1; sIdx < 6; sIdx++) {
    const sec = sections[sIdx];
    visibleSections[sIdx] = sec.fields.some(f => isFieldVisible(f));
  }

  let currentY = 175;

  for (let sIdx = 0; sIdx < 6; sIdx++) {
    const sec = sections[sIdx];
    if (!visibleSections[sIdx]) {
      const headerEl = adjusted.find(el => el.id === `sec-header-${sec.id}`);
      const lineEl = adjusted.find(el => el.id === `sec-line-${sec.id}`);
      if (headerEl) headerEl.visible = false;
      if (lineEl) lineEl.visible = false;

      // Hide all standard section items
      adjusted.forEach(el => {
        if (el.id.includes(sec.id) || el.id.includes(`field-lbl-${sec.id}`) || el.id.includes(`field-val-${sec.id}`)) {
          el.visible = false;
        }
      });
      continue;
    }

    newYCoords[`sec-header-${sec.id}`] = currentY;
    newYCoords[`sec-line-${sec.id}`] = currentY + 18;

    const startY = currentY + 30;
    let sectionHeight = 30;

    if (sec.id === 'sec_personal') {
      if (!isMobile) {
        const leftFields = ['name', 'dob', 'tob', 'pob'];
        const rightFields = ['height', 'complexion'];
        const visibleLeft = leftFields.filter(f => isFieldVisible(f));
        const visibleRight = rightFields.filter(f => isFieldVisible(f));

        visibleLeft.forEach((f, idx) => {
          newYCoords[`field-lbl-${f}`] = startY + idx * 25;
          newYCoords[`field-val-${f}`] = startY + idx * 25;
        });
        visibleRight.forEach((f, idx) => {
          newYCoords[`field-lbl-${f}`] = startY + idx * 25;
          newYCoords[`field-val-${f}`] = startY + idx * 25;
        });

        sectionHeight = 30 + Math.max(visibleLeft.length, visibleRight.length) * 25;
      } else {
        const visibleFields = sec.fields.filter(f => isFieldVisible(f));
        visibleFields.forEach((f, idx) => {
          newYCoords[`field-lbl-${f}`] = startY + idx * 25;
          newYCoords[`field-val-${f}`] = startY + idx * 25;
        });
        sectionHeight = 30 + visibleFields.length * 25;
      }

      if (hasPhoto) {
        newYCoords['photo-frame-bg'] = currentY;
        newYCoords['candidate-photo'] = currentY + 3;
        sectionHeight = Math.max(sectionHeight, 175);
      }

    } else if (sec.isRelationGrid) {
      // Layout relations table rows
      const relationRows = [1, 2, 3, 4, 5];
      relationRows.forEach((rIdx, fIdx) => {
        const rowY = startY + fIdx * 25;
        newYCoords[`rel-role-${rIdx}`] = rowY;
        newYCoords[`rel-name-${rIdx}`] = rowY;
        newYCoords[`rel-occ-${rIdx}`] = rowY;
      });

      const baseFamilyFieldsY = startY + 5 * 25 + 10;
      const otherFields = ['familyType', 'nativePlace'];
      otherFields.forEach((f, idx) => {
        newYCoords[`field-lbl-${f}`] = baseFamilyFieldsY + idx * 25;
        newYCoords[`field-val-${f}`] = baseFamilyFieldsY + idx * 25;
      });

      sectionHeight = 30 + 5 * 25 + 10 + otherFields.length * 25;

    } else {
      const visibleFields = sec.fields.filter(f => isFieldVisible(f));
      let runningFieldY = startY;

      visibleFields.forEach((f) => {
        newYCoords[`field-lbl-${f}`] = runningFieldY;
        newYCoords[`field-val-${f}`] = runningFieldY;

        let fieldHeight = 25;
        if (f === 'aboutMe') {
          const val = String(formData['personal.aboutMe'] || '');
          const estimatedLines = Math.max(1, Math.ceil(val.length / 55));
          fieldHeight = estimatedLines * 22;
        }
        runningFieldY += fieldHeight;
      });

      sectionHeight = 30 + (runningFieldY - startY);
    }

    currentY += sectionHeight + 30;
  }

  // Position Bottom Photo Grid
  if (hasPhoto2 || hasPhoto3) {
    const photoGridY = currentY;
    newYCoords['photo-frame-bg-2'] = photoGridY;
    newYCoords['candidate-photo-2'] = photoGridY + 3;
    newYCoords['photo-frame-bg-3'] = photoGridY;
    newYCoords['candidate-photo-3'] = photoGridY + 3;
    currentY += 160;
  }

  const totalUsedHeight = currentY - 175;
  const availableHeight = (templateHeight - 60) - 175;
  let vOffset = 0;
  if (totalUsedHeight < availableHeight) {
    vOffset = Math.floor((availableHeight - totalUsedHeight) / 2);
  }

  const finalHeight = Math.max(templateHeight, currentY + 40);

  adjusted.forEach(el => {
    if (el.isDragged) return;

    if (el.id === 'background') {
      el.styles.height = finalHeight;
    } else if (el.id === 'border-outer') {
      el.styles.y = 15;
      el.styles.height = finalHeight - 30;
    } else if (el.id === 'corner-bl' || el.id === 'corner-br') {
      el.styles.y = finalHeight - 35;
    } else if (newYCoords[el.id] !== undefined) {
      el.styles.y = newYCoords[el.id] + vOffset;
      el.visible = true;
    } else if (el.id === 'photo-frame-bg') {
      el.visible = hasPhoto;
      if (hasPhoto) el.styles.y = (newYCoords['photo-frame-bg'] || 175) + vOffset;
    } else if (el.id === 'candidate-photo') {
      el.visible = hasPhoto;
      if (hasPhoto) el.styles.y = (newYCoords['candidate-photo'] || 178) + vOffset;
    } else if (el.id === 'photo-frame-bg-2') {
      el.visible = hasPhoto2;
      if (hasPhoto2) el.styles.y = (newYCoords['photo-frame-bg-2'] || (templateHeight - 220)) + vOffset;
    } else if (el.id === 'candidate-photo-2') {
      el.visible = hasPhoto2;
      if (hasPhoto2) el.styles.y = (newYCoords['candidate-photo-2'] || (templateHeight - 217)) + vOffset;
    } else if (el.id === 'photo-frame-bg-3') {
      el.visible = hasPhoto3;
      if (hasPhoto3) el.styles.y = (newYCoords['photo-frame-bg-3'] || (templateHeight - 220)) + vOffset;
    } else if (el.id === 'candidate-photo-3') {
      el.visible = hasPhoto3;
      if (hasPhoto3) el.styles.y = (newYCoords['candidate-photo-3'] || (templateHeight - 217)) + vOffset;
    } else if (el.id === 'header-symbol') {
      el.styles.y = 40 + vOffset;
    } else if (el.id === 'religious-header') {
      el.styles.y = 85 + vOffset;
    } else if (el.id === 'biodata-title') {
      el.styles.y = 115 + vOffset;
    } else if (el.id === 'title-divider') {
      el.styles.y = 155 + vOffset;
    }
  });

  return adjusted;
}

export const marriageBiodataTemplates: StudioTemplate[] = BIODATA_THEMES.map(theme => {
  return {
    id: theme.id,
    name: theme.name,
    category: theme.category,
    width: theme.isMobile ? 600 : 800,
    height: theme.isMobile ? 1200 : 1100,
    elements: buildBiodataElements(theme)
  };
});
