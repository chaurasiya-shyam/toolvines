'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { 
  Stage, Layer, Rect, Circle, Line, Image as KonvaImage, Transformer, Group, RegularPolygon
} from 'react-konva';

const Editor = process.env.NODE_ENV === 'test'
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ? require('@monaco-editor/react').default
  : dynamic(() => import('@monaco-editor/react'), {
      ssr: false,
      loading: () => (
        <div className="flex h-40 w-full items-center justify-center bg-slate-50 text-xs text-slate-400 font-medium">
          Loading editor...
        </div>
      ),
    });

import { 
  MousePointer, Hand, Square, Circle as LucideCircle, Triangle, PenTool, 
  MapPin, Upload, Download, Trash2, Plus, X, Check, Undo2, Redo2, 
  ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff, Lock, Unlock, FileJson, 
  Image as ImageIcon, Edit3, Settings, ChevronLeft, ChevronRight, HelpCircle
} from 'lucide-react';

// Unique shape structure
interface Shape {
  id: string;
  type: 'rectangle' | 'circle' | 'triangle' | 'polygon' | 'line' | 'point';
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
  const [canvasMode, setCanvasMode] = useState<'select' | 'pan' | 'rectangle' | 'circle' | 'triangle' | 'polygon' | 'line' | 'point'>('select');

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
  const [sidebarTab, setSidebarTab] = useState<'tools' | 'properties' | 'export'>('tools');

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
  const handleLoadJson = () => {
    try {
      setJsonError(null);
      setStatusMessage(null);
      const parsed = JSON.parse(jsonText);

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
      const updatedPoints = [...drawingPoints, localCoord.x, localCoord.y];
      setDrawingPoints(updatedPoints);
      setDrawingStart(localCoord);
      return;
    }

    // Continuous click-drag shapes
    setDrawingStart(localCoord);
    if (canvasMode === 'point') {
      const newShape: Shape = {
        id: `point-${Date.now()}`,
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
      const id = `polygon-${Date.now()}`;
      const finalizedShape: Shape = {
        id,
        type: 'polygon',
        points: [...drawingPoints],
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
    setDrawingPoints([]);
    setCanvasMode('select');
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
    } catch (err: any) {
      alert(`Failed to render PDF: ${err.message}`);
      setStatusMessage(`PDF rendering failed: ${err.message}`);
    }
  };

  // Load custom/COCO JSON file upload
  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const fileContent = reader.result as string;
        setJsonText(fileContent);
        // Load into shapes arrays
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
          handleLoadJson();
        }
        setIsLeftDrawerOpen(true);
      } catch (err: any) {
        toast.error(`JSON File Load Error: ${err?.message}`);
      }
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
              const y = s.points[i+1];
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
            points.push([s.points[i], s.points[i+1]]);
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
          const y = s.points[i+1];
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

  // Keyboard shortcut listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement?.tagName;
      if (activeEl === 'INPUT' || activeEl === 'TEXTAREA' || activeEl === 'SELECT') return;

      if (e.key === ' ') {
        e.preventDefault();
        setIsSpacePressed(true);
        return;
      }

      if (e.key.toLowerCase() === 'v') setCanvasMode('select');
      if (e.key.toLowerCase() === 'h') setCanvasMode('select'); // Unified H for select/pan
      if (e.key.toLowerCase() === 'r') setCanvasMode('rectangle');
      if (e.key.toLowerCase() === 'c') setCanvasMode('circle');
      if (e.key.toLowerCase() === 't') setCanvasMode('triangle');
      if (e.key.toLowerCase() === 'l') setCanvasMode('line'); // L for line drawing
      if (e.key.toLowerCase() === 'p') setCanvasMode('polygon');
      if (e.key === 'Delete' || e.key === 'Backspace') deleteActiveShape();
      if (e.key === 'Escape') {
        selectShape(null);
        setDrawingPoints([]);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        setIsSpacePressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [selectedShapeId, shapes, canvasMode]);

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
    } else if (touches.length === 1 && canvasMode === 'pan') {
      // Start panning
      setIsPanning(true);
      const touch = touches[0];
      const stageBox = stage.container().getBoundingClientRect();
      setPanStart({
        x: touch.clientX - stageBox.left - panX,
        y: touch.clientY - stageBox.top - panY,
      });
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
    } else if (touches.length === 1 && canvasMode === 'pan' && isPanning) {
      const touch = touches[0];
      const stageBox = stage.container().getBoundingClientRect();
      const newPanX = touch.clientX - stageBox.left - panStart.x;
      const newPanY = touch.clientY - stageBox.top - panStart.y;
      const w = canvasDimensions.width;
      const h = canvasDimensions.height;

      setPanX(imageSize.width * zoom < w ? (w - imageSize.width * zoom) / 2 : newPanX);
      setPanY(imageSize.height * zoom < h ? (h - imageSize.height * zoom) / 2 : newPanY);
    }
  };

  const handleTouchEnd = () => {
    lastDistRef.current = 0;
    lastCenterRef.current = null;
    setIsPanning(false);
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
    error: (msg: string) => alert(msg),
    success: (msg: string) => console.log(msg)
  };

  if (pages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[600px] h-[calc(100vh-140px)] border border-slate-200 bg-slate-50 rounded-2xl overflow-hidden shadow-lg font-sans text-slate-800 p-8">
        <div className="max-w-md w-full bg-white border border-slate-200 p-8 rounded-2xl shadow-sm space-y-6">
          <div className="flex flex-col items-center space-y-2">
            <div className="p-3 bg-indigo-50 text-indigo-650 rounded-2xl shadow-inner">
              <Upload className="h-8 w-8 text-indigo-600" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-905">Universal Annotation Suite</h2>
            <p className="text-xs text-slate-500 leading-relaxed text-center font-medium">
              Please upload an image or PDF document first. Once loaded, you will be able to draw shapes, load existing JSON data, and manage annotations.
            </p>
          </div>
          
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="p-8 border-2 border-dashed border-slate-200 hover:border-indigo-500/50 bg-slate-50 hover:bg-indigo-50/10 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 group"
          >
            <ImageIcon className="h-10 w-10 text-slate-400 group-hover:text-indigo-600 transition-colors mb-3" />
            <span className="text-xs font-bold text-slate-800">Select Image or PDF</span>
            <span className="text-[10px] text-slate-450 mt-1 font-medium">PNG, JPG, WEBP, or PDF (multi-page supported)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>
          
          {statusMessage && (
            <div className="text-[10px] text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg p-2.5 font-mono text-center animate-pulse">
              {statusMessage}
            </div>
          )}


          {/* Privacy & Confidentiality Notice (Data remains local) */}
          <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl flex items-start gap-2.5 text-[10px] text-emerald-805 leading-relaxed font-medium shadow-xs">
            <span className="text-xs">🔒</span>
            <div>
              <strong className="text-emerald-900 block font-bold mb-0.5">Privacy Guaranteed</strong>
              All files are processed locally in your browser. No data or documents are uploaded to our servers.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={outerContainerRef}
      className={`${
        isFullscreen 
          ? 'fixed inset-0 z-[150] bg-slate-50 p-3 w-screen h-screen flex flex-col font-sans text-slate-800' 
          : 'flex flex-col min-h-[600px] h-[calc(100vh-140px)] border border-slate-200 bg-slate-50 rounded-2xl overflow-hidden shadow-lg font-sans text-slate-800'
      }`}
    >
      {/* Universal Annotation Tool Header (Always visible) */}
      <header className="flex justify-between items-center bg-white border border-slate-200 rounded-xl px-4 py-2.5 mb-3 shadow-sm shrink-0 select-none">
        <div className="flex items-center gap-2.5">
          <span className="font-black text-xs text-indigo-650 tracking-wider uppercase">Annotation Tool</span>
          <span className="text-slate-300 font-light select-none">|</span>
          {pages.length > 0 ? (
            <div className="flex items-center gap-1.5 bg-slate-100/80 px-2.5 py-1 rounded-full border border-slate-200/30">
              <span className="text-[10px] font-bold text-slate-700 font-sans" title={imageName}>
                {truncateFilename(imageName, 22)}
              </span>
              <span className="text-[9px] text-slate-450 font-mono">
                ({imageSize.width}×{imageSize.height}px)
              </span>
            </div>
          ) : (
            <span className="text-[10px] bg-slate-100 px-2.5 py-1 rounded-full font-bold text-slate-600">
              No document loaded
            </span>
          )}
        </div>

        {/* Center: Drawing Tools (Figma/Canva style with hover tooltips and extra spacing) */}
        {pages.length > 0 && (
          <div className="flex items-center gap-2 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200/60 shadow-inner">
            {[
              { mode: 'select', label: 'Select & Pan (V)', icon: MousePointer },
              { mode: 'rectangle', label: 'Rectangle Box (R)', icon: Square },
              { mode: 'circle', label: 'Circle Shape (C)', icon: LucideCircle },
              { mode: 'triangle', label: 'Triangle Shape (T)', icon: Triangle },
              { mode: 'line', label: 'Line Segment (L)', icon: PenTool },
              { mode: 'polygon', label: 'Polygon Path (P)', icon: Edit3 },
              { mode: 'point', label: 'Pin Point Marker', icon: MapPin }
            ].map(item => {
              const Icon = item.icon;
              const isActive = canvasMode === item.mode;
              return (
                <button
                  key={item.mode}
                  onClick={() => {
                    setCanvasMode(item.mode as any);
                    setSelectedShapeIds([]);
                    setDrawingPoints([]);
                  }}
                  title={item.label}
                  className={`p-2.5 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
                    isActive 
                      ? 'bg-indigo-600 text-white shadow-md font-bold scale-105' 
                      : 'text-slate-555 hover:text-indigo-605 hover:bg-white hover:shadow-sm'
                  }`}
                  aria-label={item.label}
                >
                  <Icon className="h-4.5 w-4.5" />
                </button>
              );
            })}

            {canvasMode === 'polygon' && drawingPoints.length > 0 && (
              <button
                onClick={finishPolygon}
                className="ml-1 p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer flex items-center justify-center shadow-md scale-105 transition"
                title="Finish Polygon (Enter)"
                aria-label="Finish Polygon"
              >
                <Check className="h-4.5 w-4.5" />
              </button>
            )}
          </div>
        )}

        {/* Global Toolbar Controls */}
        <div className="flex items-center gap-2">
          {/* Page Selector (Only visible if document has pages) */}
          {pages.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 mr-2">
              <button
                type="button"
                onClick={() => setActivePageIndex(prev => Math.max(0, prev - 1))}
                disabled={activePageIndex === 0}
                className="p-1 hover:bg-slate-200 rounded text-slate-655 disabled:opacity-30 cursor-pointer transition"
                title="Previous Page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-[10px] font-bold text-slate-700 select-none">
                Page {activePageIndex + 1} / {pages.length}
              </span>
              <button
                type="button"
                onClick={() => setActivePageIndex(prev => Math.min(pages.length - 1, prev + 1))}
                disabled={activePageIndex === pages.length - 1}
                className="p-1 hover:bg-slate-200 rounded text-slate-655 disabled:opacity-30 cursor-pointer transition"
                title="Next Page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Left JSON Drawer Toggle */}
          {pages.length > 0 && (
            <button
              onClick={() => setIsLeftDrawerOpen(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm ${
                isLeftDrawerOpen 
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Toggle JSON Editor (Left Side)"
            >
              <FileJson className="h-4 w-4" />
              {isLeftDrawerOpen ? 'Close JSON' : 'JSON Editor'}
            </button>
          )}

          {/* Right Sidebar Toggle */}
          {pages.length > 0 && (
            <button
              onClick={() => setIsRightSidebarOpen(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm ${
                isRightSidebarOpen 
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Toggle Properties & Tools Sidebar (Right Side)"
            >
              <Settings className="h-4 w-4" />
              {isRightSidebarOpen ? 'Hide Controls' : 'Show Controls'}
            </button>
          )}

          <span className="text-slate-300 font-light select-none mx-0.5">|</span>

          {/* Fullscreen Toggle (Highlighted/Pulsing when not in fullscreen mode) */}
          <button
            onClick={toggleFullscreen}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer shadow-md ${
              isFullscreen 
                ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100 hover:scale-105' 
                : 'bg-indigo-600 hover:bg-indigo-750 text-white border-transparent ring-2 ring-indigo-500/20 animate-pulse hover:scale-105 hover:animate-none'
            }`}
            title={isFullscreen ? "Exit Fullscreen" : "Go to Fullscreen for better experience!"}
          >
            {isFullscreen ? (
              <>
                <ZoomOut className="h-4 w-4" />
                Exit Fullscreen
              </>
            ) : (
              <>
                <ZoomIn className="h-4 w-4" />
                Go Fullscreen for Better Exp
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main dashboard body */}
      <div className="flex-1 flex flex-row overflow-hidden relative">
        
        {/* Left Side: JSON Editor Drawer (Collapsible) */}
        {isLeftDrawerOpen && (
          <aside className="w-80 lg:w-96 border-r border-slate-200 bg-white flex flex-col justify-between overflow-y-auto shrink-0 shadow-sm z-20 animate-in slide-in-from-left duration-250">
            <div className="p-4 flex flex-col h-full justify-between space-y-4">
              <div className="space-y-4 flex-1 flex flex-col">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <FileJson className="h-4 w-4 text-indigo-600" />
                    <h3 className="text-xs font-black uppercase text-slate-700 tracking-wider">JSON Editor Sync</h3>
                    <button 
                      type="button"
                      onClick={() => setShowGuidelinesModal(true)}
                      className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-indigo-650 cursor-pointer flex items-center justify-center transition-colors ml-0.5"
                      title="View Formatting Guidelines"
                      aria-label="Format Guidelines"
                    >
                      <HelpCircle className="h-4 w-4" />
                    </button>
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

                {/* Monaco Editor Container */}
                <div className="flex gap-1.5 shrink-0">
                  <button 
                    type="button"
                    onClick={() => {
                      try {
                        const formatted = JSON.stringify(JSON.parse(jsonText), null, 2);
                        setJsonText(formatted);
                        setJsonError(null);
                      } catch(err: any) {
                        setJsonError("Format Error: " + err.message);
                      }
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-[9px] font-bold text-slate-700 cursor-pointer shadow-sm transition"
                    title="Prettify JSON / Format"
                  >
                    Format
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      try {
                        const minified = JSON.stringify(JSON.parse(jsonText));
                        setJsonText(minified);
                        setJsonError(null);
                      } catch(err: any) {
                        setJsonError("Minify Error: " + err.message);
                      }
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-[9px] font-bold text-slate-700 cursor-pointer shadow-sm transition"
                    title="Minify JSON"
                  >
                    Minify
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      if (confirm("Are you sure you want to clear the editor?")) {
                        setJsonText("[]");
                        setJsonError(null);
                      }
                    }}
                    className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 hover:text-rose-600 border border-slate-200 rounded-lg text-[9px] font-bold text-slate-550 cursor-pointer shadow-sm transition"
                    title="Clear JSON Editor"
                  >
                    Clear
                  </button>
                  <div className="flex-1" />
                  <span className="text-[9px] text-slate-400 font-mono py-1">
                    Press <kbd className="bg-white border px-1 py-0.5 rounded text-[8px] font-bold text-slate-600 shadow-sm">Ctrl + F</kbd> to search
                  </span>
                </div>

                <div className="flex-1 min-h-[300px] rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-inner relative">
                  <Editor
                    height="100%"
                    language="json"
                    value={jsonText}
                    onChange={(val?: string) => setJsonText(val || '')}
                    options={{
                      minimap: { enabled: false },
                      lineNumbers: 'on',
                      folding: true,
                      wordWrap: 'on',
                      scrollbar: {
                        verticalScrollbarSize: 8,
                        horizontalScrollbarSize: 8,
                      },
                      theme: 'vs',
                      fontSize: 10,
                      padding: { top: 8, bottom: 8 },
                    }}
                  />
                </div>

                {jsonError && (
                  <div className="text-[10px] font-bold text-rose-500 bg-rose-50 border border-rose-100 p-2 rounded-lg shrink-0">
                    JSON Error: {jsonError}
                  </div>
                )}

                {/* Advanced Refactoring Utilities */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2 shrink-0">
                  <span className="text-[9px] font-black uppercase text-indigo-700 tracking-wider">Refactor & Utilities</span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const fromName = prompt("Rename category from:");
                        if (!fromName) return;
                        const toName = prompt(`Rename "${fromName}" to:`);
                        if (!toName) return;
                        
                        try {
                          const parsed = JSON.parse(jsonText);
                          const list = Array.isArray(parsed) ? parsed : (parsed.shapes || parsed.annotations || []);
                          const updated = list.map((s: any) => {
                            if (s.category?.toLowerCase() === fromName.toLowerCase()) {
                              return { ...s, category: toName };
                            }
                            if (s.label?.toLowerCase() === fromName.toLowerCase()) {
                              return { ...s, label: toName };
                            }
                            return s;
                          });
                          
                          const newJson = Array.isArray(parsed) 
                            ? updated 
                            : { ...parsed, shapes: parsed.shapes ? updated : undefined, annotations: parsed.annotations ? updated : undefined };
                          
                          setJsonText(JSON.stringify(newJson, null, 2));
                          toast.success(`Renamed "${fromName}" to "${toName}"!`);
                        } catch (err: any) {
                          toast.error(`Refactor failed: ${err.message}`);
                        }
                      }}
                      className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[9px] font-bold text-slate-700 cursor-pointer shadow-sm transition text-center"
                      title="Bulk rename classes inside JSON text"
                    >
                      Rename Class
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => {
                        const shiftXStr = prompt("Shift coordinates X offset (pixels):", "0");
                        if (shiftXStr === null) return;
                        const shiftYStr = prompt("Shift coordinates Y offset (pixels):", "0");
                        if (shiftYStr === null) return;
                        
                        const dx = parseFloat(shiftXStr) || 0;
                        const dy = parseFloat(shiftYStr) || 0;
                        if (dx === 0 && dy === 0) return;
                        
                        try {
                          const parsed = JSON.parse(jsonText);
                          const updatePoints = (pts: number[]) => {
                            return pts.map((val, idx) => idx % 2 === 0 ? val + dx : val + dy);
                          };
                          
                          const list = Array.isArray(parsed) ? parsed : (parsed.shapes || parsed.annotations || []);
                          const updated = list.map((s: any) => {
                            if (Array.isArray(s.points)) {
                              return { ...s, points: updatePoints(s.points) };
                            }
                            if (Array.isArray(s.bbox) && s.bbox.length === 4) {
                              return { ...s, bbox: [s.bbox[0] + dx, s.bbox[1] + dy, s.bbox[2], s.bbox[3]] };
                            }
                            return s;
                          });
                          
                          const newJson = Array.isArray(parsed) 
                            ? updated 
                            : { ...parsed, shapes: parsed.shapes ? updated : undefined, annotations: parsed.annotations ? updated : undefined };
                          
                          setJsonText(JSON.stringify(newJson, null, 2));
                          toast.success(`Shifted coordinates by (${dx}px, ${dy}px)`);
                        } catch (err: any) {
                          toast.error(`Refactor failed: ${err.message}`);
                        }
                      }}
                      className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[9px] font-bold text-slate-700 cursor-pointer shadow-sm transition text-center"
                      title="Offset coordinates of shapes"
                    >
                      Offset Coords
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const scaleStr = prompt("Scale coordinates multiplier (e.g. 0.5 or 2.0):", "1.0");
                        if (!scaleStr) return;
                        const factor = parseFloat(scaleStr);
                        if (isNaN(factor) || factor <= 0 || factor === 1) return;
                        
                        try {
                          const parsed = JSON.parse(jsonText);
                          const list = Array.isArray(parsed) ? parsed : (parsed.shapes || parsed.annotations || []);
                          const updated = list.map((s: any) => {
                            if (Array.isArray(s.points)) {
                              return { ...s, points: s.points.map((v: number) => v * factor) };
                            }
                            if (Array.isArray(s.bbox) && s.bbox.length === 4) {
                              return { ...s, bbox: s.bbox.map((v: number) => v * factor) };
                            }
                            return s;
                          });
                          
                          const newJson = Array.isArray(parsed) 
                            ? updated 
                            : { ...parsed, shapes: parsed.shapes ? updated : undefined, annotations: parsed.annotations ? updated : undefined };
                          
                          setJsonText(JSON.stringify(newJson, null, 2));
                          toast.success(`Scaled coordinates by ${factor}x`);
                        } catch (err: any) {
                          toast.error(`Refactor failed: ${err.message}`);
                        }
                      }}
                      className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[9px] font-bold text-slate-700 cursor-pointer shadow-sm transition text-center"
                      title="Scale up or down coordinates"
                    >
                      Scale Coords
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => {
                        const confirmFormat = confirm("Format JSON to standard indentation?");
                        if (!confirmFormat) return;
                        try {
                          const parsed = JSON.parse(jsonText);
                          setJsonText(JSON.stringify(parsed, null, 2));
                          setJsonError(null);
                        } catch(err: any) {
                          setJsonError("Format Error: " + err.message);
                        }
                      }}
                      className="py-1.5 px-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-705 border border-indigo-200/50 rounded-lg text-[9px] font-bold cursor-pointer shadow-sm transition text-center"
                      title="Format and validate JSON syntax"
                    >
                      Clean Validate
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleLoadJson}
                  className="w-full py-2.5 bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                >
                  <Check className="h-4 w-4" /> Apply JSON Overlay
                </button>
              </div>

              {/* Upload actions inside JSON drawer */}
              <div className="pt-3 border-t border-slate-150 space-y-2 shrink-0">
                <button 
                  onClick={() => jsonFileInputRef.current?.click()}
                  className="w-full py-2 border border-slate-200 hover:bg-slate-50 bg-white rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-700 cursor-pointer shadow-sm"
                >
                  <FileJson className="h-3.5 w-3.5 text-slate-500" />
                  Upload JSON File
                  <input
                    ref={jsonFileInputRef}
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      handleJsonUpload(e);
                      setIsLeftDrawerOpen(true); // Open drawer to show file contents
                    }}
                    className="hidden"
                  />
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* MIDDLE COLUMN: Canvas Workspace & Viewport controls */}
        <section 
          ref={canvasContainerRef}
          className="flex-1 min-h-[400px] bg-slate-100/50 flex flex-col justify-between relative overflow-hidden"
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
                  width={canvasDimensions.width}
                  height={canvasDimensions.height}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onWheel={handleWheel}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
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

                    {/* Shapes Layer */}
                    <Group>
                      {shapes.map((s) => {
                        if (s.visible === false) return null;
                        const cat = categories.find(c => c.id === s.categoryId);
                        const isSelected = selectedShapeId === s.id;

                        // Rule: Keep red for selected option only on the canvas
                        const baseColor = s.metadata?.color || (cat ? cat.color : '#4f46e5');
                        const strokeColor = isSelected ? '#ef4444' : baseColor;

                        const baseWidth = s.metadata?.strokeWidth ?? (s.type === 'line' ? 3 : 2);
                        const strokeWidth = (baseWidth + (isSelected ? 1.5 : 0)) / zoom;

                        // Hover stage cursor helpers
                        const onMouseEnter = (e: any) => {
                          if (canvasMode === 'select') {
                            const stage = e.target.getStage();
                            if (stage) stage.container().style.cursor = 'move';
                          }
                        };
                        const onMouseLeave = (e: any) => {
                          if (canvasMode === 'select') {
                            const stage = e.target.getStage();
                            if (stage) stage.container().style.cursor = isSpacePressed || isPanning ? (isPanning ? 'grabbing' : 'grab') : 'default';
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
                              key={s.id}
                              id={s.id}
                              x={0}
                              y={0}
                              points={s.points}
                              rotation={s.rotation || 0}
                              stroke={strokeColor}
                              strokeWidth={strokeWidth}
                              fill={hexToRgba(strokeColor, isSelected ? 0.25 : 0.08)}
                              closed={true}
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

                        // Render Points
                        if (s.type === 'point' && s.points.length === 2) {
                          return (
                            <Circle
                              key={s.id}
                              id={s.id}
                              x={s.points[0]}
                              y={s.points[1]}
                              radius={6 / zoom}
                              rotation={s.rotation || 0}
                              fill={strokeColor}
                              stroke="#ffffff"
                              strokeWidth={1.5 / zoom}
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

                        return null;
                      })}
                    </Group>

                    {/* Drawing Guides */}
                    <Group>
                      {canvasMode === 'rectangle' && drawingPoints.length === 4 && (
                        <Rect
                          x={Math.min(drawingPoints[0], drawingPoints[2])}
                          y={Math.min(drawingPoints[1], drawingPoints[3])}
                          width={Math.abs(drawingPoints[0] - drawingPoints[2])}
                          height={Math.abs(drawingPoints[1] - drawingPoints[3])}
                          stroke="#ef4444"
                          strokeWidth={2 / zoom}
                          dash={[4 / zoom, 4 / zoom]}
                        />
                      )}
                      {canvasMode === 'circle' && drawingPoints.length === 3 && (
                        <Circle
                          x={drawingPoints[0]}
                          y={drawingPoints[1]}
                          radius={drawingPoints[2]}
                          stroke="#ef4444"
                          strokeWidth={2 / zoom}
                          dash={[4 / zoom, 4 / zoom]}
                        />
                      )}
                      {canvasMode === 'triangle' && drawingPoints.length === 4 && (
                        <RegularPolygon
                          x={Math.min(drawingPoints[0], drawingPoints[2]) + Math.abs(drawingPoints[0] - drawingPoints[2]) / 2}
                          y={Math.min(drawingPoints[1], drawingPoints[3]) + Math.abs(drawingPoints[1] - drawingPoints[3]) / 2}
                          sides={3}
                          radius={Math.min(Math.abs(drawingPoints[0] - drawingPoints[2]), Math.abs(drawingPoints[1] - drawingPoints[3])) / 2}
                          stroke="#ef4444"
                          strokeWidth={2 / zoom}
                          dash={[4 / zoom, 4 / zoom]}
                        />
                      )}
                      {canvasMode === 'line' && drawingPoints.length === 4 && (
                        <Line
                          points={drawingPoints}
                          stroke="#ef4444"
                          strokeWidth={2 / zoom}
                          dash={[4 / zoom, 4 / zoom]}
                        />
                      )}
                      {canvasMode === 'polygon' && drawingPoints.length >= 2 && hoverPoint && (
                        <Line
                          points={[...drawingPoints, hoverPoint.x, hoverPoint.y]}
                          stroke="#ef4444"
                          strokeWidth={2 / zoom}
                          dash={[4 / zoom, 4 / zoom]}
                        />
                      )}
                      {canvasMode === 'polygon' && drawingPoints.length >= 2 && (
                        <Line
                          points={drawingPoints}
                          stroke="#ef4444"
                          strokeWidth={2 / zoom}
                        />
                      )}
                    </Group>

                    {/* Transform Node Overlay - Highlight in Red */}
                    {canvasMode === 'select' && selectedShapeId && (
                      <Transformer
                        ref={transformerRef}
                        borderStroke="#ef4444"
                        anchorStroke="#ef4444"
                        anchorFill="#ffffff"
                        anchorSize={7 / zoom}
                        borderDash={[3 / zoom, 3 / zoom]}
                        boundBoxFunc={(oldBox, newBox) => {
                          if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
                            return oldBox;
                          }
                          return newBox;
                        }}
                      />
                    )}
                  </Layer>
                </Stage>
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
                      className={`relative flex flex-col items-center gap-1 p-1 border rounded-lg cursor-pointer transition shrink-0 w-20 bg-slate-50/50 hover:bg-slate-50 ${
                        isActive 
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
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-[16px] text-center">V</kbd> Select / Pan
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-[16px] text-center">R</kbd> Box
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-[16px] text-center">C</kbd> Circle
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-[16px] text-center">T</kbd> Triangle
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-[16px] text-center">L</kbd> Line
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-[16px] text-center">P</kbd> Polygon
              </span>
              <span className="flex items-center gap-0.5 mr-2">
                <kbd className="bg-white border border-slate-300 shadow-sm px-1.5 py-0.5 rounded text-indigo-650 font-mono font-bold text-[9px] min-w-[16px] text-center">Del</kbd> Delete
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
                <button
                  type="button"
                  onClick={() => setSidebarTab('tools')}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    sidebarTab === 'tools'
                      ? 'bg-white text-indigo-650 shadow-sm border border-slate-200/50 font-extrabold'
                      : 'text-slate-550 hover:text-slate-800'
                  }`}
                >
                  Classes & Objects
                </button>
                {selectedShapeIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSidebarTab('properties')}
                    className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      sidebarTab === 'properties'
                        ? 'bg-white text-indigo-655 shadow-sm border border-slate-200/50 font-extrabold'
                        : 'text-slate-550 hover:text-slate-800'
                    }`}
                  >
                    Properties {selectedShapeIds.length > 1 && `(${selectedShapeIds.length})`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSidebarTab('export')}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    sidebarTab === 'export'
                      ? 'bg-white text-indigo-650 shadow-sm border border-slate-200/50 font-extrabold'
                      : 'text-slate-550 hover:text-slate-800'
                  }`}
                >
                  Export Options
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
                        return (
                          <div
                            key={cat.id}
                            onClick={() => setActiveCategoryId(cat.id)}
                            style={{ borderLeftColor: cat.color }}
                            className={`flex items-center justify-between px-3 py-1.5 border-l-4 rounded bg-slate-50 hover:bg-slate-100 border-t border-r border-b border-slate-200/50 cursor-pointer transition ${
                              isActive ? 'border-indigo-100 bg-indigo-50/50 text-indigo-700 font-extrabold' : 'text-slate-655'
                            }`}
                          >
                            <span className="text-xs truncate">{cat.name}</span>
                            <span 
                              className="w-2.5 h-2.5 rounded-full" 
                              style={{ backgroundColor: cat.color }} 
                            />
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

                  {/* Section: Layers & Shapes mapping list */}
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Layers Map</h3>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {shapes.map((s, idx) => {
                        const cat = categories.find(c => c.id === s.categoryId);
                        const isSelected = selectedShapeIds.includes(s.id);
                        return (
                          <div
                            key={s.id}
                            onClick={(e) => {
                              selectShape(s.id, e.shiftKey || e.ctrlKey || e.metaKey);
                              setCanvasMode('select');
                            }}
                            className={`flex items-center justify-between p-1.5 rounded-lg border text-[11px] cursor-pointer transition ${
                              isSelected 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-655 font-bold shadow-sm' 
                               : 'bg-slate-50 border-slate-200 text-slate-655 hover:bg-slate-100'
                            }`}
                          >
                            <span className="truncate flex-1 max-w-[130px]">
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
                <div className="space-y-4 animate-in fade-in duration-200">
                  {pages.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-450 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium">
                      No document loaded. Please upload a file first.
                    </div>
                  ) : (
                    <>
                  
                  {/* Selected shape attributes */}
                  {selectedShapeIds.length === 1 && activeShape ? (
                    <div className="space-y-3.5 bg-slate-50/50 p-3.5 border border-slate-200/60 rounded-2xl">
                      <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                        <h3 className="text-xs font-black uppercase text-slate-850 tracking-wider">Item Properties</h3>
                        <button
                          onClick={deleteActiveShape}
                          className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" /> Delete
                        </button>
                      </div>

                      {/* Modular Section 1: Geometry & Classification */}
                      <div className="space-y-3 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Geometry Type:</span>
                          <span className="font-mono text-indigo-650 uppercase font-black text-xs">{activeShape.type}</span>
                        </div>
                        
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase text-slate-400 block">Class Label</label>
                          <select
                            value={activeShape.categoryId}
                            onChange={(e) => {
                              const nextShapes = shapes.map(s => s.id === selectedShapeId ? { ...s, categoryId: e.target.value } : s);
                              setShapes(nextShapes);
                              saveHistory(nextShapes);
                            }}
                            disabled={activeShape.locked}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-805 outline-none focus:border-indigo-500 cursor-pointer transition"
                          >
                            {categories.map(c => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Modular Section 2: Quality Attributes */}
                      <div className="space-y-3 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase text-slate-400 block">Custom Tags (comma separated)</label>
                          <input
                            type="text"
                            value={(activeShape.tags ?? []).join(', ')}
                            onChange={(e) => {
                              const newTags = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
                              const nextShapes = shapes.map(s => s.id === selectedShapeId ? { ...s, tags: newTags } : s);
                              setShapes(nextShapes);
                              saveHistory(nextShapes);
                            }}
                            disabled={activeShape.locked}
                            placeholder="e.g. occluded, blurred, truncated"
                            className="w-full bg-slate-550/10 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-855 outline-none focus:border-indigo-500 focus:bg-white transition"
                          />
                        </div>
                      </div>

                      {/* Modular Section 3: Visual & Line Style Options */}
                      <div className="space-y-3.5 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <label className="text-[9px] font-black uppercase text-slate-400">Border Thickness</label>
                            <span className="text-xs font-mono font-bold text-slate-600">
                              {activeShape.metadata?.strokeWidth ?? (activeShape.type === 'line' ? 3 : 2)}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1"
                            max="10"
                            value={activeShape.metadata?.strokeWidth ?? (activeShape.type === 'line' ? 3 : 2)}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              const nextShapes = shapes.map(s => s.id === selectedShapeId ? {
                                ...s,
                                metadata: { ...(s.metadata || {}), strokeWidth: val }
                              } : s);
                              setShapes(nextShapes);
                              saveHistory(nextShapes);
                            }}
                            disabled={activeShape.locked}
                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[9px] font-black uppercase text-slate-400 block">Shape Color Override</label>
                          <div className="flex flex-wrap gap-2 items-center">
                            {[
                              { hex: '#4f46e5', label: 'Indigo' },
                              { hex: '#10b981', label: 'Emerald' },
                              { hex: '#f59e0b', label: 'Amber' },
                              { hex: '#ef4444', label: 'Rose' },
                              { hex: '#8b5cf6', label: 'Violet' },
                              { hex: '#06b6d4', label: 'Cyan' },
                              { hex: '#475569', label: 'Slate' }
                            ].map(colorOpt => {
                              const isCurrentColor = activeShape.metadata?.color === colorOpt.hex;
                              return (
                                <button
                                  key={colorOpt.hex}
                                  type="button"
                                  onClick={() => {
                                    const nextShapes = shapes.map(s => s.id === selectedShapeId ? {
                                      ...s,
                                      metadata: { ...(s.metadata || {}), color: colorOpt.hex }
                                    } : s);
                                    setShapes(nextShapes);
                                    saveHistory(nextShapes);
                                  }}
                                  disabled={activeShape.locked}
                                  title={colorOpt.label}
                                  className={`w-5 h-5 rounded-full border transition cursor-pointer flex items-center justify-center ${
                                    isCurrentColor 
                                      ? 'border-slate-800 ring-2 ring-indigo-500/30 scale-110 shadow-sm' 
                                      : 'border-slate-200 hover:scale-105'
                                  }`}
                                  style={{ backgroundColor: colorOpt.hex }}
                                >
                                  {isCurrentColor && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white shadow-sm" />
                                  )}
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => {
                                const updatedMetadata = { ...(activeShape.metadata || {}) };
                                delete updatedMetadata.color;
                                const nextShapes = shapes.map(s => s.id === selectedShapeId ? {
                                  ...s,
                                  metadata: updatedMetadata
                                } : s);
                                setShapes(nextShapes);
                                saveHistory(nextShapes);
                              }}
                              disabled={activeShape.locked}
                              className="text-[9px] font-bold text-slate-500 hover:text-indigo-650 bg-slate-100 hover:bg-slate-200/80 px-2 py-0.5 rounded border border-slate-200 transition cursor-pointer"
                              title="Reset to category standard color"
                            >
                              Reset
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Modular Section 4: Extended Custom Metadata */}
                      <div className="space-y-3 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm">
                        <div className="flex justify-between items-center">
                          <h4 className="text-[10px] font-black uppercase text-slate-405 tracking-wider">Custom Metadata</h4>
                          <button
                            type="button"
                            onClick={() => setShowAddFieldPopup(prev => !prev)}
                            className={`p-1 rounded-lg flex items-center gap-0.5 text-[9px] font-bold border cursor-pointer transition-colors ${
                              showAddFieldPopup 
                                ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-transparent' 
                                : 'bg-indigo-50/20 border-indigo-200/50 hover:bg-indigo-50 text-indigo-650 hover:text-indigo-705'
                            }`}
                            title="Add custom metadata input field"
                          >
                            <Plus className="h-3 w-3" /> Add Field
                          </button>
                        </div>

                        {/* Inline Add Field Form */}
                        {showAddFieldPopup && (
                          <div className="bg-slate-550/10 p-2.5 rounded-lg border border-slate-200/60 space-y-2 text-[10px] animate-in fade-in slide-in-from-top-2 duration-150">
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                placeholder="Field Label (e.g. Difficulty)"
                                value={newFieldName}
                                onChange={(e) => setNewFieldName(e.target.value)}
                                className="flex-1 bg-white border border-slate-200 rounded px-2 py-1 text-[10px] outline-none focus:border-indigo-500 font-medium text-slate-800"
                              />
                              <select
                                value={newFieldType}
                                onChange={(e) => setNewFieldType(e.target.value as any)}
                                className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[10px] outline-none cursor-pointer font-bold text-slate-705"
                              >
                                <option value="text">Text</option>
                                <option value="boolean">Checkbox</option>
                              </select>
                            </div>
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setShowAddFieldPopup(false);
                                  setNewFieldName('');
                                }}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded font-bold text-slate-600 transition"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const name = newFieldName.trim();
                                  if (!name) return;
                                  const key = name.toLowerCase().replace(/[^a-z0-9_]/g, '_');
                                  if (customFieldSchema.some(f => f.key === key)) {
                                    alert("A field with this name already exists.");
                                    return;
                                  }
                                  
                                  const updatedSchema = [...customFieldSchema, { key, label: name, type: newFieldType }];
                                  setCustomFieldSchema(updatedSchema);
                                  
                                  // Auto initialize value
                                  const nextShapes = shapes.map(s => {
                                    if (s.id === selectedShapeId) {
                                      return {
                                        ...s,
                                        metadata: {
                                          ...(s.metadata || {}),
                                          [key]: newFieldType === 'boolean' ? false : ''
                                        }
                                      };
                                    }
                                    return s;
                                  });
                                  setShapes(nextShapes);
                                  saveHistory(nextShapes);
                                  
                                  setNewFieldName('');
                                  setShowAddFieldPopup(false);
                                }}
                                className="px-2 py-1 bg-indigo-600 hover:bg-indigo-705 text-white rounded font-bold transition"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        )}

                        {customFieldSchema.length > 0 ? (
                          <div className="space-y-2.5 pt-1.5">
                            {customFieldSchema.map((field) => {
                              const val = (activeShape.metadata ?? {})[field.key];
                              if (field.type === 'boolean') {
                                return (
                                  <div key={field.key} className="flex items-center justify-between py-0.5">
                                    <label className="text-xs text-slate-700 font-bold select-none">{field.label}</label>
                                    <input
                                      type="checkbox"
                                      checked={!!val}
                                      onChange={(e) => {
                                        const updatedMetadata = { ...(activeShape.metadata ?? {}), [field.key]: e.target.checked };
                                        const nextShapes = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: updatedMetadata } : s);
                                        setShapes(nextShapes);
                                        saveHistory(nextShapes);
                                      }}
                                      disabled={activeShape.locked}
                                      className="h-4.5 w-4.5 rounded border-slate-300 text-indigo-655 focus:ring-indigo-500 cursor-pointer animate-none"
                                    />
                                  </div>
                                );
                              } else {
                                return (
                                  <div key={field.key} className="space-y-1">
                                    <label className="text-[9px] font-black uppercase text-slate-400 block">{field.label}</label>
                                    <input
                                      type="text"
                                      value={val ?? ''}
                                      onChange={(e) => {
                                        const updatedMetadata = { ...(activeShape.metadata ?? {}), [field.key]: e.target.value };
                                        const nextShapes = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: updatedMetadata } : s);
                                        setShapes(nextShapes);
                                        saveHistory(nextShapes);
                                      }}
                                      disabled={activeShape.locked}
                                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-805 outline-none focus:border-indigo-500 focus:bg-white transition"
                                    />
                                  </div>
                                );
                              }
                            })}
                          </div>
                        ) : (
                          <p className="text-[10px] text-slate-400 italic">No custom fields defined yet.</p>
                        )}
                      </div>

                      {/* Modular Section 5: Additional Notes */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 block">Additional Notes</label>
                        <textarea
                          rows={2}
                          value={activeShape.notes ?? ''}
                          onChange={(e) => {
                            const nextShapes = shapes.map(s => s.id === selectedShapeId ? { ...s, notes: e.target.value } : s);
                            setShapes(nextShapes);
                            saveHistory(nextShapes);
                          }}
                          disabled={activeShape.locked}
                          placeholder="Enter shape descriptions..."
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500"
                        />
                      </div>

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
                        onClick={() => setIsLeftDrawerOpen(true)}
                        className="py-2 px-3 border border-slate-200 hover:bg-slate-50 bg-white rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-700 cursor-pointer shadow-sm transition animate-none"
                      >
                        <FileJson className="h-3.5 w-3.5 text-indigo-650 font-bold" />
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
                  
                  <div className="bg-slate-50/50 p-4 border border-slate-200/80 rounded-2xl space-y-3">
                    <h3 className="text-xs font-black uppercase text-slate-850 tracking-wider">Export Format Guide</h3>
                    <p className="text-[11px] leading-relaxed text-slate-500 font-medium">
                      Generate fully standardized datasets suitable for AI computer vision training:
                    </p>
                    <ul className="text-[10px] space-y-1.5 text-slate-650 list-disc pl-4 font-medium">
                      <li><strong className="text-slate-850">COCO JSON</strong>: Full image annotations (bbox [x, y, w, h] + segments) keyed by class IDs. Ideal for object detection.</li>
                      <li><strong className="text-slate-850">LabelMe JSON</strong>: Standard drawing shapes format containing all custom polygon paths, rotations, and tags.</li>
                      <li><strong className="text-slate-855">YOLO Txt</strong>: Normalised centers and sizes `[class_id cx cy w h]` normalized to viewport dimensions.</li>
                    </ul>
                  </div>

                  {/* Universal download formats toolset */}
                  <div className="space-y-2 border-t border-slate-100 pt-4 shrink-0">
                    <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Export Dataset</h3>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={exportCOCO}
                        disabled={shapes.length === 0}
                        className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-extrabold text-slate-700 disabled:opacity-40 shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        COCO JSON
                      </button>
                      <button
                        onClick={exportLabelMe}
                        disabled={shapes.length === 0}
                        className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-extrabold text-slate-700 disabled:opacity-40 shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        LabelMe
                      </button>
                      <button
                        onClick={exportYOLO}
                        disabled={shapes.length === 0}
                        className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-extrabold text-slate-700 disabled:opacity-40 shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        YOLO Txt
                      </button>
                    </div>
                  </div>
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

      {/* Guidelines Modal Overlay */}
      {showGuidelinesModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl flex flex-col max-h-[90vh] overflow-y-auto space-y-4 font-sans text-slate-800">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-indigo-650 font-bold" />
                <h3 className="text-sm font-black uppercase text-slate-850 tracking-wider">Dataset Format Guidelines</h3>
              </div>
              <button 
                onClick={() => setShowGuidelinesModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Close Guidelines"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="space-y-4 text-xs leading-relaxed text-slate-600 font-medium">
              <p>
                Our resilient parser supports multiple common dataset formats. Even if your JSON coordinates are not in standard properties, the parser will dynamically read coordinates under keys like <code>bbox</code>, <code>box</code>, <code>rect</code>, <code>coords</code>, <code>points</code>, or direct bounds like <code>x, y, width, height</code>.
              </p>

              {/* COCO Format */}
              <div className="space-y-1.5 border border-slate-100 bg-slate-50/50 p-3 rounded-2xl">
                <h4 className="font-extrabold text-slate-850">1. COCO JSON Dataset Format</h4>
                <p className="text-[10px] text-slate-500 font-medium">
                  Standard format containing annotations, images, and categories arrays. Bboxes are read from <code>bbox: [x, y, w, h]</code>.
                </p>
                <pre className="p-2.5 bg-slate-900 text-slate-200 rounded-xl font-mono text-[9px] overflow-x-auto max-h-36">
{`{
  "images": [
    { "id": 1, "width": 800, "height": 600, "file_name": "sample.png" }
  ],
  "categories": [
    { "id": 1, "name": "object" }
  ],
  "annotations": [
    {
      "id": 1,
      "image_id": 1,
      "category_id": 1,
      "bbox": [100, 150, 200, 300],
      "attributes": {
        "confidence": 0.95,
        "occluded": true
      }
    }
  ]
}`}
                </pre>
              </div>

              {/* LabelMe Format */}
              <div className="space-y-1.5 border border-slate-100 bg-slate-50/50 p-3 rounded-2xl">
                <h4 className="font-extrabold text-slate-850">2. LabelMe JSON Format</h4>
                <p className="text-[10px] text-slate-500 font-medium">
                  Standard drawing shapes format containing shape types and nested coordinate points array.
                </p>
                <pre className="p-2.5 bg-slate-900 text-slate-200 rounded-xl font-mono text-[9px] overflow-x-auto max-h-36">
{`{
  "imagePath": "sample.png",
  "shapes": [
    {
      "label": "object",
      "shape_type": "rectangle",
      "points": [
        [100, 150],
        [300, 450]
      ]
    }
  ]
}`}
                </pre>
              </div>

              {/* Custom Flat format */}
              <div className="space-y-1.5 border border-slate-100 bg-slate-50/50 p-3 rounded-2xl">
                <h4 className="font-extrabold text-slate-850">3. Universal Flat / Resilient Format (Recommended)</h4>
                <p className="text-[10px] text-slate-500 font-medium">
                  A simple list of shapes. Extra custom fields like <code>difficulty</code> or <code>action</code> are automatically loaded as shape metadata.
                </p>
                <pre className="p-2.5 bg-slate-900 text-slate-200 rounded-xl font-mono text-[9px] overflow-x-auto max-h-36">
{`[
  {
    "type": "rectangle",
    "points": [100, 150, 200, 300],
    "category": "person",
    "difficulty": "medium",
    "occluded": true
  }
]`}
                </pre>
              </div>

              <div className="text-[10px] text-slate-500 italic font-bold">
                * Tip: The parser automatically registers any newly detected custom metadata fields into the property sidebar!
              </div>
            </div>
          </div>
        </div>
        )}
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
