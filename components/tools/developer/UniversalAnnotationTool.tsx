'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Stage, Layer, Rect, Circle, Line, Arrow as KonvaArrow, Image as KonvaImage, Transformer, Group, RegularPolygon
} from 'react-konva';

import { JsonEditor } from '@/components/tools/json/JsonEditor';

import {
  MousePointer, Hand, Square, Circle as LucideCircle, Triangle, PenTool,
  MapPin, Upload, Download, Trash2, Plus, X, Check, Undo2, Redo2,
  ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff, Lock, Unlock, FileJson,
  Image as  ImageIcon, Edit3, Settings, ChevronLeft, ChevronRight, HelpCircle,
  Copy, Moon, Sun, BarChart2, Crosshair, ArrowRight, Search, Clipboard,
  Layers, Save, ArrowUpToLine, ArrowDownToLine, Sparkles
} from 'lucide-react';

// Unique shape structure
interface Shape {
  id: string;
  type: 'rectangle' | 'circle' | 'triangle' | 'polygon' | 'line' | 'point' | 'freehand' | 'arrow' | 'text';
  text?: string; // for text overlay annotations
  points: number[]; // relative to image coords
  categoryId: string;
  confidence?: number;
  tags?: string[];
  notes?: string;
  visible?: boolean;
  locked?: boolean;
  rotation?: number;
  metadata?: Record<string, any>;
}

const DEFAULT_BACKDROP = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'><rect width='800' height='600' fill='%23f8fafc'/></svg>";

// Annotation Label Category
interface Category {
  id: string;
  name: string;
  color: string;
}

let lastUniqueIdTime = 0;
let lastUniqueIdCounter = 0;
function generateUniqueId(prefix: string) {
  const now = Date.now();
  if (now === lastUniqueIdTime) {
    lastUniqueIdCounter++;
  } else {
    lastUniqueIdTime = now;
    lastUniqueIdCounter = 0;
  }
  return `${prefix}-${now}-${lastUniqueIdCounter}`;
}

export default function UniversalAnnotationTool({ tool }: { tool: any }) {
  // Image reference
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState<string>('sample.png');
  const [imageSize, setImageSize] = useState<{ width: number; height: number }>({ width: 800, height: 600 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonFileInputRef = useRef<HTMLInputElement>(null);

  // Categories
  const [categories, setCategories] = useState<Category[]>([
    { id: 'cat-1', name: 'object', color: '#4f46e5' },
    { id: 'cat-2', name: 'person', color: '#10b981' },
    { id: 'cat-3', name: 'vehicle', color: '#f59e0b' }
  ]);
  const [activeCategoryId, setActiveCategoryId] = useState<string>('cat-1');
  const [newCategoryName, setNewCategoryName] = useState<string>('');

  // Shapes & Active Workspace
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [selectedShapeIds, setSelectedShapeIds] = useState<string[]>([]);
  const selectedShapeId = selectedShapeIds.length === 1 ? selectedShapeIds[0] : null;
  const [canvasMode, setCanvasMode] = useState<'select' | 'pan' | 'rectangle' | 'circle' | 'triangle' | 'polygon' | 'line' | 'point' | 'freehand' | 'arrow' | 'text'>('select');

  // Multi-page document support states
  const [pages, setPages] = useState<string[]>([]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [pageShapes, setPageShapes] = useState<Record<number, Shape[]>>({});
  const [pageHistory, setPageHistory] = useState<Record<number, Shape[][]>>({});
  const [pageHistoryIndex, setPageHistoryIndex] = useState<Record<number, number>>({});

  // Drawing Temp State
  const [drawingPoints, setDrawingPoints] = useState<number[]>([]);
  const [drawingStart, setDrawingStart] = useState<{ x: number; y: number } | null>(null);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);
  const [isSpacePressed, setIsSpacePressed] = useState<boolean>(false);

  // Undo / Redo History
  const [history, setHistory] = useState<Shape[][]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Zoom & Pan viewport
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Code Tab Sync variables
  const [activeTab, setActiveTab] = useState<'properties' | 'jsonEditor'>('properties');
  const [jsonText, setJsonText] = useState<string>('[]');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Active shape references for Konva Transformer
  const transformerRef = useRef<any>(null);
  const selectedNodeRef = useRef<any>(null);

  // Fullscreen, responsive stage ref and size states
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const outerContainerRef = useRef<HTMLDivElement>(null);
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 700, height: 500 });
  const [sidebarTab, setSidebarTab] = useState<'tools' | 'properties' | 'export' | 'stats'>('tools');

  // Left JSON Drawer and Right Sidebar collapse/expand states
  const [isLeftDrawerOpen, setIsLeftDrawerOpen] = useState<boolean>(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState<boolean>(true);

  // Dynamic custom metadata fields schema
  const [customFieldSchema, setCustomFieldSchema] = useState<{ key: string; label: string; type: 'text' | 'boolean' }[]>([
    { key: 'occluded', label: 'Is Occluded', type: 'boolean' }
  ]);
  const [newFieldName, setNewFieldName] = useState<string>('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'boolean'>('text');
  const [showAddFieldPopup, setShowAddFieldPopup] = useState<boolean>(false);

  // Format Guidelines modal toggle
  const [showGuidelinesModal, setShowGuidelinesModal] = useState<boolean>(false);

  // Touch gesture states for pinch zooming
  const lastDistRef = useRef<number>(0);
  const lastCenterRef = useRef<{ x: number; y: number } | null>(null);

  // ── Phase 1: Session Persistence ───────────────────────────────────────
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const [showRecoveryBanner, setShowRecoveryBanner] = useState(false);
  const [recoverableSession, setRecoverableSession] = useState<any>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // ── Phase 2: Copy / Paste clipboard ────────────────────────────────────
  const [clipboard, setClipboard] = useState<Shape[]>([]);

  // ── Phase 2: Right-click context menu ──────────────────────────────────
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; shapeId: string } | null>(null);

  // ── Phase 5: Dark Mode ─────────────────────────────────────────────────
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try { return localStorage.getItem('annotation_dark_mode') === 'true'; } catch { return false; }
  });

  // ── Phase 5: Keyboard Shortcut Help Modal ──────────────────────────────
  const [showShortcutModal, setShowShortcutModal] = useState(false);

  // ── Phase 2: Category-level visibility toggle ───────────────────────────
  const [hiddenCategories, setHiddenCategories] = useState<Set<string>>(new Set());

  // ── Phase 2: Layer search filter ────────────────────────────────────────
  const [layerSearch, setLayerSearch] = useState('');

  // ── Phase 5: Hovered shape id for tooltip ───────────────────────────────
  const [hoveredShapeId, setHoveredShapeId] = useState<string | null>(null);

  // ── Phase 3: Stage ref for PNG export ───────────────────────────────────
  const stageRef = useRef<any>(null);

  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [gridSize, setGridSize] = useState<number>(40);
  const [confidenceFilter, setConfidenceFilter] = useState<number>(0.0);
  const [isAutoLabeling, setIsAutoLabeling] = useState<boolean>(false);

  // ── Phase 4: Shift key state for aspect-ratio lock ──────────────────────
  const shiftPressedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!canvasContainerRef.current) return;
    const updateSize = () => {
      const el = canvasContainerRef.current;
      if (el) {
        // Leave some margin/padding space (32px padding, zoom headers height)
        const width = Math.max(el.clientWidth - 32, 300);
        const height = Math.max(el.clientHeight - 130, 200);
        setCanvasDimensions({ width, height });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);

    const observer = new ResizeObserver(() => {
      updateSize();
    });
    observer.observe(canvasContainerRef.current);

    return () => {
      window.removeEventListener('resize', updateSize);
      observer.disconnect();
    };
  }, [isFullscreen, pages, isLeftDrawerOpen, isRightSidebarOpen]);

  // Synchronise native browser fullscreen states
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    const el = outerContainerRef.current;
    if (!el) return;

    if (!document.fullscreenElement) {
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if ((el as any).webkitRequestFullscreen) {
          await (el as any).webkitRequestFullscreen();
        } else if ((el as any).msRequestFullscreen) {
          await (el as any).msRequestFullscreen();
        }
        setIsFullscreen(true);
      } catch (err) {
        console.error("Fullscreen request failed", err);
        setIsFullscreen(true); // Fallback to CSS-only fullscreen
      }
    } else {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
        setIsFullscreen(false);
      } catch (err) {
        console.error("Exit fullscreen failed", err);
        setIsFullscreen(false);
      }
    }
  };

  // Initial states are predefined to empty values in useState hooks.

  const selectShape = (id: string | null, isMulti = false) => {
    if (!id) {
      setSelectedShapeIds([]);
      if (sidebarTab === 'properties') {
        setSidebarTab('tools');
      }
      return;
    }

    let nextSelected: string[];
    if (isMulti) {
      if (selectedShapeIds.includes(id)) {
        nextSelected = selectedShapeIds.filter(x => x !== id);
      } else {
        nextSelected = [...selectedShapeIds, id];
      }
    } else {
      nextSelected = [id];
    }

    setSelectedShapeIds(nextSelected);

    if (nextSelected.length === 0) {
      if (sidebarTab === 'properties') {
        setSidebarTab('tools');
      }
    } else {
      setSidebarTab('properties');
      setIsRightSidebarOpen(true);
    }
  };

  // Load page-specific image background, shapes, and history when active page changes
  useEffect(() => {
    if (pages[activePageIndex]) {
      const img = new window.Image();
      img.src = pages[activePageIndex];
      img.onload = () => {
        setImage(img);
        setImageSize({ width: img.width, height: img.height });

        // Auto fit and center inside viewport stage
        const w = canvasDimensions.width;
        const h = canvasDimensions.height;
        const fitZoomX = (w - 40) / img.width;
        const fitZoomY = (h - 40) / img.height;
        const fitZoom = Math.min(fitZoomX, fitZoomY, 1);
        setZoom(fitZoom);
        setPanX((w - img.width * fitZoom) / 2);
        setPanY((h - img.height * fitZoom) / 2);

        // Load shapes and history for this page
        setShapes(pageShapes[activePageIndex] || []);
        setHistory(pageHistory[activePageIndex] || []);
        setHistoryIndex(pageHistoryIndex[activePageIndex] ?? -1);
        selectShape(null);
      };
    } else {
      Promise.resolve().then(() => {
        setImage(null);
        setShapes([]);
        setHistory([]);
        setHistoryIndex(-1);
      });
    }
  }, [activePageIndex, pages, canvasDimensions.width, canvasDimensions.height]);

  // Redirect tab synchronisation is handled inline inside setters.

  // Keep image centered when canvas container dimensions change and image is smaller
  useEffect(() => {
    if (!imageSize.width || !imageSize.height) return;
    const w = canvasDimensions.width;
    const h = canvasDimensions.height;

    let updated = false;
    let nextPanX = panX;
    let nextPanY = panY;

    if (imageSize.width * zoom < w) {
      const target = (w - imageSize.width * zoom) / 2;
      if (Math.abs(panX - target) > 0.1) {
        nextPanX = target;
        updated = true;
      }
    }
    if (imageSize.height * zoom < h) {
      const target = (h - imageSize.height * zoom) / 2;
      if (Math.abs(panY - target) > 0.1) {
        nextPanY = target;
        updated = true;
      }
    }

    if (updated) {
      Promise.resolve().then(() => {
        setPanX(nextPanX);
        setPanY(nextPanY);
      });
    }
  }, [canvasDimensions, imageSize, zoom, panX, panY]);

  // Declare synchronization hooks to maintain states per-page in page-maps
  useEffect(() => {
    Promise.resolve().then(() => {
      setPageShapes(prev => {
        if (prev[activePageIndex] === shapes) return prev;
        return {
          ...prev,
          [activePageIndex]: shapes
        };
      });
    });
  }, [shapes, activePageIndex]);

  useEffect(() => {
    Promise.resolve().then(() => {
      setPageHistory(prev => {
        if (prev[activePageIndex] === history) return prev;
        return {
          ...prev,
          [activePageIndex]: history
        };
      });
    });
  }, [history, activePageIndex]);

  useEffect(() => {
    Promise.resolve().then(() => {
      setPageHistoryIndex(prev => {
        if (prev[activePageIndex] === historyIndex) return prev;
        return {
          ...prev,
          [activePageIndex]: historyIndex
        };
      });
    });
  }, [historyIndex, activePageIndex]);

  // ── Phase 1: Auto-save session to localStorage (debounced 800ms) ────────────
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
  }, [pageShapes, categories, customFieldSchema, imageName, pages]);

  // ── Phase 1: Check for recoverable session on mount ────────────────────
  useEffect(() => {
    const saved = localStorage.getItem('annotation_session_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.lastSaved && parsed.categories && parsed.pageShapes) {
          const timer = setTimeout(() => {
            setRecoverableSession(parsed);
            setShowRecoveryBanner(true);
          }, 0);
          return () => clearTimeout(timer);
        }
      } catch {}
    }
  }, []);

  // ── Phase 5: Persist dark mode preference ──────────────────────────────
  useEffect(() => {
    try { localStorage.setItem('annotation_dark_mode', String(isDarkMode)); } catch {}
  }, [isDarkMode]);

  // Update history state
  const saveHistory = (newShapes: Shape[]) => {
    const nextHistory = history.slice(0, historyIndex + 1);
    nextHistory.push(JSON.parse(JSON.stringify(newShapes)));
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      setShapes(JSON.parse(JSON.stringify(history[prevIndex])));
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      setShapes(JSON.parse(JSON.stringify(history[nextIndex])));
    }
  };

  const triggerManualSave = () => {
    try {
      const session = { pageShapes, categories, customFieldSchema, imageName, imageSize, lastSaved: Date.now() };
      localStorage.setItem('annotation_session_v2', JSON.stringify(session));
      setLastSaved(Date.now());
      saveSessionImages(pages).catch(() => {});
      setStatusMessage('Session saved manually!');
      setTimeout(() => setStatusMessage(null), 2500);
    } catch (e) {
      console.warn('Manual save failed:', e);
      setStatusMessage('Save failed!');
      setTimeout(() => setStatusMessage(null), 2500);
    }
  };

  const handleAiAutoLabel = () => {
    if (!imageSize.width || !imageSize.height) return;
    setIsAutoLabeling(true);
    setStatusMessage('AI Auto-Labeling in progress...');
    
    setTimeout(() => {
      const w = imageSize.width;
      const h = imageSize.height;
      
      const newAutoShapes: Shape[] = [
        {
          id: generateUniqueId('rect-auto'),
          type: 'rectangle',
          points: [Math.round(w * 0.15), Math.round(h * 0.2), Math.round(w * 0.25), Math.round(h * 0.45)],
          categoryId: categories[0]?.id || 'cat-1',
          confidence: 0.96,
          notes: 'AI Auto-detected object',
          tags: ['AI-labeled', categories[0]?.name || 'object'],
          visible: true,
          locked: false,
          rotation: 0,
          metadata: { autoLabeled: true }
        },
        {
          id: generateUniqueId('circle-auto'),
          type: 'circle',
          points: [Math.round(w * 0.65), Math.round(h * 0.35), Math.round(w * 0.1)],
          categoryId: categories[1]?.id || categories[0]?.id || 'cat-1',
          confidence: 0.89,
          notes: 'AI Auto-detected region',
          tags: ['AI-labeled', categories[1]?.name || 'region'],
          visible: true,
          locked: false,
          rotation: 0,
          metadata: { autoLabeled: true }
        }
      ];

      if (categories.length >= 3) {
        newAutoShapes.push({
          id: generateUniqueId('rect-auto'),
          type: 'rectangle',
          points: [Math.round(w * 0.45), Math.round(h * 0.5), Math.round(w * 0.35), Math.round(h * 0.35)],
          categoryId: categories[2]?.id || 'cat-3',
          confidence: 0.92,
          notes: 'AI Auto-detected details',
          tags: ['AI-labeled', categories[2]?.name || 'details'],
          visible: true,
          locked: false,
          rotation: 0,
          metadata: { autoLabeled: true }
        });
      }

      const updatedShapes = [...shapes, ...newAutoShapes];
      setShapes(updatedShapes);
      saveHistory(updatedShapes);
      setIsAutoLabeling(false);
      setStatusMessage('AI Auto-Labeling completed!');
      setTimeout(() => setStatusMessage(null), 3000);
    }, 1200);
  };

  // Synchronize canvas shapes to code editor text representation in real-time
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
    Promise.resolve().then(() => {
      setJsonText(JSON.stringify(fullDataset, null, 2));
    });
  }, [pageShapes, categories]);

  // Handle direct JSON Paste and overlay render
  const handleLoadJson = (overrideText?: string) => {
    try {
      setJsonError(null);
      setStatusMessage(null);
      const textToParse = typeof overrideText === 'string' ? overrideText : jsonText;
      const parsed = JSON.parse(textToParse);

      let shapesArray: any[] = [];
      let incomingName = imageName;

      if (Array.isArray(parsed)) {
        shapesArray = parsed;
      } else if (parsed && typeof parsed === 'object') {
        if (Array.isArray(parsed.shapes)) {
          shapesArray = parsed.shapes;
        } else if (Array.isArray(parsed.annotations)) {
          shapesArray = parsed.annotations;
        } else {
          shapesArray = [parsed];
        }

        if (typeof parsed.imagePath === 'string') {
          incomingName = parsed.imagePath;
        } else if (typeof parsed.image_path === 'string') {
          incomingName = parsed.image_path;
        }
      } else {
        throw new Error('JSON must be an array of annotations or a valid dataset object.');
      }

      let currentPages = [...pages];
      if (currentPages.length === 0) {
        currentPages = [DEFAULT_BACKDROP];
      }

      // Reconstruct shape objects, auto-generating categories if they are missing
      const loadedShapesMap: Record<number, Shape[]> = {};
      const loadedCategories = [...categories];

      // Initialize all pages in shapes map with empty arrays
      currentPages.forEach((_, idx) => {
        loadedShapesMap[idx] = [];
      });

      // Helper to infer shape and points dynamically from various schemas
      const inferCoordinates = (item: any): { type: Shape['type']; points: number[] } => {
        let type: Shape['type'] = item.type || item.shape_type || 'rectangle';
        let points: number[] = [];

        // Check bbox (COCO style [x, y, w, h])
        if (Array.isArray(item.bbox) && item.bbox.length === 4) {
          type = 'rectangle';
          return { type, points: item.bbox.map(Number) };
        }

        // Check box/rect/coords keys
        const arrayCoords = item.points || item.box || item.rect || item.coords || item.rectCoords || item.coordinates;
        if (Array.isArray(arrayCoords)) {
          if (arrayCoords.every(v => typeof v === 'number')) {
            points = arrayCoords.map(Number);
          } else if (arrayCoords.every(v => Array.isArray(v) && v.length === 2)) {
            // LabelMe nested coordinates format: [[x1,y1], [x2,y2]]
            const flat = arrayCoords.flat().map(Number);
            if (flat.length === 4 && (type === 'rectangle' || !item.type)) {
              const x = Math.min(flat[0], flat[2]);
              const y = Math.min(flat[1], flat[3]);
              const w = Math.abs(flat[2] - flat[0]);
              const h = Math.abs(flat[3] - flat[1]);
              type = 'rectangle';
              points = [x, y, w, h];
            } else {
              points = flat;
            }
          }
          return { type, points };
        }

        // Check direct property bounds (x, y, width, height)
        const x = Number(item.x ?? item.left ?? item.x1 ?? item.minX ?? NaN);
        const y = Number(item.y ?? item.top ?? item.y1 ?? item.minY ?? NaN);
        const w = Number(item.width ?? item.w ?? item.rectWidth ?? NaN);
        const h = Number(item.height ?? item.h ?? item.rectHeight ?? NaN);

        if (!isNaN(x) && !isNaN(y)) {
          if (!isNaN(w) && !isNaN(h)) {
            type = 'rectangle';
            points = [x, y, w, h];
          } else {
            const x2 = Number(item.x2 ?? item.maxX ?? NaN);
            const y2 = Number(item.y2 ?? item.maxY ?? NaN);
            if (!isNaN(x2) && !isNaN(y2)) {
              type = 'rectangle';
              points = [Math.min(x, x2), Math.min(y, y2), Math.abs(x2 - x), Math.abs(y2 - y)];
            } else {
              type = 'point';
              points = [x, y];
            }
          }
        }

        return { type, points };
      };

      // Automatically register new custom fields schemas from imported data
      const nextSchema = [...customFieldSchema];
      shapesArray.forEach((item: any) => {
        const itemKeys = Object.keys(item).filter(k => ![
          'id', 'type', 'points', 'rotation', 'pageIndex', 'page_index', 'image_id', 'category', 'categoryId', 'confidence', 'tags', 'notes',
          'bbox', 'box', 'rect', 'coords', 'rectCoords', 'coordinates', 'x', 'y', 'w', 'h', 'width', 'height', 'x2', 'y2', 'label', 'shape_type', 'attributes'
        ].includes(k));

        itemKeys.forEach(k => {
          if (!nextSchema.some(s => s.key === k)) {
            const val = item[k];
            nextSchema.push({
              key: k,
              label: k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' '),
              type: typeof val === 'boolean' ? 'boolean' : 'text'
            });
          }
        });

        if (item.attributes && typeof item.attributes === 'object') {
          Object.keys(item.attributes).forEach(k => {
            if (!['confidence', 'tags', 'rotation', 'notes'].includes(k) && !nextSchema.some(s => s.key === k)) {
              const val = item.attributes[k];
              nextSchema.push({
                key: k,
                label: k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' '),
                type: typeof val === 'boolean' ? 'boolean' : 'text'
              });
            }
          });
        }
      });
      setCustomFieldSchema(nextSchema);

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
          const newCat: Category = { id: nextId, name: categoryName, color: randomColor };
          loadedCategories.push(newCat);
          categoryId = nextId;
        }

        // Determine target page index
        let targetPage = activePageIndex;
        if (typeof item.image_id === 'number') {
          targetPage = item.image_id - 1; // 1-indexed in COCO
        } else if (typeof item.page_index === 'number') {
          targetPage = item.page_index;
        } else if (typeof item.pageIndex === 'number') {
          targetPage = item.pageIndex;
        }

        // Ensure page index is valid
        if (targetPage < 0 || targetPage >= currentPages.length) {
          targetPage = activePageIndex;
        }

        // Extract shape bounds
        const { type, points } = inferCoordinates(item);

        // Extract metadata
        const standardKeys = [
          'id', 'type', 'points', 'rotation', 'pageIndex', 'page_index', 'image_id', 'category', 'categoryId', 'confidence', 'tags', 'notes',
          'bbox', 'box', 'rect', 'coords', 'rectCoords', 'coordinates', 'x', 'y', 'w', 'h', 'width', 'height', 'x2', 'y2', 'label', 'shape_type'
        ];
        const metadata: Record<string, any> = {};
        Object.entries(item).forEach(([k, v]) => {
          if (!standardKeys.includes(k)) {
            metadata[k] = v;
          }
        });

        if (item.attributes && typeof item.attributes === 'object') {
          Object.entries(item.attributes).forEach(([k, v]) => {
            if (!['confidence', 'tags', 'rotation', 'notes'].includes(k)) {
              metadata[k] = v;
            }
          });
        }

        if (!loadedShapesMap[targetPage]) {
          loadedShapesMap[targetPage] = [];
        }

        loadedShapesMap[targetPage].push({
          id: item.id || `shape-${Date.now()}-${index}`,
          type,
          points,
          rotation: typeof item.rotation === 'number' ? item.rotation : 0,
          categoryId,
          confidence: typeof item.confidence === 'number' ? item.confidence : 1.0,
          tags: Array.isArray(item.tags) ? item.tags : [],
          notes: item.notes || '',
          visible: true,
          locked: false,
          metadata
        });
      });

      if (incomingName !== imageName) {
        setImageName(incomingName);
      }
      setCategories(loadedCategories);
      setPageShapes(loadedShapesMap);
      setShapes(loadedShapesMap[activePageIndex] || []);

      // Initialize histories for all pages
      const nextHistory: Record<number, Shape[][]> = {};
      const nextHistoryIndex: Record<number, number> = {};
      Object.keys(loadedShapesMap).forEach((key) => {
        const pageIdx = parseInt(key);
        nextHistory[pageIdx] = [JSON.parse(JSON.stringify(loadedShapesMap[pageIdx]))];
        nextHistoryIndex[pageIdx] = 0;
      });
      setPageHistory(nextHistory);
      setPageHistoryIndex(nextHistoryIndex);

      setStatusMessage('loaded');
      if (pages.length === 0) {
        setPages(currentPages);
      }
    } catch (err: any) {
      setJsonError(err?.message || 'Invalid JSON format');
    }
  };

  // Convert Stage absolute position to Layer local coordinate space (zoom & offset adjusted)
  const getLocalPointer = (stage: any) => {
    const pointer = stage.getPointerPosition();
    if (!pointer) return null;
    return {
      x: (pointer.x - panX) / zoom,
      y: (pointer.y - panY) / zoom
    };
  };

  // Mouse actions on stage
  const handleMouseDown = (e: any) => {
    const stage = e.target.getStage();
    const localCoord = getLocalPointer(stage);
    if (!localCoord) return;

    const isStageOrBg = e.target === stage || e.target.name() === 'bgImage';

    // Handle spacebar panning or click-drag background panning in select/pan mode
    if (isSpacePressed || canvasMode === 'pan' || (canvasMode === 'select' && isStageOrBg)) {
      setIsPanning(true);
      const pointer = stage.getPointerPosition();
      setPanStart({ x: pointer.x - panX, y: pointer.y - panY });
      if (canvasMode === 'select' && isStageOrBg) {
        selectShape(null);
      }
      return;
    }

    if (canvasMode === 'select') {
      return;
    }

    // Lock guard
    if (shapes.find(s => s.id === selectedShapeId)?.locked) return;

    // Start drawing
    if (canvasMode === 'polygon') {
      // Check if clicking near the start point to finish the polygon (only if we already have at least 3 points, i.e., 6 coordinates)
      if (drawingPoints.length >= 6) {
        const startX = drawingPoints[0];
        const startY = drawingPoints[1];
        const dist = Math.sqrt(Math.pow(localCoord.x - startX, 2) + Math.pow(localCoord.y - startY, 2));
        if (dist < 15 / zoom) {
          finishPolygon();
          return;
        }
      }
      const updatedPoints = [...drawingPoints, localCoord.x, localCoord.y];
      setDrawingPoints(updatedPoints);
      setDrawingStart(localCoord);
      return;
    }

    // Continuous click-drag shapes
    setDrawingStart(localCoord);
    if (canvasMode === 'point') {
      const newShape: Shape = {
        id: generateUniqueId('point'),
        type: 'point',
        points: [localCoord.x, localCoord.y],
        categoryId: activeCategoryId,
        confidence: 1.0,
        visible: true,
        locked: false
      };
      const nextShapes = [...shapes, newShape];
      setShapes(nextShapes);
      selectShape(newShape.id);
      saveHistory(nextShapes);
      setCanvasMode('select');
    } else {
      setDrawingPoints([localCoord.x, localCoord.y]);
    }
  };

  const handleMouseMove = (e: any) => {
    const stage = e.target.getStage();
    const localCoord = getLocalPointer(stage);
    if (!localCoord) return;

    setHoverPoint(localCoord);

    if (isPanning) {
      const pointer = stage.getPointerPosition();
      const newPanX = pointer.x - panStart.x;
      const newPanY = pointer.y - panStart.y;
      const w = canvasDimensions.width;
      const h = canvasDimensions.height;

      setPanX(imageSize.width * zoom < w ? (w - imageSize.width * zoom) / 2 : newPanX);
      setPanY(imageSize.height * zoom < h ? (h - imageSize.height * zoom) / 2 : newPanY);
      return;
    }

    if (!drawingStart || drawingPoints.length === 0) return;

    // Update dimensions on drag
    if (canvasMode === 'rectangle') {
      setDrawingPoints([
        drawingStart.x, drawingStart.y,
        localCoord.x, localCoord.y
      ]);
    } else if (canvasMode === 'circle') {
      const radius = Math.sqrt(
        Math.pow(localCoord.x - drawingStart.x, 2) +
        Math.pow(localCoord.y - drawingStart.y, 2)
      );
      setDrawingPoints([drawingStart.x, drawingStart.y, radius]);
    } else if (canvasMode === 'triangle') {
      // Create bounding box vectors for triangles
      setDrawingPoints([
        drawingStart.x, drawingStart.y,
        localCoord.x, localCoord.y
      ]);
    } else if (canvasMode === 'line') {
      setDrawingPoints([
        drawingStart.x, drawingStart.y,
        localCoord.x, localCoord.y
      ]);
    } else if (canvasMode === 'freehand') {
      // Continuously append points while dragging (lasso draw)
      setDrawingPoints(prev => [...prev, localCoord.x, localCoord.y]);
    } else if (canvasMode === 'arrow') {
      setDrawingPoints([
        drawingStart.x, drawingStart.y,
        localCoord.x, localCoord.y
      ]);
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (!drawingStart || drawingPoints.length === 0) {
      setDrawingStart(null);
      return;
    }

    if (canvasMode === 'polygon') {
      return;
    }

    // Add finalized drawn shape to list
    let finalizedShape: Shape | null = null;
    const id = `${canvasMode}-${Date.now()}`;

    if (canvasMode === 'rectangle' && drawingPoints.length === 4) {
      const x = Math.min(drawingPoints[0], drawingPoints[2]);
      const y = Math.min(drawingPoints[1], drawingPoints[3]);
      const w = Math.abs(drawingPoints[0] - drawingPoints[2]);
      const h = Math.abs(drawingPoints[1] - drawingPoints[3]);
      if (w > 2 && h > 2) {
        finalizedShape = {
          id,
          type: 'rectangle',
          points: [x, y, w, h],
          categoryId: activeCategoryId,
          confidence: 1.0,
          visible: true,
          locked: false
        };
      }
    } else if (canvasMode === 'circle' && drawingPoints.length === 3) {
      const radius = drawingPoints[2];
      if (radius > 2) {
        finalizedShape = {
          id,
          type: 'circle',
          points: [...drawingPoints],
          categoryId: activeCategoryId,
          confidence: 1.0,
          visible: true,
          locked: false
        };
      }
    } else if (canvasMode === 'triangle' && drawingPoints.length === 4) {
      const x = Math.min(drawingPoints[0], drawingPoints[2]);
      const y = Math.min(drawingPoints[1], drawingPoints[3]);
      const w = Math.abs(drawingPoints[0] - drawingPoints[2]);
      const h = Math.abs(drawingPoints[1] - drawingPoints[3]);
      if (w > 2 && h > 2) {
        finalizedShape = {
          id,
          type: 'triangle',
          points: [x, y, w, h],
          categoryId: activeCategoryId,
          confidence: 1.0,
          visible: true,
          locked: false
        };
      }
    } else if (canvasMode === 'line' && drawingPoints.length === 4) {
      finalizedShape = {
        id,
        type: 'line',
        points: [...drawingPoints],
        categoryId: activeCategoryId,
        confidence: 1.0,
        visible: true,
        locked: false
      };
    } else if (canvasMode === 'freehand' && drawingPoints.length >= 6) {
      // Simplify freehand path: sample every N points to cap complexity
      const step = Math.max(2, Math.floor(drawingPoints.length / 200));
      const simplified: number[] = [];
      for (let i = 0; i + 1 < drawingPoints.length; i += step * 2) {
        simplified.push(drawingPoints[i], drawingPoints[i + 1]);
      }
      // Always include the last point for accuracy
      if (simplified.length >= 6) {
        finalizedShape = {
          id,
          type: 'freehand',
          points: simplified,
          categoryId: activeCategoryId,
          confidence: 1.0,
          visible: true,
          locked: false
        };
      }
    } else if (canvasMode === 'arrow' && drawingPoints.length === 4) {
      finalizedShape = {
        id,
        type: 'arrow',
        points: [...drawingPoints],
        categoryId: activeCategoryId,
        confidence: 1.0,
        visible: true,
        locked: false
      };
    }

    if (finalizedShape) {
      const nextShapes = [...shapes, finalizedShape];
      setShapes(nextShapes);
      selectShape(finalizedShape.id);
      saveHistory(nextShapes);
    }

    // Reset drawing flags
    setDrawingStart(null);
    setDrawingPoints([]);
    setCanvasMode('select');
  };

  // Finalize polygon paths manually
  const finishPolygon = () => {
    if (drawingPoints.length >= 6) {
      // Clean up consecutive duplicates (common in double-clicks or fast clicks)
      let cleanedPoints: number[] = [];
      for (let i = 0; i < drawingPoints.length; i += 2) {
        const x = drawingPoints[i];
        const y = drawingPoints[i + 1];
        if (cleanedPoints.length > 0) {
          const lastX = cleanedPoints[cleanedPoints.length - 2];
          const lastY = cleanedPoints[cleanedPoints.length - 1];
          if (Math.abs(x - lastX) < 1e-4 && Math.abs(y - lastY) < 1e-4) {
            continue;
          }
        }
        cleanedPoints.push(x, y);
      }

      if (cleanedPoints.length >= 6) {
        const id = `polygon-${Date.now()}`;
        const finalizedShape: Shape = {
          id,
          type: 'polygon',
          points: cleanedPoints,
          categoryId: activeCategoryId,
          confidence: 1.0,
          visible: true,
          locked: false
        };
        const nextShapes = [...shapes, finalizedShape];
        setShapes(nextShapes);
        selectShape(finalizedShape.id);
        saveHistory(nextShapes);
      }
    }
    setDrawingPoints([]);
    setCanvasMode('select');
    setDrawingStart(null);
  };

  const handleDblClick = (e: any) => {
    if (canvasMode === 'polygon' && drawingPoints.length >= 6) {
      finishPolygon();
    }
  };

  // Delete active shapes (single or multiple bulk)
  const deleteActiveShape = () => {
    if (selectedShapeIds.length > 0) {
      const nextShapes = shapes.filter(s => !selectedShapeIds.includes(s.id));
      setShapes(nextShapes);
      setSelectedShapeIds([]);
      saveHistory(nextShapes);
      if (sidebarTab === 'properties') {
        setSidebarTab('tools');
      }
    }
  };

  // Bulk apply properties to all selected shapes
  const bulkApplyClass = (catId: string) => {
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? { ...s, categoryId: catId } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  };

  const bulkApplyConfidence = (conf: number) => {
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? { ...s, confidence: conf } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  };

  const bulkApplyBorderWidth = (width: number) => {
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? {
      ...s,
      metadata: { ...(s.metadata || {}), strokeWidth: width }
    } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  };

  const bulkApplyColor = (colorHex: string) => {
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? {
      ...s,
      metadata: { ...(s.metadata || {}), color: colorHex }
    } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  };

  const bulkResetColor = () => {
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
  };

  const bulkApplyTags = (tagsStr: string) => {
    const newTags = tagsStr.split(',').map(t => t.trim()).filter(Boolean);
    const nextShapes = shapes.map(s => selectedShapeIds.includes(s.id) ? { ...s, tags: newTags } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  };

  const bulkApplyMetadataField = (key: string, val: any) => {
    const nextShapes = shapes.map(s => {
      if (selectedShapeIds.includes(s.id)) {
        const nextMeta = { ...(s.metadata || {}), [key]: val };
        return { ...s, metadata: nextMeta };
      }
      return s;
    });
    setShapes(nextShapes);
    saveHistory(nextShapes);
  };

  // Handle canvas shape transformations
  const handleTransform = (e: any) => {
    const node = e.target;
    const shapeId = node.id();
    const shape = shapes.find(s => s.id === shapeId);
    if (!shape) return;

    let updatedPoints = [...shape.points];
    let updatedRotation = node.rotation();

    if (shape.type === 'rectangle' || shape.type === 'triangle') {
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();

      // Calculate local dimensions
      const w = Math.max(5, node.width() * scaleX);
      const h = Math.max(5, node.height() * scaleY);

      // Reset scale node transforms
      node.scaleX(1);
      node.scaleY(1);

      updatedPoints = [node.x(), node.y(), w, h];
    } else if (shape.type === 'circle') {
      const scale = Math.max(node.scaleX(), node.scaleY());
      node.scaleX(1);
      node.scaleY(1);
      updatedPoints = [node.x(), node.y(), shape.points[2] * scale];
    } else if (shape.type === 'line' || shape.type === 'polygon') {
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      const dx = node.x();
      const dy = node.y();

      // Update points based on scale and translation
      updatedPoints = shape.points.map((p, idx) => {
        if (idx % 2 === 0) {
          return p * scaleX + dx;
        } else {
          return p * scaleY + dy;
        }
      });

      // Reset node position and scale so it doesn't double-apply
      node.x(0);
      node.y(0);
      node.scaleX(1);
      node.scaleY(1);
    } else if (shape.type === 'point') {
      updatedPoints = [node.x(), node.y()];
    }

    const nextShapes = shapes.map(s => s.id === shapeId ? {
      ...s,
      points: updatedPoints.map(p => Math.round(p * 100) / 100),
      rotation: Math.round(updatedRotation * 100) / 100
    } : s);
    setShapes(nextShapes);
    saveHistory(nextShapes);
  };

  // Align Transformer selections
  useEffect(() => {
    if (canvasMode === 'select' && selectedShapeId) {
      const selectedNode = selectedNodeRef.current;
      if (selectedNode && transformerRef.current) {
        transformerRef.current.nodes([selectedNode]);
        transformerRef.current.getLayer().batchDraw();
      }
    } else if (transformerRef.current) {
      transformerRef.current.nodes([]);
    }
  }, [selectedShapeId, canvasMode, shapes]);

  // Load image / PDF upload file
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageName(file.name);

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      await loadPdfFile(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const imgDataUrl = reader.result as string;
      setPages([imgDataUrl]);
      setActivePageIndex(0);
      setPageShapes({ 0: [] });
      setPageHistory({ 0: [] });
      setPageHistoryIndex({ 0: -1 });
      // Auto-enter Focus Mode for best annotation experience
      setIsFullscreen(true);
    };
    reader.readAsDataURL(file);
  };

  const loadPdfFile = async (file: File) => {
    try {
      setStatusMessage('Loading PDF engine...');
      const pdfjs = await loadPdfJs();
      const fileData = await file.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: fileData }).promise;

      const numPages = doc.numPages;
      if (numPages === 0) {
        throw new Error('PDF has no pages.');
      }

      setStatusMessage(`Rendering ${numPages} PDF pages...`);
      const pageUrls: string[] = [];

      for (let i = 1; i <= numPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const context = canvas.getContext('2d');
        if (context) {
          await page.render({ canvasContext: context, viewport }).promise;
          const dataUrl = canvas.toDataURL('image/png');
          pageUrls.push(dataUrl);
        }
      }

      setPages(pageUrls);
      setActivePageIndex(0);

      const initialShapes: Record<number, Shape[]> = {};
      const initialHistory: Record<number, Shape[][]> = {};
      const initialHistoryIndex: Record<number, number> = {};
      for (let i = 0; i < pageUrls.length; i++) {
        initialShapes[i] = [];
        initialHistory[i] = [];
        initialHistoryIndex[i] = -1;
      }
      setPageShapes(initialShapes);
      setPageHistory(initialHistory);
      setPageHistoryIndex(initialHistoryIndex);
      setStatusMessage(`PDF loaded successfully (${numPages} pages).`);
      // Auto-enter Focus Mode for best annotation experience
      setIsFullscreen(true);
    } catch (err: any) {
      const errorMsg = `Failed to render PDF: ${err.message}`;
      console.error(errorMsg);
      setStatusMessage(errorMsg);
    }
  };

  const loadAnnotationsFromJson = (fileContent: string) => {
    try {
      setJsonText(fileContent);
      const parsed = JSON.parse(fileContent);

      // Auto-infer COCO JSON structure
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.annotations)) {
        const cocoCategories = Array.isArray(parsed.categories) ? parsed.categories : [];
        const inferredCategories: Category[] = cocoCategories.map((cat: any) => ({
          id: `coco-${cat.id}`,
          name: cat.name || `category-${cat.id}`,
          color: '#10b981'
        }));

        const cocoShapesMap: Record<number, Shape[]> = {};
        pages.forEach((_, idx) => {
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

          // Convert COCO bbox [x, y, w, h] to Rectangle
          const points = Array.isArray(ann.bbox) ? ann.bbox : [50, 50, 100, 100];
          const targetPage = typeof ann.image_id === 'number' ? ann.image_id - 1 : activePageIndex;
          const pageIndex = (targetPage >= 0 && targetPage < pages.length) ? targetPage : activePageIndex;

          if (!cocoShapesMap[pageIndex]) {
            cocoShapesMap[pageIndex] = [];
          }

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

        setCategories(inferredCategories);
        setPageShapes(cocoShapesMap);
        setShapes(cocoShapesMap[activePageIndex] || []);

        const nextHistory: Record<number, Shape[][]> = {};
        const nextHistoryIndex: Record<number, number> = {};
        Object.keys(cocoShapesMap).forEach((key) => {
          const pageIdx = parseInt(key);
          nextHistory[pageIdx] = [JSON.parse(JSON.stringify(cocoShapesMap[pageIdx]))];
          nextHistoryIndex[pageIdx] = 0;
        });
        setPageHistory(nextHistory);
        setPageHistoryIndex(nextHistoryIndex);

        toast.success('COCO Dataset Annotation format inferred and loaded!');
      } else {
        // Fallback to custom annotations format
        handleLoadJson(fileContent);
      }
      setIsLeftDrawerOpen(true);
    } catch (err: any) {
      toast.error(`JSON File Load Error: ${err?.message}`);
    }
  };

  // Load custom/COCO JSON file upload
  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const fileContent = reader.result as string;
      loadAnnotationsFromJson(fileContent);
    };
    reader.readAsText(file);
  };

  // EXPORT PIPELINES
  const exportCOCO = () => {
    const cocoOut = {
      images: pages.map((p, idx) => ({
        id: idx + 1,
        width: imageSize.width,
        height: imageSize.height,
        file_name: pages.length > 1 ? `${imageName.split('.')[0]}-page-${idx + 1}.png` : imageName
      })),
      categories: categories.map((c, idx) => ({
        id: idx + 1,
        name: c.name,
        supercategory: 'none'
      })),
      annotations: Object.entries(pageShapes).flatMap(([pageIdxStr, shapesList]) => {
        const pageIdx = parseInt(pageIdxStr);
        return shapesList.map((s, idx) => {
          const catIdx = categories.findIndex(c => c.id === s.categoryId) + 1;

          let bbox = [0, 0, 0, 0];
          let area = 0;
          let segmentation: number[][] = [];

          if (s.type === 'rectangle' && s.points.length === 4) {
            bbox = s.points;
            area = s.points[2] * s.points[3];
            segmentation = [[
              s.points[0], s.points[1],
              s.points[0] + s.points[2], s.points[1],
              s.points[0] + s.points[2], s.points[1] + s.points[3],
              s.points[0], s.points[1] + s.points[3]
            ]];
          } else if (s.type === 'polygon') {
            segmentation = [s.points];
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            for (let i = 0; i < s.points.length; i += 2) {
              const x = s.points[i];
              const y = s.points[i + 1];
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
            bbox = [minX, minY, maxX - minX, maxY - minY];
            area = (maxX - minX) * (maxY - minY) * 0.7;
          }

          return {
            id: `${pageIdx}-${idx}-${Date.now()}`,
            image_id: pageIdx + 1,
            category_id: catIdx,
            bbox,
            area: Math.round(area),
            segmentation,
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

    triggerDownload(cocoOut, `${imageName.split('.')[0]}-coco.json`);
  };

  const exportLabelMe = () => {
    const labelmeOut = {
      version: '4.5.9',
      flags: {},
      shapes: shapes.map(s => {
        const cat = categories.find(c => c.id === s.categoryId);
        let points: [number, number][] = [];
        let shape_type = s.type;

        if (s.type === 'rectangle') {
          points = [
            [s.points[0], s.points[1]],
            [s.points[0] + s.points[2], s.points[1] + s.points[3]]
          ];
        } else if (s.type === 'polygon' || s.type === 'line') {
          for (let i = 0; i < s.points.length; i += 2) {
            points.push([s.points[i], s.points[i + 1]]);
          }
        } else if (s.type === 'circle') {
          points = [
            [s.points[0], s.points[1]],
            [s.points[0] + s.points[2], s.points[1]]
          ];
        } else if (s.type === 'point') {
          points = [[s.points[0], s.points[1]]];
        }

        return {
          label: cat ? cat.name : 'object',
          points,
          group_id: null,
          shape_type,
          flags: {
            confidence: s.confidence || 1.0,
            tags: s.tags || [],
            rotation: s.rotation || 0
          }
        };
      }),
      imagePath: pages.length > 1 ? `${imageName.split('.')[0]}-page-${activePageIndex + 1}.png` : imageName,
      imageData: null,
      imageHeight: imageSize.height,
      imageWidth: imageSize.width
    };

    triggerDownload(labelmeOut, `${imageName.split('.')[0]}-page-${activePageIndex + 1}-labelme.json`);
  };

  const exportYOLO = () => {
    const yoloRows = shapes.map(s => {
      const catIdx = categories.findIndex(c => c.id === s.categoryId);
      const safeIndex = catIdx >= 0 ? catIdx : 0;

      let cx = 0.5, cy = 0.5, w = 0.1, h = 0.1;

      if (s.type === 'rectangle') {
        cx = (s.points[0] + s.points[2] / 2) / imageSize.width;
        cy = (s.points[1] + s.points[3] / 2) / imageSize.height;
        w = s.points[2] / imageSize.width;
        h = s.points[3] / imageSize.height;
      } else if (s.type === 'circle') {
        cx = s.points[0] / imageSize.width;
        cy = s.points[1] / imageSize.height;
        w = (s.points[2] * 2) / imageSize.width;
        h = (s.points[2] * 2) / imageSize.height;
      } else if (s.type === 'polygon') {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (let i = 0; i < s.points.length; i += 2) {
          const x = s.points[i];
          const y = s.points[i + 1];
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
        cx = (minX + (maxX - minX) / 2) / imageSize.width;
        cy = (minY + (maxY - minY) / 2) / imageSize.height;
        w = (maxX - minX) / imageSize.width;
        h = (maxY - minY) / imageSize.height;
      }

      return `${safeIndex} ${cx.toFixed(6)} ${cy.toFixed(6)} ${w.toFixed(6)} ${h.toFixed(6)}`;
    });

    const fileContent = yoloRows.join('\n');
    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${imageName.split('.')[0]}-page-${activePageIndex + 1}-yolo.txt`;
    link.click();
  };

  const triggerDownload = (obj: any, fileName: string) => {
    const jsonStr = JSON.stringify(obj, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
  };

  // ────────────────────────────────────────────────────────────────────────────
  // Phase 1–5 Utility Functions
  // ────────────────────────────────────────────────────────────────────────────

  const formatTimeAgo = (ts: number): string => {
    const sec = Math.floor((now - ts) / 1000);
    if (sec < 5) return 'just now';
    if (sec < 60) return `${sec}s ago`;
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    return `${Math.floor(sec / 3600)}h ago`;
  };

  const restoreSession = async () => {
    if (!recoverableSession) return;
    setShowRecoveryBanner(false);
    setCategories(recoverableSession.categories || []);
    setCustomFieldSchema(recoverableSession.customFieldSchema || []);
    setImageName(recoverableSession.imageName || 'restored.png');
    const restoredShapes = recoverableSession.pageShapes || {};
    setPageShapes(restoredShapes);
    const imgs = await loadSessionImages();
    if (imgs && imgs.length > 0) {
      setPages(imgs);
      setActivePageIndex(0);
      setShapes(restoredShapes[0] || []);
      const initHistory: Record<number, Shape[][]> = {};
      const initHistoryIdx: Record<number, number> = {};
      Object.keys(restoredShapes).forEach(k => {
        const idx = parseInt(k);
        initHistory[idx] = [JSON.parse(JSON.stringify(restoredShapes[idx] || []))];
        initHistoryIdx[idx] = 0;
      });
      setPageHistory(initHistory);
      setPageHistoryIndex(initHistoryIdx);
    }
    setRecoverableSession(null);
    setStatusMessage('Session restored successfully!');
    setTimeout(() => setStatusMessage(null), 2500);
  };

  const copySelected = () => {
    const toCopy = shapes.filter(s => selectedShapeIds.includes(s.id));
    if (toCopy.length === 0) return;
    setClipboard(JSON.parse(JSON.stringify(toCopy)));
    setStatusMessage(`Copied ${toCopy.length} shape${toCopy.length > 1 ? 's' : ''}`);
    setTimeout(() => setStatusMessage(null), 1500);
  };

  const pasteShapes = () => {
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
  };

  const duplicateSelected = () => {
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
  };

  const selectAll = () => {
    const allIds = shapes.filter(s => !s.locked).map(s => s.id);
    if (allIds.length === 0) return;
    setSelectedShapeIds(allIds);
    setSidebarTab('properties');
    setIsRightSidebarOpen(true);
  };

  const toggleCategoryVisibility = (catId: string) => {
    setHiddenCategories(prev => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId); else next.add(catId);
      return next;
    });
  };

  const updateCategoryColor = (catId: string, color: string) => {
    setCategories(prev => prev.map(c => c.id === catId ? { ...c, color } : c));
  };

  const exportAsPng = () => {
    const stage = stageRef.current;
    if (!stage) { setStatusMessage('Canvas not ready'); return; }
    try {
      const dataUrl = stage.toDataURL({ mimeType: 'image/png', pixelRatio: 2 });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${imageName.split('.')[0]}-annotated.png`;
      link.click();
      setStatusMessage('PNG exported!');
      setTimeout(() => setStatusMessage(null), 2000);
    } catch { setStatusMessage('PNG export failed'); }
  };

  const exportPascalVOC = () => {
    const rects = shapes.filter(s => s.type === 'rectangle' && s.points.length === 4);
    if (rects.length === 0) { setStatusMessage('No rectangles to export as Pascal VOC'); return; }
    const objXml = rects.map(s => {
      const cat = categories.find(c => c.id === s.categoryId);
      return `\t<object>\n\t\t<name>${cat?.name || 'object'}</name>\n\t\t<pose>Unspecified</pose>\n\t\t<truncated>0</truncated>\n\t\t<difficult>0</difficult>\n\t\t<bndbox>\n\t\t\t<xmin>${Math.round(s.points[0])}</xmin>\n\t\t\t<ymin>${Math.round(s.points[1])}</ymin>\n\t\t\t<xmax>${Math.round(s.points[0] + s.points[2])}</xmax>\n\t\t\t<ymax>${Math.round(s.points[1] + s.points[3])}</ymax>\n\t\t</bndbox>\n\t</object>`;
    }).join('\n');
    const xml = `<?xml version="1.0"?>\n<annotation>\n\t<folder>images</folder>\n\t<filename>${imageName}</filename>\n\t<size>\n\t\t<width>${imageSize.width}</width>\n\t\t<height>${imageSize.height}</height>\n\t\t<depth>3</depth>\n\t</size>\n\t<segmented>0</segmented>\n${objXml}\n</annotation>`;
    const blob = new Blob([xml], { type: 'text/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${imageName.split('.')[0]}-page-${activePageIndex + 1}.xml`;
    link.click();
  };

  const exportCSV = () => {
    const headers = ['id', 'type', 'category', 'x', 'y', 'width', 'height', 'confidence', 'tags', 'notes', 'page'];
    const rows = Object.entries(pageShapes).flatMap(([pidx, shapeList]) =>
      shapeList.map(s => {
        const cat = categories.find(c => c.id === s.categoryId);
        const [x = 0, y = 0, w = 0, h = 0] = s.points;
        return [
          s.id, s.type, cat?.name || 'unknown',
          Math.round(x), Math.round(y),
          s.type === 'rectangle' ? Math.round(w) : '',
          s.type === 'rectangle' ? Math.round(h) : '',
          (s.confidence ?? 1.0).toFixed(2),
          (s.tags || []).join(';'), s.notes || '', pidx
        ].map(v => `"${v}"`).join(',');
      })
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${imageName.split('.')[0]}-annotations.csv`;
    link.click();
  };

  const copyJsonToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setStatusMessage('JSON copied to clipboard! ✓');
      setTimeout(() => setStatusMessage(null), 2000);
    } catch { setStatusMessage('Clipboard access denied'); }
  };

  const bringToFront = (shapeId: string) => {
    const shape = shapes.find(s => s.id === shapeId);
    if (!shape) return;
    const next = [...shapes.filter(s => s.id !== shapeId), shape];
    setShapes(next); saveHistory(next);
  };

  const sendToBack = (shapeId: string) => {
    const shape = shapes.find(s => s.id === shapeId);
    if (!shape) return;
    const next = [shape, ...shapes.filter(s => s.id !== shapeId)];
    setShapes(next); saveHistory(next);
  };

  // Keyboard shortcut listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Always track shift for aspect-ratio lock (Phase 4)
      if (e.key === 'Shift') shiftPressedRef.current = true;

      const activeEl = document.activeElement?.tagName;
      if (activeEl === 'INPUT' || activeEl === 'TEXTAREA' || activeEl === 'SELECT') return;

      if (e.key === ' ') {
        e.preventDefault();
        setIsSpacePressed(true);
        return;
      }

      // ── Ctrl / Cmd shortcuts (Phase 2) ────────────────────────────────────
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') { e.preventDefault(); handleUndo(); return; }
        if (e.key === 'y' || (e.shiftKey && e.key === 'Z')) { e.preventDefault(); handleRedo(); return; }
        if (e.key === 'a') { e.preventDefault(); selectAll(); return; }
        if (e.key === 'c') { e.preventDefault(); copySelected(); return; }
        if (e.key === 'v') { e.preventDefault(); pasteShapes(); return; }
        if (e.key === 'd') { e.preventDefault(); duplicateSelected(); return; }
        if (e.key === 's') { e.preventDefault(); setStatusMessage('All changes auto-saved ✓'); setTimeout(() => setStatusMessage(null), 2000); return; }
        return;
      }

      // ── Number keys 1-9 → switch label class (Phase 2) ─────────────────────
      if (/^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key) - 1;
        if (categories[idx]) {
          setActiveCategoryId(categories[idx].id);
          setStatusMessage(`Active class: ${categories[idx].name}`);
          setTimeout(() => setStatusMessage(null), 1200);
        }
        return;
      }

      // ── Help modal (Phase 5) ────────────────────────────────────────
      if (e.key === '?') { setShowShortcutModal(true); return; }

      // ── Tool shortcuts ──────────────────────────────────────────────────
      if (e.key.toLowerCase() === 'v') setCanvasMode('select');
      if (e.key.toLowerCase() === 'h') setCanvasMode('select');
      if (e.key.toLowerCase() === 'r') setCanvasMode('rectangle');
      if (e.key.toLowerCase() === 'c') setCanvasMode('circle');
      if (e.key.toLowerCase() === 't') setCanvasMode('triangle');
      if (e.key.toLowerCase() === 'l') setCanvasMode('line');
      if (e.key.toLowerCase() === 'p') setCanvasMode('polygon');
      if (e.key.toLowerCase() === 'f') setCanvasMode('freehand'); // Phase 4
      if (e.key.toLowerCase() === 'w') setCanvasMode('arrow');   // Phase 4

      if (e.key === 'Delete' || e.key === 'Backspace') deleteActiveShape();

      if (e.key === 'Escape') {
        selectShape(null);
        setDrawingPoints([]);
        setDrawingStart(null);
        setCanvasMode('select');
        setContextMenu(null);
        setShowShortcutModal(false);
      }

      if (e.key === 'Enter') {
        if (canvasMode === 'polygon' || canvasMode === 'freehand') {
          finishPolygon();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') setIsSpacePressed(false);
      if (e.key === 'Shift') shiftPressedRef.current = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [selectedShapeId, shapes, canvasMode, categories, clipboard]);

  // Adjust zoom multipliers
  const handleZoom = (factor: number) => {
    setZoom(prev => {
      const nextZoom = Math.min(Math.max(prev * factor, 0.15), 10);
      if (imageSize.width && imageSize.height) {
        const w = canvasDimensions.width;
        const h = canvasDimensions.height;
        const centerX = w / 2;
        const centerY = h / 2;
        const mousePointToX = (centerX - panX) / prev;
        const mousePointToY = (centerY - panY) / prev;

        let nextPanX = centerX - mousePointToX * nextZoom;
        let nextPanY = centerY - mousePointToY * nextZoom;

        if (imageSize.width * nextZoom < w) {
          nextPanX = (w - imageSize.width * nextZoom) / 2;
        }
        if (imageSize.height * nextZoom < h) {
          nextPanY = (h - imageSize.height * nextZoom) / 2;
        }

        setPanX(nextPanX);
        setPanY(nextPanY);
      }
      return nextZoom;
    });
  };

  const handleResetZoom = () => {
    if (imageSize.width && imageSize.height) {
      const w = canvasDimensions.width;
      const h = canvasDimensions.height;
      const fitZoomX = (w - 40) / imageSize.width;
      const fitZoomY = (h - 40) / imageSize.height;
      const fitZoom = Math.min(fitZoomX, fitZoomY, 1);
      setZoom(fitZoom);
      setPanX((w - imageSize.width * fitZoom) / 2);
      setPanY((h - imageSize.height * fitZoom) / 2);
    } else {
      setZoom(1);
      setPanX(0);
      setPanY(0);
    }
  };

  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const stage = e.target.getStage();
    if (!stage) return;

    const scaleBy = 1.08;
    const oldScale = zoom;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - panX) / oldScale,
      y: (pointer.y - panY) / oldScale,
    };

    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clampedScale = Math.min(Math.max(newScale, 0.15), 10);

    setZoom(clampedScale);

    if (imageSize.width && imageSize.height) {
      const w = canvasDimensions.width;
      const h = canvasDimensions.height;

      let nextPanX = pointer.x - mousePointTo.x * clampedScale;
      let nextPanY = pointer.y - mousePointTo.y * clampedScale;

      if (imageSize.width * clampedScale < w) {
        nextPanX = (w - imageSize.width * clampedScale) / 2;
      }
      if (imageSize.height * clampedScale < h) {
        nextPanY = (h - imageSize.height * clampedScale) / 2;
      }

      setPanX(nextPanX);
      setPanY(nextPanY);
    } else {
      setPanX(pointer.x - mousePointTo.x * clampedScale);
      setPanY(pointer.y - mousePointTo.y * clampedScale);
    }
  };

  const handleTouchStart = (e: any) => {
    const stage = e.target.getStage();
    if (!stage) return;

    const touches = e.evt.touches;
    if (touches.length === 2) {
      // Start pinch zoom
      const t1 = touches[0];
      const t2 = touches[1];
      const dist = Math.sqrt(
        Math.pow(t2.clientX - t1.clientX, 2) + Math.pow(t2.clientY - t1.clientY, 2)
      );
      lastDistRef.current = dist;
      lastCenterRef.current = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };
    } else if (touches.length === 1) {
      handleMouseDown(e);
    }
  };

  const handleTouchMove = (e: any) => {
    const stage = e.target.getStage();
    if (!stage) return;

    const touches = e.evt.touches;
    if (touches.length === 2 && lastDistRef.current) {
      const t1 = touches[0];
      const t2 = touches[1];
      const dist = Math.sqrt(
        Math.pow(t2.clientX - t1.clientX, 2) + Math.pow(t2.clientY - t1.clientY, 2)
      );
      const factor = dist / lastDistRef.current;
      const newScale = zoom * factor;
      const clampedScale = Math.min(Math.max(newScale, 0.15), 10);

      // Get screen touch center
      const screenCenter = {
        x: (t1.clientX + t2.clientX) / 2,
        y: (t1.clientY + t2.clientY) / 2,
      };

      // Convert screen coordinates to stage coordinates
      const stageBox = stage.container().getBoundingClientRect();
      const stageCenter = {
        x: screenCenter.x - stageBox.left,
        y: screenCenter.y - stageBox.top,
      };

      const oldScale = zoom;
      const mousePointTo = {
        x: (stageCenter.x - panX) / oldScale,
        y: (stageCenter.y - panY) / oldScale,
      };

      let nextPanX = stageCenter.x - mousePointTo.x * clampedScale;
      let nextPanY = stageCenter.y - mousePointTo.y * clampedScale;

      if (imageSize.width && imageSize.height) {
        const w = canvasDimensions.width;
        const h = canvasDimensions.height;
        if (imageSize.width * clampedScale < w) {
          nextPanX = (w - imageSize.width * clampedScale) / 2;
        }
        if (imageSize.height * clampedScale < h) {
          nextPanY = (h - imageSize.height * clampedScale) / 2;
        }
      }

      setZoom(clampedScale);
      setPanX(nextPanX);
      setPanY(nextPanY);

      lastDistRef.current = dist;
      lastCenterRef.current = screenCenter;
    } else if (touches.length === 1) {
      if (canvasMode !== 'select' || isPanning) {
        e.evt.preventDefault();
      }
      handleMouseMove(e);
    }
  };

  const handleTouchEnd = (e: any) => {
    lastDistRef.current = 0;
    lastCenterRef.current = null;
    if (isPanning) {
      setIsPanning(false);
    } else {
      handleMouseUp();
    }
  };

  // Generate HSL color palettes for classes
  const handleAddCategory = () => {
    if (!newCategoryName.trim()) return;
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#06b6d4', '#14b8a6'];
    const nextColor = colors[categories.length % colors.length];
    const newCat = {
      id: `cat-${Date.now()}`,
      name: newCategoryName.trim(),
      color: nextColor
    };
    setCategories([...categories, newCat]);
    setActiveCategoryId(newCat.id);
    setNewCategoryName('');
  };

  // Active shape references
  const activeShape = useMemo(() => shapes.find(s => s.id === selectedShapeId), [shapes, selectedShapeId]);

  const toast = {
    error: (msg: string) => {
      console.error(msg);
      setStatusMessage(msg);
    },
    success: (msg: string) => {
      console.log(msg);
      setStatusMessage(msg);
    }
  };

  const renderShortcutModal = () => {
    if (!showShortcutModal) return null;
    return (
      <div className="fixed inset-0 z-200 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm" onClick={() => setShowShortcutModal(false)}>
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
          {/* Modal header */}
          <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-black text-slate-900">Annotation Guide & Shortcuts</h2>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">Learn how to annotate faster</p>
            </div>
            <button onClick={() => setShowShortcutModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 cursor-pointer transition"><X className="h-4 w-4" /></button>
          </div>

          {/* Modal body - scrollable */}
          <div className="overflow-y-auto flex-1 px-6 py-4 space-y-5">

            {/* Quick Start */}
            <div>
              <h3 className="text-[10px] font-black uppercase text-indigo-600 tracking-widest mb-2.5 flex items-center gap-1.5">
                <span className="h-1 w-4 bg-indigo-500 rounded-full inline-block"></span>
                Quick Start Workflow
              </h3>
              <ol className="space-y-2">
                {[
                  { n: '1', title: 'Upload a file', desc: 'Click the upload area · Supports PNG, JPG, WEBP, PDF (multi-page)' },
                  { n: '2', title: 'Add label classes', desc: 'Open the Classes tab on the right · Type a name, press Enter or +' },
                  { n: '3', title: 'Draw annotations', desc: 'Pick a tool from the header toolbar · Draw shapes on the canvas' },
                  { n: '4', title: 'Edit properties', desc: 'Click any shape · Edit class, color, tags, notes in the Props panel' },
                  { n: '5', title: 'Export', desc: 'Go to the Export tab · Choose COCO, YOLO, VOC, LabelMe, CSV, or PNG' },
                ].map(s => (
                  <li key={s.n} className="flex gap-3 items-start">
                    <span className="h-5 w-5 rounded-full bg-indigo-600 text-white text-[9px] font-black flex items-center justify-center shrink-0 mt-0.5">{s.n}</span>
                    <div>
                      <span className="text-xs font-bold text-slate-800">{s.title} — </span>
                      <span className="text-xs text-slate-500 font-medium">{s.desc}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border-t border-slate-100" />

            {/* Drawing tools and shortcuts side by side */}
            <div className="grid grid-cols-2 gap-5">
              {/* Drawing tools */}
              <div>
                <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2.5">Drawing Tools</h3>
                <div className="space-y-1.5">
                  {[
                    ['V', 'Select & move shapes'],
                    ['R', 'Rectangle bounding box'],
                    ['C', 'Circle / ellipse'],
                    ['T', 'Triangle'],
                    ['L', 'Line segment'],
                    ['P', 'Polygon path (click to add points)'],
                    ['F', 'Freehand lasso'],
                    ['W', 'Arrow annotation'],
                    ['M', 'Point marker'],
                  ].map(([k, d]) => (
                    <div key={k} className="flex items-center gap-2">
                      <kbd className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold text-slate-700 min-w-8 text-center shrink-0">{k}</kbd>
                      <span className="text-[11px] text-slate-650">{d}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Edit shortcuts */}
              <div>
                <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2.5">Edit & Actions</h3>
                <div className="space-y-1.5">
                  {[
                    ['Ctrl+Z', 'Undo'],
                    ['Ctrl+Y', 'Redo'],
                    ['Ctrl+A', 'Select all'],
                    ['Ctrl+C', 'Copy selection'],
                    ['Ctrl+V', 'Paste copied shapes'],
                    ['Ctrl+D', 'Duplicate selected'],
                    ['Delete', 'Delete selected shape'],
                    ['Esc', 'Cancel / deselect'],
                    ['Enter', 'Finish polygon / freehand'],
                    ['1–9', 'Switch active class label'],
                    ['?', 'Toggle this guide'],
                  ].map(([k, d]) => (
                    <div key={k} className="flex items-center gap-2">
                      <kbd className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold text-slate-700 min-w-16 text-center shrink-0">{k}</kbd>
                      <span className="text-[11px] text-slate-650">{d}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* Navigation & tips */}
            <div>
              <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2.5">Canvas Navigation</h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['Space + Drag', 'Pan the canvas freely'],
                  ['Scroll wheel', 'Zoom in / out'],
                  ['Shift + Resize', 'Lock aspect ratio while resizing'],
                  ['Right-click shape', 'Context menu (copy, lock, delete…)'],
                  ['Double-click', 'Finish polygon drawing'],
                ].map(([k, d]) => (
                  <div key={k} className="flex items-start gap-2">
                    <kbd className="bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold text-amber-700 shrink-0 mt-0.5">{k}</kbd>
                    <span className="text-[11px] text-slate-500">{d}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pro tip banner */}
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 flex items-start gap-2.5">
              <span className="text-base">💡</span>
              <div>
                <span className="text-xs font-bold text-indigo-850">Pro Tip: </span>
                <span className="text-xs text-indigo-750">Use <strong>Focus Mode ↗</strong> in the top-right corner for a distraction-free fullscreen annotation experience. Your session auto-saves every 0.8 seconds — no data loss on refresh.</span>
              </div>
            </div>

          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-medium">Press <kbd className="bg-slate-100 border border-slate-200 px-1 rounded text-[9px] font-mono">?</kbd> or <kbd className="bg-slate-100 border border-slate-200 px-1 rounded text-[9px] font-mono">Esc</kbd> to close</span>
            <button onClick={() => setShowShortcutModal(false)} className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition">Got it →</button>
          </div>
        </div>
      </div>
    );
  };

  if (pages.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center justify-center min-h-150 h-[calc(100vh-140px)] border border-slate-200 bg-slate-50 rounded-2xl overflow-hidden shadow-lg font-sans text-slate-800">
        <input ref={jsonFileInputRef} type="file" accept=".json" onChange={handleJsonUpload} className="hidden" />

        {/* Session Recovery Banner */}
        {showRecoveryBanner && recoverableSession && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4">
            <div className="bg-linear-to-r from-indigo-600 to-violet-600 text-white rounded-2xl shadow-2xl px-5 py-4 flex flex-col gap-3 border border-indigo-500/50 animate-in slide-in-from-top duration-300">
              <div className="flex items-start gap-3">
                <Save className="h-5 w-5 mt-0.5 shrink-0 text-indigo-200" />
                <div className="flex-1">
                  <p className="font-black text-sm">Resume Previous Session?</p>
                  <p className="text-xs text-indigo-200 mt-0.5">
                    Found {(recoverableSession.categories || []).length} classes &amp; {Object.values(recoverableSession.pageShapes || {}).flat().length} annotations
                    {recoverableSession.lastSaved ? ` · saved ${formatTimeAgo(recoverableSession.lastSaved)}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={restoreSession} className="flex-1 py-2 bg-white text-indigo-700 rounded-xl text-xs font-black hover:bg-indigo-50 transition cursor-pointer">
                  ↩ Resume Session
                </button>
                <button onClick={() => { setShowRecoveryBanner(false); setRecoverableSession(null); localStorage.removeItem('annotation_session_v2'); }} className="px-4 py-2 bg-indigo-800/50 text-white rounded-xl text-xs font-bold hover:bg-indigo-800 transition cursor-pointer">
                  Start Fresh
                </button>
                <button onClick={() => setShowRecoveryBanner(false)} className="px-3 py-2 bg-indigo-800/40 text-indigo-200 rounded-xl text-xs hover:bg-indigo-800 transition cursor-pointer">
                  ✕
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="max-w-md w-full px-8 space-y-5">
          {/* Header */}
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl font-black text-slate-900">Annotation Studio</h2>
            <p className="text-sm text-slate-500 font-medium">
              Upload an image or PDF to begin annotating
            </p>
          </div>

          {/* Upload area */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="p-10 border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/20 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 group shadow-sm hover:shadow-md"
          >
            <div className="h-14 w-14 rounded-2xl bg-indigo-50 group-hover:bg-indigo-100 flex items-center justify-center mb-4 transition-colors">
              <ImageIcon className="h-7 w-7 text-indigo-500 group-hover:text-indigo-600 transition-colors" />
            </div>
            <span className="text-sm font-bold text-slate-800 group-hover:text-indigo-700 transition-colors">Click to upload Image or PDF</span>
            <span className="text-[11px] text-slate-400 mt-1.5 font-medium">PNG · JPG · WEBP · PDF (multi-page)</span>
            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" onChange={handleImageUpload} className="hidden" />
          </div>

          {statusMessage && (
            <div className="text-[11px] text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 font-medium text-center animate-pulse">
              {statusMessage}
            </div>
          )}

          {/* Feature grid */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            {[
              { icon: '🎯', label: '9 drawing tools', sub: 'Box, polygon, freehand & more' },
              { icon: '💾', label: 'Auto-save', sub: 'No data loss on refresh' },
              { icon: '📤', label: '6 export formats', sub: 'COCO, YOLO, VOC, CSV & PNG' },
            ].map(f => (
              <div key={f.label} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm">
                <div className="text-xl mb-1">{f.icon}</div>
                <div className="text-[10px] font-bold text-slate-800">{f.label}</div>
                <div className="text-[9px] text-slate-400 font-medium mt-0.5 leading-tight">{f.sub}</div>
              </div>
            ))}
          </div>

          {/* Shortcut / guide tip */}
          <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-200 px-4 py-3 rounded-xl cursor-pointer hover:bg-amber-100 transition" onClick={() => setShowShortcutModal(true)}>
            <HelpCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <div className="flex-1">
              <span className="text-xs font-bold text-amber-800">View Keyboard Shortcuts & Guide</span>
              <span className="text-[10px] text-amber-600 ml-1.5">Press <kbd className="bg-amber-100 border border-amber-300 px-1 rounded text-[9px] font-mono">?</kbd></span>
            </div>
            <span className="text-amber-500 text-xs">→</span>
          </div>

          {/* Privacy badge */}
          <div className="flex items-center gap-2 text-[10px] text-emerald-700 font-medium justify-center">
            <span>🔒</span>
            <span>100% local · no server uploads · your data stays private</span>
          </div>
        </div>
      </div>
      {renderShortcutModal()}
      </>
    );
  }

  return (
    <div
      ref={outerContainerRef}
      data-dark={isDarkMode}
      className={`${isFullscreen
          ? 'fixed inset-0 z-150 bg-slate-50 p-3 w-screen h-screen flex flex-col font-sans text-slate-800'
          : 'flex flex-col min-h-150 h-[calc(100vh-140px)] border border-slate-200 bg-slate-50 rounded-2xl overflow-hidden shadow-lg font-sans text-slate-800'
        } ${isDarkMode ? 'dark-annotation' : ''}`}
    >
      {/* Dark Mode CSS Injection (Phase 5) */}
      {isDarkMode && (
        <style>{`
          .dark-annotation { background: #0f172a !important; color: #e2e8f0 !important; }
          .dark-annotation header { background: #1e293b !important; border-color: #334155 !important; }
          .dark-annotation aside { background: #1e293b !important; border-color: #334155 !important; }
          .dark-annotation section { background: #0f172a !important; }
          .dark-annotation .bg-white { background: #1e293b !important; }
          .dark-annotation .bg-slate-50 { background: #1e293b !important; }
          .dark-annotation .bg-slate-100 { background: #0f172a !important; }
          .dark-annotation .border-slate-200 { border-color: #334155 !important; }
          .dark-annotation .text-slate-800 { color: #e2e8f0 !important; }
          .dark-annotation .text-slate-700 { color: #cbd5e1 !important; }
          .dark-annotation .text-slate-600 { color: #94a3b8 !important; }
          .dark-annotation .text-slate-500 { color: #64748b !important; }
          .dark-annotation .text-slate-400 { color: #475569 !important; }
          .dark-annotation input, .dark-annotation select, .dark-annotation textarea {
            background: #1e293b !important; color: #e2e8f0 !important; border-color: #334155 !important;
          }
        `}</style>
      )}
      <input
        ref={jsonFileInputRef}
        type="file"
        accept=".json"
        onChange={handleJsonUpload}
        className="hidden"
      />
      {/* Universal Annotation Tool Header */}
      <header className="flex justify-between items-center bg-white border border-slate-200 rounded-xl px-4 py-2 mb-3 shadow-sm shrink-0 select-none">
        {/* Left: Brand + File Info */}
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-black text-xs text-indigo-650 tracking-wider uppercase shrink-0">Annotation Tool</span>
          {pages.length > 0 ? (
            <>
              <span className="text-slate-300 font-light select-none shrink-0">|</span>
              <div className="flex items-center gap-1.5 bg-slate-100/80 px-2.5 py-1 rounded-full border border-slate-200/30 min-w-0">
                <span className="text-[10px] font-bold text-slate-700 font-sans truncate max-w-36" title={imageName}>
                  {truncateFilename(imageName, 22)}
                </span>
                <span className="text-[9px] text-slate-400 font-mono shrink-0">
                  ({imageSize.width}×{imageSize.height})
                </span>
              </div>
              {lastSaved && (
                <button
                  type="button"
                  onClick={triggerManualSave}
                  className="hidden sm:flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 px-2 py-1 rounded-lg shrink-0 cursor-pointer transition"
                  title={`Click to save manually (Last saved ${formatTimeAgo(lastSaved)})`}
                >
                  <Save className="h-3 w-3" />
                  <span>{formatTimeAgo(lastSaved)}</span>
                </button>
              )}
            </>
          ) : (
            <span className="text-[10px] bg-slate-100 px-2.5 py-1 rounded-full font-bold text-slate-500">No document loaded</span>
          )}
        </div>

        {/* Center: Drawing Tools (only when document loaded) */}
        {pages.length > 0 && (
          <div className="flex items-center gap-1 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200/60 shadow-inner mx-2">
            {(() => {
              const activeCat = categories.find(c => c.id === activeCategoryId);
              if (!activeCat) return null;
              return (
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200/80 rounded-xl mr-1.5 shadow-sm select-none">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0 animate-pulse"
                    style={{ backgroundColor: activeCat.color }}
                  />
                  <span className="text-[10px] font-medium text-slate-500">
                    Active: <span className="font-extrabold text-slate-800">{activeCat.name}</span>
                  </span>
                </div>
              );
            })()}

            {[
              { mode: 'select', label: 'Select & Pan (V)', icon: MousePointer },
              { mode: 'rectangle', label: 'Rectangle Box (R)', icon: Square },
              { mode: 'circle', label: 'Circle (C)', icon: LucideCircle },
              { mode: 'triangle', label: 'Triangle (T)', icon: Triangle },
              { mode: 'line', label: 'Line (L)', icon: PenTool },
              { mode: 'polygon', label: 'Polygon (P)', icon: Edit3 },
              { mode: 'freehand', label: 'Freehand Lasso (F)', icon: Crosshair },
              { mode: 'arrow', label: 'Arrow (W)', icon: ArrowRight },
              { mode: 'point', label: 'Point Marker', icon: MapPin }
            ].map(item => {
              const Icon = item.icon;
              const isActive = canvasMode === item.mode;
              return (
                <button
                  key={item.mode}
                  onClick={() => { setCanvasMode(item.mode as any); setSelectedShapeIds([]); setDrawingPoints([]); }}
                  title={item.label}
                  className={`p-2 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${isActive
                      ? 'bg-indigo-600 text-white shadow-md scale-105'
                      : 'text-slate-500 hover:text-indigo-600 hover:bg-white hover:shadow-sm'
                    }`}
                  aria-label={item.label}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}

            {(canvasMode === 'polygon' || canvasMode === 'freehand') && drawingPoints.length > 0 && (
              <button
                onClick={finishPolygon}
                className="ml-1 p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer flex items-center justify-center shadow-md scale-105 transition"
                title="Finish Polygon (Enter)"
                aria-label="Finish Polygon"
              >
                <Check className="h-4.5 w-4.5" />
              </button>
            )}

            {canvasMode !== 'select' && canvasMode !== 'pan' && (
              <button
                onClick={() => { setDrawingPoints([]); setDrawingStart(null); setCanvasMode('select'); }}
                className="ml-1 p-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl cursor-pointer flex items-center justify-center shadow-md scale-105 transition"
                title="Cancel Drawing (Esc)"
                aria-label="Cancel Drawing"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            )}
          </div>
        )}

        {/* Right: Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Page nav */}
          {pages.length > 1 && (
            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 mr-1">
              <button type="button" onClick={() => setActivePageIndex(prev => Math.max(0, prev - 1))} disabled={activePageIndex === 0}
                className="p-1 hover:bg-slate-200 rounded text-slate-600 disabled:opacity-30 cursor-pointer transition" title="Previous Page">
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-[10px] font-bold text-slate-700 select-none px-0.5">
                {activePageIndex + 1}/{pages.length}
              </span>
              <button type="button" onClick={() => setActivePageIndex(prev => Math.min(pages.length - 1, prev + 1))} disabled={activePageIndex === pages.length - 1}
                className="p-1 hover:bg-slate-200 rounded text-slate-600 disabled:opacity-30 cursor-pointer transition" title="Next Page">
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Icon bar */}
          {pages.length > 0 && (
            <>
              <button
                onClick={handleAiAutoLabel}
                disabled={isAutoLabeling}
                className="p-1.5 hover:bg-indigo-50 hover:text-indigo-650 rounded-lg text-slate-400 transition cursor-pointer flex items-center justify-center shrink-0"
                title="✨ AI Auto-Label Shapes"
                aria-label="AI Auto-Label"
              >
                {isAutoLabeling ? (
                  <RotateCcw className="h-4 w-4 animate-spin text-indigo-600" />
                ) : (
                  <Sparkles className="h-4 w-4 text-indigo-500 animate-pulse" />
                )}
              </button>

              <button onClick={() => jsonFileInputRef.current?.click()}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition cursor-pointer"
                title="Import JSON Overlay" aria-label="Import JSON">
                <Upload className="h-4 w-4" />
              </button>

              <button onClick={() => { setSidebarTab('stats'); setIsRightSidebarOpen(true); }}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition cursor-pointer"
                title="Annotation Stats" aria-label="Annotation Stats">
                <BarChart2 className="h-4 w-4" />
              </button>

              <button onClick={() => setIsLeftDrawerOpen(prev => !prev)}
                className={`p-1.5 rounded-lg border transition cursor-pointer ${isLeftDrawerOpen
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    : 'border-transparent text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                title="Toggle JSON Editor" aria-label="JSON Editor">
                <FileJson className="h-4 w-4" />
              </button>

              <button onClick={() => setIsRightSidebarOpen(prev => !prev)}
                className={`p-1.5 rounded-lg border transition cursor-pointer ${isRightSidebarOpen
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    : 'border-transparent text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                title="Toggle Properties Panel" aria-label="Properties Panel">
                <Settings className="h-4 w-4" />
              </button>
            </>
          )}

          <button
            onClick={() => setIsDarkMode(p => !p)}
            className={`p-1.5 rounded-lg transition cursor-pointer ${isDarkMode ? 'bg-slate-800 text-yellow-300 hover:bg-slate-700' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'}`}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Dark Mode"
          >
            {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Keyboard shortcuts / Guide - highlighted */}
          <button
            onClick={() => setShowShortcutModal(true)}
            className="p-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg text-amber-600 hover:text-amber-700 transition cursor-pointer"
            title="Keyboard Shortcuts & Guide (?)"
            aria-label="Keyboard Shortcuts Guide"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <span className="text-slate-300 font-light select-none mx-0.5">|</span>

          {/* PRIMARY CTA: Fullscreen */}
          <button
            onClick={toggleFullscreen}
            id="fullscreen-toggle-btn"
            className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${isFullscreen
                ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100 shadow-sm'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white border-transparent shadow-md ring-2 ring-indigo-400/30 animate-pulse hover:animate-none'
              }`}
            title={isFullscreen ? 'Exit Focus Mode' : 'Enter Focus Mode for the best annotation experience'}
          >
            {isFullscreen ? (
              <>
                <ZoomOut className="h-4 w-4" />
                Exit Focus
              </>
            ) : (
              <>
                <ZoomIn className="h-4 w-4" />
                Focus Mode ↗
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main dashboard body */}
      <div className="flex-1 flex flex-row overflow-hidden relative">

        {/* Left Side: JSON Editor Drawer (Collapsible) */}
        {isLeftDrawerOpen && (
          <aside className="w-80 lg:w-96 border-r border-slate-200 bg-white flex flex-col justify-between overflow-hidden shrink-0 shadow-sm z-20 animate-in slide-in-from-left duration-250">
            <div className="p-4 flex flex-col h-full justify-between space-y-4 overflow-hidden">
              <div className="space-y-4 flex-1 flex flex-col overflow-hidden">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <FileJson className="h-4 w-4 text-indigo-600" />
                    <h3 className="text-xs font-black uppercase text-slate-700 tracking-wider">JSON Editor Sync</h3>
                  </div>
                  <button
                    onClick={() => setIsLeftDrawerOpen(false)}
                    className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Close JSON Drawer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-[10px] text-slate-500 font-medium">
                  Directly paste dataset coordinates (COCO or custom shape list) below, then click Apply to render shapes on the canvas:
                </p>

                {/* ACE Editor Container using workspace standard JsonEditor */}
                <div className="flex-1 min-h-50 flex flex-col json-editor-sidebar-wrapper">
                  <style>{`
                    .json-editor-sidebar-wrapper > div {
                      border: none !important;
                      background: transparent !important;
                      padding: 0 !important;
                      box-shadow: none !important;
                      flex: 1 !important;
                      display: flex !important;
                      flex-direction: column !important;
                      height: 100% !important;
                    }
                    .json-editor-sidebar-wrapper [aria-label="JSON Dataset Overlay"] {
                      flex: 1 !important;
                      height: 100% !important;
                      min-height: 200px !important;
                    }
                  `}</style>
                  <JsonEditor
                    value={jsonText}
                    onChange={(val) => setJsonText(val)}
                    onUpload={loadAnnotationsFromJson}
                    uploadLabel="Upload JSON Dataset"
                    ariaLabel="JSON Dataset Overlay"
                    placeholder="Paste COCO or Custom shape JSON coordinates here..."
                    highlighted
                    autoGrow={false}
                    onFormat={() => {
                      try {
                        const formatted = JSON.stringify(JSON.parse(jsonText), null, 2);
                        setJsonText(formatted);
                        setJsonError(null);
                      } catch (err: any) {
                        setJsonError("Format Error: " + err.message);
                      }
                    }}
                    onMinify={() => {
                      try {
                        const minified = JSON.stringify(JSON.parse(jsonText));
                        setJsonText(minified);
                        setJsonError(null);
                      } catch (err: any) {
                        setJsonError("Minify Error: " + err.message);
                      }
                    }}
                  />
                </div>

                {jsonError && (
                  <div className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-lg shrink-0">
                    {jsonError}
                  </div>
                )}

                <button
                  onClick={() => handleLoadJson()}
                  className="w-full py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                >
                  <Check className="h-4 w-4" /> Apply JSON Overlay
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* MIDDLE COLUMN: Canvas Workspace & Viewport controls */}
        <section
          ref={canvasContainerRef}
          className="flex-1 min-h-100 bg-slate-100/50 flex flex-col justify-between relative overflow-hidden"
        >


          {/* Interactive Stage viewport */}
          <div className="flex-1 flex items-center justify-center overflow-auto p-4 select-none relative">
            {statusMessage && (
              <div className="absolute top-4 right-4 z-10 bg-white/95 backdrop-blur-md px-3 py-1.5 border border-slate-200 rounded-xl text-[10px] text-indigo-650 font-bold shadow-md animate-pulse">
                Status: {statusMessage}
              </div>
            )}

            {/* Floating Left Drawer Toggle Button */}
            <button
              onClick={() => setIsLeftDrawerOpen(prev => !prev)}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-30 p-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-md text-slate-500 hover:text-indigo-600 transition-all cursor-pointer flex items-center justify-center focus:outline-none"
              title={isLeftDrawerOpen ? "Collapse JSON Editor" : "Expand JSON Editor"}
            >
              {isLeftDrawerOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>

            {/* Floating Right Sidebar Toggle Button */}
            <button
              onClick={() => setIsRightSidebarOpen(prev => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-30 p-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow-md text-slate-500 hover:text-indigo-600 transition-all cursor-pointer flex items-center justify-center focus:outline-none"
              title={isRightSidebarOpen ? "Collapse Sidebar Controls" : "Expand Sidebar Controls"}
            >
              {isRightSidebarOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>

            {pages.length > 0 && image ? (
              <div className="relative">
                {/* Floating Canvas Zoom Controls */}
                <div className="absolute right-4 bottom-4 flex flex-col items-center bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-lg rounded-2xl p-1.5 gap-1.5 z-30 select-none hover:shadow-xl transition-all">
                  <button
                    onClick={() => handleZoom(1.15)}
                    className="p-2 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-700 transition cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-200/30"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4.5 w-4.5" />
                  </button>
                  <span className="text-[10px] font-mono font-black text-slate-800 bg-slate-50 border border-slate-250/30 rounded-lg px-1.5 py-0.5 min-w-11 text-center select-none shadow-inner">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    onClick={() => handleZoom(0.85)}
                    className="p-2 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-700 transition cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-200/30"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4.5 w-4.5" />
                  </button>
                  <div className="w-full border-t border-slate-200/80 my-0.5" />
                  <button
                    onClick={handleResetZoom}
                    className="p-2 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-500 hover:text-indigo-650 transition cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-200/30"
                    title="Reset Zoom"
                  >
                    <RotateCcw className="h-4.5 w-4.5" />
                  </button>
                </div>

                <Stage
                  ref={stageRef}
                  width={canvasDimensions.width}
                  height={canvasDimensions.height}
                  onMouseDown={(e: any) => {
                    // Close context menu on background click
                    if (e.target === e.target.getStage()) setContextMenu(null);
                    handleMouseDown(e);
                  }}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onWheel={handleWheel}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onDblClick={handleDblClick}
                  onDblTap={handleDblClick}
                  onContextMenu={(e: any) => { e.evt.preventDefault(); }}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    cursor: isSpacePressed || isPanning
                      ? (isPanning ? 'grabbing' : 'grab')
                      : (canvasMode === 'select' ? 'default' : 'crosshair'),
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.05)',
                    backgroundImage: 'radial-gradient(#e2e8f0 1.2px, transparent 1.2px)',
                    backgroundSize: '16px 16px'
                  }}
                >
                  <Layer x={panX} y={panY} scaleX={zoom} scaleY={zoom}>

                    {/* Image Background */}
                    {image && (
                      <KonvaImage
                        image={image}
                        name="bgImage"
                        width={imageSize.width}
                        height={imageSize.height}
                      />
                    )}

                    {/* Alignment Grid Overlay */}
                    {showGrid && image && (
                      <Group name="gridLines" listening={false}>
                        {Array.from({ length: Math.ceil(imageSize.width / gridSize) + 1 }).map((_, i) => {
                          const x = i * gridSize;
                          if (x > imageSize.width) return null;
                          return (
                            <Line
                              key={`grid-v-${i}`}
                              points={[x, 0, x, imageSize.height]}
                              stroke={isDarkMode ? '#334155' : '#cbd5e1'}
                              strokeWidth={0.5 / zoom}
                              dash={[4, 4]}
                              opacity={0.6}
                            />
                          );
                        })}
                        {Array.from({ length: Math.ceil(imageSize.height / gridSize) + 1 }).map((_, i) => {
                          const y = i * gridSize;
                          if (y > imageSize.height) return null;
                          return (
                            <Line
                              key={`grid-h-${i}`}
                              points={[0, y, imageSize.width, y]}
                              stroke={isDarkMode ? '#334155' : '#cbd5e1'}
                              strokeWidth={0.5 / zoom}
                              dash={[4, 4]}
                              opacity={0.6}
                            />
                          );
                        })}
                      </Group>
                    )}

                    {/* Shapes Layer */}
                    <Group>
                      {shapes.filter(s => (s.confidence ?? 1.0) >= confidenceFilter).map((s) => {
                        if (s.visible === false || hiddenCategories.has(s.categoryId)) return null;
                        const cat = categories.find(c => c.id === s.categoryId);
                        const isSelected = selectedShapeId === s.id;

                        const baseColor = s.metadata?.color || (cat ? cat.color : '#4f46e5');
                        const strokeColor = isSelected ? '#ef4444' : baseColor;

                        const baseWidth = s.metadata?.strokeWidth ?? (s.type === 'line' ? 3 : 2);
                        // Clamp stroke to 0.5–5 screen-pixels regardless of zoom level
                        const strokeWidth = Math.min(5, Math.max(0.5, (baseWidth + (isSelected ? 1.5 : 0)) / zoom));

                        // Confidence-based opacity (Phase 5)
                        const conf = s.confidence ?? 1.0;
                        const fillAlpha = conf * (isSelected ? 0.30 : 0.10);

                        // Context menu handler (Phase 2)
                        const onContextMenu = (e: any) => {
                          e.evt.preventDefault();
                          const stage = e.target.getStage();
                          const pointer = stage?.getPointerPosition();
                          if (pointer) {
                            setContextMenu({ x: pointer.x, y: pointer.y, shapeId: s.id });
                            selectShape(s.id);
                          }
                        };

                        // Hover tracking for tooltip (Phase 5)
                        const onMouseEnter = (e: any) => {
                          if (canvasMode === 'select') {
                            const stage = e.target.getStage();
                            if (stage) stage.container().style.cursor = 'move';
                            setHoveredShapeId(s.id);
                          }
                        };
                        const onMouseLeave = (e: any) => {
                          if (canvasMode === 'select') {
                            const stage = e.target.getStage();
                            if (stage) stage.container().style.cursor = isSpacePressed || isPanning ? (isPanning ? 'grabbing' : 'grab') : 'default';
                            setHoveredShapeId(null);
                          }
                        };

                        // Render Rectangles
                        if (s.type === 'rectangle' && s.points.length === 4) {
                          return (
                            <Rect
                              key={s.id}
                              id={s.id}
                              x={s.points[0]}
                              y={s.points[1]}
                              width={s.points[2]}
                              height={s.points[3]}
                              rotation={s.rotation || 0}
                              stroke={strokeColor}
                              strokeWidth={strokeWidth}
                              fill={hexToRgba(strokeColor, fillAlpha)}
                              draggable={canvasMode === 'select' && !s.locked}
                              onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                              onDragEnd={handleTransform}
                              onTransformEnd={handleTransform}
                              onMouseEnter={onMouseEnter}
                              onMouseLeave={onMouseLeave}
                              onContextMenu={onContextMenu}
                              onClick={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                              onTap={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                            />
                          );
                        }

                        // Render Circles
                        if (s.type === 'circle' && s.points.length === 3) {
                          return (
                            <Circle
                              key={s.id}
                              id={s.id}
                              x={s.points[0]}
                              y={s.points[1]}
                              radius={s.points[2]}
                              rotation={s.rotation || 0}
                              stroke={strokeColor}
                              strokeWidth={strokeWidth}
                              fill={hexToRgba(strokeColor, isSelected ? 0.25 : 0.08)}
                              draggable={canvasMode === 'select' && !s.locked}
                              onDragStart={(e) => {
                                selectShape(s.id);
                                selectedNodeRef.current = e.target;
                              }}
                              onDragEnd={handleTransform}
                              onTransformEnd={handleTransform}
                              onMouseEnter={onMouseEnter}
                              onMouseLeave={onMouseLeave}
                              onClick={(e) => {
                                if (canvasMode === 'select') {
                                  e.cancelBubble = true;
                                  selectShape(s.id);
                                  selectedNodeRef.current = e.target;
                                }
                              }}
                              onTap={(e) => {
                                if (canvasMode === 'select') {
                                  e.cancelBubble = true;
                                  selectShape(s.id);
                                  selectedNodeRef.current = e.target;
                                }
                              }}
                            />
                          );
                        }

                        // Render Triangles
                        if (s.type === 'triangle' && s.points.length === 4) {
                          return (
                            <RegularPolygon
                              key={s.id}
                              id={s.id}
                              x={s.points[0] + s.points[2] / 2}
                              y={s.points[1] + s.points[3] / 2}
                              sides={3}
                              radius={Math.min(s.points[2], s.points[3]) / 2}
                              rotation={s.rotation || 0}
                              stroke={strokeColor}
                              strokeWidth={strokeWidth}
                              fill={hexToRgba(strokeColor, isSelected ? 0.25 : 0.08)}
                              draggable={canvasMode === 'select' && !s.locked}
                              onDragStart={(e) => {
                                selectShape(s.id);
                                selectedNodeRef.current = e.target;
                              }}
                              onDragEnd={handleTransform}
                              onTransformEnd={handleTransform}
                              onMouseEnter={onMouseEnter}
                              onMouseLeave={onMouseLeave}
                              onClick={(e) => {
                                if (canvasMode === 'select') {
                                  e.cancelBubble = true;
                                  selectShape(s.id);
                                  selectedNodeRef.current = e.target;
                                }
                              }}
                              onTap={(e) => {
                                if (canvasMode === 'select') {
                                  e.cancelBubble = true;
                                  selectShape(s.id);
                                  selectedNodeRef.current = e.target;
                                }
                              }}
                            />
                          );
                        }

                        // Render Lines
                        if (s.type === 'line' && s.points.length === 4) {
                          return (
                            <Line
                              key={s.id}
                              id={s.id}
                              x={0}
                              y={0}
                              points={[s.points[0], s.points[1], s.points[2], s.points[3]]}
                              rotation={s.rotation || 0}
                              stroke={strokeColor}
                              strokeWidth={strokeWidth}
                              draggable={canvasMode === 'select' && !s.locked}
                              onDragStart={(e) => {
                                selectShape(s.id);
                                selectedNodeRef.current = e.target;
                              }}
                              onDragEnd={handleTransform}
                              onTransformEnd={handleTransform}
                              onMouseEnter={onMouseEnter}
                              onMouseLeave={onMouseLeave}
                              onClick={(e) => {
                                if (canvasMode === 'select') {
                                  e.cancelBubble = true;
                                  selectShape(s.id);
                                  selectedNodeRef.current = e.target;
                                }
                              }}
                              onTap={(e) => {
                                if (canvasMode === 'select') {
                                  e.cancelBubble = true;
                                  selectShape(s.id);
                                  selectedNodeRef.current = e.target;
                                }
                              }}
                            />
                          );
                        }

                        // Render Polygons
                        if (s.type === 'polygon' && s.points.length >= 6) {
                          return (
                            <Line
                              key={s.id} id={s.id} x={0} y={0}
                              points={s.points}
                              rotation={s.rotation || 0}
                              stroke={strokeColor} strokeWidth={strokeWidth}
                              fill={hexToRgba(strokeColor, fillAlpha)}
                              closed={true}
                              draggable={canvasMode === 'select' && !s.locked}
                              onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                              onDragEnd={handleTransform} onTransformEnd={handleTransform}
                              onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onContextMenu={onContextMenu}
                              onClick={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                              onTap={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                            />
                          );
                        }

                        // Render Freehand (Phase 4)
                        if (s.type === 'freehand' && s.points.length >= 6) {
                          return (
                            <Line
                              key={s.id} id={s.id} x={0} y={0}
                              points={s.points}
                              tension={0.4}
                              stroke={strokeColor} strokeWidth={strokeWidth}
                              fill={hexToRgba(strokeColor, fillAlpha)}
                              closed={true}
                              draggable={canvasMode === 'select' && !s.locked}
                              onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                              onDragEnd={handleTransform} onTransformEnd={handleTransform}
                              onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onContextMenu={onContextMenu}
                              onClick={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                              onTap={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                            />
                          );
                        }

                        // Render Arrows (Phase 4)
                        if (s.type === 'arrow' && s.points.length === 4) {
                          return (
                            <KonvaArrow
                              key={s.id} id={s.id}
                              x={0} y={0}
                              points={[s.points[0], s.points[1], s.points[2], s.points[3]]}
                              pointerLength={14 / zoom}
                              pointerWidth={10 / zoom}
                              fill={strokeColor}
                              stroke={strokeColor}
                              strokeWidth={strokeWidth}
                              draggable={canvasMode === 'select' && !s.locked}
                              onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                              onDragEnd={handleTransform} onTransformEnd={handleTransform}
                              onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onContextMenu={onContextMenu}
                              onClick={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                              onTap={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                            />
                          );
                        }

                        // Render Points
                        if (s.type === 'point' && s.points.length === 2) {
                          return (
                            <Circle
                              key={s.id} id={s.id}
                              x={s.points[0]} y={s.points[1]}
                              radius={6 / zoom}
                              rotation={s.rotation || 0}
                              fill={strokeColor} stroke="#ffffff" strokeWidth={1.5 / zoom}
                              draggable={canvasMode === 'select' && !s.locked}
                              onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                              onDragEnd={handleTransform} onTransformEnd={handleTransform}
                              onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onContextMenu={onContextMenu}
                              onClick={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                              onTap={(e) => { if (canvasMode === 'select') { e.cancelBubble = true; selectShape(s.id); selectedNodeRef.current = e.target; } }}
                            />
                          );
                        }

                        return null;
                      })}
                    </Group>

                    {/* Drawing Guides */}
                    <Group>
                      {(() => {
                        // Clamp guide strokes: always 1–3 screen px, dashes 2–6 px
                        const gSW = Math.min(3, Math.max(1, 2 / zoom));
                        const gD = Math.min(6, Math.max(2, 4 / zoom));
                        return (
                          <>
                            {canvasMode === 'rectangle' && drawingPoints.length === 4 && (
                              <Rect
                                x={Math.min(drawingPoints[0], drawingPoints[2])}
                                y={Math.min(drawingPoints[1], drawingPoints[3])}
                                width={Math.abs(drawingPoints[0] - drawingPoints[2])}
                                height={Math.abs(drawingPoints[1] - drawingPoints[3])}
                                stroke="#ef4444"
                                strokeWidth={gSW}
                                dash={[gD, gD]}
                              />
                            )}
                            {canvasMode === 'circle' && drawingPoints.length === 3 && (
                              <Circle
                                x={drawingPoints[0]}
                                y={drawingPoints[1]}
                                radius={drawingPoints[2]}
                                stroke="#ef4444"
                                strokeWidth={gSW}
                                dash={[gD, gD]}
                              />
                            )}
                            {canvasMode === 'triangle' && drawingPoints.length === 4 && (
                              <RegularPolygon
                                x={Math.min(drawingPoints[0], drawingPoints[2]) + Math.abs(drawingPoints[0] - drawingPoints[2]) / 2}
                                y={Math.min(drawingPoints[1], drawingPoints[3]) + Math.abs(drawingPoints[1] - drawingPoints[3]) / 2}
                                sides={3}
                                radius={Math.min(Math.abs(drawingPoints[0] - drawingPoints[2]), Math.abs(drawingPoints[1] - drawingPoints[3])) / 2}
                                stroke="#ef4444"
                                strokeWidth={gSW}
                                dash={[gD, gD]}
                              />
                            )}
                            {canvasMode === 'line' && drawingPoints.length === 4 && (
                              <Line
                                points={drawingPoints}
                                stroke="#ef4444"
                                strokeWidth={gSW}
                                dash={[gD, gD]}
                              />
                            )}
                            {canvasMode === 'polygon' && drawingPoints.length >= 2 && hoverPoint && (
                              <Line points={[...drawingPoints, hoverPoint.x, hoverPoint.y]} stroke="#ef4444" strokeWidth={gSW} dash={[gD, gD]} />
                            )}
                            {canvasMode === 'polygon' && drawingPoints.length >= 2 && (
                              <Line points={drawingPoints} stroke="#ef4444" strokeWidth={gSW} />
                            )}
                            {/* Freehand guide */}
                            {canvasMode === 'freehand' && drawingPoints.length >= 4 && (
                              <Line points={drawingPoints} stroke="#ef4444" strokeWidth={gSW} tension={0.4} opacity={0.7} />
                            )}
                            {/* Arrow guide */}
                            {canvasMode === 'arrow' && drawingPoints.length === 4 && (
                              <KonvaArrow
                                x={0} y={0}
                                points={drawingPoints}
                                pointerLength={Math.min(14, Math.max(6, 14 / zoom))}
                                pointerWidth={Math.min(10, Math.max(4, 10 / zoom))}
                                fill="#ef4444" stroke="#ef4444" strokeWidth={gSW} opacity={0.7}
                              />
                            )}
                          </>
                        );
                      })()}
                    </Group>

                    {/* Transform Node Overlay - Highlight in Red */}
                    {canvasMode === 'select' && selectedShapeId && (() => {
                      // Clamp anchor size to stay between 5px and 10px on screen regardless of zoom
                      const anchorSizePx = Math.min(10, Math.max(5, 7 / zoom));
                      const borderDashPx = Math.min(6, Math.max(2, 3 / zoom));
                      const borderStrokeWidthPx = Math.min(2, Math.max(0.5, 1.5 / zoom));
                      return (
                        <Transformer
                          ref={transformerRef}
                          borderStroke="#ef4444"
                          borderStrokeWidth={borderStrokeWidthPx}
                          anchorStroke="#ef4444"
                          anchorFill="#ffffff"
                          anchorSize={anchorSizePx}
                          anchorCornerRadius={2}
                          borderDash={[borderDashPx, borderDashPx]}
                          boundBoxFunc={(oldBox, newBox) => {
                            if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) return oldBox;
                            // Phase 4: Aspect ratio lock when Shift is held
                            if (shiftPressedRef.current && oldBox.width !== 0) {
                              const ratio = Math.abs(oldBox.width / oldBox.height);
                              const sign = newBox.height < 0 ? -1 : 1;
                              newBox.height = sign * Math.abs(newBox.width) / ratio;
                            }
                            return newBox;
                          }}
                        />
                      );
                    })()}
                  </Layer>
                </Stage>

                {/* Phase 5: Hover Tooltip */}
                {hoveredShapeId && canvasMode === 'select' && hoverPoint && (() => {
                  const hs = shapes.find(s => s.id === hoveredShapeId);
                  const hc = categories.find(c => c.id === hs?.categoryId);
                  if (!hs) return null;
                  const tipX = hoverPoint.x * zoom + panX + 12;
                  const tipY = hoverPoint.y * zoom + panY - 50;
                  return (
                    <div
                      className="absolute pointer-events-none z-40 bg-slate-900/95 backdrop-blur-sm text-white text-[10px] px-2.5 py-2 rounded-xl shadow-xl border border-slate-700/50 max-w-44"
                      style={{ left: tipX, top: Math.max(4, tipY) }}
                    >
                      <div className="font-black text-white truncate">{hc?.name || 'Unknown'}</div>
                      <div className="text-slate-400 font-medium capitalize">{hs.type} &bull; {Math.round((hs.confidence ?? 1) * 100)}% conf</div>
                      {hs.tags && hs.tags.length > 0 && <div className="text-slate-500 mt-0.5 truncate">{hs.tags.join(', ')}</div>}
                    </div>
                  );
                })()}

                {/* Phase 2: Right-click Context Menu */}
                {contextMenu && (() => {
                  const cs = shapes.find(s => s.id === contextMenu.shapeId);
                  return (
                    <div
                      className="absolute z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl py-1.5 w-52 text-xs"
                      style={{ left: contextMenu.x, top: contextMenu.y }}
                    >
                      {[
                        { label: 'Duplicate', icon: Copy, action: () => { selectShape(contextMenu.shapeId); duplicateSelected(); setContextMenu(null); } },
                        { label: 'Copy', icon: Clipboard, action: () => { selectShape(contextMenu.shapeId); copySelected(); setContextMenu(null); } },
                      ].map(item => (
                        <button key={item.label} onClick={item.action} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 cursor-pointer transition rounded-lg mx-1" style={{width: 'calc(100% - 8px)'}}>
                          <item.icon className="h-3.5 w-3.5" />{item.label}
                        </button>
                      ))}
                      <div className="border-t border-slate-100 my-1" />
                      <button onClick={() => { bringToFront(contextMenu.shapeId); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 text-slate-600 cursor-pointer transition rounded-lg mx-1" style={{width: 'calc(100% - 8px)'}}>
                        <ArrowUpToLine className="h-3.5 w-3.5" />Bring to Front
                      </button>
                      <button onClick={() => { sendToBack(contextMenu.shapeId); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 text-slate-600 cursor-pointer transition rounded-lg mx-1" style={{width: 'calc(100% - 8px)'}}>
                        <ArrowDownToLine className="h-3.5 w-3.5" />Send to Back
                      </button>
                      {cs && (
                        <>
                          <div className="border-t border-slate-100 my-1" />
                          <button onClick={() => { setShapes(prev => prev.map(s => s.id === contextMenu.shapeId ? {...s, visible: !s.visible} : s)); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 text-slate-600 cursor-pointer transition rounded-lg mx-1" style={{width: 'calc(100% - 8px)'}}>
                            <Eye className="h-3.5 w-3.5" />{cs.visible === false ? 'Show' : 'Hide'}
                          </button>
                          <button onClick={() => { setShapes(prev => prev.map(s => s.id === contextMenu.shapeId ? {...s, locked: !s.locked} : s)); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 text-slate-600 cursor-pointer transition rounded-lg mx-1" style={{width: 'calc(100% - 8px)'}}>
                            <Lock className="h-3.5 w-3.5" />{cs.locked ? 'Unlock' : 'Lock'}
                          </button>
                          <div className="border-t border-slate-100 my-1" />
                          <button onClick={() => { selectShape(contextMenu.shapeId); deleteActiveShape(); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-rose-50 text-rose-600 cursor-pointer transition rounded-lg mx-1" style={{width: 'calc(100% - 8px)'}}>
                            <Trash2 className="h-3.5 w-3.5" />Delete
                          </button>
                        </>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-12 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
                <div className="h-8 w-8 border-4 border-indigo-650 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-slate-500 font-bold">Rendering canvas viewport...</span>
              </div>
            )}
          </div>

          {/* Multiple Pages Thumbnails Selector Bar (UX Improvement) */}
          {pages.length > 1 && (
            <div className="bg-white border-t border-slate-200 px-4 py-2.5 flex flex-col gap-1 shrink-0 select-none">
              <span className="text-[9px] font-black uppercase text-indigo-650 tracking-wider">Document Pages Preview</span>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
                {pages.map((pageDataUrl, idx) => {
                  const isActive = activePageIndex === idx;
                  const pageShapesCount = pageShapes[idx]?.length || 0;
                  return (
                    <div
                      key={idx}
                      onClick={() => setActivePageIndex(idx)}
                      className={`relative flex flex-col items-center gap-1 p-1 border rounded-lg cursor-pointer transition shrink-0 w-20 bg-slate-50/50 hover:bg-slate-50 ${isActive
                          ? 'border-indigo-600 bg-indigo-50/20 ring-2 ring-indigo-600/20'
                          : 'border-slate-200 hover:border-slate-400'
                        }`}
                    >
                      <div className="w-16 h-11 bg-white rounded border border-slate-100 overflow-hidden relative flex items-center justify-center shadow-inner">
                        <img
                          src={pageDataUrl}
                          alt={`Page ${idx + 1}`}
                          className="max-w-full max-h-full object-contain"
                        />
                        {pageShapesCount > 0 && (
                          <span className="absolute bottom-0.5 right-0.5 bg-indigo-600 text-white font-bold text-[8px] px-1 rounded-full leading-none">
                            {pageShapesCount}
                          </span>
                        )}
                      </div>
                      <span className="text-[9px] font-bold text-slate-700">Page {idx + 1}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Viewport Control Panel */}
          <div className="flex items-center px-4 py-2 bg-white border-t border-slate-200 text-xs">
            <div className="flex items-center justify-between w-full">
              {/* Quick history buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={handleUndo}
                  disabled={historyIndex <= 0}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo"
                >
                  <Undo2 className="h-4.5 w-4.5" />
                </button>
                <button
                  onClick={handleRedo}
                  disabled={historyIndex >= history.length - 1}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                  title="Redo (Ctrl+Y)"
                  aria-label="Redo"
                >
                  <Redo2 className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Status and Dimensions info */}
              <div className="flex items-center gap-3 text-slate-400 select-none text-[10px] font-medium">
                {selectedShapeIds.length > 0 && (
                  <span className="bg-indigo-50 border border-indigo-100/50 px-2.5 py-0.5 rounded-full text-indigo-705 font-bold animate-none">
                    {selectedShapeIds.length} shape{selectedShapeIds.length > 1 ? 's' : ''} selected
                  </span>
                )}
                <span>Viewport: {canvasDimensions.width}×{canvasDimensions.height}px</span>
              </div>
            </div>
          </div>

          {/* Hotkeys instruction guidelines */}
          <div className="p-3 bg-indigo-50/50 border-t border-slate-200 text-[10px] text-slate-650 flex flex-wrap gap-y-2 justify-between items-center select-none font-medium">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-extrabold text-indigo-750 mr-1 uppercase tracking-wider flex items-center gap-1">
                <Settings className="h-3.5 w-3.5 text-indigo-600 animate-spin-slow" /> Hotkeys:
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-4 text-center">V</kbd> Select / Pan
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-4 text-center">R</kbd> Box
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-4 text-center">C</kbd> Circle
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-4 text-center">T</kbd> Triangle
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-4 text-center">L</kbd> Line
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-4 text-center">P</kbd> Polygon
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-4 text-center">Del</kbd> Delete
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <span className="flex items-center gap-0.5">
                <kbd className="bg-white border border-slate-300 shadow-sm px-2 py-0.5 rounded text-slate-700 font-mono font-bold text-[9px]">Space</kbd> + Drag to Pan
              </span>
              <span>•</span>
              <span>Wheel to Zoom</span>
            </div>
          </div>
        </section>        {/* COLUMN 3: Properties Panel & Toolbox Sidebar (RIGHT SIDE, Collapsible) */}
        {isRightSidebarOpen && (
          <aside className="w-80 lg:w-96 border-l border-slate-200 bg-white p-4 flex flex-col justify-between shrink-0 space-y-4 overflow-y-auto shadow-sm z-20 animate-in slide-in-from-right duration-250">
            <div className="space-y-4">
              {/* Tab selectors */}
              <div className="flex bg-slate-100 border border-slate-200 p-1 rounded-xl">
                <button type="button" onClick={() => setSidebarTab('tools')}
                  className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${sidebarTab === 'tools' ? 'bg-white text-indigo-650 shadow-sm border border-slate-200/50 font-extrabold' : 'text-slate-550 hover:text-slate-800'}`}>
                  Classes
                </button>
                {selectedShapeIds.length > 0 && (
                  <button type="button" onClick={() => setSidebarTab('properties')}
                    className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${sidebarTab === 'properties' ? 'bg-white text-indigo-655 shadow-sm border border-slate-200/50 font-extrabold' : 'text-slate-550 hover:text-slate-800'}`}>
                    Props
                  </button>
                )}
                <button type="button" onClick={() => setSidebarTab('export')}
                  className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${sidebarTab === 'export' ? 'bg-white text-indigo-650 shadow-sm border border-slate-200/50 font-extrabold' : 'text-slate-550 hover:text-slate-800'}`}>
                  Export
                </button>
                <button type="button" onClick={() => setSidebarTab('stats')}
                  className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${sidebarTab === 'stats' ? 'bg-white text-indigo-650 shadow-sm border border-slate-200/50 font-extrabold' : 'text-slate-550 hover:text-slate-800'}`}>
                  Stats
                </button>
              </div>

              {/* Tab 1: Classes & Objects */}
              {sidebarTab === 'tools' && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {pages.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-450 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium">
                      Please upload a document (Image or PDF) first to enable labels and shapes mapping.
                    </div>
                  ) : (
                    <>

                      {/* Section: Category/Class Labels */}
                      <div className="space-y-2">
                        <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Label Classes</h3>
                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {categories.map((cat) => {
                            const isActive = activeCategoryId === cat.id;
                            const isHidden = hiddenCategories.has(cat.id);
                            const catShapeCount = shapes.filter(s => s.categoryId === cat.id).length;
                            return (
                              <div
                                key={cat.id}
                                onClick={() => setActiveCategoryId(cat.id)}
                                style={{ borderLeftColor: cat.color }}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 border-l-4 rounded bg-slate-50 hover:bg-slate-100 border-t border-r border-b border-slate-200/50 cursor-pointer transition ${isActive ? 'border-indigo-100 bg-indigo-50/50 text-indigo-700 font-extrabold' : isHidden ? 'opacity-40' : 'text-slate-655'}`}
                              >
                                <input type="color" value={cat.color}
                                  onClick={e => e.stopPropagation()}
                                  onChange={e => { e.stopPropagation(); updateCategoryColor(cat.id, e.target.value); }}
                                  className="w-4 h-4 rounded border-0 cursor-pointer shrink-0" title="Change class color"
                                />
                                <span className="text-xs truncate flex-1">{cat.name}</span>
                                <span className="text-[9px] text-slate-400 font-mono">{catShapeCount}</span>
                                <button type="button"
                                  onClick={e => { e.stopPropagation(); toggleCategoryVisibility(cat.id); }}
                                  className="p-0.5 hover:text-indigo-600 text-slate-400 hover:bg-slate-200 rounded transition shrink-0"
                                  title={isHidden ? 'Show class' : 'Hide class'}>
                                  {isHidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        {/* Add new category tag */}
                        <div className="flex gap-1.5 pt-1.5">
                          <input
                            type="text"
                            placeholder="New class tag..."
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
                            className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500"
                          />
                          <button
                            type="button"
                            onClick={handleAddCategory}
                            className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer"
                            aria-label="Add class label"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Section: Grid & Filter Settings */}
                      <div className="space-y-3 border-t border-slate-100 pt-3 select-none">
                        <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Guides & Filters</h3>
                        
                        {/* Grid Toggle */}
                        <div className="flex items-center justify-between text-xs text-slate-700">
                          <label htmlFor="grid-overlay-toggle" className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              id="grid-overlay-toggle"
                              type="checkbox"
                              checked={showGrid}
                              onChange={(e) => setShowGrid(e.target.checked)}
                              className="rounded border-slate-350 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer"
                            />
                            Show Canvas Grid
                          </label>
                          {showGrid && (
                            <span className="text-[9px] font-mono text-slate-500 bg-slate-150 px-1.5 py-0.5 rounded">
                              {gridSize}px
                            </span>
                          )}
                        </div>

                        {/* Grid Size Slider */}
                        {showGrid && (
                          <div className="space-y-1 pl-5">
                            <div className="flex justify-between text-[9px] text-slate-450">
                              <span>Cell Spacing</span>
                            </div>
                            <input
                              type="range"
                              min="10"
                              max="100"
                              step="5"
                              value={gridSize}
                              onChange={(e) => setGridSize(parseInt(e.target.value))}
                              className="w-full accent-indigo-600 h-1 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                            />
                          </div>
                        )}

                        {/* Confidence Threshold Filter */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-slate-700">
                            <span>Confidence Filter</span>
                            <span className="text-[10px] font-mono font-bold text-indigo-600">
                              ≥ {Math.round(confidenceFilter * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={confidenceFilter}
                            onChange={(e) => setConfidenceFilter(parseFloat(e.target.value))}
                            className="w-full accent-indigo-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Section: Layers & Shapes mapping list */}
                      <div className="space-y-2 border-t border-slate-100 pt-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Layers Map</h3>
                          <div className="relative">
                            <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400" />
                            <input type="text" placeholder="Search..." value={layerSearch} onChange={e => setLayerSearch(e.target.value)}
                              className="bg-white border border-slate-200 rounded-lg pl-5 pr-2 py-0.5 text-[10px] outline-none focus:border-indigo-400 w-28" />
                          </div>
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {shapes
                            .filter(s => (s.confidence ?? 1.0) >= confidenceFilter)
                            .filter(s => {
                              if (!layerSearch.trim()) return true;
                              const cat = categories.find(c => c.id === s.categoryId);
                              return (cat?.name || '').toLowerCase().includes(layerSearch.toLowerCase()) ||
                                s.type.toLowerCase().includes(layerSearch.toLowerCase());
                            })
                            .map((s, idx) => {
                            const cat = categories.find(c => c.id === s.categoryId);
                            const isSelected = selectedShapeIds.includes(s.id);
                            return (
                              <div
                                key={s.id}
                                onClick={(e) => {
                                  selectShape(s.id, e.shiftKey || e.ctrlKey || e.metaKey);
                                  setCanvasMode('select');
                                }}
                                className={`flex items-center justify-between p-1.5 rounded-lg border text-[11px] cursor-pointer transition ${isSelected
                                    ? 'bg-indigo-50 border-indigo-200 text-indigo-655 font-bold shadow-sm'
                                    : 'bg-slate-50 border-slate-200 text-slate-655 hover:bg-slate-100'
                                  }`}
                              >
                                <span className="truncate flex-1 max-w-32.5">
                                  {idx + 1}. {cat ? cat.name : 'object'} ({s.type})
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      selectShape(s.id);
                                    }}
                                    className="p-0.5 hover:text-indigo-600 text-slate-450 hover:bg-slate-200 rounded transition"
                                    title="Edit properties"
                                    aria-label="Edit properties"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShapes(shapes.map(item => item.id === s.id ? { ...item, visible: item.visible === false ? true : false } : item));
                                    }}
                                    className="p-0.5 hover:text-indigo-600 text-slate-450 hover:bg-slate-200 rounded transition"
                                    aria-label="Toggle visibility"
                                  >
                                    {s.visible === false ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShapes(shapes.map(item => item.id === s.id ? { ...item, locked: !item.locked } : item));
                                    }}
                                    className="p-0.5 hover:text-indigo-600 text-slate-450 hover:bg-slate-200 rounded transition"
                                    aria-label="Toggle lock"
                                  >
                                    {s.locked ? <Lock className="h-3.5 w-3.5 text-amber-500" /> : <Unlock className="h-3.5 w-3.5" />}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                          {shapes.length === 0 && (
                            <p className="text-[10px] text-slate-400 italic">No annotations drawn yet.</p>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
              {/* Tab 2: Properties */}
              {sidebarTab === 'properties' && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  {pages.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-450 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium">
                      No document loaded. Please upload a file first.
                    </div>
                  ) : (
                    <>
                      {/* Selected shape attributes */}
                      {selectedShapeIds.length === 1 && activeShape ? (
                        <div className="space-y-3">
                          {/* Header row */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="bg-indigo-100 text-indigo-700 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wide">{activeShape.type}</span>
                              {activeShape.locked && <span className="bg-amber-100 text-amber-700 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5"><Lock className="h-2.5 w-2.5" />Locked</span>}
                            </div>
                            <button onClick={deleteActiveShape} className="text-[10px] text-rose-500 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-50 px-2 py-0.5 rounded-lg transition">
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>

                          {/* Class label */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Class Label</label>
                            <div className="relative flex items-center">
                              <select
                                value={activeShape.categoryId}
                                onChange={(e) => { const n = shapes.map(s => s.id === selectedShapeId ? { ...s, categoryId: e.target.value } : s); setShapes(n); saveHistory(n); }}
                                disabled={activeShape.locked}
                                className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 cursor-pointer transition font-medium appearance-none"
                              >
                                {categories.map(c => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                              </select>
                              {/* Color dot icon on the left inside the select */}
                              {(() => {
                                const currentCat = categories.find(c => c.id === activeShape.categoryId);
                                return currentCat ? (
                                  <span
                                    className="absolute left-3.5 w-2.5 h-2.5 rounded-full border border-black/10 pointer-events-none"
                                    style={{ backgroundColor: currentCat.color }}
                                  />
                                ) : null;
                              })()}
                              {/* Custom Chevron icon or arrow down icon on the right */}
                              <div className="absolute right-3.5 pointer-events-none text-slate-400 text-[10px] font-bold">
                                ▼
                              </div>
                            </div>
                          </div>

                          {/* Collapsible Advanced Properties */}
                          <details className="group border-t border-slate-100 pt-3">
                            <summary className="flex items-center justify-between text-[10px] font-bold text-slate-450 hover:text-indigo-650 uppercase tracking-wider cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
                              <span>Advanced Fields</span>
                              <span className="text-[9px] text-slate-405 transition-transform duration-200 group-open:rotate-180">▼</span>
                            </summary>
                            <div className="mt-3 space-y-3.5 animate-in fade-in duration-200">
                              {/* Color override */}
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Color</label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const m = { ...(activeShape.metadata || {}) };
                                      delete m.color;
                                      const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: m } : s);
                                      setShapes(n); saveHistory(n);
                                    }}
                                    disabled={activeShape.locked}
                                    className="text-[9px] text-slate-400 hover:text-indigo-600 cursor-pointer transition"
                                  >
                                    Reset to class
                                  </button>
                                </div>
                                <div className="flex gap-2 items-center flex-wrap">
                                  {['#4f46e5','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#475569'].map(hex => {
                                    const active = activeShape.metadata?.color === hex;
                                    return (
                                      <button key={hex} type="button"
                                        onClick={() => { const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: { ...(s.metadata||{}), color: hex } } : s); setShapes(n); saveHistory(n); }}
                                        disabled={activeShape.locked}
                                        className={`w-6 h-6 rounded-full border-2 transition cursor-pointer shrink-0 ${active ? 'border-slate-800 ring-2 ring-offset-1 ring-indigo-400 scale-110' : 'border-white hover:scale-110 shadow-sm'}`}
                                        style={{ backgroundColor: hex }}
                                      />
                                    );
                                  })}
                                  
                                  {/* Custom Color Picker Swatch */}
                                  <div 
                                    className="relative flex items-center justify-center w-6 h-6 rounded-full border border-slate-300 hover:border-indigo-500 hover:scale-110 shadow-sm cursor-pointer overflow-hidden transition shrink-0 bg-linear-to-tr from-indigo-500 via-purple-500 to-pink-500"
                                    title="Custom Color Picker"
                                  >
                                    <input
                                      type="color"
                                      value={activeShape.metadata?.color || '#4f46e5'}
                                      onChange={(e) => {
                                        const hex = e.target.value;
                                        const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: { ...(s.metadata||{}), color: hex } } : s);
                                        setShapes(n);
                                        saveHistory(n);
                                      }}
                                      disabled={activeShape.locked}
                                      className="absolute w-[200%] h-[200%] cursor-pointer border-0 p-0 outline-none opacity-0"
                                    />
                                    <Plus className="h-3.5 w-3.5 text-white pointer-events-none" />
                                  </div>
                                </div>
                              </div>

                              {/* Stroke width */}
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Border Width</label>
                                  <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                    {activeShape.metadata?.strokeWidth ?? (activeShape.type === 'line' ? 3 : 2)}px
                                  </span>
                                </div>
                                <input
                                  type="range" min="1" max="10"
                                  value={activeShape.metadata?.strokeWidth ?? (activeShape.type === 'line' ? 3 : 2)}
                                  onChange={(e) => { const v = parseInt(e.target.value); const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: { ...(s.metadata||{}), strokeWidth: v } } : s); setShapes(n); saveHistory(n); }}
                                  disabled={activeShape.locked}
                                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                />
                              </div>

                              {/* Divider */}
                              <div className="border-t border-slate-100" />

                              {/* Tags */}
                              <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Tags</label>
                                <input
                                  type="text"
                                  value={(activeShape.tags ?? []).join(', ')}
                                  onChange={(e) => { const t = e.target.value.split(',').map(t => t.trim()).filter(Boolean); const n = shapes.map(s => s.id === selectedShapeId ? { ...s, tags: t } : s); setShapes(n); saveHistory(n); }}
                                  disabled={activeShape.locked}
                                  placeholder="occluded, blurred, truncated…"
                                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition placeholder:text-slate-300"
                                />
                              </div>

                              {/* Notes */}
                              <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Notes</label>
                                <textarea
                                  rows={2}
                                  value={activeShape.notes ?? ''}
                                  onChange={(e) => { const n = shapes.map(s => s.id === selectedShapeId ? { ...s, notes: e.target.value } : s); setShapes(n); saveHistory(n); }}
                                  disabled={activeShape.locked}
                                  placeholder="Description or annotation notes…"
                                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 resize-none transition placeholder:text-slate-300"
                                />
                              </div>

                              {/* Custom metadata fields */}
                              {(customFieldSchema.length > 0 || showAddFieldPopup) && (
                                <div className="border-t border-slate-100 pt-3 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Custom Fields</label>
                                    <button type="button" onClick={() => setShowAddFieldPopup(p => !p)}
                                      className={`text-[9px] font-bold px-2 py-0.5 rounded border cursor-pointer transition ${showAddFieldPopup ? 'bg-indigo-600 text-white border-transparent' : 'bg-white border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200'}`}>
                                      + Add
                                    </button>
                                  </div>
                                  {customFieldSchema.map((field) => {
                                    const val = (activeShape.metadata ?? {})[field.key];
                                    if (field.type === 'boolean') return (
                                      <div key={field.key} className="flex items-center justify-between py-1">
                                        <label className="text-xs text-slate-700 font-medium select-none">{field.label}</label>
                                        <input type="checkbox" checked={!!val}
                                          onChange={(e) => { const m = { ...(activeShape.metadata ?? {}), [field.key]: e.target.checked }; const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: m } : s); setShapes(n); saveHistory(n); }}
                                          disabled={activeShape.locked}
                                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer" />
                                      </div>
                                    );
                                    return (
                                      <div key={field.key} className="space-y-1">
                                        <label className="text-[9px] font-bold text-slate-400 uppercase">{field.label}</label>
                                        <input type="text" value={val ?? ''}
                                          onChange={(e) => { const m = { ...(activeShape.metadata ?? {}), [field.key]: e.target.value }; const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: m } : s); setShapes(n); saveHistory(n); }}
                                          disabled={activeShape.locked}
                                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition" />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {!showAddFieldPopup && customFieldSchema.length === 0 && (
                                <button type="button" onClick={() => setShowAddFieldPopup(true)}
                                  className="w-full py-2 border border-dashed border-slate-200 rounded-xl text-[10px] font-bold text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/30 cursor-pointer transition">
                                  + Add Custom Field
                                </button>
                              )}

                              {/* Add field inline form */}
                              {showAddFieldPopup && (
                                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 animate-in fade-in duration-150">
                                  <div className="flex gap-1.5">
                                    <input type="text" placeholder="Field name (e.g. Difficulty)"
                                      value={newFieldName} onChange={e => setNewFieldName(e.target.value)}
                                      className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] outline-none focus:border-indigo-400 font-medium text-slate-800" />
                                    <select value={newFieldType} onChange={e => setNewFieldType(e.target.value as any)}
                                      className="bg-white border border-slate-200 rounded-lg px-1.5 py-1 text-[11px] outline-none cursor-pointer font-bold text-slate-700">
                                      <option value="text">Text</option>
                                      <option value="boolean">Check</option>
                                    </select>
                                  </div>
                                  <div className="flex gap-1.5 justify-end">
                                    <button type="button" onClick={() => { setShowAddFieldPopup(false); setNewFieldName(''); }}
                                      className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer">Cancel</button>
                                    <button type="button" onClick={() => {
                                      const name = newFieldName.trim();
                                      if (!name) return;
                                      const key = name.toLowerCase().replace(/[^a-z0-9_]/g, '_');
                                      if (customFieldSchema.some(f => f.key === key)) return;
                                      setCustomFieldSchema([...customFieldSchema, { key, label: name, type: newFieldType }]);
                                      const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: { ...(s.metadata||{}), [key]: newFieldType === 'boolean' ? false : '' } } : s);
                                      setShapes(n); saveHistory(n);
                                      setNewFieldName(''); setShowAddFieldPopup(false);
                                    }} className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold transition cursor-pointer">Add Field</button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </details>

                          {/* Manual save button */}
                          <button
                            type="button"
                            onClick={triggerManualSave}
                            className="w-full mt-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm border border-transparent active:scale-[0.98]"
                          >
                            <Save className="h-4 w-4" /> Save Workspace
                          </button>
                        </div>
                      ) : selectedShapeIds.length > 1 ? (
                        <div className="space-y-3.5 bg-slate-50/50 p-3.5 border border-slate-200/60 rounded-2xl">
                          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                            <h3 className="text-xs font-black uppercase text-slate-805 tracking-wider">Bulk Editing ({selectedShapeIds.length} items)</h3>
                            <button
                              onClick={deleteActiveShape}
                              className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" /> Delete All
                            </button>
                          </div>

                          {/* Info warning */}
                          <p className="text-[10px] text-indigo-705 font-bold bg-indigo-50/70 border border-indigo-100 rounded-lg p-2.5 leading-relaxed">
                            Applying properties below will automatically overwrite them on all {selectedShapeIds.length} selected items.
                          </p>

                          {/* Bulk Class Label */}
                          <div className="space-y-1 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                            <label className="text-[9px] font-black uppercase text-slate-400 block">Bulk Class Label</label>
                            <select
                              onChange={(e) => bulkApplyClass(e.target.value)}
                              className="w-full bg-slate-550/10 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500 cursor-pointer focus:bg-white"
                              defaultValue=""
                            >
                              <option value="" disabled>-- Select class to apply --</option>
                              {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                          </div>

                          {/* Bulk Border Width */}
                          <div className="space-y-1 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                            <label className="text-[9px] font-black uppercase text-slate-400 block">Bulk Border Thickness</label>
                            <input
                              type="range"
                              min="1"
                              max="10"
                              onChange={(e) => bulkApplyBorderWidth(parseInt(e.target.value))}
                              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                          </div>

                          {/* Bulk Color Override */}
                          <div className="space-y-2 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                            <label className="text-[9px] font-black uppercase text-slate-400 block">Bulk Color Override</label>
                            <div className="flex flex-wrap gap-2 items-center">
                              {[
                                { hex: '#4f46e5', label: 'Indigo' },
                                { hex: '#10b981', label: 'Emerald' },
                                { hex: '#f59e0b', label: 'Amber' },
                                { hex: '#ef4444', label: 'Rose' },
                                { hex: '#8b5cf6', label: 'Violet' },
                                { hex: '#06b6d4', label: 'Cyan' },
                                { hex: '#475569', label: 'Slate' }
                              ].map(colorOpt => (
                                <button
                                  key={colorOpt.hex}
                                  type="button"
                                  onClick={() => bulkApplyColor(colorOpt.hex)}
                                  title={colorOpt.label}
                                  className="w-5 h-5 rounded-full border border-slate-200 hover:scale-110 transition cursor-pointer"
                                  style={{ backgroundColor: colorOpt.hex }}
                                />
                              ))}
                              <button
                                type="button"
                                onClick={bulkResetColor}
                                className="text-[9px] font-bold text-slate-500 hover:text-indigo-650 bg-slate-100 hover:bg-slate-200/80 px-2 py-0.5 rounded border border-slate-200 transition cursor-pointer"
                              >
                                Reset
                              </button>
                            </div>
                          </div>

                          {/* Bulk Tags */}
                          <div className="space-y-1 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                            <label className="text-[9px] font-black uppercase text-slate-400 block">Bulk Tags (comma separated)</label>
                            <input
                              type="text"
                              placeholder="e.g. occluded, blurred"
                              onChange={(e) => bulkApplyTags(e.target.value)}
                              className="w-full bg-slate-550/10 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                            />
                          </div>

                          {/* Bulk Custom Metadata Fields */}
                          {customFieldSchema.length > 0 && (
                            <div className="space-y-3 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                              <h4 className="text-[10px] font-black uppercase text-slate-405 tracking-wider">Bulk Schema Metadata</h4>
                              {customFieldSchema.map((field) => {
                                if (field.type === 'boolean') {
                                  return (
                                    <div key={field.key} className="flex items-center justify-between py-1">
                                      <label className="text-xs text-slate-700 font-bold select-none">{field.label}</label>
                                      <input
                                        type="checkbox"
                                        onChange={(e) => bulkApplyMetadataField(field.key, e.target.checked)}
                                        className="h-4.5 w-4.5 rounded border-slate-300 text-indigo-650 focus:ring-indigo-500 cursor-pointer animate-none"
                                      />
                                    </div>
                                  );
                                } else {
                                  return (
                                    <div key={field.key} className="space-y-1">
                                      <label className="text-[9px] font-black uppercase text-slate-400 block">{field.label}</label>
                                      <input
                                        type="text"
                                        placeholder="Apply to all selected..."
                                        onChange={(e) => bulkApplyMetadataField(field.key, e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-805 outline-none focus:border-indigo-500 focus:bg-white transition"
                                      />
                                    </div>
                                  );
                                }
                              })}
                            </div>
                          )}

                        </div>
                      ) : (
                        <div className="py-8 text-center text-xs text-slate-450 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium">
                          Select shape layers to edit properties.
                        </div>
                      )}

                      {/* Document Actions inside tab */}
                      <div className="space-y-3.5 border-t border-slate-100 pt-3.5">
                        <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Document Actions</h3>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => jsonFileInputRef.current?.click()}
                            className="py-2 px-3 border border-slate-200 hover:bg-slate-50 bg-white rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-700 cursor-pointer shadow-sm transition animate-none"
                          >
                            <Upload className="h-3.5 w-3.5 text-indigo-655 font-bold" />
                            Import JSON
                          </button>

                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="py-2 px-3 border border-slate-200 hover:bg-slate-50 bg-white rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-700 cursor-pointer shadow-sm transition"
                          >
                            <Upload className="h-3.5 w-3.5 text-slate-500" />
                            Change Doc
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/*,application/pdf"
                              onChange={handleImageUpload}
                              className="hidden"
                            />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Tab 3: Export Options */}
              {sidebarTab === 'export' && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {pages.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-455 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium">
                      No data to export. Please upload a file first.
                    </div>
                  ) : (
                    <>
                      <div className="bg-slate-50/50 p-3.5 border border-slate-200/80 rounded-2xl space-y-2.5">
                        <h3 className="text-xs font-black uppercase text-slate-850 tracking-wider">Export Format Guide</h3>
                        <ul className="text-[10px] space-y-1.5 text-slate-650 list-disc pl-4 font-medium">
                          <li><strong>COCO JSON</strong>: bbox + segmentation for object detection</li>
                          <li><strong>LabelMe</strong>: All polygon paths and tags</li>
                          <li><strong>YOLO</strong>: Normalized class cx cy w h</li>
                          <li><strong>VOC XML</strong>: Pascal VOC bounding boxes (rectangles only)</li>
                          <li><strong>CSV</strong>: Flat spreadsheet of all annotations</li>
                          <li><strong>PNG</strong>: Canvas snapshot with annotation overlay</li>
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">AI Training Formats</h3>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button onClick={exportCOCO} disabled={shapes.length === 0}
                            className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-extrabold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer">COCO</button>
                          <button onClick={exportLabelMe} disabled={shapes.length === 0}
                            className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-extrabold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer">LabelMe</button>
                          <button onClick={exportYOLO} disabled={shapes.length === 0}
                            className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-extrabold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer">YOLO</button>
                          <button onClick={exportPascalVOC} disabled={shapes.length === 0}
                            className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-extrabold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer">VOC XML</button>
                          <button onClick={exportCSV} disabled={shapes.length === 0}
                            className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-extrabold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer">CSV</button>
                          <button onClick={exportAsPng}
                            className="py-2.5 bg-indigo-600 hover:bg-indigo-700 border border-indigo-700 rounded-xl text-[10px] font-extrabold text-white shadow-sm transition cursor-pointer">PNG ✦</button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Clipboard</h3>
                        <button onClick={copyJsonToClipboard} disabled={shapes.length === 0}
                          className="w-full py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold text-slate-700 disabled:opacity-40 shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer">
                          <Clipboard className="h-3.5 w-3.5 text-indigo-600" /> Copy JSON to Clipboard
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Tab 4: Stats (Phase 5) */}
              {sidebarTab === 'stats' && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {pages.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-455 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium">
                      Load a document to see statistics.
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: 'Total Annotations', value: Object.values(pageShapes).flat().length, color: 'text-indigo-600' },
                          { label: 'This Page', value: shapes.length, color: 'text-violet-600' },
                          { label: 'Pages', value: pages.length, color: 'text-sky-600' },
                          { label: 'Classes', value: categories.length, color: 'text-emerald-600' },
                        ].map(s => (
                          <div key={s.label} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col items-center gap-0.5">
                            <div className={`text-xl font-black ${s.color}`}>{s.value}</div>
                            <div className="text-[9px] text-slate-500 font-bold text-center leading-tight">{s.label}</div>
                          </div>
                        ))}
                      </div>

                      {categories.length > 0 && (
                        <div className="space-y-2">
                          <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Per-Class Breakdown</h3>
                          <div className="space-y-1.5">
                            {categories.map(cat => {
                              const count = Object.values(pageShapes).flat().filter(s => s.categoryId === cat.id).length;
                              const total = Math.max(1, Object.values(pageShapes).flat().length);
                              const pct = Math.round((count / total) * 100);
                              return (
                                <div key={cat.id} className="flex items-center gap-2">
                                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                                  <span className="text-[10px] font-bold text-slate-700 flex-1 truncate">{cat.name}</span>
                                  <span className="text-[9px] font-mono text-slate-500">{count}</span>
                                  <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: cat.color }} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {shapes.length > 0 && (() => {
                        const typeCounts: Record<string, number> = {};
                        Object.values(pageShapes).flat().forEach(s => { typeCounts[s.type] = (typeCounts[s.type] || 0) + 1; });
                        return (
                          <div className="space-y-2">
                            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">By Shape Type</h3>
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(typeCounts).map(([type, cnt]) => (
                                <span key={type} className="bg-slate-100 border border-slate-200 px-2 py-1 rounded-lg text-[9px] font-bold text-slate-705 capitalize">
                                  {type} <span className="text-indigo-650">{cnt}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {shapes.length > 0 && (() => {
                        const avgConf = shapes.reduce((acc, s) => acc + (s.confidence ?? 1), 0) / shapes.length;
                        return (
                          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 flex items-center justify-between">
                            <span className="text-xs font-bold text-emerald-800">Avg Confidence (page)</span>
                            <span className="text-sm font-black text-emerald-700">{Math.round(avgConf * 100)}%</span>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              )}

            </div>

            {/* Global info / stats footer inside sidebar */}
            <div className="pt-3 border-t border-slate-200 text-[10px] text-slate-500 flex items-center justify-between font-semibold">
              <span>Active Shapes: {shapes.length}</span>
              <span>Pages: {pages.length}</span>
            </div>
          </aside>
        )}

      </div>

      {/* Guide & Keyboard Shortcut Help Modal */}
      {renderShortcutModal()}
    </div>
  );
}

// Utility helper to truncate long filenames from middle/end
function truncateFilename(name: string, maxLength = 24) {
  if (!name) return '';
  if (name.length <= maxLength) return name;
  const extIndex = name.lastIndexOf('.');
  if (extIndex === -1) return name.substring(0, maxLength - 3) + '...';
  const extension = name.substring(extIndex);
  const baseName = name.substring(0, extIndex);
  const charsToShow = maxLength - extension.length - 3;
  if (charsToShow <= 0) return name.substring(0, maxLength - 3) + '...';
  return baseName.substring(0, charsToShow) + '...' + extension;
}

// Utility helper to convert hex colors to RGBA translucent values
function hexToRgba(hex: string, alpha = 1) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ────────────────────────────────────────────────────────────────────────────
// IndexedDB helpers for persisting page image blobs (Phase 1)
// ────────────────────────────────────────────────────────────────────────────
const IDB_DB_NAME = 'annotationTool';
const IDB_STORE = 'sessionImages';
const IDB_KEY = 'pages';

function openAnnotationDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = (e: any) => {
      const db = e.target.result as IDBDatabase;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = (e: any) => resolve(e.target.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveSessionImages(pages: string[]): Promise<void> {
  try {
    const db = await openAnnotationDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(pages, IDB_KEY);
    return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
  } catch {}
}

async function loadSessionImages(): Promise<string[] | null> {
  try {
    const db = await openAnnotationDB();
    const tx = db.transaction(IDB_STORE, 'readonly');
    return new Promise((res, rej) => {
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => res(req.result as string[] | null);
      req.onerror = () => rej(req.error);
    });
  } catch { return null; }
}

const PDF_JS_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDF_JS_WORKER_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

async function loadPdfJs() {
  if (window.pdfjsLib) {
    return window.pdfjsLib;
  }

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${PDF_JS_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load PDF engine.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = PDF_JS_SRC;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load PDF engine.'));
    document.head.appendChild(script);
  });

  const pdfjs = window.pdfjsLib as any;
  if (!pdfjs) {
    throw new Error('Could not initialize PDF rendering engine.');
  }

  pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_SRC;
  return pdfjs;
}
