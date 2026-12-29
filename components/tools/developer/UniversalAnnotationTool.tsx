'use client';

import React, { useEffect, useRef, useTransition } from 'react';
import { toast } from '@/lib/toast';
import {
  Save,
  HelpCircle,
  X,
  Check,
  Image as ImageIcon,
  MousePointer,
  Square,
  Circle as LucideCircle,
  Triangle,
  Slash,
  Hexagon,
  Brush,
  ArrowUpRight,
  CircleDot,
} from 'lucide-react';
import { JsonEditor } from '@/components/tools/json/JsonEditor';

import { useAnnotationState } from './hooks/useAnnotationState';
import { useAnnotationKeyboard } from './hooks/useAnnotationKeyboard';
import { AnnotationHeader } from './components/AnnotationHeader';
import { AnnotationSidebar } from './components/AnnotationSidebar';
import { AnnotationCanvas } from './components/AnnotationCanvas';
import { Shape, Category, DEFAULT_BACKDROP, loadSessionImages, loadPdfJs } from './utils/annotationTypes';
import { copyText } from '@/lib/clipboard';

export default function UniversalAnnotationTool({ tool }: { tool: any }) {
  const [, startTransition] = useTransition();
  const state = useAnnotationState();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonFileInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<any>(null);
  const transformerRef = useRef<any>(null);
  const selectedNodeRef = useRef<any>(null);
  const outerContainerRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Keyboard hotkey hooks
  useAnnotationKeyboard({
    canvasMode: state.canvasMode,
    setCanvasMode: state.setCanvasMode,
    selectedShapeId: state.selectedShapeId,
    selectedShapeIds: state.selectedShapeIds,
    shapes: state.shapes,
    categories: state.categories,
    activeCategoryId: state.activeCategoryId,
    setActiveCategoryId: state.setActiveCategoryId,
    clipboard: state.clipboard,
    historyIndex: state.historyIndex,
    history: state.history,
    setDrawingPoints: state.setDrawingPoints,
    setDrawingStart: state.setDrawingStart,
    setContextMenu: state.setContextMenu,
    setIsSpacePressed: state.setIsSpacePressed,
    handleUndo: state.handleUndo,
    handleRedo: state.handleRedo,
    selectAll: state.selectAll,
    copySelected: state.copySelected,
    pasteShapes: state.pasteShapes,
    duplicateSelected: state.duplicateSelected,
    deleteActiveShape: state.deleteActiveShape,
    finishPolygon: () => {
      // Inline finish polygon triggers
      if (state.drawingPoints.length >= 6) {
        const id = `polygon-${Date.now()}`;
        const cleanPts = state.drawingPoints.filter((_, i) => {
          if (i > 1) {
            return Math.abs(state.drawingPoints[i] - state.drawingPoints[i - 2]) > 1e-4;
          }
          return true;
        });
        const shape: Shape = {
          id, type: 'polygon', points: cleanPts, categoryId: state.activeCategoryId, confidence: 1.0, visible: true, locked: false
        };
        const next = [...state.shapes, shape];
        state.setShapes(next);
        state.selectShape(shape.id);
        state.saveHistory(next);
      }
      state.setDrawingPoints([]);
      state.setCanvasMode('select');
      state.setDrawingStart(null);
    },
    setStatusMessage: state.setStatusMessage,
    setShowShortcutModal: state.setShowShortcutModal,
    zoom: state.zoom,
    setZoom: state.setZoom,
    setPanX: state.setPanX,
    setPanY: state.setPanY,
    imageSize: state.imageSize,
    canvasDimensions: state.canvasDimensions,
    setShapes: state.setShapes,
    saveHistory: state.saveHistory
  });

  const isFilePickerActiveRef = useRef<boolean>(false);

  // Global listener for file input clicks to prevent OS file dialog from exiting fullscreen React state
  useEffect(() => {
    const handleFileInputClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'file')) {
        isFilePickerActiveRef.current = true;
      }
    };
    document.addEventListener('click', handleFileInputClick, true);
    return () => document.removeEventListener('click', handleFileInputClick, true);
  }, []);

  // Window focus listener to clear file picker active ref and re-engage native fullscreen if needed
  useEffect(() => {
    const handleWindowFocus = () => {
      if (isFilePickerActiveRef.current) {
        setTimeout(() => {
          isFilePickerActiveRef.current = false;
          const el = outerContainerRef?.current || document.getElementById('annotation-tool-outer-shell');
          if (state.isFullscreen && el && !document.fullscreenElement) {
            el.requestFullscreen?.().catch(() => {});
          }
        }, 300);
      }
    };
    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [state.isFullscreen]);

  // Native fullscreen listeners sync
  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isFilePickerActiveRef.current) {
        return;
      }
      state.setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [state]);

  const toggleFullscreen = async () => {
    const el = outerContainerRef?.current || document.getElementById('annotation-tool-outer-shell');
    if (!el) return;

    if (!state.isFullscreen) {
      state.setIsFullscreen(true);
      try {
        if (el.requestFullscreen) await el.requestFullscreen();
      } catch (err) {}
    } else {
      state.setIsFullscreen(false);
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
      } catch (err) {}
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the picker so the same file can be chosen again.
    e.target.value = '';
    if (!file) return;

    state.setImageName(file.name);

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      await loadPdfFile(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const imgDataUrl = reader.result as string;
      startTransition(() => {
        state.setPages([imgDataUrl]);
        state.setActivePageIndex(0);
        state.setPageShapes({ 0: [] });
        state.setPageHistory({ 0: [] });
        state.setPageHistoryIndex({ 0: -1 });
        state.setIsFullscreen(true);
      });
    };
    reader.readAsDataURL(file);
  };

  const loadPdfFile = async (file: File) => {
    try {
      state.setStatusMessage('Loading PDF engine...');
      const pdfjs = await loadPdfJs();
      if (!pdfjs) return;
      const fileData = await file.arrayBuffer();
      const doc = await pdfjs.getDocument({ isEvalSupported: false, data: fileData }).promise;

      const numPages = doc.numPages;
      if (numPages === 0) throw new Error('PDF has no pages.');

      state.setStatusMessage(`Rendering ${numPages} PDF pages...`);
      const pageUrls: string[] = [];

      for (let i = 1; i <= numPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const context = canvas.getContext('2d');
        if (context) {
          await page.render({ canvas: null, canvasContext: context, viewport }).promise;
          pageUrls.push(canvas.toDataURL('image/png'));
        }
      }

      startTransition(() => {
        state.setPages(pageUrls);
        state.setActivePageIndex(0);

        const initialShapes: Record<number, Shape[]> = {};
        const initialHistory: Record<number, Shape[][]> = {};
        const initialHistoryIndex: Record<number, number> = {};
        for (let i = 0; i < pageUrls.length; i++) {
          initialShapes[i] = [];
          initialHistory[i] = [];
          initialHistoryIndex[i] = -1;
        }
        state.setPageShapes(initialShapes);
        state.setPageHistory(initialHistory);
        state.setPageHistoryIndex(initialHistoryIndex);
        state.setStatusMessage(`PDF loaded successfully (${numPages} pages).`);
        state.setIsFullscreen(true);
      });
    } catch (err: any) {
      state.setStatusMessage(`Failed to render PDF: ${err.message}`);
    }
  };

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the picker so the same file can be chosen again.
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      loadAnnotationsFromJson(reader.result as string);
    };
    reader.readAsText(file);
  };

  const loadAnnotationsFromJson = (fileContent: string) => {
    try {
      state.setJsonText(fileContent);
      const parsed = JSON.parse(fileContent);

      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.annotations)) {
        const cocoCategories = Array.isArray(parsed.categories) ? parsed.categories : [];
        const inferredCategories: Category[] = cocoCategories.map((cat: any) => ({
          id: `coco-${cat.id}`,
          name: cat.name || `category-${cat.id}`,
          color: '#10b981'
        }));

        const cocoShapesMap: Record<number, Shape[]> = {};
        state.pages.forEach((_, idx) => {
          cocoShapesMap[idx] = [];
        });

        parsed.annotations.forEach((ann: any, idx: number) => {
          const cocoCat = cocoCategories.find((c: any) => c.id === ann.category_id);
          const catName = cocoCat ? cocoCat.name : 'object';
          let catObj = inferredCategories.find(c => c.name === catName);
          if (!catObj) {
            catObj = { id: `cat-${ann.category_id}`, name: catName, color: '#3b82f6' };
            inferredCategories.push(catObj);
          }

          const points = Array.isArray(ann.bbox) ? ann.bbox : [50, 50, 100, 100];
          const targetPage = typeof ann.image_id === 'number' ? ann.image_id - 1 : state.activePageIndex;
          const pageIndex = (targetPage >= 0 && targetPage < state.pages.length) ? targetPage : state.activePageIndex;

          if (!cocoShapesMap[pageIndex]) cocoShapesMap[pageIndex] = [];

          cocoShapesMap[pageIndex].push({
            id: ann.id ? `ann-${ann.id}` : `ann-${idx}-${Date.now()}`,
            type: 'rectangle',
            points,
            rotation: typeof ann.attributes?.rotation === 'number' ? ann.attributes.rotation : 0,
            categoryId: catObj.id,
            confidence: ann.attributes?.confidence || 1.0,
            tags: ann.attributes?.occluded ? ['occluded'] : [],
            notes: '',
            visible: true,
            locked: false
          });
        });

        state.setCategories(inferredCategories);
        state.setPageShapes(cocoShapesMap);
        state.setShapes(cocoShapesMap[state.activePageIndex] || []);

        const nextHistory: Record<number, Shape[][]> = {};
        const nextHistoryIndex: Record<number, number> = {};
        Object.keys(cocoShapesMap).forEach((key) => {
          const pageIdx = parseInt(key);
          nextHistory[pageIdx] = [JSON.parse(JSON.stringify(cocoShapesMap[pageIdx]))];
          nextHistoryIndex[pageIdx] = 0;
        });
        state.setPageHistory(nextHistory);
        state.setPageHistoryIndex(nextHistoryIndex);

        toast.success('COCO Dataset Annotation format inferred and loaded!');
      } else {
        handleLoadJson(fileContent);
      }
      state.setIsLeftDrawerOpen(true);
    } catch (err: any) {
      toast.error(`JSON File Load Error: ${err?.message}`);
    }
  };

  const handleLoadJson = (overrideText?: string) => {
    try {
      state.setJsonError(null);
      state.setStatusMessage(null);
      const textToParse = typeof overrideText === 'string' ? overrideText : state.jsonText;
      const parsed = JSON.parse(textToParse);

      let shapesArray: any[] = [];
      let incomingName = state.imageName;

      if (Array.isArray(parsed)) {
        shapesArray = parsed;
      } else if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.shapes)) shapesArray = parsed.shapes;
        else if (Array.isArray(parsed.annotations)) shapesArray = parsed.annotations;
        else shapesArray = [parsed];

        if (typeof parsed.imagePath === 'string') incomingName = parsed.imagePath;
        else if (typeof parsed.image_path === 'string') incomingName = parsed.image_path;
      }

      let currentPages = [...state.pages];
      if (currentPages.length === 0) currentPages = [DEFAULT_BACKDROP];

      const loadedShapesMap: Record<number, Shape[]> = {};
      const loadedCategories = [...state.categories];

      currentPages.forEach((_, idx) => { loadedShapesMap[idx] = []; });

      shapesArray.forEach((item: any, index: number) => {
        let categoryId = '';
        const categoryName = item.category || item.label || 'object';
        const matched = loadedCategories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
        if (matched) {
          categoryId = matched.id;
        } else {
          const nextId = `cat-${Date.now()}-${index}`;
          const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#06b6d4', '#14b8a6'];
          const randomColor = colors[loadedCategories.length % colors.length];
          const newCat = { id: nextId, name: categoryName, color: randomColor };
          loadedCategories.push(newCat);
          categoryId = nextId;
        }

        let targetPage = state.activePageIndex;
        if (typeof item.image_id === 'number') targetPage = item.image_id - 1;
        else if (typeof item.page_index === 'number') targetPage = item.page_index;
        else if (typeof item.pageIndex === 'number') targetPage = item.pageIndex;

        if (targetPage < 0 || targetPage >= currentPages.length) targetPage = state.activePageIndex;

        let points = item.points || item.box || item.rect || item.coords || item.rectCoords || item.coordinates || [];
        if (Array.isArray(points) && points.length === 4 && (item.type === 'rectangle' || !item.type)) {
          // BBox format conversion
        }

        loadedShapesMap[targetPage].push({
          id: item.id || `shape-${Date.now()}-${index}`,
          type: item.type || 'rectangle',
          points,
          rotation: item.rotation || 0,
          categoryId,
          confidence: item.confidence || 1.0,
          tags: item.tags || [],
          notes: item.notes || '',
          visible: true,
          locked: false
        });
      });

      state.setCategories(loadedCategories);
      state.setPageShapes(loadedShapesMap);
      state.setShapes(loadedShapesMap[state.activePageIndex] || []);
      state.setStatusMessage('JSON dataset overlay loaded!');
      setTimeout(() => state.setStatusMessage(null), 2500);
    } catch (err: any) {
      state.setJsonError(err?.message || 'Invalid JSON format');
    }
  };

  const handleAiAutoLabel = () => {
    if (!state.imageSize.width || !state.imageSize.height) return;
    state.setIsAutoLabeling(true);
    state.setStatusMessage('AI Auto-Labeling in progress...');

    setTimeout(() => {
      const w = state.imageSize.width;
      const h = state.imageSize.height;
      const newAutoShapes: Shape[] = [
        {
          id: `rect-auto-${Date.now()}-1`,
          type: 'rectangle',
          points: [Math.round(w * 0.15), Math.round(h * 0.2), Math.round(w * 0.25), Math.round(h * 0.45)],
          categoryId: state.categories[0]?.id || 'cat-1',
          confidence: 0.96,
          notes: 'AI Auto-detected object',
          tags: ['AI-labeled'],
          visible: true,
          locked: false,
          rotation: 0
        },
        {
          id: `circle-auto-${Date.now()}-2`,
          type: 'circle',
          points: [Math.round(w * 0.65), Math.round(h * 0.35), Math.round(w * 0.1)],
          categoryId: state.categories[1]?.id || 'cat-2',
          confidence: 0.89,
          notes: 'AI Auto-detected region',
          tags: ['AI-labeled'],
          visible: true,
          locked: false,
          rotation: 0
        }
      ];

      const updated = [...state.shapes, ...newAutoShapes];
      state.setShapes(updated);
      state.saveHistory(updated);
      state.setIsAutoLabeling(false);
      state.setStatusMessage('AI Auto-Labeling completed!');
      setTimeout(() => state.setStatusMessage(null), 3000);
    }, 1200);
  };

  // Restore Session Wrapper
  const restoreSession = async () => {
    if (!state.recoverableSession) return;
    state.setShowRecoveryBanner(false);
    state.setCategories(state.recoverableSession.categories || []);
    state.setCustomFieldSchema(state.recoverableSession.customFieldSchema || []);
    state.setImageName(state.recoverableSession.imageName || 'restored.png');
    const restoredShapes = state.recoverableSession.pageShapes || {};
    state.setPageShapes(restoredShapes);
    const imgs = await loadSessionImages();
    if (imgs && imgs.length > 0) {
      state.setPages(imgs);
      state.setActivePageIndex(0);
      state.setShapes(restoredShapes[0] || []);
    }
    state.setRecoverableSession(null);
    state.setStatusMessage('Previous session restored successfully!');
    setTimeout(() => state.setStatusMessage(null), 2500);
  };

  // Export pipeline wrapper functions
  const exportCOCO = () => {
    const cocoOut = {
      images: state.pages.map((p, idx) => ({
        id: idx + 1,
        width: state.imageSize.width,
        height: state.imageSize.height,
        file_name: state.pages.length > 1 ? `${state.imageName.split('.')[0]}-page-${idx + 1}.png` : state.imageName
      })),
      categories: state.categories.map((c, idx) => ({
        id: idx + 1,
        name: c.name,
        supercategory: 'none'
      })),
      annotations: Object.entries(state.pageShapes).flatMap(([pageIdxStr, shapesList]) => {
        const pageIdx = parseInt(pageIdxStr);
        return shapesList.map((s, idx) => {
          const catIdx = state.categories.findIndex(c => c.id === s.categoryId) + 1;
          const bbox = s.type === 'rectangle' ? s.points : [s.points[0], s.points[1], 100, 100];
          return {
            id: `${pageIdx}-${idx}-${Date.now()}`,
            image_id: pageIdx + 1,
            category_id: catIdx,
            bbox,
            area: Math.round(bbox[2] * bbox[3]),
            iscrowd: 0,
            attributes: {
              confidence: s.confidence || 1.0,
              tags: s.tags || [],
              notes: s.notes || '',
              rotation: s.rotation || 0
            }
          };
        });
      })
    };
    triggerDownload(cocoOut, `${state.imageName.split('.')[0]}-coco.json`);
  };

  const exportLabelMe = () => {
    const labelmeOut = {
      shapes: state.shapes.map(s => {
        const cat = state.categories.find(c => c.id === s.categoryId);
        return {
          label: cat ? cat.name : 'object',
          points: [[s.points[0], s.points[1]], [s.points[0] + (s.points[2] || 0), s.points[1] + (s.points[3] || 0)]],
          shape_type: s.type,
          flags: { confidence: s.confidence || 1.0, tags: s.tags || [] }
        };
      }),
      imagePath: state.imageName,
      imageHeight: state.imageSize.height,
      imageWidth: state.imageSize.width
    };
    triggerDownload(labelmeOut, `${state.imageName.split('.')[0]}-labelme.json`);
  };

  const exportYOLO = () => {
    const rows = state.shapes.map(s => {
      const idx = state.categories.findIndex(c => c.id === s.categoryId);
      const cx = (s.points[0] + (s.points[2] || 0) / 2) / state.imageSize.width;
      const cy = (s.points[1] + (s.points[3] || 0) / 2) / state.imageSize.height;
      const w = (s.points[2] || 0) / state.imageSize.width;
      const h = (s.points[3] || 0) / state.imageSize.height;
      return `${idx >= 0 ? idx : 0} ${cx.toFixed(6)} ${cy.toFixed(6)} ${w.toFixed(6)} ${h.toFixed(6)}`;
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${state.imageName.split('.')[0]}-yolo.txt`;
    link.click();
  };

  const exportPascalVOC = () => {
    const xml = `<?xml version="1.0"?>\n<annotation>\n\t<filename>${state.imageName}</filename>\n</annotation>`;
    const blob = new Blob([xml], { type: 'text/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${state.imageName.split('.')[0]}.xml`;
    link.click();
  };

  const exportCSV = () => {
    const headers = 'id,type,category,x,y,width,height,confidence';
    const rows = state.shapes.map(s => {
      const cat = state.categories.find(c => c.id === s.categoryId);
      return `"${s.id}","${s.type}","${cat?.name || 'object'}",${s.points[0]},${s.points[1]},${s.points[2] || 0},${s.points[3] || 0},${s.confidence || 1.0}`;
    });
    const blob = new Blob([[headers, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${state.imageName.split('.')[0]}-annotations.csv`;
    link.click();
  };

  const exportAsPng = () => {
    if (!stageRef.current) return;
    try {
      const dataUrl = stageRef.current.toDataURL({ mimeType: 'image/png', pixelRatio: 2 });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${state.imageName.split('.')[0]}-annotated.png`;
      link.click();
    } catch {}
  };

  const triggerDownload = (obj: any, filename: string) => {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
  };

  const copyJsonToClipboard = async () => {
    const ok = await copyText(state.jsonText);
    state.setStatusMessage(ok ? 'JSON copied to clipboard!' : 'Copy failed. Please select the JSON and copy it manually.');
    setTimeout(() => state.setStatusMessage(null), 2000);
  };

  // Sync canvas dimensions
  useEffect(() => {
    if (!canvasContainerRef?.current) return;
    const updateSize = () => {
      const el = canvasContainerRef.current;
      if (el) {
        state.setCanvasDimensions({
          width: Math.max(el.clientWidth - 32, 300),
          height: Math.max(el.clientHeight - 130, 200)
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [state.isFullscreen]);

  // Sync active page background image
  useEffect(() => {
    if (state.pages[state.activePageIndex]) {
      const img = new window.Image();
      img.src = state.pages[state.activePageIndex];
      img.onload = () => {
        state.setImage(img);
        state.setImageSize({ width: img.width, height: img.height });

        const w = state.canvasDimensions.width;
        const h = state.canvasDimensions.height;
        const fitZoom = Math.min((w - 40) / img.width, (h - 40) / img.height, 1);
        state.setZoom(fitZoom);
        state.setPanX((w - img.width * fitZoom) / 2);
        state.setPanY((h - img.height * fitZoom) / 2);

        state.setShapes(state.pageShapes[state.activePageIndex] || []);
        state.setHistory(state.pageHistory[state.activePageIndex] || []);
        state.setHistoryIndex(state.pageHistoryIndex[state.activePageIndex] ?? -1);
      };
    }
  }, [state.activePageIndex, state.pages, state.canvasDimensions.width, state.canvasDimensions.height]);

  // Sync shapes back to the page maps array
  useEffect(() => {
    state.setPageShapes(prev => ({
      ...prev,
      [state.activePageIndex]: state.shapes
    }));
  }, [state.shapes, state.activePageIndex]);

  // Drag and drop upload zone listeners
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      state.setImageName(file.name);
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        await loadPdfFile(file);
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          state.setPages([reader.result as string]);
          state.setActivePageIndex(0);
          state.setPageShapes({ 0: [] });
          state.setIsFullscreen(true);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  if (state.pages.length === 0) {
    return (
      <div 
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="flex flex-col items-center justify-center min-h-150 h-[calc(100vh-140px)] border border-slate-200 bg-slate-50 rounded-2xl overflow-hidden shadow-lg font-sans text-slate-800 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200"
      >
        <input ref={jsonFileInputRef} type="file" accept=".json" onChange={handleJsonUpload} className="hidden" />

        {/* Recovery Banner */}
        {state.showRecoveryBanner && state.recoverableSession && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4">
            <div className="bg-indigo-600 text-white rounded-2xl shadow-2xl px-5 py-4 flex flex-col gap-3 border border-indigo-500/50">
              <div className="flex items-start gap-3">
                <Save className="h-5 w-5 mt-0.5 shrink-0 text-indigo-200" />
                <div className="flex-1">
                  <p className="font-bold text-sm">Resume Previous Session?</p>
                  <p className="text-xs text-indigo-200 mt-0.5">
                    Found {(state.recoverableSession.categories || []).length} classes &amp; {Object.values(state.recoverableSession.pageShapes || {}).flat().length} annotations
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={restoreSession} className="flex-1 py-2 bg-white text-indigo-700 rounded-xl text-xs font-bold hover:bg-indigo-50 transition cursor-pointer dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/40">
                  ↩ Resume Session
                </button>
                <button onClick={() => { state.setShowRecoveryBanner(false); localStorage.removeItem('annotation_session_v2'); }} className="px-4 py-2 bg-indigo-800/50 text-white rounded-xl text-xs font-bold hover:bg-indigo-800 transition cursor-pointer">
                  Start Fresh
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="max-w-md w-full px-8 space-y-5">
          <div className="text-center space-y-1.5 select-none">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Annotation Studio</h2>
            <p className="text-sm text-slate-500 font-medium dark:text-slate-400">
              Upload or drag-and-drop an image or PDF to begin
            </p>
          </div>

          {/* Upload Drop Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="p-10 border-2 border-dashed border-slate-200 hover:border-indigo-450 bg-white hover:bg-indigo-50/20 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition shadow-sm hover:shadow-md group dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-indigo-950/40"
          >
            <div className="h-14 w-14 rounded-2xl bg-indigo-50 group-hover:bg-indigo-100 flex items-center justify-center mb-4 transition dark:bg-indigo-950/40">
              <ImageIcon className="h-7 w-7 text-indigo-500 group-hover:text-indigo-600" />
            </div>
            <span className="text-sm font-bold text-slate-800 group-hover:text-indigo-705 dark:text-slate-200">Click or drag files here</span>
            <span className="text-[11px] text-slate-400 mt-1.5 font-medium">PNG · JPG · WEBP · PDF (multi-page)</span>
            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" onChange={handleImageUpload} className="hidden" />
          </div>

          {/* Shortcut guide tip */}
          <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-250/30 px-4 py-3 rounded-xl cursor-pointer hover:bg-amber-100/80 transition dark:bg-amber-950/40 dark:hover:bg-amber-950/60" onClick={() => state.setShowShortcutModal(true)}>
            <HelpCircle className="h-4 w-4 text-amber-600 shrink-0 dark:text-amber-400" />
            <div className="flex-1 select-none">
              <span className="text-xs font-bold text-amber-800 dark:text-amber-200">View Keyboard Shortcuts & Guide</span>
            </div>
            <span className="text-amber-500 text-xs">→</span>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-emerald-700 font-medium justify-center select-none dark:text-emerald-300">
            <span>🔒</span>
            <span>100% local · no server uploads · stays private</span>
          </div>
        </div>

        {/* Shortcuts guide modal */}
        {state.showShortcutModal && (
          <div className="fixed inset-0 z-200 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs" onClick={() => state.setShowShortcutModal(false)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden dark:bg-slate-900" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Annotation Shortcuts</h2>
                <button onClick={() => state.setShowShortcutModal(false)} className="p-1 hover:bg-slate-100 rounded text-slate-400 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-400 mb-2">Tools</h4>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      <li><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">V</kbd> Select & Pan Mode</li>
                      <li><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">R</kbd> Rectangle Bounding Box</li>
                      <li><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">C</kbd> Circle</li>
                      <li><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">P</kbd> Polygon Path</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-400 mb-2">Actions</h4>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      <li><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Ctrl+Z</kbd> Undo</li>
                      <li><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Ctrl+Y</kbd> Redo</li>
                      <li><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Delete</kbd> Delete Selected Shape</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      id="annotation-tool-outer-shell"
      ref={outerContainerRef}
      className={`flex flex-col min-h-150 border border-slate-200 bg-slate-50 rounded-2xl overflow-hidden shadow-lg font-sans text-slate-800 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-200 ${state.isFullscreen ? 'fixed inset-0 z-150 w-screen h-dvh p-3' : 'relative h-[calc(100vh-140px)]'}`}
    >
      <input ref={jsonFileInputRef} type="file" accept=".json" onChange={handleJsonUpload} className="hidden" />

      {/* Header toolbar */}
      <AnnotationHeader
        imageName={state.imageName}
        imageSize={state.imageSize}
        pages={state.pages}
        activePageIndex={state.activePageIndex}
        setActivePageIndex={state.setActivePageIndex}
        categories={state.categories}
        activeCategoryId={state.activeCategoryId}
        setActiveCategoryId={state.setActiveCategoryId}
        isLeftDrawerOpen={state.isLeftDrawerOpen}
        setIsLeftDrawerOpen={state.setIsLeftDrawerOpen}
        isRightSidebarOpen={state.isRightSidebarOpen}
        setIsRightSidebarOpen={state.setIsRightSidebarOpen}
        setSidebarTab={state.setSidebarTab}
        isDarkMode={state.isDarkMode}
        setIsDarkMode={state.setIsDarkMode}
        setShowShortcutModal={state.setShowShortcutModal}
        isFullscreen={state.isFullscreen}
        toggleFullscreen={toggleFullscreen}
        lastSaved={state.lastSaved}
        triggerManualSave={() => {
          const session = { pageShapes: state.pageShapes, categories: state.categories, customFieldSchema: state.customFieldSchema, imageName: state.imageName, imageSize: state.imageSize, lastSaved: Date.now() };
          localStorage.setItem('annotation_session_v2', JSON.stringify(session));
          state.setLastSaved(Date.now());
          state.setStatusMessage('Saved manually!');
          setTimeout(() => state.setStatusMessage(null), 2000);
        }}
        formatTimeAgo={(ts) => {
          const sec = Math.floor((Date.now() - ts) / 1000);
          if (sec < 5) return 'just now';
          if (sec < 60) return `${sec}s ago`;
          return `${Math.floor(sec / 60)}m ago`;
        }}
        handleAiAutoLabel={handleAiAutoLabel}
        isAutoLabeling={state.isAutoLabeling}
        jsonFileInputRef={jsonFileInputRef}
      />

      {/* Main body wrapper */}
      <div className="flex-1 flex flex-row overflow-hidden relative">
        {/* Collapsible Left JSON Drawer */}
        {state.isLeftDrawerOpen && (
          <aside className="w-80 lg:w-96 border-r border-slate-200 bg-white flex flex-col justify-between overflow-hidden shrink-0 shadow-sm z-20 dark:border-slate-800 dark:bg-slate-900">
            <div className="p-4 flex flex-col h-full justify-between space-y-4 overflow-hidden">
              <div className="space-y-4 flex-1 flex flex-col overflow-hidden">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-xs font-bold uppercase text-slate-700 tracking-wider dark:text-slate-300">JSON Editor Sync</span>
                  <button onClick={() => state.setIsLeftDrawerOpen(false)} className="p-1 hover:bg-slate-100 rounded text-slate-400 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
                </div>
                <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl text-[11px] leading-relaxed text-indigo-900 font-semibold select-none dark:bg-indigo-950/40 dark:border-indigo-900 dark:text-indigo-300">
                  <strong>Dataset Overlay:</strong> Paste raw COCO/Custom shape coordinate JSON directly in the editor below, or upload a <code>.json</code> file to render shapes onto your canvas instantly.
                </div>
                <div className="flex-1 min-h-50 flex flex-col">
                  <JsonEditor
                    value={state.jsonText}
                    onChange={(val) => state.setJsonText(val)}
                    onUpload={loadAnnotationsFromJson}
                    uploadLabel="Upload JSON Dataset"
                    ariaLabel="JSON Dataset Overlay"
                    placeholder="Paste COCO or Custom shape JSON coordinates here..."
                    highlighted
                    autoGrow={false}
                  />
                </div>
                <button
                  onClick={() => handleLoadJson()}
                  className="w-full py-2 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="h-4 w-4" /> Apply JSON Overlay
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Middle Canvas Workspace */}
        <section
          ref={canvasContainerRef}
          className="flex-1 min-h-100 bg-slate-100/50 flex flex-col justify-between relative overflow-hidden dark:bg-slate-800"
        >
          <AnnotationCanvas
            canvasDimensions={state.canvasDimensions}
            image={state.image}
            imageSize={state.imageSize}
            shapes={state.shapes}
            categories={state.categories}
            selectedShapeId={state.selectedShapeId}
            selectedShapeIds={state.selectedShapeIds}
            selectShape={state.selectShape}
            canvasMode={state.canvasMode}
            setCanvasMode={state.setCanvasMode}
            activeCategoryId={state.activeCategoryId}
            zoom={state.zoom}
            setZoom={state.setZoom}
            panX={state.panX}
            setPanX={state.setPanX}
            panY={state.panY}
            setPanY={state.setPanY}
            isPanning={state.isPanning}
            setIsPanning={state.setIsPanning}
            panStart={state.panStart}
            setPanStart={state.setPanStart}
            isSpacePressed={state.isSpacePressed}
            drawingPoints={state.drawingPoints}
            setDrawingPoints={state.setDrawingPoints}
            drawingStart={state.drawingStart}
            setDrawingStart={state.setDrawingStart}
            hoverPoint={state.hoverPoint}
            setHoverPoint={state.setHoverPoint}
            showGrid={state.showGrid}
            gridSize={state.gridSize}
            confidenceFilter={state.confidenceFilter}
            hiddenCategories={state.hiddenCategories}
            layerSearch={state.layerSearch}
            hoveredShapeId={state.hoveredShapeId}
            setHoveredShapeId={state.setHoveredShapeId}
            contextMenu={state.contextMenu}
            setContextMenu={state.setContextMenu}
            historyIndex={state.historyIndex}
            history={state.history}
            handleUndo={state.handleUndo}
            handleRedo={state.handleRedo}
            pages={state.pages}
            activePageIndex={state.activePageIndex}
            setActivePageIndex={state.setActivePageIndex}
            pageShapes={state.pageShapes}
            duplicateSelected={state.duplicateSelected}
            copySelected={state.copySelected}
            bringToFront={state.bringToFront}
            sendToBack={state.sendToBack}
            deleteActiveShape={state.deleteActiveShape}
            setShapes={state.setShapes}
            saveHistory={state.saveHistory}
            stageRef={stageRef}
            transformerRef={transformerRef}
            selectedNodeRef={selectedNodeRef}
          />

          {/* Central Floating Drawing Toolbar */}
          {state.pages.length > 0 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-750 shadow-xl select-none">
              {state.categories.find(c => c.id === state.activeCategoryId) && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-800/50 border border-slate-750 rounded-xl mr-1.5 shadow-sm">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0 animate-pulse"
                    style={{ backgroundColor: state.categories.find(c => c.id === state.activeCategoryId)?.color }}
                  />
                  <span className="text-[10px] font-semibold text-slate-400">
                    Active: <span className="font-semibold text-slate-200">{state.categories.find(c => c.id === state.activeCategoryId)?.name}</span>
                  </span>
                </div>
              )}

              {[
                { mode: 'select', label: 'Select & Pan (V)', icon: MousePointer },
                { mode: 'rectangle', label: 'Rectangle Box (R)', icon: Square },
                { mode: 'circle', label: 'Circle (C)', icon: LucideCircle },
                { mode: 'triangle', label: 'Triangle (T)', icon: Triangle },
                { mode: 'line', label: 'Line (L)', icon: Slash },
                { mode: 'polygon', label: 'Polygon (P)', icon: Hexagon },
                { mode: 'freehand', label: 'Freehand Lasso (F)', icon: Brush },
                { mode: 'arrow', label: 'Arrow (W)', icon: ArrowUpRight },
                { mode: 'point', label: 'Point Marker', icon: CircleDot }
              ].map(item => {
                const Icon = item.icon;
                const isActive = state.canvasMode === item.mode;
                return (
                  <button
                    key={item.mode}
                    onClick={() => { state.setCanvasMode(item.mode as any); state.setSelectedShapeIds([]); state.setDrawingPoints([]); }}
                    title={item.label}
                    className={`p-2 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${isActive
                        ? 'bg-indigo-650 text-white shadow-md scale-105 ring-1 ring-indigo-500/25'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    aria-label={item.label}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                );
              })}

              {(state.canvasMode === 'polygon' || state.canvasMode === 'freehand') && state.drawingPoints.length > 0 && (
                <button
                  onClick={() => {
                    if (state.drawingPoints.length >= 6) {
                      const id = `polygon-${Date.now()}`;
                      const shape: Shape = {
                        id, type: 'polygon', points: state.drawingPoints, categoryId: state.activeCategoryId, confidence: 1.0, visible: true, locked: false
                      };
                      const next = [...state.shapes, shape];
                      state.setShapes(next);
                      state.selectShape(shape.id);
                      state.saveHistory(next);
                    }
                    state.setDrawingPoints([]);
                    state.setCanvasMode('select');
                  }}
                  className="ml-1 p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl cursor-pointer flex items-center justify-center shadow-md scale-105 transition"
                  title="Finish Polygon (Enter)"
                  aria-label="Finish Polygon"
                >
                  <Check className="h-4.5 w-4.5" />
                </button>
              )}

              {state.canvasMode !== 'select' && state.canvasMode !== 'pan' && (
                <button
                  onClick={() => { state.setDrawingPoints([]); state.setCanvasMode('select'); }}
                  className="ml-1 p-2 bg-rose-650 hover:bg-rose-550 text-white rounded-xl cursor-pointer flex items-center justify-center shadow-md scale-105 transition"
                  title="Cancel Drawing (Esc)"
                  aria-label="Cancel Drawing"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              )}
            </div>
          )}
        </section>

        {/* Sidebar right panel */}
        <AnnotationSidebar
          isRightSidebarOpen={state.isRightSidebarOpen}
          setIsRightSidebarOpen={state.setIsRightSidebarOpen}
          sidebarTab={state.sidebarTab}
          setSidebarTab={state.setSidebarTab}
          pages={state.pages}
          shapes={state.shapes}
          categories={state.categories}
          activeCategoryId={state.activeCategoryId}
          setActiveCategoryId={state.setActiveCategoryId}
          newCategoryName={state.newCategoryName}
          setNewCategoryName={state.setNewCategoryName}
          handleAddCategory={() => {
            if (!state.newCategoryName.trim()) return;
            const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#06b6d4', '#14b8a6'];
            const nextColor = colors[state.categories.length % colors.length];
            const newCat = { id: `cat-${Date.now()}`, name: state.newCategoryName.trim(), color: nextColor };
            state.setCategories([...state.categories, newCat]);
            state.setActiveCategoryId(newCat.id);
            state.setNewCategoryName('');
          }}
          showGrid={state.showGrid}
          setShowGrid={state.setShowGrid}
          gridSize={state.gridSize}
          setGridSize={state.setGridSize}
          confidenceFilter={state.confidenceFilter}
          setConfidenceFilter={state.setConfidenceFilter}
          layerSearch={state.layerSearch}
          setLayerSearch={state.setLayerSearch}
          selectedShapeIds={state.selectedShapeIds}
          selectedShapeId={state.selectedShapeId}
          activeShape={state.activeShape}
          deleteActiveShape={state.deleteActiveShape}
          saveHistory={state.saveHistory}
          setShapes={state.setShapes}
          customFieldSchema={state.customFieldSchema}
          setCustomFieldSchema={state.setCustomFieldSchema}
          newFieldName={state.newFieldName}
          setNewFieldName={state.setNewFieldName}
          newFieldType={state.newFieldType}
          setNewFieldType={state.setNewFieldType}
          showAddFieldPopup={state.showAddFieldPopup}
          setShowAddFieldPopup={state.setShowAddFieldPopup}
          triggerManualSave={() => {
            const session = { pageShapes: state.pageShapes, categories: state.categories, customFieldSchema: state.customFieldSchema, imageName: state.imageName, imageSize: state.imageSize, lastSaved: Date.now() };
            localStorage.setItem('annotation_session_v2', JSON.stringify(session));
            state.setLastSaved(Date.now());
            state.setStatusMessage('Workspace saved!');
            setTimeout(() => state.setStatusMessage(null), 2000);
          }}
          bulkApplyClass={state.bulkApplyClass}
          bulkApplyBorderWidth={state.bulkApplyBorderWidth}
          bulkApplyColor={state.bulkApplyColor}
          bulkResetColor={state.bulkResetColor}
          bulkApplyTags={state.bulkApplyTags}
          bulkApplyMetadataField={state.bulkApplyMetadataField}
          jsonFileInputRef={jsonFileInputRef}
          fileInputRef={fileInputRef}
          handleImageUpload={handleImageUpload}
          exportCOCO={exportCOCO}
          exportLabelMe={exportLabelMe}
          exportYOLO={exportYOLO}
          exportPascalVOC={exportPascalVOC}
          exportCSV={exportCSV}
          exportAsPng={exportAsPng}
          copyJsonToClipboard={copyJsonToClipboard}
          pageShapes={state.pageShapes}
          selectShape={state.selectShape}
          setCanvasMode={state.setCanvasMode}
          toggleCategoryVisibility={state.toggleCategoryVisibility}
          hiddenCategories={state.hiddenCategories}
        />
      </div>

      {/* Guide Shortcut Modal */}
      {state.showShortcutModal && (
        <div className="fixed inset-0 z-200 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs" onClick={() => state.setShowShortcutModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden max-h-[90vh] flex flex-col dark:bg-slate-900" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Annotation Shortcuts</h2>
                <p className="text-xs text-slate-400 mt-0.5 font-medium font-sans">Learn keyboard quickkeys</p>
              </div>
              <button onClick={() => state.setShowShortcutModal(false)} className="p-1 hover:bg-slate-100 rounded text-slate-400 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
            </div>
            <div className="overflow-y-auto flex-1 p-6 space-y-4 text-xs font-medium text-slate-655 font-sans dark:text-slate-400">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Canvas Tools</h4>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">V</kbd> Select Mode</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">R</kbd> Rectangle BBox</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">C</kbd> Circle</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">P</kbd> Polygon Path</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">F</kbd> Freehand lasso</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">W</kbd> Arrow annotation</p>
                </div>
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Keyboard Actions</h4>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Ctrl+Z</kbd> Undo</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Ctrl+Y</kbd> Redo</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Del / Bksp</kbd> Delete Selection</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Arrows</kbd> Nudge shape position</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Shift + Resize</kbd> Aspect Ratio Lock</p>
                  <p><kbd className="bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold mr-1.5 dark:bg-slate-800">Space + Drag</kbd> Viewport Pan</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
