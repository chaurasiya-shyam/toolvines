'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import React, { useState, useEffect, useRef, useTransition, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { 
  ZoomIn, ZoomOut, Maximize2, Minimize2, RotateCcw, Undo2, Redo2, 
  Download, Sparkles, Layers, Sliders, Type, FileText,
  User, Check, ChevronRight, ChevronLeft, HelpCircle, Plus, Minus, Trash2,
  BarChart2, Upload, X
} from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';
import { getStudioConfig, getAdjustedElements } from '@/lib/studio/registry';
import { CanvasElement, ElementStyles, StudioTemplate, FormSection } from '@/lib/studio/types';
import FormBuilder from './FormBuilder';
import StepperWizard from './StepperWizard';
import AtsScorePanel from './AtsScorePanel';
import ResumeImportModal from './ResumeImportModal';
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
  const [activeTab, setActiveTab] = useState<'form' | 'templates' | 'layers' | 'ai' | 'ats'>('form');
  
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
  const [stageInstance, setStageInstance] = useState<any>(null);

  // Multipage Viewport Navigation State
  const [activePage, setActivePage] = useState<number>(1);
  const [templateCategory, setTemplateCategory] = useState<string>('All');
  const [activeThemeColor, setActiveThemeColor] = useState<string>('');

  // Global typography states
  const [globalFontFamily, setGlobalFontFamily] = useState<string>('Arial');
  const [globalFontSizeScale, setGlobalFontSizeScale] = useState<number>(1.0);

  // Custom modal states for adding fields/sections
  const [isAddSectionModalOpen, setIsAddSectionModalOpen] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [isAddFieldModalOpen, setIsAddFieldModalOpen] = useState(false);
  const [activeAddFieldSectionId, setActiveAddFieldSectionId] = useState<string | null>(null);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'textarea' | 'select' | 'image'>('text');

  // Custom Confirm Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Cap activePage to pageCount limits
  useEffect(() => {
    setActivePage(p => Math.min(p, pageCount));
  }, [pageCount]);

  // Guided Mode & Wizard state properties
  const [studioMode, setStudioMode] = useState<'guided' | 'edit'>('guided');
  const [wizardStepIndex, setWizardStepIndex] = useState<number>(0);
  const [hasCompletedFirstDraft, setHasCompletedFirstDraft] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // Load state on mount (Client-side only)
  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem(`tv-studio-state-${toolId}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.hasCompletedFirstDraft) {
          setHasCompletedFirstDraft(true);
          setStudioMode('edit');
        }
      } catch (_) {}
    }
  }, [toolId]);

  // Persist completed state to LocalStorage
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem(`tv-studio-state-${toolId}`, JSON.stringify({ hasCompletedFirstDraft }));
    }
  }, [hasCompletedFirstDraft, toolId, isMounted]);

  // Externalized accordion state
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (config) {
      config.formSchema.forEach((sec) => {
        initial[sec.id] = true;
      });
    }
    return initial;
  });

  // Mobile layout state
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');

  // Resume import modal open state
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Line Height offset state
  const [lineHeight, setLineHeight] = useState<number>(1.4);

  // Spacing sliders batching ref
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // History Undo/Redo stacks
  const [history, setHistory] = useState<CanvasElement[][]>([elements]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // AI Assistant States
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiResult, setAiResult] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [targetAiField, setTargetAiField] = useState<string>('');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isEnhancingText, setIsEnhancingText] = useState(false);
  const [atsJobDescription, setAtsJobDescription] = useState<string>('');
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const importFileInputRef = useRef<HTMLInputElement>(null);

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

  const handleElementSelect = (ids: string[]) => {
    setSelectedIds(ids);

    if (studioMode === 'guided' && ids.length > 0) {
      info('Switch to Full Editor to edit directly on the canvas.');
      return;
    }

    if (studioMode === 'edit' && ids.length === 1) {
      const selectedId = ids[0];
      const el = elements.find(item => item.id === selectedId);
      if (el && el.bindKey) {
        const bindKey = el.bindKey;
        let foundSectionId = '';
        formSchema.forEach(sec => {
          if (sec.fields.some(f => f.bindKey === bindKey)) {
            foundSectionId = sec.id;
          }
        });

        if (foundSectionId) {
          setActiveTab('form');
          setExpandedSections(prev => ({
            ...prev,
            [foundSectionId]: true
          }));

          // Focus the input field after expanding
          setTimeout(() => {
            const inputEl = document.getElementById(`input-${bindKey.replace(/\./g, '_')}`);
            if (inputEl) {
              inputEl.focus();
              inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 100);
        }
      }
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
    setActiveAddFieldSectionId(sectionId);
    setNewFieldLabel('');
    setNewFieldType('text');
    setIsAddFieldModalOpen(true);
  };

  const executeAddCustomField = (label: string, type: 'text' | 'textarea' | 'select' | 'image') => {
    if (!label.trim() || !activeAddFieldSectionId) return;

    const cleanId = 'custom_' + Date.now();
    const bindKey = `custom.${cleanId}`;

    const updatedSchema = formSchema.map(sec => {
      if (sec.id === activeAddFieldSectionId) {
        return {
          ...sec,
          fields: [
            ...sec.fields,
            { id: cleanId, label: label.trim(), type, bindKey, placeholder: `Enter ${label}...` }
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
        type: type === 'image' ? 'image' : 'text',
        name: `${type === 'image' ? 'Photo' : 'Value'}: ${label}`,
        visible: true,
        bindKey: bindKey,
        styles: {
          x: 200,
          y: startY,
          width: type === 'image' ? 100 : 250,
          height: type === 'image' ? 120 : 25,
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
    setIsAddFieldModalOpen(false);
    success(`Custom field "${label}" added to form and canvas.`);
  };

  const handleAddCustomSection = () => {
    setNewSectionTitle('');
    setIsAddSectionModalOpen(true);
  };

  const executeAddCustomSection = (title: string) => {
    if (!title.trim()) return;

    const sectionId = 'sec_' + Date.now();
    const newSection = {
      id: sectionId,
      title: title.trim(),
      fields: []
    };

    setFormSchema(prev => [...prev, newSection]);
    setIsAddSectionModalOpen(false);
    success(`Section "${title}" added successfully. Click "+" next to it to insert custom field rows.`);
  };

  const handleMoveSection = (sectionId: string, direction: 'up' | 'down') => {
    const idx = formSchema.findIndex(sec => sec.id === sectionId);
    if (idx === -1) return;
    if (direction === 'up' && idx === 0) return;
    if (direction === 'down' && idx === formSchema.length - 1) return;

    const updated = [...formSchema];
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    const temp = updated[idx];
    updated[idx] = updated[targetIdx];
    updated[targetIdx] = temp;

    setFormSchema(updated);
    success('Reordered form sections layout sequence.');
  };

  const handleDeleteSection = (sectionId: string) => {
    const section = formSchema.find(s => s.id === sectionId);
    if (!section) return;

    setConfirmDialog({
      isOpen: true,
      title: 'Delete Section',
      message: `Are you sure you want to delete the section "${section.title}"? This will also remove any bound custom fields from the canvas.`,
      onConfirm: () => {
        setFormSchema(prev => prev.filter(s => s.id !== sectionId));

        // Cleanup bound elements from canvas stage
        const fieldBindKeys = section.fields.map(f => f.bindKey);
        const updatedElements = elements.filter(el => {
          if (el.bindKey && fieldBindKeys.includes(el.bindKey)) return false;
          if (fieldBindKeys.some(key => el.id.includes(key))) return false;
          return true;
        });

        setElements(updatedElements);
        pushState(updatedElements);
        success(`Deleted section "${section.title}" and cleared bound canvas nodes.`);
      }
    });
  };

  const handleRemovePage = () => {
    if (pageCount <= 1 || !selectedTemplate) return;

    const targetPageToRemove = pageCount;
    const singlePageHeight = selectedTemplate.height;
    const pageStartY = (targetPageToRemove - 1) * singlePageHeight;

    // Check if there are any custom/bound elements placed on this page
    const elementsOnDeletedPage = elements.filter(el => {
      const isLayout = el.id === 'background' || el.id === 'sidebar-bg' || el.id === 'vertical-divider';
      return !isLayout && el.styles.y >= pageStartY && el.styles.y < pageStartY + singlePageHeight;
    });

    const executeRemoval = () => {
      // Clean up elements belonging to the deleted page bounds
      const updatedElements = elements.filter(el => {
        const isLayout = el.id === 'background' || el.id === 'sidebar-bg' || el.id === 'vertical-divider';
        return isLayout || el.styles.y < pageStartY;
      });

      setElements(updatedElements);
      pushState(updatedElements);
      setPageCount(p => p - 1);
      success(`Removed Page ${targetPageToRemove} and cleaned up coordinates.`);
    };

    if (elementsOnDeletedPage.length > 0) {
      setConfirmDialog({
        isOpen: true,
        title: 'Remove Document Page',
        message: `Page ${targetPageToRemove} contains elements. Removing this page will delete those elements. Do you want to proceed?`,
        onConfirm: executeRemoval
      });
    } else {
      executeRemoval();
    }
  };

  const handleAddCustomText = () => {
    if (!selectedTemplate) return;
    const pageOffset = (activePage - 1) * selectedTemplate.height;
    const newElement: CanvasElement = {
      id: `custom-text-${Date.now()}`,
      type: 'text',
      name: 'Custom Text Box',
      visible: true,
      styles: {
        x: selectedTemplate.width / 2 - 100,
        y: selectedTemplate.height / 2 - 20 + pageOffset,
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
    const pageOffset = (activePage - 1) * selectedTemplate.height;
    const newElement: CanvasElement = {
      id: `custom-line-${Date.now()}`,
      type: 'shape',
      name: 'Custom Divider Line',
      visible: true,
      styles: {
        x: selectedTemplate.width / 2 - 150,
        y: selectedTemplate.height / 2 + pageOffset,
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
      const singlePageH = selectedTemplate.height;
      const elPage = Math.max(0, Math.min(pageCount - 1, Math.floor(el.styles.y / singlePageH)));
      const pageStartY = elPage * singlePageH;
      const w = el.styles.width || 0;
      const h = el.styles.height || 0;

      let newX = el.styles.x;
      let newY = el.styles.y;

      if (alignment === 'left') newX = 0;
      else if (alignment === 'center') newX = (pageW - w) / 2;
      else if (alignment === 'right') newX = pageW - w;
      else if (alignment === 'top') newY = pageStartY;
      else if (alignment === 'middle') newY = pageStartY + (singlePageH - h) / 2;
      else if (alignment === 'bottom') newY = pageStartY + singlePageH - h;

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
    setGlobalFontFamily('Arial');
    setGlobalFontSizeScale(1.0);
    success(`Loaded template: ${template.name}`);
  };

  const handleApplyGlobalFontFamily = (font: string) => {
    setGlobalFontFamily(font);
    const updated = elements.map(el => {
      if (el.type === 'text' && el.id !== 'background' && el.id !== 'sidebar-bg' && el.id !== 'vertical-divider') {
        return {
          ...el,
          styles: {
            ...el.styles,
            fontFamily: font
          }
        };
      }
      return el;
    });
    setElements(updated);
    pushState(updated);
    success(`Applied global font family: ${font}`);
  };

  const handleApplyGlobalFontSizeScale = (scale: number) => {
    setGlobalFontSizeScale(scale);
    const updated = elements.map(el => {
      if (el.type === 'text' && el.id !== 'background' && el.id !== 'sidebar-bg' && el.id !== 'vertical-divider') {
        // Retrieve or initialize baseFontSize property
        const baseSize = el.baseFontSize || el.styles.fontSize || 12;
        const newSize = Math.max(6, Math.round(baseSize * scale));
        return {
          ...el,
          baseFontSize: baseSize,
          styles: {
            ...el.styles,
            fontSize: newSize
          }
        };
      }
      return el;
    });
    setElements(updated);

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      pushState(updated);
    }, 300);
  };

  const handleApplyColorTheme = (primaryColor: string) => {
    setActiveThemeColor(primaryColor);
    const updated = elements.map(el => {
      if (el.id === 'background') return el;
      
      const newStyles = { ...el.styles };
      
      const isPrimaryElement = 
        el.id.startsWith('sec-header-') || 
        el.id.startsWith('sec-title-') ||
        el.id.startsWith('main-sec-title-') ||
        el.id === 'candidate-name' ||
        el.id === 'candidate-name-twocol' ||
        el.id === 'side-contact-hdr' ||
        el.id === 'side-skills-hdr' ||
        el.id === 'side-edu-hdr' ||
        el.id === 'side-lang-hdr' ||
        el.id === 'border-outer' ||
        el.id === 'religious-header' ||
        el.id === 'biodata-title' ||
        el.id.startsWith('rel-role-');
        
      const isLineElement = 
        el.id.startsWith('sec-line-') || 
        el.id.startsWith('main-sec-line-') ||
        el.id === 'header-divider' ||
        el.id === 'right-header-divider' ||
        el.id === 'title-divider' ||
        el.id === 'vertical-divider';

      if (isPrimaryElement) {
        newStyles.fill = primaryColor;
      } else if (isLineElement) {
        newStyles.fill = primaryColor;
        newStyles.stroke = primaryColor;
      }
      
      return {
        ...el,
        styles: newStyles
      };
    });
    setElements(updated);
    pushState(updated);
    success('Color theme applied successfully!');
  };

  const handleApplyLineHeight = (lh: number) => {
    setLineHeight(lh);
    const updated = elements.map(el => {
      if (el.type === 'text' && el.id !== 'background' && el.id !== 'sidebar-bg' && el.id !== 'vertical-divider') {
        return {
          ...el,
          styles: {
            ...el.styles,
            lineHeight: lh
          }
        };
      }
      return el;
    });
    setElements(updated);

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      pushState(updated);
    }, 300);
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
  const handleZoomToFit = () => {
    if (!selectedTemplate || !stageInstance) {
      setZoom(0.85);
      setPanX(50);
      setPanY(20);
      setResetTrigger(prev => prev + 1);
      return;
    }
    const container = stageInstance.container();
    if (!container) return;
    const rect = container.getBoundingClientRect();
    
    const zoomX = (rect.width - 60) / selectedTemplate.width;
    const zoomY = (rect.height - 60) / (selectedTemplate.height * pageCount);
    const fitZoom = Math.min(zoomX, zoomY, 1.2);
    const clampedZoom = Math.max(0.2, fitZoom);

    const px = (rect.width - selectedTemplate.width * clampedZoom) / 2;
    const py = (rect.height - selectedTemplate.height * pageCount * clampedZoom) / 2;

    setZoom(clampedZoom);
    setPanX(px);
    setPanY(py + (activePage - 1) * selectedTemplate.height * clampedZoom);
    success('Fitted canvas scale to workspace window.');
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

  const handleAiEnhanceText = async (element: CanvasElement, currentText: string) => {
    if (!currentText.trim()) {
      toastError('Text content is empty.');
      return;
    }
    setIsEnhancingText(true);
    try {
      info('AI is enhancing your text...');
      const responseText = await callOpenAi({
        systemPrompt: 'You are an expert resume writer and career coach. Your task is to rewrite the input text to make it extremely professional, grammatically correct, clear, and action-oriented. Keep the length and format similar to the original text. Do not add any conversational remarks, intros, or markdown formatting wrapper (like quotes), just return the rewritten professional text.',
        userPrompt: `Rewrite this text to make it professional and impactful for a resume/CV: "${currentText}"`,
        tool: toolId
      });
      if (responseText && responseText.trim()) {
        const cleanVal = responseText.trim();
        if (element.bindKey) {
          handleFormChange(element.bindKey, cleanVal);
        } else {
          updateElementStyles(element.id, { text: cleanVal });
        }
        success('Text enhanced successfully by AI!');
      }
    } catch (err: any) {
      toastError(err.message || 'AI Enhancement failed.');
    } finally {
      setIsEnhancingText(false);
    }
  };

  const atsAnalysis = useMemo(() => {
    if (toolId !== 'resume-builder') return null;

    const resumeText = Object.values(formData)
      .map(v => String(v || ''))
      .join(' ')
      .toLowerCase();

    const stopWords = new Set([
      'the', 'is', 'and', 'to', 'in', 'of', 'for', 'with', 'a', 'an', 'on', 'at', 'by', 'from',
      'this', 'that', 'it', 'your', 'our', 'us', 'we', 'they', 'them', 'are', 'be', 'as', 'or',
      'about', 'how', 'which', 'who', 'whose', 'whom', 'can', 'will', 'would', 'should', 'could',
      'has', 'have', 'had', 'do', 'does', 'did', 'but', 'not', 'so', 'then', 'than', 'into'
    ]);

    const jdWords = atsJobDescription
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w));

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

    const checks = {
      summary: (formData['resume.summary.text'] || '').trim().length > 30,
      experience: (formData['resume.experience.details'] || '').trim().length > 50,
      skills: (formData['resume.sidebar_skills'] || '').trim().length > 15,
      education: (formData['resume.sidebar_education'] || '').trim().length > 15,
    };

    let baseScore = 20;
    if (checks.summary) baseScore += 10;
    if (checks.experience) baseScore += 20;
    if (checks.skills) baseScore += 10;
    if (checks.education) baseScore += 10;

    let matchScore = 0;
    if (sortedKeywords.length > 0) {
      matchScore = Math.round((matched.length / sortedKeywords.length) * 30);
    } else {
      matchScore = 15;
    }

    const totalScore = Math.min(100, baseScore + matchScore);

    return {
      score: totalScore,
      matched,
      missing,
      checks,
      keywordsCount: sortedKeywords.length
    };
  }, [formData, atsJobDescription, toolId]);

  const categories = useMemo(() => {
    if (!config) return ['All'];
    const list = new Set<string>();
    config.templates.forEach(t => {
      if (t.category) list.add(t.category);
    });
    return ['All', ...Array.from(list)];
  }, [config]);

  const filteredTemplates = useMemo(() => {
    if (!config) return [];
    if (templateCategory === 'All') return config.templates;
    return config.templates.filter(t => t.category === templateCategory);
  }, [config, templateCategory]);

  const estimateTextHeight = (text: string, width: number, fontSize: number, lineHeight: number = 1.4): number => {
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
  };

  const handleSmartAutofit = () => {
    if (!selectedTemplate) return;

    const targetMaxHeight = selectedTemplate.height; // Fit to ONE page bounds (e.g. 1100px)
    
    let currentScale = 1.0;
    let currentLineHeight = 1.4;
    let fits = false;

    // Capture initial elements for revert capability
    const initialElements = [...elements];
    let finalElements = [...elements];

    // Iteratively scale font size and line height to find the perfect fit
    for (let scale = 1.0; scale >= 0.65; scale -= 0.05) {
      for (let lh = 1.4; lh >= 1.15; lh -= 0.05) {
        const tempElements = initialElements.map(el => {
          if (el.type === 'text' && el.id !== 'background' && el.id !== 'sidebar-bg' && el.id !== 'vertical-divider') {
            const baseSize = el.baseFontSize || el.styles.fontSize || 12;
            const newSize = Math.max(6, Math.round(baseSize * scale));
            return {
              ...el,
              baseFontSize: baseSize,
              styles: {
                ...el.styles,
                fontSize: newSize,
                lineHeight: lh
              }
            };
          }
          return el;
        });

        // Compute actual layout coordinates with this theme combination
        const adjusted = getAdjustedElements(toolId, tempElements, formData, selectedTemplate.width, selectedTemplate.height);
        
        let maxY = 0;
        adjusted.forEach(el => {
          if (el.visible !== false && el.id !== 'background' && el.id !== 'sidebar-bg' && el.id !== 'vertical-divider') {
            const y = el.styles.y;
            const h = el.styles.height || 0;
            if (y + h > maxY) maxY = y + h;
          }
        });

        if (maxY <= targetMaxHeight) {
          currentScale = scale;
          currentLineHeight = lh;
          finalElements = tempElements;
          fits = true;
          break;
        }
      }
      if (fits) break;
    }

    if (!fits) {
      // Force minimum values
      currentScale = 0.65;
      currentLineHeight = 1.15;
      finalElements = initialElements.map(el => {
        if (el.type === 'text' && el.id !== 'background' && el.id !== 'sidebar-bg' && el.id !== 'vertical-divider') {
          const baseSize = el.baseFontSize || el.styles.fontSize || 12;
          return {
            ...el,
            baseFontSize: baseSize,
            styles: {
              ...el.styles,
              fontSize: Math.max(6, Math.round(baseSize * 0.65)),
              lineHeight: 1.15
            }
          };
        }
        return el;
      });

      setElements(finalElements);
      pushState(finalElements);
      setGlobalFontSizeScale(0.65);
      setLineHeight(1.15);

      info("Content still doesn't fit at minimum readable size — consider shortening Experience or Summary text.");
    } else {
      setElements(finalElements);
      pushState(finalElements);
      setGlobalFontSizeScale(currentScale);
      setLineHeight(currentLineHeight);

      success(`Successfully fitted to one page! Applied font scale of ${Math.round(currentScale * 100)}% and line height of ${currentLineHeight}.`);
    }
  };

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

  const handleResumeImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    info('Parsing resume. Please wait...');

    try {
      let text = '';
      if (file.name.endsWith('.txt')) {
        const reader = new FileReader();
        text = await new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsText(file);
        });
      } else if (file.name.endsWith('.docx')) {
        info('Loading Word document parser...');
        await loadScript('https://unpkg.com/mammoth@1.6.0/mammoth.browser.min.js');
        
        const arrayBuffer = await file.arrayBuffer();
        const result = await (window as any).mammoth.extractRawText({ arrayBuffer });
        text = result.value || '';
      } else if (file.name.endsWith('.pdf')) {
        info('Loading PDF document parser...');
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
        throw new Error('Unsupported file format. Please upload a PDF, DOCX, or TXT file.');
      }

      if (!text.trim()) {
        throw new Error('No readable text found in the document.');
      }

      await parseAndPopulateResume(text);
      success('Resume imported and parsed successfully!');
    } catch (err: any) {
      toastError(err.message || 'Failed to parse resume.');
    } finally {
      setIsImporting(false);
      if (importFileInputRef.current) importFileInputRef.current.value = '';
    }
  };

  const parseAndPopulateResume = async (text: string) => {
    // Fallback parser baseline definitions
    const emailRegex = /[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/;
    const emailMatch = text.match(emailRegex);
    const email = emailMatch ? emailMatch[0] : '';

    const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/;
    const phoneMatch = text.match(phoneRegex);
    const phone = phoneMatch ? phoneMatch[0] : '';

    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const nameCandidate = lines[0] || '';
    const titleCandidate = lines[1] && lines[1].length < 50 ? lines[1] : 'Professional Developer';

    let contactLine = '';
    if (email) contactLine += `${email}  |  `;
    if (phone) contactLine += `${phone}  |  `;
    contactLine += 'City, State';

    try {
      const parsePrompt = `You are an expert resume parser. Analyze the input text and extract ALL structured sections. 
Extract and organize the data into a valid JSON object matching these exact keys:
1. "personal.name": The candidate's full name.
2. "personal.title": Professional title (e.g., Senior Software Developer).
3. "personal.contactLine": A single line summary of contact details (e.g. "email@domain.com  |  Phone  |  Location").
4. "resume.summary.text": A professional profile or summary paragraph.
5. "resume.experience.details": The complete work history/experience details (preserve original text, subheadings, spacing, and bullet points. Do not summarize or truncate).
6. "resume.projects.details": Detail of major projects (preserve original text, formatting, and bullets. Do not truncate).
7. "resume.sidebar_skills": Skills list formatted nicely (e.g. bullet points like "• React\\n• Node.js\\n• TypeScript").
8. "resume.sidebar_education": Education history, formatting degrees and schools nicely.
9. "resume.sidebar_contact": Short contact details block (e.g. "✉ email@domain.com\\n☎ Phone Number").

Return ONLY a valid JSON object. Do not include markdown code block wrappers (do not write \`\`\`json), do not write explanations. Just return raw JSON.

Raw text to parse:
${text}`;

      const aiResponse = await callOpenAi({
        systemPrompt: 'You are a precise resume parser. Return raw JSON only.',
        userPrompt: parsePrompt,
        tool: toolId
      });

      // Robust JSON extraction helper
      const extractJson = (str: string): any => {
        try {
          return JSON.parse(str.trim());
        } catch (e) {
          const match = str.match(/\{[\s\S]*\}/);
          if (match) {
            try {
              return JSON.parse(match[0]);
            } catch (inner) {
              throw new Error('Could not parse extracted JSON block.');
            }
          }
          throw e;
        }
      };
      
      const parsed = extractJson(aiResponse);

      setFormData(prev => ({
        ...prev,
        'personal.name': parsed['personal.name'] || nameCandidate,
        'personal.title': parsed['personal.title'] || titleCandidate,
        'personal.contactLine': parsed['personal.contactLine'] || contactLine,
        'resume.summary.text': parsed['resume.summary.text'] || prev['resume.summary.text'],
        'resume.experience.details': parsed['resume.experience.details'] || prev['resume.experience.details'],
        'resume.projects.details': parsed['resume.projects.details'] || prev['resume.projects.details'],
        'resume.sidebar_contact': parsed['resume.sidebar_contact'] || `✉ ${email || 'email@domain.com'}\n☎ ${phone || 'Phone Number'}`,
        'resume.sidebar_skills': parsed['resume.sidebar_skills'] || prev['resume.sidebar_skills'],
        'resume.sidebar_education': parsed['resume.sidebar_education'] || prev['resume.sidebar_education']
      }));
    } catch (err) {
      console.warn('AI Parsing failed, falling back to heuristics:', err);
      let summary = '';
      let experience = '';
      let projects = '';
      let education = '';
      let skills = '';

      let currentSection = '';
      lines.forEach(line => {
        const lower = line.toLowerCase();
        if (lower.includes('summary') || lower.includes('profile') || lower.includes('about me')) {
          currentSection = 'summary';
          return;
        }
        if (lower.includes('experience') || lower.includes('employment') || lower.includes('work history')) {
          currentSection = 'experience';
          return;
        }
        if (lower.includes('project')) {
          currentSection = 'projects';
          return;
        }
        if (lower.includes('education')) {
          currentSection = 'education';
          return;
        }
        if (lower.includes('skill')) {
          currentSection = 'skills';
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

      setFormData(prev => ({
        ...prev,
        'personal.name': nameCandidate,
        'personal.title': titleCandidate,
        'personal.contactLine': contactLine,
        'resume.summary.text': summary.trim() || prev['resume.summary.text'],
        'resume.experience.details': experience.trim() || prev['resume.experience.details'],
        'resume.projects.details': projects.trim() || prev['resume.projects.details'],
        'resume.sidebar_contact': `✉ ${email || 'email@domain.com'}\n☎ ${phone || 'Phone Number'}`,
        'resume.sidebar_skills': skills.trim() ? skills.trim() : prev['resume.sidebar_skills'],
        'resume.sidebar_education': education.trim() ? education.trim() : prev['resume.sidebar_education']
      }));
    }
  };

  const handleExportDocx = async () => {
    const isDevanagari = lang !== 'en' || Object.values(formData).some(val => /[\u0900-\u097F]/.test(String(val)));
    if (isDevanagari) {
      info("Word docx exports are optimized for English content. For Hindi/Devanagari styling, please download as PDF.");
    }

    info('Loading DOCX compiler engine...');
    try {
      await loadScript('https://unpkg.com/docx@8.2.0/build/index.js');
      const docxLib = (window as any).docx;
      if (!docxLib) throw new Error('DOCX library not loaded correctly.');

      const { Document, Paragraph, TextRun, Packer, HeadingLevel, Table, TableRow, TableCell, WidthType } = docxLib;
      let doc;

      if (toolId === 'resume-builder') {
        doc = new Document({
          sections: [{
            properties: {},
            children: [
              new Paragraph({
                heading: HeadingLevel.HEADING_1,
                alignment: 'center',
                children: [
                  new TextRun({
                    text: (formData['personal.name'] || 'FIRSTNAME LASTNAME').toUpperCase(),
                    bold: true,
                    size: 32,
                    font: 'Arial',
                    color: '000000'
                  })
                ]
              }),
              new Paragraph({
                alignment: 'center',
                children: [
                  new TextRun({
                    text: formData['personal.title'] || 'Professional Developer',
                    italics: true,
                    size: 20,
                    font: 'Arial',
                    color: '444444'
                  })
                ]
              }),
              new Paragraph({
                alignment: 'center',
                spacing: { after: 200 },
                children: [
                  new TextRun({
                    text: formData['personal.contactLine'] || 'email@domain.com  |  Phone',
                    size: 18,
                    font: 'Arial',
                    color: '666666'
                  })
                ]
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 200, after: 100 },
                children: [
                  new TextRun({ text: "PROFESSIONAL SUMMARY", bold: true, size: 24, font: 'Arial', color: '111111' })
                ]
              }),
              new Paragraph({
                spacing: { after: 200 },
                children: [
                  new TextRun({
                    text: formData['resume.summary.text'] || 'Summary details...',
                    size: 20,
                    font: 'Arial'
                  })
                ]
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 200, after: 100 },
                children: [
                  new TextRun({ text: "WORK EXPERIENCE", bold: true, size: 24, font: 'Arial', color: '111111' })
                ]
              }),
              ... (formData['resume.experience.details'] || 'Experience...').split('\n').map((line: string) => {
                return new Paragraph({
                  spacing: { after: 80 },
                  children: [
                    new TextRun({
                      text: line,
                      size: 20,
                      font: 'Arial'
                    })
                  ]
                });
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 200, after: 100 },
                children: [
                  new TextRun({ text: "FEATURED PROJECTS", bold: true, size: 24, font: 'Arial', color: '111111' })
                ]
              }),
              ... (formData['resume.projects.details'] || 'Projects...').split('\n').map((line: string) => {
                return new Paragraph({
                  spacing: { after: 80 },
                  children: [
                    new TextRun({
                      text: line,
                      size: 20,
                      font: 'Arial'
                    })
                  ]
                });
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 200, after: 100 },
                children: [
                  new TextRun({ text: "EDUCATION & SKILLS", bold: true, size: 24, font: 'Arial', color: '111111' })
                ]
              }),
              new Paragraph({
                spacing: { after: 80 },
                children: [
                  new TextRun({
                    text: "Core Skills:",
                    bold: true,
                    size: 20,
                    font: 'Arial'
                  })
                ]
              }),
              ... (formData['resume.sidebar_skills'] || 'Skills...').split('\n').map((line: string) => {
                return new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: line,
                      size: 20,
                      font: 'Arial'
                    })
                  ]
                });
              }),
              new Paragraph({
                spacing: { before: 100, after: 80 },
                children: [
                  new TextRun({
                    text: "Education History:",
                    bold: true,
                    size: 20,
                    font: 'Arial'
                  })
                ]
              }),
              ... (formData['resume.sidebar_education'] || 'Education...').split('\n').map((line: string) => {
                return new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({
                      text: line,
                      size: 20,
                      font: 'Arial'
                    })
                  ]
                });
              })
            ]
          }]
        });
      } else if (toolId === 'biodata-maker') {
        const buildRelationsRow = (roleKey: string, nameKey: string, occKey: string) => {
          return new TableRow({
            children: [
              new TableCell({
                width: { size: 30, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: [new TextRun({ text: formData[`personal.${roleKey}`] || '', bold: true, font: 'Arial', size: 20 })] })]
              }),
              new TableCell({
                width: { size: 35, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: [new TextRun({ text: formData[`personal.${nameKey}`] || '', font: 'Arial', size: 20 })] })]
              }),
              new TableCell({
                width: { size: 35, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ children: [new TextRun({ text: formData[`personal.${occKey}`] || '', font: 'Arial', size: 20 })] })]
              })
            ]
          });
        };

        doc = new Document({
          sections: [{
            properties: {},
            children: [
              new Paragraph({
                alignment: 'center',
                children: [new TextRun({ text: formData['religious.header'] || '|| श्री गणेशाय नमः ||', bold: true, size: 24, font: 'Arial' })]
              }),
              new Paragraph({
                alignment: 'center',
                spacing: { before: 100, after: 200 },
                children: [new TextRun({ text: 'BIODATA', bold: true, size: 36, font: 'Arial', color: '800020' })]
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 150, after: 80 },
                children: [new TextRun({ text: "PERSONAL PROFILE", bold: true, size: 24, font: 'Arial', color: '800020' })]
              }),
              ...['name', 'dob', 'tob', 'pob', 'height', 'complexion'].map(field => {
                const label = field.charAt(0).toUpperCase() + field.slice(1);
                return new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({ text: `${label}: `, bold: true, font: 'Arial', size: 20 }),
                    new TextRun({ text: formData[`personal.${field}`] || '', font: 'Arial', size: 20 })
                  ]
                });
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 150, after: 80 },
                children: [new TextRun({ text: "HOROSCOPE DETAILS", bold: true, size: 24, font: 'Arial', color: '800020' })]
              }),
              ...['rashi', 'gothra', 'nakshatra', 'manglik', 'gan', 'nadi'].map(field => {
                const label = field.charAt(0).toUpperCase() + field.slice(1);
                return new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({ text: `${label}: `, bold: true, font: 'Arial', size: 20 }),
                    new TextRun({ text: formData[`personal.${field}`] || '', font: 'Arial', size: 20 })
                  ]
                });
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 150, after: 80 },
                children: [new TextRun({ text: "EDUCATION & PROFESSION", bold: true, size: 24, font: 'Arial', color: '800020' })]
              }),
              ...['education', 'occupation', 'income'].map(field => {
                const label = field.charAt(0).toUpperCase() + field.slice(1);
                return new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({ text: `${label}: `, bold: true, font: 'Arial', size: 20 }),
                    new TextRun({ text: formData[`personal.${field}`] || '', font: 'Arial', size: 20 })
                  ]
                });
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 150, after: 100 },
                children: [new TextRun({ text: "FAMILY MEMBERS", bold: true, size: 24, font: 'Arial', color: '800020' })]
              }),
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Relation', bold: true, font: 'Arial', size: 20 })] })] }),
                      new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Name', bold: true, font: 'Arial', size: 20 })] })] }),
                      new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Occupation', bold: true, font: 'Arial', size: 20 })] })] })
                    ]
                  }),
                  buildRelationsRow('relation1_role', 'relation1_name', 'relation1_occ'),
                  buildRelationsRow('relation2_role', 'relation2_name', 'relation2_occ'),
                  buildRelationsRow('relation3_role', 'relation3_name', 'relation3_occ'),
                  buildRelationsRow('relation4_role', 'relation4_name', 'relation4_occ'),
                  buildRelationsRow('relation5_role', 'relation5_name', 'relation5_occ')
                ]
              }),

              new Paragraph({
                heading: HeadingLevel.HEADING_2,
                spacing: { before: 150, after: 80 },
                children: [new TextRun({ text: "CONTACT DETAILS", bold: true, size: 24, font: 'Arial', color: '800020' })]
              }),
              ...['phone', 'email', 'address'].map(field => {
                const label = field.charAt(0).toUpperCase() + field.slice(1);
                return new Paragraph({
                  spacing: { after: 60 },
                  children: [
                    new TextRun({ text: `${label}: `, bold: true, font: 'Arial', size: 20 }),
                    new TextRun({ text: formData[`personal.${field}`] || '', font: 'Arial', size: 20 })
                  ]
                });
              })
            ]
          }]
        });
      }

      if (!doc) return;

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${formData['personal.name'] || 'document'}-${toolId === 'resume-builder' ? 'resume' : 'biodata'}.docx`;
      link.click();
      URL.revokeObjectURL(url);
      success('Exported DOCX document successfully!');
    } catch (err: any) {
      toastError(err.message || 'Failed to generate Word document.');
    }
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
    if (!stageInstance || !selectedTemplate) {
      toastError('Drawing workspace is not fully loaded yet.');
      return;
    }

    info('Preparing high-resolution image export...');
    
    // Clear selection temporarily to hide transformer line guides
    const prevSelectedIds = [...selectedIds];
    setSelectedIds([]);

    setTimeout(() => {
      try {
        const oldScale = stageInstance.scale();
        const oldPos = stageInstance.position();
        const oldHeight = stageInstance.height();

        // Temporarily resize stage height to full document length & reset coordinates
        stageInstance.height(selectedTemplate.height * pageCount);
        stageInstance.scale({ x: 1, y: 1 });
        stageInstance.position({ x: 0, y: 0 });
        stageInstance.draw();

        const dataUrl = stageInstance.toDataURL({
          x: 0,
          y: 0,
          width: selectedTemplate ? selectedTemplate.width : stageInstance.width(),
          height: selectedTemplate ? selectedTemplate.height * pageCount : stageInstance.height(),
          pixelRatio: 2 // High quality 2x upscale (print resolution)
        });

        // Restore transform and height states
        stageInstance.height(oldHeight);
        stageInstance.scale(oldScale);
        stageInstance.position(oldPos);
        stageInstance.draw();

        // Restore user element highlights
        setSelectedIds(prevSelectedIds);

        // Download trigger
        const link = document.createElement('a');
        link.download = `${toolId}-design.png`;
        link.href = dataUrl;
        link.click();
        success('Exported high-resolution PNG image.');
      } catch (err) {
        console.error('PNG export failed:', err);
        toastError('Failed to generate high-resolution image.');
      }
    }, 50);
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
          const elementPage = Math.max(0, Math.min(pageCount - 1, Math.floor(el.styles.y / singlePageHeight)));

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
    } catch (err) {
      console.error('Vector PDF export failed, falling back to canvas screenshot:', err);
      if (!stageInstance) {
        toastError('Failed to generate PDF. Drawing workspace is not ready.');
        return;
      }
      try {
        const { jsPDF } = await import('jspdf');
        const prevSelectedIds = [...selectedIds];
        setSelectedIds([]);

        setTimeout(() => {
          try {
            const oldScale = stageInstance.scale();
            const oldPos = stageInstance.position();
            const oldHeight = stageInstance.height();

            // Temporarily resize stage height to full document length & reset coordinates
            stageInstance.height(selectedTemplate.height * pageCount);
            stageInstance.scale({ x: 1, y: 1 });
            stageInstance.position({ x: 0, y: 0 });
            stageInstance.draw();

            const pdf = new jsPDF({
              orientation: imgWidth > singlePageHeight ? 'landscape' : 'portrait',
              unit: 'px',
              format: [imgWidth, singlePageHeight]
            });

            for (let pIdx = 0; pIdx < pageCount; pIdx++) {
              if (pIdx > 0) {
                pdf.addPage([imgWidth, singlePageHeight]);
              }
              const pageDataUrl = stageInstance.toDataURL({
                x: 0,
                y: pIdx * singlePageHeight,
                width: imgWidth,
                height: singlePageHeight,
                pixelRatio: 2
              });
              pdf.addImage(pageDataUrl, 'PNG', 0, 0, imgWidth, singlePageHeight);
            }

            // Restore transform and height states
            stageInstance.height(oldHeight);
            stageInstance.scale(oldScale);
            stageInstance.position(oldPos);
            stageInstance.draw();
            setSelectedIds(prevSelectedIds);

            pdf.save(`${toolId}-design.pdf`);
            success('Document downloaded as high-quality multi-page PDF.');
          } catch (fallbackErr) {
            console.error('Fallback PDF export failed:', fallbackErr);
            toastError('Failed to generate PDF.');
          }
        }, 50);
      } catch (loadErr) {
        console.error('PDF Library loading failed:', loadErr);
        toastError('Failed to load PDF export module.');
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
      <input
        type="file"
        ref={importFileInputRef}
        onChange={handleResumeImport}
        accept=".pdf,.docx,.txt"
        className="hidden"
      />
      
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
          <button
            onClick={handleToggleFullscreen}
            className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer ml-2 shadow-xs border border-indigo-500/30"
          >
            {isFullscreen ? <Minimize2 className="h-3 w-3 text-indigo-200" /> : <Maximize2 className="h-3 w-3" />}
            {isFullscreen ? "Exit Fullscreen" : "Fullscreen View"}
          </button>
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer ml-2 shadow-xs"
          >
            {isSidebarCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
            {isSidebarCollapsed ? "Show Sidebar" : "Hide Sidebar"}
          </button>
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
            <button onClick={handleZoomToFit} className="p-1 text-slate-400 hover:text-white transition" title="Fit Canvas to Viewport" aria-label="Fit Canvas to Viewport">
              <Maximize2 className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-emerald-450" />
            </button>
            <button onClick={handleToggleFullscreen} className="p-1 text-slate-400 hover:text-white transition border-l border-slate-800 pl-2 ml-1" title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"} aria-label="Toggle Fullscreen">
              {isFullscreen ? <Minimize2 className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-indigo-400" /> : <Maximize2 className="h-3.5 sm:h-4 w-3.5 sm:w-4" />}
            </button>
          </div>
        </div>

        {toolId === 'resume-builder' && (
          <div className="flex items-center gap-1 sm:gap-2 bg-slate-900 border border-slate-800 rounded-2xl px-2 sm:px-3 py-1 sm:py-1.5">
            <button
              onClick={handleSmartAutofit}
              className="px-2 py-1 bg-indigo-650 hover:bg-indigo-750 text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition flex items-center gap-1 cursor-pointer shadow-xs mr-2 border border-indigo-600/50"
              title="✨ Auto-fit content to page limits"
            >
              <Sparkles className="h-2.5 w-2.5" />
              <span>Auto-Fit</span>
            </button>
            <button
              onClick={handleRemovePage}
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
              onClick={() => {
                setPageCount(p => {
                  const nextVal = Math.min(4, p + 1);
                  if (nextVal > p) {
                    setActivePage(nextVal);
                  }
                  return nextVal;
                });
              }}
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
          {toolId === 'resume-builder' && (
            <button
              onClick={handleExportDocx}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-blue-650 hover:bg-blue-750 text-white rounded-xl text-[10px] sm:text-xs font-bold transition flex items-center gap-1.5 shadow-sm shadow-blue-950/20 cursor-pointer"
              title="Export Word (DOCX)"
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export DOCX</span>
            </button>
          )}
        </div>
      </header>

      {/* 2. DYNAMIC WORKSPACE BODY */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto lg:overflow-hidden relative">
        
        {/* LEFT PANEL: Side Navigation & Sidebar Forms */}
        <div className={`${isSidebarCollapsed ? 'lg:hidden' : 'lg:flex'} ${mobileTab === 'preview' ? 'hidden md:flex' : 'flex'} flex-col lg:flex-row border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950/80 shrink-0 z-20 w-full lg:w-96 max-w-none lg:max-w-md h-auto lg:h-full`}>
          {/* Icons Navigation bar */}
          {studioMode === 'edit' && (
            <div className="flex flex-row lg:flex-col items-center justify-around lg:justify-start gap-4 p-4 lg:py-6 border-b lg:border-b-0 lg:border-r border-slate-900 bg-slate-950 w-full lg:w-16 shrink-0">
              {[
                { id: 'form', label: 'Inputs', icon: Sliders },
                { id: 'templates', label: 'Templates', icon: Type },
                ...(toolId === 'resume-builder' ? [{ id: 'ats', label: 'ATS Score', icon: BarChart2 }] : []),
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
          )}

          {/* Expanded Sidebar Drawer */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {studioMode === 'guided' ? (
              <StepperWizard
                steps={formSchema}
                currentIndex={wizardStepIndex}
                formData={formData}
                onChange={handleFormChange}
                onNext={() => {
                  if (wizardStepIndex < formSchema.length - 1) {
                    setWizardStepIndex(wizardStepIndex + 1);
                  } else {
                    setHasCompletedFirstDraft(true);
                    setStudioMode('edit');
                    success('Congratulations on completing your draft! Switched to full editor mode.');
                  }
                }}
                onBack={() => {
                  if (wizardStepIndex > 0) {
                    setWizardStepIndex(wizardStepIndex - 1);
                  }
                }}
                onJumpToStep={(idx) => {
                  setWizardStepIndex(idx);
                }}
                onSwitchToFullEditor={() => {
                  setHasCompletedFirstDraft(true);
                  setStudioMode('edit');
                  success('Switched to full editor mode.');
                }}
                toolId={toolId}
                onAiGenerate={handleAiWriter}
                onTranslate={handleTranslateField}
                translatingKeys={translatingKeys}
              />
            ) : (
              <>
                {activeTab === 'form' && (
                  <div className="space-y-4">
                    {toolId === 'resume-builder' && (
                      <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col gap-2 shadow-inner">
                        <div className="flex items-center justify-between select-none">
                          <span className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">Start from existing</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => importFileInputRef.current?.click()}
                          disabled={isImporting}
                          className="w-full py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-indigo-950/20 disabled:opacity-50"
                        >
                          {isImporting ? (
                            <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          <span>{isImporting ? 'Parsing resume...' : 'Import & Parse Resume'}</span>
                        </button>
                        <p className="text-[9px] text-slate-500 font-medium text-center">
                          Supports PDF, Word (DOCX), or plain text (TXT) formats.
                        </p>
                      </div>
                    )}
                    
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
                      onMoveSection={handleMoveSection}
                      onDeleteSection={handleDeleteSection}
                      expandedSections={expandedSections}
                      onToggleSection={(secId) => setExpandedSections(prev => ({ ...prev, [secId]: !prev[secId] }))}
                    />
                  </div>
                )}

                {activeTab === 'ats' && (
                  <AtsScorePanel
                    formData={formData}
                    elements={elements}
                    onChange={handleFormChange}
                  />
                )}

                {activeTab === 'templates' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                        Select Template Layout
                      </h3>
                      {/* Sub-category selection tabs */}
                      <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                        {categories.map(cat => (
                          <button
                            key={cat}
                            onClick={() => setTemplateCategory(cat)}
                            className={`px-3 py-1 rounded-full text-[10px] font-bold border transition whitespace-nowrap cursor-pointer ${
                              templateCategory === cat
                                ? 'bg-indigo-650 text-white border-indigo-500 shadow-sm'
                                : 'bg-slate-900 text-slate-450 border-slate-850 hover:bg-slate-850 hover:text-slate-200'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 max-h-[320px] overflow-y-auto pr-1">
                      {filteredTemplates.map(tmpl => {
                        const isSelected = selectedTemplate.id === tmpl.id;
                        return (
                          <button
                            key={tmpl.id}
                            onClick={() => handleSelectTemplate(tmpl)}
                            className={`p-3.5 rounded-2xl text-left border transition relative flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-950/30 text-indigo-400 border-indigo-500/80 shadow-md ring-1 ring-indigo-500/35'
                                : 'bg-slate-900 hover:bg-slate-850 text-slate-300 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div>
                              <p className="text-xs font-bold">{tmpl.name}</p>
                              <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-semibold">
                                {tmpl.category}
                              </p>
                            </div>
                            {isSelected && <Check className="h-4 w-4 text-indigo-400 animate-in fade-in duration-200" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-4 border-t border-slate-850 space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                        Global Styling & Theme
                      </h3>

                      <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl space-y-4">
                        <div>
                          <label className="text-[10px] font-black uppercase text-slate-500 block mb-2">Color Theme Swatches</label>
                          <div className="flex flex-wrap gap-2">
                            {(toolId === 'resume-builder'
                              ? [
                                  { name: 'Charcoal', value: '#1A1A1A' },
                                  { name: 'Midnight', value: '#1E3A8A' },
                                  { name: 'Teal Mint', value: '#0F766E' },
                                  { name: 'Crimson', value: '#990000' },
                                  { name: 'Emerald', value: '#0F5132' },
                                  { name: 'Lavender', value: '#7C3AED' }
                                ]
                              : [
                                  { name: 'Crimson', value: '#B8336A' },
                                  { name: 'Maroon', value: '#800020' },
                                  { name: 'Saffron', value: '#FF6F00' },
                                  { name: 'Emerald Gold', value: '#0F5132' },
                                  { name: 'Slate', value: '#4A5568' }
                                ]
                            ).map(swatch => {
                              const isActive = activeThemeColor.toLowerCase() === swatch.value.toLowerCase();
                              return (
                                <button
                                  key={swatch.value}
                                  onClick={() => handleApplyColorTheme(swatch.value)}
                                  className={`w-7 h-7 rounded-full border hover:scale-110 transition cursor-pointer relative flex items-center justify-center ${
                                    isActive ? 'border-indigo-400 ring-2 ring-indigo-500/25' : 'border-slate-800'
                                  }`}
                                  style={{ backgroundColor: swatch.value }}
                                  title={swatch.name}
                                >
                                  {isActive && <Check className="h-3 w-3 text-white drop-shadow-md" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">Global Font Family</label>
                          <select
                            value={globalFontFamily}
                            onChange={(e) => handleApplyGlobalFontFamily(e.target.value)}
                            className="w-full text-xs rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-200 outline-none cursor-pointer"
                          >
                            {lang === 'en' ? (
                              <>
                                <option value="Arial">Arial (Sans-serif)</option>
                                <option value="Inter">Inter (Premium Web Sans)</option>
                                <option value="Lora">Lora (Premium Web Serif)</option>
                                <option value="Fira Code">Fira Code (Premium Monospace)</option>
                                <option value="Georgia">Georgia (Serif)</option>
                                <option value="Times New Roman">Times New Roman (Serif)</option>
                                <option value="Courier New">Courier New (Monospace)</option>
                              </>
                            ) : (
                              <>
                                <option value="Noto Sans Devanagari">Noto Devanagari (Hindi Web)</option>
                                <option value="Arial">Arial (Sans-serif)</option>
                                <option value="Georgia">Georgia (Serif)</option>
                                <option value="Times New Roman">Times New Roman (Serif)</option>
                              </>
                            )}
                          </select>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[10px] font-black uppercase text-slate-500 mb-1">
                            <span>Global Font Size Scale</span>
                            <span className="text-indigo-400 font-bold">{Math.round(globalFontSizeScale * 100)}%</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min="0.8"
                              max="1.5"
                              step="0.05"
                              value={globalFontSizeScale}
                              onChange={(e) => handleApplyGlobalFontSizeScale(parseFloat(e.target.value))}
                              className="flex-1 accent-indigo-500 h-1 cursor-pointer"
                            />
                            <button
                              onClick={() => handleApplyGlobalFontSizeScale(1.0)}
                              className="px-2 py-1 bg-slate-950 border border-slate-800 hover:border-slate-700 text-[9px] font-bold rounded-lg text-slate-450 hover:text-white transition cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[10px] font-black uppercase text-slate-500 mb-1">
                            <span>Line Height / Spacing</span>
                            <span className="text-indigo-400 font-bold">{lineHeight}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min="1.1"
                              max="1.8"
                              step="0.05"
                              value={lineHeight}
                              onChange={(e) => handleApplyLineHeight(parseFloat(e.target.value))}
                              className="flex-1 accent-indigo-500 h-1 cursor-pointer"
                            />
                            <button
                              onClick={() => handleApplyLineHeight(1.4)}
                              className="px-2 py-1 bg-slate-950 border border-slate-800 hover:border-slate-700 text-[9px] font-bold rounded-lg text-slate-450 hover:text-white transition cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                        </div>
                      </div>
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
          </>
        )}
      </div>
    </div>


        {/* MIDDLE AREA: Dynamic graphics Canvas viewport */}
        <div className={`${mobileTab === 'edit' ? 'hidden md:flex' : 'flex'} flex-1 min-h-125 h-150 lg:h-full lg:min-h-0 relative items-center justify-center overflow-hidden p-4 lg:p-6 bg-slate-900`}>
          
          {/* Vertical Page Thumbnail Selector Sidebar */}
          {pageCount > 1 && (
            <div className="absolute left-6 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-2.5 bg-slate-950/70 border border-slate-800 p-2.5 rounded-2xl shadow-xl backdrop-blur-md">
              <span className="text-[7px] font-black text-slate-500 uppercase tracking-widest text-center mb-1">
                Pages
              </span>
              {Array.from({ length: pageCount }).map((_, idx) => {
                const pNum = idx + 1;
                const isPageActive = activePage === pNum;
                return (
                  <button
                    key={pNum}
                    onClick={() => setActivePage(pNum)}
                    className={`w-14 h-20 rounded-lg border transition relative flex flex-col items-center justify-between p-1 bg-slate-900 select-none cursor-pointer ${
                      isPageActive
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md shadow-indigo-950/50'
                        : 'border-slate-800 hover:border-slate-700 text-slate-500'
                    }`}
                  >
                    <div className="flex-1 w-full flex items-center justify-center bg-slate-950/40 rounded border border-slate-850 text-[9px] font-bold text-slate-350">
                      {pNum}
                    </div>
                    <span className={`text-[7px] font-black uppercase mt-1 ${isPageActive ? 'text-indigo-400' : 'text-slate-500'}`}>
                      Page {pNum}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Floating Next/Prev Pagination Overlay */}
          {pageCount > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3 bg-slate-950/85 backdrop-blur-md px-4 py-2 border border-slate-800 rounded-2xl shadow-xl">
              <button
                type="button"
                onClick={() => setActivePage(p => Math.max(1, p - 1))}
                disabled={activePage <= 1}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-850 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                title="Previous Page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-[10px] font-black text-slate-350 select-none uppercase tracking-wider">
                Page {activePage} of {pageCount}
              </span>
              <button
                type="button"
                onClick={() => setActivePage(p => Math.min(pageCount, p + 1))}
                disabled={activePage >= pageCount}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-850 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="absolute top-4 left-6 z-10 bg-slate-950/80 backdrop-blur-md px-3.5 py-1.5 border border-slate-800 rounded-xl text-[10px] text-slate-400 font-bold uppercase tracking-wider">
            Canvas size: {selectedTemplate.width} × {selectedTemplate.height}px (Page {activePage} of {pageCount})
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
                onSelect={handleElementSelect}
                lang={lang}
                width={selectedTemplate.width}
                height={selectedTemplate.height}
                pageCount={pageCount}
                activePage={activePage}
                zoom={zoom}
                onZoomChange={setZoom}
                panX={panX}
                panY={panY - (activePage - 1) * selectedTemplate.height * zoom}
                onPanChange={(x, y, z) => {
                  setPanX(x);
                  const activeZoom = z ?? zoom;
                  setPanY(y + (activePage - 1) * selectedTemplate.height * activeZoom);
                }}
                onUpdateElementStyles={updateElementStyles}
                onFormChange={handleFormChange}
                resetTrigger={resetTrigger}
                onStageReady={setStageInstance}
              />
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Properties Controls (displays active selection modifiers) */}
        {selectedIds.length === 1 && selectedElement && (
          <div className="w-full lg:w-64 border-t lg:border-t-0 lg:border-l border-slate-850 bg-slate-950 p-4 flex flex-col z-20 shrink-0 lg:h-full overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-850 pb-2.5 shrink-0">
              <h3 className="text-xs font-black uppercase tracking-wider text-indigo-400">
                Item Properties
              </h3>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="p-1 hover:bg-slate-850 rounded-lg text-slate-450 hover:text-white transition cursor-pointer flex items-center justify-center"
                title="Close panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-4 pr-1 scrollbar-none">
              {/* Type tag */}
              <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <span className="text-slate-500">Name:</span>
                <span className="font-bold text-slate-300 text-right truncate max-w-30">{selectedElement.name}</span>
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
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              {/* Text specifics modifiers */}
              {selectedElement.type === 'text' && (
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500">Text Content</label>
                    <textarea
                      rows={3}
                      value={selectedElement.bindKey ? (formData[selectedElement.bindKey] || '') : (selectedElement.styles.text || '')}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (selectedElement.bindKey) {
                          handleFormChange(selectedElement.bindKey, val);
                        } else {
                          updateElementStyles(selectedElement.id, { text: val });
                        }
                      }}
                      className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 text-slate-100 px-2 py-1.5 font-sans"
                    />
                    <div className="mt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const currentText = selectedElement.bindKey ? (formData[selectedElement.bindKey] || '') : (selectedElement.styles.text || '');
                          handleAiEnhanceText(selectedElement, currentText);
                        }}
                        disabled={isEnhancingText || !(selectedElement.bindKey ? formData[selectedElement.bindKey] : selectedElement.styles.text)}
                        className="px-2.5 py-1 bg-indigo-650 hover:bg-indigo-700 disabled:bg-slate-800 disabled:opacity-40 text-white rounded-lg text-[9px] font-bold transition flex items-center gap-1 cursor-pointer shadow-sm shadow-indigo-950/20"
                      >
                        {isEnhancingText ? (
                          <RotateCcw className="h-3 w-3 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3" />
                        )}
                        AI Enhance Text
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500">Font Family</label>
                    <select
                      value={selectedElement.styles.fontFamily || 'Arial'}
                      onChange={(e) => updateElementStyles(selectedElement.id, { fontFamily: e.target.value })}
                      className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 cursor-pointer text-slate-200"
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
                      className="w-full text-xs rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 cursor-pointer text-slate-200"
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
              <div className="pt-4 border-t border-slate-800 mt-2 shrink-0">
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
          </div>
        )}

      </div>

      {/* Floating Action Button (FAB) for mobile preview */}
      <div className="fixed bottom-6 left-6 z-40 lg:hidden flex flex-col gap-2">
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
              Size: {selectedTemplate.width} × {selectedTemplate.height}px (Page {activePage} of {pageCount})
            </div>

            {/* Floating Next/Prev Pagination Overlay for Mobile Preview */}
            {pageCount > 1 && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3 bg-slate-950/85 backdrop-blur-md px-4 py-2 border border-slate-800 rounded-2xl shadow-xl">
                <button
                  type="button"
                  onClick={() => setActivePage(p => Math.max(1, p - 1))}
                  disabled={activePage <= 1}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-850 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                  title="Previous Page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-[10px] font-black text-slate-350 select-none uppercase tracking-wider">
                  Page {activePage} of {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setActivePage(p => Math.min(pageCount, p + 1))}
                  disabled={activePage >= pageCount}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-850 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                  title="Next Page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="w-full h-full flex items-center justify-center">
              <CanvasStage
                toolId={toolId}
                elements={elements}
                formData={formData}
                selectedIds={[]}
                onSelect={() => {}}
                lang={lang}
                width={selectedTemplate.width}
                height={selectedTemplate.height}
                pageCount={pageCount}
                activePage={activePage}
                zoom={zoom}
                onZoomChange={setZoom}
                panX={panX}
                panY={panY - (activePage - 1) * selectedTemplate.height * zoom}
                onPanChange={(x, y, z) => {
                  setPanX(x);
                  const activeZoom = z ?? zoom;
                  setPanY(y + (activePage - 1) * selectedTemplate.height * activeZoom);
                }}
                onUpdateElementStyles={updateElementStyles}
                resetTrigger={resetTrigger}
                onStageReady={setStageInstance}
                readOnly={true}
              />
            </div>
          </div>
        </div>
      )}

      {/* React Modal: Add Custom Section */}
      {isAddSectionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-5 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-350">
              Create Custom Section
            </h3>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-450 uppercase block">
                Section Name (English & Hindi)
              </label>
              <input
                type="text"
                value={newSectionTitle}
                onChange={(e) => setNewSectionTitle(e.target.value)}
                placeholder="e.g. Projects / परियोजनाएं"
                className="w-full text-xs rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 outline-hidden text-slate-100 focus:border-indigo-500 transition font-sans"
                autoFocus
              />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsAddSectionModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => executeAddCustomSection(newSectionTitle)}
                disabled={!newSectionTitle.trim()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Create Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* React Modal: Add Custom Field */}
      {isAddFieldModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-5 space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-350">
              Add Custom Row Field
            </h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase block">
                  Field Label Name
                </label>
                <input
                  type="text"
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.target.value)}
                  placeholder="e.g. Graduation Year / स्नातक वर्ष"
                  className="w-full text-xs rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 outline-hidden text-slate-100 focus:border-indigo-500 transition font-sans"
                  autoFocus
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-450 uppercase block">
                  Input Form Type
                </label>
                <select
                  value={newFieldType}
                  onChange={(e) => setNewFieldType(e.target.value as any)}
                  className="w-full text-xs rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 outline-hidden text-slate-100 focus:border-indigo-500 transition font-sans scheme-dark"
                >
                  <option className="bg-slate-950 text-slate-100" value="text">Single Line Text Input</option>
                  <option className="bg-slate-950 text-slate-100" value="textarea">Multi-line Paragraph Textarea</option>
                  <option className="bg-slate-950 text-slate-100" value="image">Profile Photo Image Upload</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsAddFieldModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => executeAddCustomField(newFieldLabel, newFieldType)}
                disabled={!newFieldLabel.trim()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Add Field Row
              </button>
            </div>
          </div>
        </div>
      )}

      {/* React Modal: Custom Confirmation Dialog */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-5 space-y-4 text-center">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-100">
              {confirmDialog.title}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {confirmDialog.message}
            </p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className="px-4 py-2 bg-red-650 hover:bg-red-550 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resume Import Modal */}
      <ResumeImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onCommit={(parsed) => {
          setFormData(prev => ({ ...prev, ...parsed }));
        }}
        toastSuccess={success}
        toastError={toastError}
      />

      {/* Sticky Bottom Tab Bar for Mobile */}
      <div className="md:hidden flex border-t border-slate-800 bg-slate-950 py-2.5 shrink-0 z-40">
        <button
          onClick={() => setMobileTab('edit')}
          className={`flex-1 text-center py-2 text-xs font-bold transition ${
            mobileTab === 'edit' ? 'text-indigo-400 bg-indigo-950/20' : 'text-slate-500'
          }`}
        >
          ✍️ Edit Form
        </button>
        <button
          onClick={() => setMobileTab('preview')}
          className={`flex-1 text-center py-2 text-xs font-bold transition ${
            mobileTab === 'preview' ? 'text-indigo-400 bg-indigo-950/20' : 'text-slate-500'
          }`}
        >
          👁️ Live Preview
        </button>
      </div>
    </div>
  );
}
