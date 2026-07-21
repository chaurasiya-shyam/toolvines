/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Shape, Category, CustomFieldSchema, DEFAULT_BACKDROP,
  saveSessionImages, loadSessionImages
} from '../utils/annotationTypes';

let lastUniqueIdTime = 0;
let lastUniqueIdCounter = 0;
export function generateUniqueId(prefix: string) {
  const now = Date.now();
  if (now === lastUniqueIdTime) {
    lastUniqueIdCounter++;
  } else {
    lastUniqueIdTime = now;
    lastUniqueIdCounter = 0;
  }
  return `${prefix}-${now}-${lastUniqueIdCounter}`;
}

export function useAnnotationState() {
  // Image & Document states
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState<string>('sample.png');
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>({ width: 800, height: 600 });
  const [pages, setPages] = useState<string[]>([]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);

  // Categories
  const [categories, setCategories] = useState<Category[]>([
    { id: 'cat-1', name: 'object', color: '#4f46e5' },
    { id: 'cat-2', name: 'person', color: '#10b981' },
    { id: 'cat-3', name: 'vehicle', color: '#f59e0b' }
  ]);
  const [activeCategoryId, setActiveCategoryId] = useState<string>('cat-1');
  const [newCategoryName, setNewCategoryName] = useState<string>('');

  // Shapes & Selection
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [selectedShapeIds, setSelectedShapeIds] = useState<string[]>([]);
  const selectedShapeId = selectedShapeIds.length === 1 ? selectedShapeIds[0] : null;
  const [canvasMode, setCanvasMode] = useState<'select' | 'pan' | 'rectangle' | 'circle' | 'triangle' | 'polygon' | 'line' | 'point' | 'freehand' | 'arrow' | 'text'>('select');

  // Multi-page document storage maps
  const [pageShapes, setPageShapes] = useState<Record<number, Shape[]>>({});
  const [pageHistory, setPageHistory] = useState<Record<number, Shape[][]>>({});
  const [pageHistoryIndex, setPageHistoryIndex] = useState<Record<number, number>>({});

  // Drawing Temp State
  const [drawingPoints, setDrawingPoints] = useState<number[]>([]);
  const [drawingStart, setDrawingStart] = useState<{ x: number; y: number } | null>(null);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);

  // Undo / Redo History for active page
  const [history, setHistory] = useState<Shape[][]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Zoom & Pan viewport
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Sidebar Tabs & Toggle Panels
  const [sidebarTab, setSidebarTab] = useState<'tools' | 'properties' | 'export' | 'stats'>('tools');
  const [isLeftDrawerOpen, setIsLeftDrawerOpen] = useState<boolean>(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'properties' | 'jsonEditor'>('properties');

  // JSON editor text & status messages
  const [jsonText, setJsonText] = useState<string>('[]');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 700, height: 500 });

  // Custom metadata fields schema
  const [customFieldSchema, setCustomFieldSchema] = useState<CustomFieldSchema[]>([
    { key: 'occluded', label: 'Is Occluded', type: 'boolean' }
  ]);
  const [newFieldName, setNewFieldName] = useState<string>('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'boolean'>('text');
  const [showAddFieldPopup, setShowAddFieldPopup] = useState<boolean>(false);
  const [showGuidelinesModal, setShowGuidelinesModal] = useState<boolean>(false);

  // Session persistence state
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const [showRecoveryBanner, setShowRecoveryBanner] = useState<boolean>(false);
  const [recoverableSession, setRecoverableSession] = useState<any>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  // Clipboard copy-paste
  const [clipboard, setClipboard] = useState<Shape[]>([]);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; shapeId: string } | null>(null);
  const [hiddenCategories, setHiddenCategories] = useState<Set<string>>(new Set());
  const [layerSearch, setLayerSearch] = useState<string>('');
  const [hoveredShapeId, setHoveredShapeId] = useState<string | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState<boolean>(false);

  // Extras
  const [showShortcutModal, setShowShortcutModal] = useState<boolean>(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try { return localStorage.getItem('annotation_dark_mode') === 'true'; } catch { return false; }
  });

  useEffect(() => {
    try { localStorage.setItem('annotation_dark_mode', String(isDarkMode)); } catch {}
  }, [isDarkMode]);

  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [gridSize, setGridSize] = useState<number>(40);
  const [confidenceFilter, setConfidenceFilter] = useState<number>(0.0);
  const [isAutoLabeling, setIsAutoLabeling] = useState<boolean>(false);

  // ── Session Auto-Save ───────────────────────────────────────────────────
  useEffect(() => {
    if (pages.length === 0) return;
    const timer = setTimeout(() => {
      try {
        const session = { pageShapes, categories, customFieldSchema, imageName, imageSize, lastSaved: Date.now() };
        localStorage.setItem('annotation_session_v2', JSON.stringify(session));
        setLastSaved(Date.now());
        saveSessionImages(pages).catch(() => {});
      } catch (e) {
        console.warn('Auto-save failed (storage quota may be exceeded):', e);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [pageShapes, categories, customFieldSchema, imageName, pages, imageSize]);

  // ── Check recoverable session on mount ──────────────────────────────────
  useEffect(() => {
    const saved = localStorage.getItem('annotation_session_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.lastSaved && parsed.categories && parsed.pageShapes) {
          setRecoverableSession(parsed);
          setShowRecoveryBanner(true);
        }
      } catch {}
    }
  }, []);

  // Update history state
  const saveHistory = useCallback((newShapes: Shape[]) => {
    setHistory(prev => {
      const nextHistory = prev.slice(0, historyIndex + 1);
      nextHistory.push(JSON.parse(JSON.stringify(newShapes)));
      return nextHistory;
    });
    setHistoryIndex(prev => prev + 1);
  }, [historyIndex]);

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setShapes(JSON.parse(JSON.stringify(history[prevIndex])));
    }
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setShapes(JSON.parse(JSON.stringify(history[nextIndex])));
    }
  }, [history, historyIndex]);

  const selectShape = useCallback((id: string | null, isMulti = false) => {
    if (!id) {
      setSelectedShapeIds([]);
      if (sidebarTab === 'properties') {
        setSidebarTab('tools');
      }
      return;
    }

    setSelectedShapeIds(prev => {
      let nextSelected: string[];
      if (isMulti) {
        if (prev.includes(id)) {
          nextSelected = prev.filter(x => x !== id);
        } else {
          nextSelected = [...prev, id];
        }
      } else {
        nextSelected = [id];
      }

      if (nextSelected.length === 0) {
        if (sidebarTab === 'properties') {
          setSidebarTab('tools');
        }
      } else {
        setSidebarTab('properties');
        setIsRightSidebarOpen(true);
      }
      return nextSelected;
    });
  }, [sidebarTab]);

  const deleteActiveShape = useCallback(() => {
    if (selectedShapeIds.length > 0) {
      const nextShapes = shapes.filter(s => !selectedShapeIds.includes(s.id));
      setShapes(nextShapes);
      setSelectedShapeIds([]);
      saveHistory(nextShapes);
      if (sidebarTab === 'properties') {
        setSidebarTab('tools');
      }
    }
  }, [selectedShapeIds, shapes, sidebarTab, saveHistory]);

  const selectAll = useCallback(() => {
    const allIds = shapes.filter(s => !s.locked).map(s => s.id);
    if (allIds.length === 0) return;
    setSelectedShapeIds(allIds);
    setSidebarTab('properties');
    setIsRightSidebarOpen(true);
  }, [shapes]);

  // Bulk transformations
  const bulkApplyClass = useCallback((catId: string) => {
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? { ...s, categoryId: catId } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  }, [shapes, selectedShapeIds, saveHistory]);

  const bulkApplyConfidence = useCallback((conf: number) => {
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? { ...s, confidence: conf } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  }, [shapes, selectedShapeIds, saveHistory]);

  const bulkApplyBorderWidth = useCallback((width: number) => {
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? {
      ...s,
      metadata: { ...(s.metadata || {}), strokeWidth: width }
    } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  }, [shapes, selectedShapeIds, saveHistory]);

  const bulkApplyColor = useCallback((colorHex: string) => {
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? {
      ...s,
      metadata: { ...(s.metadata || {}), color: colorHex }
    } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  }, [shapes, selectedShapeIds, saveHistory]);

  const bulkResetColor = useCallback(() => {
    const nextShapes = shapes.map(s => {
      if (selectedShapeIds.includes(s.id)) {
        const nextMeta = { ...(s.metadata || {}) };
        delete nextMeta.color;
        return { ...s, metadata: nextMeta };
      }
      return s;
    });
    setShapes(nextShapes);
    saveHistory(nextShapes);
  }, [shapes, selectedShapeIds, saveHistory]);

  const bulkApplyTags = useCallback((tagsStr: string) => {
    const newTags = tagsStr.split(',').map(t => t.trim()).filter(Boolean);
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? { ...s, tags: newTags } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  }, [shapes, selectedShapeIds, saveHistory]);

  const bulkApplyMetadataField = useCallback((key: string, val: any) => {
    const nextShapes = shapes.map(s => {
      if (selectedShapeIds.includes(s.id)) {
        const nextMeta = { ...(s.metadata || {}), [key]: val };
        return { ...s, metadata: nextMeta };
      }
      return s;
    });
    setShapes(nextShapes);
    saveHistory(nextShapes);
  }, [shapes, selectedShapeIds, saveHistory]);

  const bringToFront = useCallback((shapeId: string) => {
    const shape = shapes.find(s => s.id === shapeId);
    if (!shape) return;
    const next = [...shapes.filter(s => s.id !== shapeId), shape];
    setShapes(next);
    saveHistory(next);
  }, [shapes, saveHistory]);

  const sendToBack = useCallback((shapeId: string) => {
    const shape = shapes.find(s => s.id === shapeId);
    if (!shape) return;
    const next = [shape, ...shapes.filter(s => s.id !== shapeId)];
    setShapes(next);
    saveHistory(next);
  }, [shapes, saveHistory]);

  const copySelected = useCallback(() => {
    const toCopy = shapes.filter(s => selectedShapeIds.includes(s.id));
    if (toCopy.length === 0) return;
    setClipboard(JSON.parse(JSON.stringify(toCopy)));
    setStatusMessage(`Copied ${toCopy.length} shape${toCopy.length > 1 ? 's' : ''}`);
    setTimeout(() => setStatusMessage(null), 1500);
  }, [shapes, selectedShapeIds]);

  const pasteShapes = useCallback(() => {
    if (clipboard.length === 0) return;
    const pasted = clipboard.map(s => ({
      ...s,
      id: generateUniqueId(s.type),
      points: s.points.map(p => p + 20)
    }));
    const nextShapes = [...shapes, ...pasted];
    setShapes(nextShapes);
    setSelectedShapeIds(pasted.map(s => s.id));
    saveHistory(nextShapes);
    setSidebarTab('properties');
    setIsRightSidebarOpen(true);
  }, [shapes, clipboard, saveHistory]);

  const duplicateSelected = useCallback(() => {
    const toDupe = shapes.filter(s => selectedShapeIds.includes(s.id));
    if (toDupe.length === 0) return;
    const duped = toDupe.map(s => ({
      ...s,
      id: generateUniqueId(s.type),
      points: s.points.map(p => p + 15)
    }));
    const nextShapes = [...shapes, ...duped];
    setShapes(nextShapes);
    setSelectedShapeIds(duped.map(s => s.id));
    saveHistory(nextShapes);
  }, [shapes, selectedShapeIds, saveHistory]);

  const activeShape = useMemo(() => shapes.find(s => s.id === selectedShapeId), [shapes, selectedShapeId]);

  const toggleCategoryVisibility = useCallback((catId: string) => {
    setHiddenCategories(prev => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId); else next.add(catId);
      return next;
    });
  }, []);

  // Sync shapes changes to code editor text Representation
  useEffect(() => {
    const fullDataset = Object.entries(pageShapes).flatMap(([pageIdxStr, shapesList]) => {
      const pageIdx = parseInt(pageIdxStr);
      return shapesList.map(s => ({
        id: s.id,
        type: s.type,
        points: s.points.map(p => Math.round(p * 100) / 100),
        rotation: s.rotation ? Math.round(s.rotation * 100) / 100 : 0,
        pageIndex: pageIdx,
        category: categories.find(c => c.id === s.categoryId)?.name || 'unknown',
        confidence: s.confidence ?? 1.0,
        tags: s.tags || [],
        notes: s.notes || '',
        metadata: s.metadata || {}
      }));
    });
    setJsonText(JSON.stringify(fullDataset, null, 2));
  }, [pageShapes, categories]);

  return {
    image, setImage,
    imageName, setImageName,
    imageSize, setImageSize,
    pages, setPages,
    activePageIndex, setActivePageIndex,
    categories, setCategories,
    activeCategoryId, setActiveCategoryId,
    newCategoryName, setNewCategoryName,
    shapes, setShapes,
    selectedShapeIds, setSelectedShapeIds, selectedShapeId,
    canvasMode, setCanvasMode,
    pageShapes, setPageShapes,
    pageHistory, setPageHistory,
    pageHistoryIndex, setPageHistoryIndex,
    drawingPoints, setDrawingPoints,
    drawingStart, setDrawingStart,
    hoverPoint, setHoverPoint,
    history, setHistory,
    historyIndex, setHistoryIndex,
    zoom, setZoom,
    panX, setPanX,
    panY, setPanY,
    isPanning, setIsPanning,
    panStart, setPanStart,
    sidebarTab, setSidebarTab,
    isLeftDrawerOpen, setIsLeftDrawerOpen,
    isRightSidebarOpen, setIsRightSidebarOpen,
    activeTab, setActiveTab,
    jsonText, setJsonText,
    jsonError, setJsonError,
    statusMessage, setStatusMessage,
    isFullscreen, setIsFullscreen,
    canvasDimensions, setCanvasDimensions,
    customFieldSchema, setCustomFieldSchema,
    newFieldName, setNewFieldName,
    newFieldType, setNewFieldType,
    showAddFieldPopup, setShowAddFieldPopup,
    showGuidelinesModal, setShowGuidelinesModal,
    lastSaved, setLastSaved,
    showRecoveryBanner, setShowRecoveryBanner,
    recoverableSession, setRecoverableSession,
    now, setNow,
    clipboard, setClipboard,
    contextMenu, setContextMenu,
    hiddenCategories, setHiddenCategories,
    layerSearch, setLayerSearch,
    hoveredShapeId, setHoveredShapeId,
    showGrid, setShowGrid,
    gridSize, setGridSize,
    confidenceFilter, setConfidenceFilter,
    isAutoLabeling, setIsAutoLabeling,
    showShortcutModal, setShowShortcutModal,
    isDarkMode, setIsDarkMode,
    isSpacePressed, setIsSpacePressed,
    activeShape,
    toggleCategoryVisibility,

    // State actions
    saveHistory,
    handleUndo,
    handleRedo,
    selectShape,
    deleteActiveShape,
    selectAll,
    bulkApplyClass,
    bulkApplyConfidence,
    bulkApplyBorderWidth,
    bulkApplyColor,
    bulkResetColor,
    bulkApplyTags,
    bulkApplyMetadataField,
    bringToFront,
    sendToBack,
    copySelected,
    pasteShapes,
    duplicateSelected,
  };
}
