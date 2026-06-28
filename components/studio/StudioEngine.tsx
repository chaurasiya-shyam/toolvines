'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import React, { useState, useEffect, useRef, useTransition } from 'react';
import dynamic from 'next/dynamic';
import { 
  ZoomIn, ZoomOut, Maximize2, Minimize2, RotateCcw, Undo2, Redo2, 
  Download, Sparkles, Layers, Sliders, Type, FileText,
  User, Check, ChevronRight, HelpCircle, Plus, Minus, Trash2
} from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';
import { getStudioConfig, getAdjustedElements } from '@/lib/studio/registry';
import { CanvasElement, ElementStyles, StudioTemplate, FormSection } from '@/lib/studio/types';
import FormBuilder from './FormBuilder';
import { callOpenAi } from '@/lib/ai-service';
import { getSymbolSvg } from './symbol-helper';

// Dynamically import CanvasStage with ssr: false since Konva accesses window / document
const CanvasStage = dynamic(() => import('./CanvasStage'), { ssr: false });

let cachedFontBase64: string | null = null;

async function fetchNotoSansDevanagari(): Promise<string> {
  if (cachedFontBase64) return cachedFontBase64;
  
  const url = 'https://cdn.jsdelivr.net/gh/googlefonts/noto-fonts@main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf';
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Failed to download Devanagari font from CDN');
  }
  const arrayBuffer = await res.arrayBuffer();
  if (!arrayBuffer) throw new Error('Empty response');
  
  const bytes = new Uint8Array(arrayBuffer);
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  cachedFontBase64 = window.btoa(binary);
  return cachedFontBase64;
}

interface StudioEngineProps {
  toolId: string;
}

export default function StudioEngine({ toolId }: StudioEngineProps) {
  const { success, error: toastError, info } = useToast();
  const config = getStudioConfig(toolId);
  const engineRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMobilePreviewModal, setShowMobilePreviewModal] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (!engineRef.current) return;
    if (!document.fullscreenElement) {
      engineRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };
  const [isPending, startTransition] = useTransition();

  // Active sidebar tab
  const [activeTab, setActiveTab] = useState<'form' | 'templates' | 'layers' | 'ai'>('form');
  
  // Data State
  const [formData, setFormData] = useState<Record<string, any>>(() => {
    return config ? { ...config.defaultData } : {};
  });
  
  // Elements & Template State
  const [selectedTemplate, setSelectedTemplate] = useState<StudioTemplate | null>(() => {
    return config ? config.templates[0] : null;
  });
  
  const [elements, setElements] = useState<CanvasElement[]>(() => {
    return config ? config.templates[0].elements : [];
  });

  // Stateful form schema to allow adding custom fields/sections
  const [formSchema, setFormSchema] = useState<FormSection[]>(() => {
    return config ? [...config.formSchema] : [];
  });

  // Reset form schema when toolId changes
  useEffect(() => {
    if (config) {
      setFormSchema([...config.formSchema]);
    }
  }, [toolId, config]);


  // Editor states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [zoom, setZoom] = useState<number>(0.85);
  const [panX, setPanX] = useState<number>(50);
  const [panY, setPanY] = useState<number>(20);
  const [lang, setLang] = useState<'en' | 'hi' | 'bilingual'>('en');
  const [translatingKeys, setTranslatingKeys] = useState<Record<string, boolean>>({});
  const [resetTrigger, setResetTrigger] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number>(1);

  // History Undo/Redo stacks
  const [history, setHistory] = useState<CanvasElement[][]>([elements]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // AI Assistant States
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiResult, setAiResult] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [targetAiField, setTargetAiField] = useState<string>('');

  // Add state to history
  const pushState = (newElements: CanvasElement[]) => {
    const nextHistory = history.slice(0, historyIndex + 1);
    setHistory([...nextHistory, newElements]);
    setHistoryIndex(nextHistory.length);
  };

  // Undo / Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setElements(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setElements(history[historyIndex + 1]);
    }
  };

  // Update elements
  const updateElementStyles = (
    idOrUpdates: string | { id: string; styles: Partial<ElementStyles> }[],
    styles?: Partial<ElementStyles>
  ) => {
    let updated: CanvasElement[];
    if (typeof idOrUpdates === 'string') {
      const id = idOrUpdates;
      const singleStyles = styles || {};
      updated = elements.map(el => {
        if (el.id === id) {
          return {
            ...el,
            isDragged: true,
            styles: { ...el.styles, ...singleStyles }
          };
        }
        return el;
      });
    } else {
      const updatesMap = new Map(idOrUpdates.map(u => [u.id, u.styles]));
      updated = elements.map(el => {
        const styleUpdate = updatesMap.get(el.id);
        if (styleUpdate) {
          return {
            ...el,
            isDragged: true,
            styles: { ...el.styles, ...styleUpdate }
          };
        }
        return el;
      });
    }
    setElements(updated);
    pushState(updated);
  };

  const handleAddCustomField = (sectionId: string) => {
    const label = window.prompt('Enter label name for new field / नया फील्ड नाम दर्ज करें:');
    if (!label) return;

    const cleanId = 'custom_' + Date.now();
    const bindKey = `custom.${cleanId}`;

    const updatedSchema = formSchema.map(sec => {
      if (sec.id === sectionId) {
        return {
          ...sec,
          fields: [
            ...sec.fields,
            { id: cleanId, label, type: 'text' as const, bindKey, placeholder: `Enter ${label}...` }
          ]
        };
      }
      return sec;
    });
    setFormSchema(updatedSchema);

    // Register empty default state
    setFormData(prev => ({
      ...prev,
      [bindKey]: ''
    }));

    // Inject corresponding canvas elements dynamically to render
    if (selectedTemplate) {
      const lastElement = [...elements].reverse().find(el => el.type === 'text' && !el.id.startsWith('custom-'));
      const startY = lastElement ? lastElement.styles.y + 35 : selectedTemplate.height / 2;

      const newLbl: CanvasElement = {
        id: `field-lbl-${bindKey}`,
        type: 'text',
        name: `Label: ${label}`,
        visible: true,
        styles: {
          x: 50,
          y: startY,
          width: 140,
          height: 25,
          text: label,
          fontSize: 12,
          fontFamily: 'Arial',
          fill: '#5C1A37',
          align: 'left',
          fontWeight: 'bold'
        }
      };

      const newVal: CanvasElement = {
        id: `field-val-${bindKey}`,
        type: 'text',
        name: `Value: ${label}`,
        visible: true,
        bindKey: bindKey,
        styles: {
          x: 200,
          y: startY,
          width: 250,
          height: 25,
          text: '',
          fontSize: 12,
          fontFamily: 'Arial',
          fill: '#300D1E',
          align: 'left'
        }
      };

      const updated = [...elements, newLbl, newVal];
      setElements(updated);
      pushState(updated);
    }
    success(`Custom field "${label}" added to form and canvas.`);
  };

  const handleAddCustomSection = () => {
    const title = window.prompt('Enter name for the new Section / नया सेक्शन नाम दर्ज करें:');
    if (!title) return;

    const sectionId = 'sec_' + Date.now();
    const newSection = {
      id: sectionId,
      title,
      fields: []
    };

    setFormSchema(prev => [...prev, newSection]);
    success(`Section "${title}" added successfully. Click "+" next to it to insert custom field rows.`);
  };

  const handleAddCustomText = () => {
    if (!selectedTemplate) return;
    const newElement: CanvasElement = {
      id: `custom-text-${Date.now()}`,
      type: 'text',
      name: 'Custom Text Box',
      visible: true,
      styles: {
        x: selectedTemplate.width / 2 - 100,
        y: selectedTemplate.height / 2 - 20,
        width: 200,
        height: 40,
        text: 'Custom Text (Double click or edit in sidebar)',
        fontSize: 14,
        fontFamily: 'Arial',
        fill: '#333333',
        align: 'center',
        opacity: 1
      }
    };
    const updated = [...elements, newElement];
    setElements(updated);
    pushState(updated);
    success('Added custom text to canvas. Drag or edit text contents in sidebar.');
  };

  const handleAddCustomLine = () => {
    if (!selectedTemplate) return;
    const newElement: CanvasElement = {
      id: `custom-line-${Date.now()}`,
      type: 'shape',
      name: 'Custom Divider Line',
      visible: true,
      styles: {
        x: selectedTemplate.width / 2 - 150,
        y: selectedTemplate.height / 2,
        width: 300,
        height: 3,
        fill: '#b8336a',
        stroke: '#b8336a',
        strokeWidth: 1,
        shapeType: 'rect'
      }
    };
    const updated = [...elements, newElement];
    setElements(updated);
    pushState(updated);
    success('Added custom divider line to canvas.');
  };

  const handleDeleteElement = (id: string) => {
    const updated = elements.filter(el => el.id !== id);
    setElements(updated);
    setSelectedIds([]);
    pushState(updated);
    success('Element removed from canvas.');
  };

  const alignSelectedElements = (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (selectedIds.length === 0 || !selectedTemplate) return;

    const selectedElements = elements.filter(el => selectedIds.includes(el.id));
    if (selectedElements.length === 0) return;

    let updates: { id: string; styles: Partial<ElementStyles> }[] = [];

    if (selectedElements.length === 1) {
      const el = selectedElements[0];
      const pageW = selectedTemplate.width;
      const pageH = selectedTemplate.height * pageCount;
      const w = el.styles.width || 0;
      const h = el.styles.height || 0;

      let newX = el.styles.x;
      let newY = el.styles.y;

      if (alignment === 'left') newX = 0;
      else if (alignment === 'center') newX = (pageW - w) / 2;
      else if (alignment === 'right') newX = pageW - w;
      else if (alignment === 'top') newY = 0;
      else if (alignment === 'middle') newY = (pageH - h) / 2;
      else if (alignment === 'bottom') newY = pageH - h;

      updates.push({ id: el.id, styles: { x: newX, y: newY } });
    } else {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      selectedElements.forEach(el => {
        const x = el.styles.x;
        const y = el.styles.y;
        const w = el.styles.width || 0;
        const h = el.styles.height || 0;

        if (x < minX) minX = x;
        if (x + w > maxX) maxX = x + w;
        if (y < minY) minY = y;
        if (y + h > maxY) maxY = y + h;
      });

      const centerGroup = (minX + maxX) / 2;
      const middleGroup = (minY + maxY) / 2;

      selectedElements.forEach(el => {
        const w = el.styles.width || 0;
        const h = el.styles.height || 0;

        let newX = el.styles.x;
        let newY = el.styles.y;

        if (alignment === 'left') newX = minX;
        else if (alignment === 'center') newX = centerGroup - w / 2;
        else if (alignment === 'right') newX = maxX - w;
        else if (alignment === 'top') newY = minY;
        else if (alignment === 'middle') newY = middleGroup - h / 2;
        else if (alignment === 'bottom') newY = maxY - h;

        updates.push({ id: el.id, styles: { x: newX, y: newY } });
      });
    }

    updateElementStyles(updates);
    success(`Aligned elements: ${alignment}`);
  };

  // Data bindings changes
  const handleFormChange = (key: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleTranslateField = async (bindKey: string, currentValue: string) => {
    if (!currentValue) return;
    setTranslatingKeys(prev => ({ ...prev, [bindKey]: true }));
    try {
      if (currentValue.includes(' / ')) {
        success('Field is already in bilingual format.');
        return;
      }

      const prompt = `Translate the following text to Hindi. If it is a name, transliterate it phonetically (e.g. "Rajesh" becomes "राजेश"). If it is a description, translate it semantically.
CRITICAL: Return ONLY the translated Hindi text. No notes, no extra characters.
Text: "${currentValue}"`;

      const translation = await callOpenAi({
        systemPrompt: 'You are a professional Hindi translator and transliterator. Respond with the translated text only.',
        userPrompt: prompt,
        tool: toolId
      });

      if (translation && translation.trim()) {
        const bilingualValue = `${currentValue} / ${translation.trim()}`;
        handleFormChange(bindKey, bilingualValue);
        success('Field translated and updated to bilingual format.');
      }
    } catch (err: any) {
      toastError(err.message || 'Translation failed.');
    } finally {
      setTranslatingKeys(prev => ({ ...prev, [bindKey]: false }));
    }
  };

  // Select another visual template
  const handleSelectTemplate = (template: StudioTemplate) => {
    setSelectedTemplate(template);
    setElements(template.elements);
    setHistory([template.elements]);
    setHistoryIndex(0);
    setSelectedIds([]);
    setPageCount(1);
    setFormSchema(config ? [...config.formSchema] : []);
    success(`Loaded template: ${template.name}`);
  };

  // Zoom / Viewport utilities
  const handleZoomIn = () => setZoom(z => Math.min(z + 0.1, 3));
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.1, 0.2));
  const handleResetZoom = () => {
    setZoom(0.85);
    setPanX(50);
    setPanY(20);
    setResetTrigger(prev => prev + 1);
  };

  // Layers actions
  const toggleLayerVisible = (id: string) => {
    const updated = elements.map(el => el.id === id ? { ...el, visible: el.visible === false ? true : false } : el);
    setElements(updated);
    pushState(updated);
  };

  const toggleLayerLock = (id: string) => {
    const updated = elements.map(el => el.id === id ? { ...el, locked: !el.locked } : el);
    setElements(updated);
    pushState(updated);
  };

  const reorderLayer = (id: string, dir: 'up' | 'down') => {
    const idx = elements.findIndex(el => el.id === id);
    if (idx === -1) return;
    const newElements = [...elements];
    if (dir === 'up' && idx < elements.length - 1) {
      newElements[idx] = elements[idx + 1];
      newElements[idx + 1] = elements[idx];
    } else if (dir === 'down' && idx > 0) {
      newElements[idx] = elements[idx - 1];
      newElements[idx - 1] = elements[idx];
    }
    setElements(newElements);
    pushState(newElements);
  };

  // AI Assistant trigger
  const handleAiWriter = (fieldId: string, label: string) => {
    setTargetAiField(fieldId);
    setAiPrompt(`Write a professional, attractive summary details for: ${label}. Context: Candidate Name: ${formData['personal.name'] || 'Unknown'}.`);
    setActiveTab('ai');
  };

  const executeAiGeneration = async () => {
    if (!aiPrompt) return;
    setIsGenerating(true);
    try {
      const responseText = await callOpenAi({
        systemPrompt: 'You are an AI Professional Writer. Create optimized, high-converting CV summaries or biodata profile details. Respond with the generated text only.',
        userPrompt: aiPrompt,
        tool: toolId
      });
      setAiResult(responseText);
      success('AI generated content successfully.');
    } catch (err: any) {
      toastError(err.message || 'AI Generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const applyAiResult = () => {
    if (targetAiField && aiResult) {
      handleFormChange(targetAiField, aiResult);
      setActiveTab('form');
      success('Applied AI content to field.');
    }
  };

  // EXPORT UTILITIES (High DPI PNG & print PDF)
  const handleExportPng = () => {
    const canvasElement = document.querySelector('canvas') as HTMLCanvasElement;
    if (!canvasElement) {
      toastError('Drawing canvas not found.');
      return;
    }
    
    // Create temporary link element to trigger downlods
    const dataUrl = canvasElement.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.download = `${toolId}-design.png`;
    link.href = dataUrl;
    link.click();
    success('Exported high-res PNG image.');
  };

  const handleExportPdf = async () => {
    const canvasElement = document.querySelector('canvas') as HTMLCanvasElement;
    if (!selectedTemplate) {
      toastError('Template not found.');
      return;
    }

    const imgWidth = selectedTemplate.width;
    const imgHeight = selectedTemplate.height * pageCount;
    const singlePageHeight = selectedTemplate.height;

    info('Downloading fonts and generating PDF...');

    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({
        orientation: imgWidth > singlePageHeight ? 'landscape' : 'portrait',
        unit: 'px',
        format: [imgWidth, singlePageHeight]
      });

      // 1. Try to fetch Devanagari font for Hindi text
      let hasDevanagari = false;
      try {
        const base64Font = await fetchNotoSansDevanagari();
        pdf.addFileToVFS('NotoSansDevanagari-Regular.ttf', base64Font);
        pdf.addFont('NotoSansDevanagari-Regular.ttf', 'NotoSansDevanagari', 'normal');
        hasDevanagari = true;
      } catch (fontErr) {
        console.warn('Could not load Noto Sans Devanagari font, falling back to standard fonts:', fontErr);
      }

      // Helper to resolve localized text strings (splits by ' / ')
      const resolveText = (text: string): string => {
        if (!text) return '';
        if (!text.includes(' / ')) return text;
        const parts = text.split(' / ');
        if (lang === 'en') return parts[0].trim();
        if (lang === 'hi') return parts[1]?.trim() ?? parts[0].trim();
        return text; // Bilingual
      };

      const containsHindi = (str: string) => /[\u0900-\u097F\u20B9]/.test(str);

      // Helper to render an SVG string as a high-res PNG on the PDF
      const drawSvgSymbol = async (svgString: string, x: number, y: number, w: number, h: number) => {
        try {
          const img = new Image();
          const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(svgBlob);
          await new Promise<void>((resolve, reject) => {
            img.onload = () => {
              URL.revokeObjectURL(url);
              resolve();
            };
            img.onerror = () => {
              URL.revokeObjectURL(url);
              reject();
            };
            img.src = url;
          });

          // Draw to high-resolution offscreen canvas
          const canvas = document.createElement('canvas');
          canvas.width = w * 3; // 3x scaling for high DPI print quality
          canvas.height = h * 3;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w * 3, h * 3);
            const pngDataUrl = canvas.toDataURL('image/png');
            pdf.addImage(pngDataUrl, 'PNG', x, y, w, h);
          }
        } catch (err) {
          console.error('Failed to draw SVG symbol on PDF:', err);
        }
      };

      const isMobileSetting = imgWidth <= 650;
      const adjustedElements = getAdjustedElements(toolId, elements, formData, imgWidth, imgHeight);

      // 2. Iterate pages and draw elements
      for (let pIdx = 0; pIdx < pageCount; pIdx++) {
        if (pIdx > 0) {
          pdf.addPage([imgWidth, singlePageHeight]);
        }

        for (const el of adjustedElements) {
          let isVisible = el.visible !== false;
          if (!isVisible) continue;

          const isLayout = el.id === 'background' || el.id === 'sidebar-bg' || el.id === 'vertical-divider';
          const elementPage = Math.floor(el.styles.y / singlePageHeight);

          if (!isLayout && elementPage !== pIdx) continue;

          // Compute draw coordinates relative to the page offset
          const shiftedY = isLayout ? 0 : el.styles.y - pIdx * singlePageHeight;
          const drawHeight = isLayout ? singlePageHeight : el.styles.height;

          // --- DRAW SHAPES ---
          if (el.type === 'shape') {
            const shapeType = el.styles.shapeType || 'rect';
            const fill = el.styles.fill;
            const stroke = el.styles.stroke;
            const strokeWidth = el.styles.strokeWidth ?? 0;

            let style = '';
            if (fill) {
              pdf.setFillColor(fill);
              style += 'F';
            }
            if (stroke && strokeWidth > 0) {
              pdf.setDrawColor(stroke);
              pdf.setLineWidth(strokeWidth);
              style += 'D';
            }

            if (style) {
              if (shapeType === 'circle') {
                const r = el.styles.width / 2;
                pdf.circle(el.styles.x, shiftedY, r, style);
              } else {
                pdf.rect(el.styles.x, shiftedY, el.styles.width, drawHeight, style);
              }
            }
          }

          // --- DRAW TEXT ---
          else if (el.type === 'text') {
            let displayText = el.text || '';
            if (el.bindKey) {
              const boundVal = formData[el.bindKey] ?? '';
              displayText = resolveText(boundVal);
            } else if (el.text) {
              displayText = resolveText(el.text);
            }

            if (!displayText) continue;

            // Check if the entire string is a single vector symbol/emoji
            const singleSvg = getSymbolSvg(displayText, el.styles.fill || '#000000');
            if (singleSvg) {
              await drawSvgSymbol(singleSvg, el.styles.x, shiftedY, el.styles.width || 40, drawHeight || 40);
              continue;
            }

            // Check if the text is flanked by symbols/emojis
            const emojiRegex = /^([🕉️🕉🚩🌺🙏🔱🪔✨❤️🌸💼📱⚪💠🔷❖✦]+)\s*(.*?)\s*([🕉️🕉🚩🌺🙏🔱🪔✨❤️🌸💼📱⚪💠🔷❖✦]+)$/u;
            const flankingMatch = displayText.match(emojiRegex);

            if (flankingMatch) {
              const startEmoji = flankingMatch[1];
              const cleanText = flankingMatch[2];
              const endEmoji = flankingMatch[3];

              let font = 'helvetica';
              const isBold = el.styles.fontWeight === 'bold';
              let fontStyle = isBold ? 'bold' : 'normal';

              if (containsHindi(cleanText) && hasDevanagari) {
                font = 'NotoSansDevanagari';
                fontStyle = 'normal';
              } else {
                const family = (el.styles.fontFamily || '').toLowerCase();
                if (family.includes('times') || family.includes('georgia') || family.includes('garamond') || family.includes('serif')) {
                  font = 'times';
                } else if (family.includes('courier') || family.includes('consolas') || family.includes('mono')) {
                  font = 'courier';
                }
              }

              pdf.setFont(font, fontStyle);
              pdf.setFontSize(el.styles.fontSize || 12);
              pdf.setTextColor(el.styles.fill || '#000000');

              const textWidth = pdf.getTextWidth(cleanText);
              const iconSize = el.styles.fontSize || 16;
              const gap = 8;

              let drawX = el.styles.x;
              if (el.styles.align === 'center') {
                drawX = el.styles.x + (el.styles.width || 0) / 2;
              } else if (el.styles.align === 'right') {
                drawX = el.styles.x + (el.styles.width || 0);
              }

              const baselineOffset = (el.styles.fontSize || 12) * 0.85;
              const drawY = shiftedY + baselineOffset;

              pdf.text(cleanText, drawX, drawY, {
                maxWidth: el.styles.width,
                align: el.styles.align || 'left'
              });

              // Draw symbols flanking the text
              const startSvg = getSymbolSvg(startEmoji, el.styles.fill || '#000000');
              const endSvg = getSymbolSvg(endEmoji, el.styles.fill || '#000000');

              if (startSvg && el.styles.align === 'center') {
                const startX = drawX - (textWidth / 2) - iconSize - gap;
                const startY = shiftedY + ((drawHeight || 20) - iconSize) / 2;
                await drawSvgSymbol(startSvg, startX, startY, iconSize, iconSize);
              }
              if (endSvg && el.styles.align === 'center') {
                const endX = drawX + (textWidth / 2) + gap;
                const endY = shiftedY + ((drawHeight || 20) - iconSize) / 2;
                await drawSvgSymbol(endSvg, endX, endY, iconSize, iconSize);
              }
              continue;
            }

            // Set text font and styling
            let font = 'helvetica';
            const isBold = el.styles.fontWeight === 'bold';
            let fontStyle = isBold ? 'bold' : 'normal';

            if (containsHindi(displayText) && hasDevanagari) {
              font = 'NotoSansDevanagari';
              fontStyle = 'normal';
            } else {
              const family = (el.styles.fontFamily || '').toLowerCase();
              if (family.includes('times') || family.includes('georgia') || family.includes('garamond') || family.includes('serif')) {
                font = 'times';
              } else if (family.includes('courier') || family.includes('consolas') || family.includes('mono')) {
                font = 'courier';
              }
            }

            pdf.setFont(font, fontStyle);
            pdf.setFontSize(el.styles.fontSize || 12);
            pdf.setTextColor(el.styles.fill || '#000000');

            // Calculate alignments anchors
            let drawX = el.styles.x;
            if (el.styles.align === 'center') {
              drawX = el.styles.x + (el.styles.width || 0) / 2;
            } else if (el.styles.align === 'right') {
              drawX = el.styles.x + (el.styles.width || 0);
            }

            // Offset text Y coordinate to align baseline (jsPDF uses baseline Y, CSS/Konva uses top-left Y)
            const baselineOffset = (el.styles.fontSize || 12) * 0.85;
            const drawY = shiftedY + baselineOffset;

            pdf.text(displayText, drawX, drawY, {
              maxWidth: el.styles.width,
              align: el.styles.align || 'left'
            });
          }

          // --- DRAW IMAGES ---
          else if (el.type === 'image') {
            let src = el.src || '';
            if (el.bindKey) {
              src = formData[el.bindKey] || '';
            }
            if (src) {
              try {
                pdf.addImage(src, 'JPEG', el.styles.x, shiftedY, el.styles.width, drawHeight);
              } catch (imgErr) {
                console.warn('Failed to draw image natively in PDF:', imgErr);
              }
            }
          }
        }
      }

      pdf.save(`${toolId}-design.pdf`);
      success('Document compiled and downloaded as vector PDF.');
    } catch (err: any) {
      console.error('Vector PDF export failed, falling back to canvas screenshot:', err);
      // Fallback: draw screenshot image of canvas
      try {
        if (!canvasElement) throw new Error('Canvas not found');
        const { jsPDF } = await import('jspdf');
        const pdf = new jsPDF({
          orientation: imgWidth > imgHeight ? 'landscape' : 'portrait',
          unit: 'px',
          format: [imgWidth, imgHeight]
        });
        const imgData = canvasElement.toDataURL('image/jpeg', 1.0);
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
        pdf.save(`${toolId}-design.pdf`);
        success('Document downloaded as high-quality PDF image.');
      } catch (fallbackErr) {
        toastError('Failed to generate PDF. Make sure all assets are loaded.');
      }
    }
  };

  // Keyboard listener for undo/redo & delete
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.ctrlKey && e.key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, history]);

  if (!config || !selectedTemplate) {
    return (
      <div className="flex items-center justify-center min-h-100 text-red-500 font-bold">
        Tool studio configuration not found for: {toolId}
      </div>
    );
  }

  // Selected element properties
  const selectedElement = elements.find(el => el.id === selectedIds[0]);

  return (
    <div ref={engineRef} className="flex flex-col h-screen max-h-screen bg-slate-900 text-white overflow-hidden font-sans">
      
      {/* 1. TOP HEADER TOOLBAR (Premium dark glassmorphism) */}
      <header className="flex flex-wrap items-center justify-between px-4 sm:px-6 py-2 sm:py-3 bg-slate-950 border-b border-slate-800 shrink-0 z-30 gap-2">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 px-2 py-0.5 sm:px-3 sm:py-1 bg-indigo-950 text-indigo-400 border border-indigo-900 rounded-xl text-[10px] sm:text-xs font-black tracking-widest uppercase">
            <Sparkles className="h-3 sm:h-3.5 w-3 sm:w-3.5" />
            Studio
          </div>
          <span className="hidden md:inline text-sm font-bold text-slate-300">
            {config.toolId === 'biodata-maker' ? 'Marriage Biodata Maker' : 'ATS Resume Builder'}
          </span>
          <span className="hidden sm:inline text-xs text-slate-500 border-l border-slate-800 pl-3">
            v1.0 (Canvas Engine)
          </span>
        </div>

        {/* Viewport & History controls */}
        <div className="flex items-center gap-2 sm:gap-4 bg-slate-900 border border-slate-800 rounded-2xl px-2 sm:px-4 py-1 sm:py-1.5">
          <div className="hidden sm:flex items-center gap-1 border-r border-slate-800 pr-3">
            <button
              onClick={handleUndo}
              disabled={historyIndex === 0}
              className="p-1 text-slate-400 hover:text-white disabled:opacity-40 disabled:hover:text-slate-400 transition"
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex === history.length - 1}
              className="p-1 text-slate-400 hover:text-white disabled:opacity-40 disabled:hover:text-slate-400 transition"
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button onClick={handleZoomOut} className="p-1 text-slate-400 hover:text-white transition" aria-label="Zoom Out">
              <ZoomOut className="h-3.5 sm:h-4 w-3.5 sm:w-4" />
            </button>
            <span className="text-[10px] font-bold text-slate-400 min-w-8 sm:min-w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button onClick={handleZoomIn} className="p-1 text-slate-400 hover:text-white transition" aria-label="Zoom In">
              <ZoomIn className="h-3.5 sm:h-4 w-3.5 sm:w-4" />
            </button>
            <button onClick={handleResetZoom} className="p-1 text-slate-400 hover:text-white transition" title="Reset Zoom" aria-label="Reset Zoom">
              <RotateCcw className="h-3.5 sm:h-4 w-3.5 sm:w-4" />
            </button>
            <button onClick={handleToggleFullscreen} className="p-1 text-slate-400 hover:text-white transition border-l border-slate-800 pl-2 ml-1" title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"} aria-label="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-indigo-400" /> : <Maximize2 className="h-3.5 sm:h-4 w-3.5 sm:w-4" />}
            </button>
          </div>
        </div>

        {toolId === 'resume-builder' && (
          <div className="flex items-center gap-1 sm:gap-2 bg-slate-900 border border-slate-800 rounded-2xl px-2 sm:px-3 py-1 sm:py-1.5">
            <button
              onClick={() => setPageCount(p => Math.max(1, p - 1))}
              disabled={pageCount <= 1}
              className="p-1 text-slate-400 hover:text-white disabled:opacity-40 transition cursor-pointer"
              title="Remove Page"
              aria-label="Remove Page"
            >
              <Minus className="h-3.5 sm:h-4 w-3.5 sm:w-4" />
            </button>
            <span className="text-[10px] sm:text-xs font-bold text-slate-300 min-w-13.75 sm:min-w-17.5 text-center">
              {pageCount} {pageCount === 1 ? 'Page' : 'Pages'}
            </span>
            <button
              onClick={() => setPageCount(p => Math.min(4, p + 1))}
              disabled={pageCount >= 4}
              className="p-1 text-slate-400 hover:text-white disabled:opacity-40 transition cursor-pointer"
              title="Add Page"
              aria-label="Add Page"
            >
              <Plus className="h-3.5 sm:h-4 w-3.5 sm:w-4" />
            </button>
          </div>
        )}

        {/* Export buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setShowMobilePreviewModal(true)}
            className="lg:hidden px-2.5 sm:px-4 py-1.5 sm:py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-[10px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm shadow-indigo-950/20"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Preview</span>
          </button>
          <button
            onClick={handleExportPng}
            className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-[10px] sm:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            title="Export PNG"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export PNG</span>
          </button>
          <button
            onClick={handleExportPdf}
            className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] sm:text-xs font-bold transition flex items-center gap-1.5 shadow-sm shadow-emerald-950/20 cursor-pointer"
            title="Download PDF"
          >
            <FileText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download PDF</span>
          </button>
        </div>
      </header>

      {/* 2. DYNAMIC WORKSPACE BODY */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto lg:overflow-hidden relative">
        
        {/* LEFT PANEL: Side Navigation & Sidebar Forms */}
        <div className="flex flex-col lg:flex-row border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950/80 shrink-0 z-20 w-full lg:w-96 max-w-none lg:max-w-md h-auto lg:h-full">
          {/* Icons Navigation bar */}
          <div className="flex flex-row lg:flex-col items-center justify-around lg:justify-start gap-4 p-4 lg:py-6 border-b lg:border-b-0 lg:border-r border-slate-900 bg-slate-950 w-full lg:w-16 shrink-0">
            {[
              { id: 'form', label: 'Inputs', icon: Sliders },
              { id: 'templates', label: 'Templates', icon: Type },
              { id: 'layers', label: 'Layers', icon: Layers },
              { id: 'ai', label: 'AI Writer', icon: Sparkles }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-bold w-12 transition ${
                    isActive 
                      ? 'text-indigo-400 bg-indigo-950/40 border border-indigo-900/60' 
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Expanded Sidebar Drawer */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === 'form' && (
              <FormBuilder
                formSchema={formSchema}
                formData={formData}
                onChange={handleFormChange}
                lang={lang}
                onLangChange={setLang}
                toolId={toolId}
                onAiGenerate={handleAiWriter}
                onTranslate={handleTranslateField}
                translatingKeys={translatingKeys}
                onAddField={handleAddCustomField}
                onAddSection={handleAddCustomSection}
              />
            )}

            {activeTab === 'templates' && (
              <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Select Template Layout
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {config.templates.map(tmpl => {
                    const isSelected = selectedTemplate.id === tmpl.id;
                    return (
                      <button
                        key={tmpl.id}
                        onClick={() => handleSelectTemplate(tmpl)}
                        className={`p-3.5 rounded-2xl text-left border transition relative flex items-center justify-between ${
                          isSelected
                            ? 'bg-indigo-950/30 text-indigo-400 border-indigo-500/80 shadow-md'
                            : 'bg-slate-900 hover:bg-slate-850 text-slate-300 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold">{tmpl.name}</p>
                          <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-semibold">
                            {tmpl.category}
                          </p>
                        </div>
                        {isSelected && <Check className="h-4 w-4 text-indigo-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'layers' && (
              <div className="space-y-4">
                {/* Custom element inserters */}
                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl space-y-2.5">
                  <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-500">Insert Elements</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleAddCustomText}
                      className="py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-indigo-950/20"
                    >
                      <Plus className="h-3.5 w-3.5" /> Custom Text
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustomLine}
                      className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-[10px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" /> Custom Line
                    </button>
                  </div>
                </div>

                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Canvas Layers Map
                </h3>
                <div className="space-y-2">
                  {[...elements].reverse().map((el, revIndex) => {
                    const index = elements.length - 1 - revIndex;
                    const isSelected = selectedIds.includes(el.id);
                    return (
                      <div
                        key={el.id}
                        className={`flex items-center justify-between p-2 rounded-xl border text-xs font-semibold ${
                          isSelected 
                            ? 'bg-indigo-950/20 border-indigo-900 text-indigo-400' 
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="truncate flex-1 max-w-37.5">{el.name}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => toggleLayerVisible(el.id)}
                            className="p-1 hover:text-white transition"
                            title="Toggle Visibility"
                          >
                            {el.visible === false ? '👁️‍🗨️' : '👁️'}
                          </button>
                          <button
                            onClick={() => toggleLayerLock(el.id)}
                            className="p-1 hover:text-white transition"
                            title="Toggle Lock"
                          >
                            {el.locked ? '🔒' : '🔓'}
                          </button>
                          <button
                            onClick={() => reorderLayer(el.id, 'up')}
                            className="p-1 hover:text-white transition"
                            disabled={index === elements.length - 1}
                            title="Move Forward"
                          >
                            ▲
                          </button>
                          <button
                            onClick={() => reorderLayer(el.id, 'down')}
                            className="p-1 hover:text-white transition"
                            disabled={index === 0}
                            title="Move Backward"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-4">
                <div className="p-3 bg-indigo-950/20 border border-indigo-900/40 rounded-2xl flex items-start gap-2.5">
                  <Sparkles className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-indigo-300">AI Template Assistant</h4>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                      Optimize professional summaries or bio-data introductions directly within the canvas.
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-500">AI Prompt Instruction</label>
                  <textarea
                    rows={4}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-800 bg-slate-900 text-slate-100 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 transition"
                    placeholder="Enter instructions for what the AI should write..."
                  />
                </div>

                <button
                  type="button"
                  onClick={executeAiGeneration}
                  disabled={isGenerating || !aiPrompt}
                  className="w-full py-2 bg-indigo-650 hover:bg-indigo-700 disabled:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  {isGenerating ? 'Drafting Suggestion...' : 'Generate Text'}
                </button>

                {aiResult && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <label className="text-[10px] font-black uppercase text-slate-500">AI Output Draft</label>
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300 leading-relaxed font-sans max-h-40 overflow-y-auto">
                      {aiResult}
                    </div>
                    <button
                      type="button"
                      onClick={applyAiResult}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                    >
                      Apply directly to form
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* MIDDLE AREA: Dynamic graphics Canvas viewport */}
        <div className="hidden lg:flex flex-1 min-h-125 h-150 lg:h-full lg:min-h-0 relative items-center justify-center overflow-hidden p-4 lg:p-6 bg-slate-900">
          <div className="absolute top-4 left-6 z-10 bg-slate-950/80 backdrop-blur-md px-3.5 py-1.5 border border-slate-800 rounded-xl text-[10px] text-slate-400 font-bold uppercase tracking-wider">
            Canvas size: {selectedTemplate.width} × {selectedTemplate.height * pageCount}px
          </div>

          <div className="w-full h-full flex items-center justify-center">
            {isPending ? (
              <div className="text-slate-400 font-bold flex items-center gap-2">
                <RotateCcw className="h-5 w-5 animate-spin text-indigo-400" />
                Updating template workspace...
              </div>
            ) : (
              <CanvasStage
                toolId={toolId}
                elements={elements}
                formData={formData}
                selectedIds={selectedIds}
                onSelect={setSelectedIds}
                lang={lang}
                width={selectedTemplate.width}
                height={selectedTemplate.height * pageCount}
                pageCount={pageCount}
                zoom={zoom}
                onZoomChange={setZoom}
                panX={panX}
                panY={panY}
                onPanChange={(x, y) => {
                  setPanX(x);
                  setPanY(y);
                }}
                onUpdateElementStyles={updateElementStyles}
                resetTrigger={resetTrigger}
              />
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Properties Controls (displays active selection modifiers) */}
        {/* RIGHT PANEL: Properties Controls (displays active selection modifiers) */}
        {selectedIds.length > 0 && (
          <div className="w-full lg:w-64 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-950 p-4 space-y-4 overflow-y-auto lg:h-full z-20 shrink-0">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              {selectedIds.length > 1 ? 'Group Properties' : 'Item properties'}
            </h3>

            {selectedIds.length > 1 ? (
              <div className="space-y-4">
                {/* Selection count */}
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                  <span className="text-slate-500">Selected Items:</span>
                  <span className="font-bold text-indigo-400">{selectedIds.length} elements</span>
                </div>

                {/* Group Alignment Controls */}
                <div className="space-y-2 pt-2 border-t border-slate-850">
                  <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                    Group Alignment
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() => alignSelectedElements('left')}
                      className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                      title="Align Left"
                    >
                      Left
                    </button>
                    <button
                      onClick={() => alignSelectedElements('center')}
                      className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                      title="Align Horizontal Center"
                    >
                      Center
                    </button>
                    <button
                      onClick={() => alignSelectedElements('right')}
                      className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                      title="Align Right"
                    >
                      Right
                    </button>
                    <button
                      onClick={() => alignSelectedElements('top')}
                      className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                      title="Align Top"
                    >
                      Top
                    </button>
                    <button
                      onClick={() => alignSelectedElements('middle')}
                      className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                      title="Align Vertical Middle"
                    >
                      Middle
                    </button>
                    <button
                      onClick={() => alignSelectedElements('bottom')}
                      className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                      title="Align Bottom"
                    >
                      Bottom
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              selectedElement && (
                <div className="space-y-4">
                  {/* Single Element Alignment Controls */}
                  <div className="space-y-2 pb-2 border-b border-slate-850">
                    <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                      Align to Canvas
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => alignSelectedElements('left')}
                        className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                        title="Align Left"
                      >
                        Left
                      </button>
                      <button
                        onClick={() => alignSelectedElements('center')}
                        className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                        title="Align Horizontal Center"
                      >
                        Center
                      </button>
                      <button
                        onClick={() => alignSelectedElements('right')}
                        className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                        title="Align Right"
                      >
                        Right
                      </button>
                      <button
                        onClick={() => alignSelectedElements('top')}
                        className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                        title="Align Top"
                      >
                        Top
                      </button>
                      <button
                        onClick={() => alignSelectedElements('middle')}
                        className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                        title="Align Vertical Middle"
                      >
                        Middle
                      </button>
                      <button
                        onClick={() => alignSelectedElements('bottom')}
                        className="px-2 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition text-center cursor-pointer"
                        title="Align Bottom"
                      >
                        Bottom
                      </button>
                    </div>
                  </div>

                  {/* Type tag */}
                  <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                    <span className="text-slate-500">Name:</span>
                    <span className="font-bold text-slate-300 text-right truncate max-w-30">{selectedElement.name}</span>
                  </div>

                  {/* Coordinates modifier */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-500">Pos X</label>
                      <input
                        type="number"
                        value={Math.round(selectedElement.styles.x)}
                        onChange={(e) => updateElementStyles(selectedElement.id, { x: parseFloat(e.target.value) || 0 })}
                        className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-500">Pos Y</label>
                      <input
                        type="number"
                        value={Math.round(selectedElement.styles.y)}
                        onChange={(e) => updateElementStyles(selectedElement.id, { y: parseFloat(e.target.value) || 0 })}
                        className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                      />
                    </div>
                  </div>

                  {/* Size modifier */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-500">Width</label>
                      <input
                        type="number"
                        value={Math.round(selectedElement.styles.width)}
                        onChange={(e) => updateElementStyles(selectedElement.id, { width: parseFloat(e.target.value) || 0 })}
                        className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-500">Height</label>
                      <input
                        type="number"
                        value={Math.round(selectedElement.styles.height)}
                        onChange={(e) => updateElementStyles(selectedElement.id, { height: parseFloat(e.target.value) || 0 })}
                        className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                      />
                    </div>
                  </div>

                  {/* Opacity slider */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase text-slate-500">
                      <span>Opacity</span>
                      <span>{Math.round((selectedElement.styles.opacity ?? 1) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={selectedElement.styles.opacity ?? 1}
                      onChange={(e) => updateElementStyles(selectedElement.id, { opacity: parseFloat(e.target.value) })}
                      className="w-full accent-indigo-500"
                    />
                  </div>

                  {/* Text specifics modifiers */}
                  {selectedElement.type === 'text' && (
                    <div className="space-y-3 pt-2 border-t border-slate-800">
                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-500">Text Content</label>
                        <textarea
                          rows={3}
                          value={selectedElement.styles.text || ''}
                          onChange={(e) => updateElementStyles(selectedElement.id, { text: e.target.value })}
                          className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 text-slate-100 px-2 py-1.5 font-sans"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-500">Font Family</label>
                        <select
                          value={selectedElement.styles.fontFamily || 'Arial'}
                          onChange={(e) => updateElementStyles(selectedElement.id, { fontFamily: e.target.value })}
                          className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                        >
                          {['Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Garamond', 'Consolas', 'Courier New'].map(f => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-500">Font Size</label>
                        <input
                          type="number"
                          value={selectedElement.styles.fontSize || 12}
                          onChange={(e) => updateElementStyles(selectedElement.id, { fontSize: parseInt(e.target.value) || 12 })}
                          className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-500">Text Align</label>
                        <select
                          value={selectedElement.styles.align || 'left'}
                          onChange={(e) => updateElementStyles(selectedElement.id, { align: e.target.value as any })}
                          className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                        >
                          {['left', 'center', 'right', 'justify'].map(a => (
                            <option key={a} value={a}>{a.toUpperCase()}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-500">Text Color</label>
                        <div className="flex gap-2 items-center">
                          <input
                            type="color"
                            value={selectedElement.styles.fill || '#000000'}
                            onChange={(e) => updateElementStyles(selectedElement.id, { fill: e.target.value })}
                            className="h-7 w-12 border border-slate-800 rounded bg-transparent cursor-pointer"
                          />
                          <span className="text-xs font-mono text-slate-400">{selectedElement.styles.fill || '#000000'}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Shapes specifics modifiers */}
                  {selectedElement.type === 'shape' && (
                    <div className="space-y-3 pt-2 border-t border-slate-800">
                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-500">Fill Color</label>
                        <div className="flex gap-2 items-center">
                          <input
                            type="color"
                            value={selectedElement.styles.fill || '#FFFFFF'}
                            onChange={(e) => updateElementStyles(selectedElement.id, { fill: e.target.value })}
                            className="h-7 w-12 border border-slate-800 rounded bg-transparent cursor-pointer"
                          />
                          <span className="text-xs font-mono text-slate-400">{selectedElement.styles.fill || 'transparent'}</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-500">Stroke Color</label>
                        <div className="flex gap-2 items-center">
                          <input
                            type="color"
                            value={selectedElement.styles.stroke || '#000000'}
                            onChange={(e) => updateElementStyles(selectedElement.id, { stroke: e.target.value })}
                            className="h-7 w-12 border border-slate-800 rounded bg-transparent cursor-pointer"
                          />
                          <span className="text-xs font-mono text-slate-400">{selectedElement.styles.stroke || 'none'}</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-500">Stroke Width</label>
                        <input
                          type="number"
                          value={selectedElement.styles.strokeWidth || 0}
                          onChange={(e) => updateElementStyles(selectedElement.id, { strokeWidth: parseInt(e.target.value) || 0 })}
                          className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5"
                        />
                      </div>
                    </div>
                  )}

                  {/* Delete Element Button */}
                  <div className="pt-4 border-t border-slate-800 mt-4">
                    <button
                      type="button"
                      onClick={() => handleDeleteElement(selectedElement.id)}
                      className="w-full py-2 bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-900/30 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Element
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}

      </div>

      {/* Floating Action Button (FAB) for mobile preview */}
      <div className="fixed bottom-6 right-6 z-40 lg:hidden flex flex-col gap-2">
        <button
          onClick={() => setShowMobilePreviewModal(true)}
          className="flex items-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg shadow-indigo-650/40 text-xs font-black uppercase tracking-wider transition hover:scale-105 active:scale-95 border border-indigo-500 cursor-pointer animate-bounce"
          style={{ animationDuration: '3s' }}
        >
          <Maximize2 className="h-4 w-4" />
          Preview {config.toolId === 'biodata-maker' ? 'Biodata' : 'Resume'}
        </button>
      </div>

      {/* Mobile Preview Modal */}
      {showMobilePreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col lg:hidden animate-in fade-in duration-200">
          <header className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-200">
                {config.toolId === 'biodata-maker' ? 'Marriage Biodata Preview' : 'ATS Resume Preview'}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                Zoom: {Math.round(zoom * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleResetZoom}
                className="p-1 text-slate-400 hover:text-white transition"
                title="Reset Zoom"
                aria-label="Reset Zoom"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                onClick={() => setShowMobilePreviewModal(false)}
                className="px-3 py-1.5 bg-slate-850 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition border border-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </header>
          <div className="flex-1 relative flex items-center justify-center p-4 bg-slate-900 overflow-hidden">
            <div className="absolute top-4 left-6 z-10 bg-slate-950/80 backdrop-blur-md px-3.5 py-1.5 border border-slate-800 rounded-xl text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              Size: {selectedTemplate.width} × {selectedTemplate.height * pageCount}px
            </div>
            <div className="w-full h-full flex items-center justify-center">
              <CanvasStage
                toolId={toolId}
                elements={elements}
                formData={formData}
                selectedIds={selectedIds}
                onSelect={setSelectedIds}
                lang={lang}
                width={selectedTemplate.width}
                height={selectedTemplate.height * pageCount}
                pageCount={pageCount}
                zoom={zoom}
                onZoomChange={setZoom}
                panX={panX}
                panY={panY}
                onPanChange={(x, y) => {
                  setPanX(x);
                  setPanY(y);
                }}
                onUpdateElementStyles={updateElementStyles}
                resetTrigger={resetTrigger}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
