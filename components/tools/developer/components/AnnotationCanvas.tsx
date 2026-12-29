import React, { useMemo, useEffect } from 'react';
import {
  Stage, Layer, Rect, Circle, Line, Arrow as KonvaArrow, Image as KonvaImage, Transformer, Group, RegularPolygon, Text
} from 'react-konva';
import { ZoomIn, ZoomOut, RotateCcw, Copy, Clipboard, ArrowUpToLine, ArrowDownToLine, Trash2, Eye, Lock } from 'lucide-react';
import { Category, Shape, hexToRgba } from '../utils/annotationTypes';

interface CanvasProps {
  canvasDimensions: { width: number; height: number };
  image: HTMLImageElement | null;
  imageSize: { width: number; height: number };
  shapes: Shape[];
  categories: Category[];
  selectedShapeId: string | null;
  selectedShapeIds: string[];
  selectShape: (id: string | null, isMulti?: boolean) => void;
  canvasMode: 'select' | 'pan' | 'rectangle' | 'circle' | 'triangle' | 'polygon' | 'line' | 'point' | 'freehand' | 'arrow' | 'text';
  setCanvasMode: (mode: any) => void;
  activeCategoryId: string;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  panX: number;
  setPanX: React.Dispatch<React.SetStateAction<number>>;
  panY: number;
  setPanY: React.Dispatch<React.SetStateAction<number>>;
  isPanning: boolean;
  setIsPanning: React.Dispatch<React.SetStateAction<boolean>>;
  panStart: { x: number; y: number };
  setPanStart: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  isSpacePressed: boolean;
  drawingPoints: number[];
  setDrawingPoints: React.Dispatch<React.SetStateAction<number[]>>;
  drawingStart: { x: number; y: number } | null;
  setDrawingStart: React.Dispatch<React.SetStateAction<{ x: number; y: number } | null>>;
  hoverPoint: { x: number; y: number } | null;
  setHoverPoint: React.Dispatch<React.SetStateAction<{ x: number; y: number } | null>>;
  showGrid: boolean;
  gridSize: number;
  confidenceFilter: number;
  hiddenCategories: Set<string>;
  layerSearch: string;
  hoveredShapeId: string | null;
  setHoveredShapeId: React.Dispatch<React.SetStateAction<string | null>>;
  contextMenu: { x: number; y: number; shapeId: string } | null;
  setContextMenu: React.Dispatch<React.SetStateAction<{ x: number; y: number; shapeId: string } | null>>;
  historyIndex: number;
  history: Shape[][];
  handleUndo: () => void;
  handleRedo: () => void;
  pages: string[];
  activePageIndex: number;
  setActivePageIndex: React.Dispatch<React.SetStateAction<number>>;
  pageShapes: Record<number, Shape[]>;
  duplicateSelected: () => void;
  copySelected: () => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  deleteActiveShape: () => void;
  setShapes: React.Dispatch<React.SetStateAction<Shape[]>>;
  saveHistory: (newShapes: Shape[]) => void;
  stageRef: React.RefObject<any>;
  transformerRef: React.RefObject<any>;
  selectedNodeRef: React.RefObject<any>;
}

export function AnnotationCanvas({
  canvasDimensions, image, imageSize, shapes, categories, selectedShapeId, selectedShapeIds,
  selectShape, canvasMode, setCanvasMode, activeCategoryId, zoom, setZoom, panX, setPanX, panY, setPanY,
  isPanning, setIsPanning, panStart, setPanStart, isSpacePressed, drawingPoints, setDrawingPoints,
  drawingStart, setDrawingStart, hoverPoint, setHoverPoint, showGrid, gridSize, confidenceFilter,
  hiddenCategories, hoveredShapeId, setHoveredShapeId, contextMenu, setContextMenu, historyIndex, history,
  handleUndo, handleRedo, pages, activePageIndex, setActivePageIndex, pageShapes, duplicateSelected,
  copySelected, bringToFront, sendToBack, deleteActiveShape, setShapes, saveHistory, stageRef,
  transformerRef, selectedNodeRef
}: CanvasProps) {
  
  // Snap value to grid cell size if grid overlay is checked
  const snapToGrid = (val: number) => {
    return showGrid ? Math.round(val / gridSize) * gridSize : val;
  };

  // Convert Stage position to local canvas coordinates
  const getLocalPointer = (stage: any) => {
    const pointer = stage.getPointerPosition();
    if (!pointer) return null;
    return {
      x: (pointer.x - panX) / zoom,
      y: (pointer.y - panY) / zoom
    };
  };

  const handleMouseDown = (e: any) => {
    const stage = e.target.getStage();
    const localCoord = getLocalPointer(stage);
    if (!localCoord) return;

    const isStageOrBg = e.target === stage || e.target.name() === 'bgImage';

    if (isSpacePressed || canvasMode === 'pan' || (canvasMode === 'select' && isStageOrBg)) {
      setIsPanning(true);
      const pointer = stage.getPointerPosition();
      setPanStart({ x: pointer.x - panX, y: pointer.y - panY });
      if (canvasMode === 'select' && isStageOrBg) {
        selectShape(null);
      }
      return;
    }

    if (canvasMode === 'select') return;

    // Check lock
    const activeShape = shapes.find(s => s.id === selectedShapeId);
    if (activeShape?.locked) return;

    const snapped = { x: snapToGrid(localCoord.x), y: snapToGrid(localCoord.y) };

    if (canvasMode === 'polygon') {
      if (drawingPoints.length >= 6) {
        const startX = drawingPoints[0];
        const startY = drawingPoints[1];
        const dist = Math.sqrt(Math.pow(localCoord.x - startX, 2) + Math.pow(localCoord.y - startY, 2));
        if (dist < 15 / zoom) {
          finishPolygon();
          return;
        }
      }
      setDrawingPoints(prev => [...prev, snapped.x, snapped.y]);
      setDrawingStart(snapped);
      return;
    }

    setDrawingStart(snapped);
    if (canvasMode === 'point') {
      const newShape: Shape = {
        // eslint-disable-next-line react-hooks/purity
        id: `point-${Date.now()}`,
        type: 'point',
        points: [snapped.x, snapped.y],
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
      setDrawingPoints([snapped.x, snapped.y]);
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

    const snapped = { x: snapToGrid(localCoord.x), y: snapToGrid(localCoord.y) };

    if (canvasMode === 'rectangle') {
      setDrawingPoints([drawingStart.x, drawingStart.y, snapped.x, snapped.y]);
    } else if (canvasMode === 'circle') {
      const radius = Math.sqrt(Math.pow(snapped.x - drawingStart.x, 2) + Math.pow(snapped.y - drawingStart.y, 2));
      setDrawingPoints([drawingStart.x, drawingStart.y, radius]);
    } else if (canvasMode === 'triangle') {
      setDrawingPoints([drawingStart.x, drawingStart.y, snapped.x, snapped.y]);
    } else if (canvasMode === 'line') {
      setDrawingPoints([drawingStart.x, drawingStart.y, snapped.x, snapped.y]);
    } else if (canvasMode === 'freehand') {
      setDrawingPoints(prev => [...prev, snapped.x, snapped.y]);
    } else if (canvasMode === 'arrow') {
      setDrawingPoints([drawingStart.x, drawingStart.y, snapped.x, snapped.y]);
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

    if (canvasMode === 'polygon') return;

    let finalizedShape: Shape | null = null;
    const id = `${canvasMode}-${Date.now()}`;

    if (canvasMode === 'rectangle' && drawingPoints.length === 4) {
      const x = Math.min(drawingPoints[0], drawingPoints[2]);
      const y = Math.min(drawingPoints[1], drawingPoints[3]);
      const w = Math.abs(drawingPoints[0] - drawingPoints[2]);
      const h = Math.abs(drawingPoints[1] - drawingPoints[3]);
      if (w > 2 && h > 2) {
        finalizedShape = {
          id, type: 'rectangle', points: [x, y, w, h], categoryId: activeCategoryId, confidence: 1.0, visible: true, locked: false
        };
      }
    } else if (canvasMode === 'circle' && drawingPoints.length === 3) {
      const radius = drawingPoints[2];
      if (radius > 2) {
        finalizedShape = {
          id, type: 'circle', points: [...drawingPoints], categoryId: activeCategoryId, confidence: 1.0, visible: true, locked: false
        };
      }
    } else if (canvasMode === 'triangle' && drawingPoints.length === 4) {
      const x = Math.min(drawingPoints[0], drawingPoints[2]);
      const y = Math.min(drawingPoints[1], drawingPoints[3]);
      const w = Math.abs(drawingPoints[0] - drawingPoints[2]);
      const h = Math.abs(drawingPoints[1] - drawingPoints[3]);
      if (w > 2 && h > 2) {
        finalizedShape = {
          id, type: 'triangle', points: [x, y, w, h], categoryId: activeCategoryId, confidence: 1.0, visible: true, locked: false
        };
      }
    } else if (canvasMode === 'line' && drawingPoints.length === 4) {
      finalizedShape = {
        id, type: 'line', points: [...drawingPoints], categoryId: activeCategoryId, confidence: 1.0, visible: true, locked: false
      };
    } else if (canvasMode === 'freehand' && drawingPoints.length >= 6) {
      const step = Math.max(2, Math.floor(drawingPoints.length / 200));
      const simplified: number[] = [];
      for (let i = 0; i + 1 < drawingPoints.length; i += step * 2) {
        simplified.push(drawingPoints[i], drawingPoints[i + 1]);
      }
      if (simplified.length >= 6) {
        finalizedShape = {
          id, type: 'freehand', points: simplified, categoryId: activeCategoryId, confidence: 1.0, visible: true, locked: false
        };
      }
    } else if (canvasMode === 'arrow' && drawingPoints.length === 4) {
      finalizedShape = {
        id, type: 'arrow', points: [...drawingPoints], categoryId: activeCategoryId, confidence: 1.0, visible: true, locked: false
      };
    }

    if (finalizedShape) {
      const nextShapes = [...shapes, finalizedShape];
      setShapes(nextShapes);
      selectShape(finalizedShape.id);
      saveHistory(nextShapes);
    }

    setDrawingStart(null);
    setDrawingPoints([]);
    setCanvasMode('select');
  };

  const finishPolygon = () => {
    if (drawingPoints.length >= 6) {
      let cleanedPoints: number[] = [];
      for (let i = 0; i < drawingPoints.length; i += 2) {
        const x = drawingPoints[i];
        const y = drawingPoints[i + 1];
        if (cleanedPoints.length > 0) {
          const lastX = cleanedPoints[cleanedPoints.length - 2];
          const lastY = cleanedPoints[cleanedPoints.length - 1];
          if (Math.abs(x - lastX) < 1e-4 && Math.abs(y - lastY) < 1e-4) continue;
        }
        cleanedPoints.push(x, y);
      }
      if (cleanedPoints.length >= 6) {
        const id = `polygon-${Date.now()}`;
        const finalizedShape: Shape = {
          id, type: 'polygon', points: cleanedPoints, categoryId: activeCategoryId, confidence: 1.0, visible: true, locked: false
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

  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const scaleBy = 1.08;
    const oldScale = zoom;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - panX) / oldScale,
      y: (pointer.y - panY) / oldScale
    };

    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clampedScale = Math.min(Math.max(newScale, 0.15), 10);

    setZoom(clampedScale);

    if (imageSize.width && imageSize.height) {
      const w = canvasDimensions.width;
      const h = canvasDimensions.height;
      let nextPanX = pointer.x - mousePointTo.x * clampedScale;
      let nextPanY = pointer.y - mousePointTo.y * clampedScale;

      if (imageSize.width * clampedScale < w) nextPanX = (w - imageSize.width * clampedScale) / 2;
      if (imageSize.height * clampedScale < h) nextPanY = (h - imageSize.height * clampedScale) / 2;

      setPanX(nextPanX);
      setPanY(nextPanY);
    } else {
      setPanX(pointer.x - mousePointTo.x * clampedScale);
      setPanY(pointer.y - mousePointTo.y * clampedScale);
    }
  };

  const handleZoomIncrement = (factor: number) => {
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

        if (imageSize.width * nextZoom < w) nextPanX = (w - imageSize.width * nextZoom) / 2;
        if (imageSize.height * nextZoom < h) nextPanY = (h - imageSize.height * nextZoom) / 2;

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
      const w = Math.max(5, node.width() * scaleX);
      const h = Math.max(5, node.height() * scaleY);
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

      updatedPoints = shape.points.map((p, idx) => {
        return idx % 2 === 0 ? p * scaleX + dx : p * scaleY + dy;
      });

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

  const handleVertexDrag = (vertexIdx: number, shape: Shape, e: any) => {
    const node = e.target;
    const nextX = node.x();
    const nextY = node.y();

    const nextPoints = [...shape.points];
    nextPoints[vertexIdx * 2] = nextX;
    nextPoints[vertexIdx * 2 + 1] = nextY;

    const nextShapes = shapes.map(s => s.id === shape.id ? { ...s, points: nextPoints } : s);
    setShapes(nextShapes);
  };

  const handleVertexDragEnd = (shape: Shape) => {
    saveHistory(shapes);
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

  // Selected polygon logic
  const activeShape = useMemo(() => shapes.find(s => s.id === selectedShapeId), [shapes, selectedShapeId]);

  return (
    <div className="flex-1 flex items-center justify-center overflow-auto p-4 select-none relative">
      {/* Floating Canvas Zoom Controls */}
      <div className="absolute right-4 bottom-4 flex flex-col items-center bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-lg rounded-2xl p-1.5 gap-1.5 z-30 select-none hover:shadow-xl transition-all dark:bg-slate-900 dark:border-slate-800">
        <button
          onClick={() => handleZoomIncrement(1.15)}
          className="p-2 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-700 transition cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-200/30 dark:hover:bg-slate-800 dark:text-slate-300"
          title="Zoom In"
        >
          <ZoomIn className="h-4.5 w-4.5" />
        </button>
        <span className="text-[10px] font-mono font-bold text-slate-800 bg-slate-50 border border-slate-200 px-1.5 py-0.5 min-w-11 text-center select-none shadow-inner dark:text-slate-200 dark:bg-slate-950/40 dark:border-slate-800">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => handleZoomIncrement(0.85)}
          className="p-2 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-700 transition cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-200/30 dark:hover:bg-slate-800 dark:text-slate-300"
          title="Zoom Out"
        >
          <ZoomOut className="h-4.5 w-4.5" />
        </button>
        <div className="w-full border-t border-slate-200/80 my-0.5 dark:border-slate-800" />
        <button
          onClick={handleResetZoom}
          className="p-2 hover:bg-slate-100 active:bg-slate-200 rounded-xl text-slate-500 hover:text-indigo-650 transition cursor-pointer flex items-center justify-center border border-transparent hover:border-slate-200/30 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-indigo-400"
          title="Reset Zoom"
        >
          <RotateCcw className="h-4.5 w-4.5" />
        </button>
      </div>

      {pages.length > 0 && image ? (
        <div className="relative">
          <Stage
            ref={stageRef}
            width={canvasDimensions.width}
            height={canvasDimensions.height}
            onMouseDown={(e: any) => {
              if (e.target === e.target.getStage()) setContextMenu(null);
              handleMouseDown(e);
            }}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onWheel={handleWheel}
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
                        stroke="#cbd5e1"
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
                        stroke="#cbd5e1"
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
                  const strokeWidth = Math.min(5, Math.max(0.5, (baseWidth + (isSelected ? 1.5 : 0)) / zoom));

                  const conf = s.confidence ?? 1.0;
                  const fillAlpha = conf * (isSelected ? 0.30 : 0.10);

                  const onContextMenu = (e: any) => {
                    e.evt.preventDefault();
                    const stage = e.target.getStage();
                    const pointer = stage?.getPointerPosition();
                    if (pointer) {
                      setContextMenu({ x: pointer.x, y: pointer.y, shapeId: s.id });
                      selectShape(s.id);
                    }
                  };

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

                  const handleClick = (e: any) => {
                    if (canvasMode === 'select') {
                      e.cancelBubble = true;
                      selectShape(s.id);
                      selectedNodeRef.current = e.target;
                    }
                  };

                  // Floating Labels drawn directly in canvas (P1 Improvement)
                  const labelText = `${cat?.name || 'object'}${s.confidence ? ` (${Math.round(s.confidence * 100)}%)` : ''}`;
                  const renderLabel = (lx: number, ly: number) => {
                    return (
                      <Group key={`label-${s.id}`} listening={false}>
                        <Text
                          x={lx}
                          y={ly - 16 / zoom}
                          text={labelText}
                          fontSize={11 / zoom}
                          fill={strokeColor}
                          fontStyle="bold"
                        />
                      </Group>
                    );
                  };

                  if (s.type === 'rectangle' && s.points.length === 4) {
                    return (
                      <Group key={s.id}>
                        <Rect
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
                          onClick={handleClick}
                          onTap={handleClick}
                        />
                        {(isSelected || hoveredShapeId === s.id) && renderLabel(s.points[0], s.points[1])}
                      </Group>
                    );
                  }

                  if (s.type === 'circle' && s.points.length === 3) {
                    return (
                      <Group key={s.id}>
                        <Circle
                          id={s.id}
                          x={s.points[0]}
                          y={s.points[1]}
                          radius={s.points[2]}
                          rotation={s.rotation || 0}
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          fill={hexToRgba(strokeColor, isSelected ? 0.25 : 0.08)}
                          draggable={canvasMode === 'select' && !s.locked}
                          onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                          onDragEnd={handleTransform}
                          onTransformEnd={handleTransform}
                          onMouseEnter={onMouseEnter}
                          onMouseLeave={onMouseLeave}
                          onContextMenu={onContextMenu}
                          onClick={handleClick}
                          onTap={handleClick}
                        />
                        {(isSelected || hoveredShapeId === s.id) && renderLabel(s.points[0] - s.points[2], s.points[1] - s.points[2])}
                      </Group>
                    );
                  }

                  if (s.type === 'triangle' && s.points.length === 4) {
                    return (
                      <Group key={s.id}>
                        <RegularPolygon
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
                          onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                          onDragEnd={handleTransform}
                          onTransformEnd={handleTransform}
                          onMouseEnter={onMouseEnter}
                          onMouseLeave={onMouseLeave}
                          onContextMenu={onContextMenu}
                          onClick={handleClick}
                          onTap={handleClick}
                        />
                        {(isSelected || hoveredShapeId === s.id) && renderLabel(s.points[0], s.points[1])}
                      </Group>
                    );
                  }

                  if (s.type === 'line' && s.points.length === 4) {
                    return (
                      <Group key={s.id}>
                        <Line
                          id={s.id}
                          x={0}
                          y={0}
                          points={[s.points[0], s.points[1], s.points[2], s.points[3]]}
                          rotation={s.rotation || 0}
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          draggable={canvasMode === 'select' && !s.locked}
                          onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                          onDragEnd={handleTransform}
                          onTransformEnd={handleTransform}
                          onMouseEnter={onMouseEnter}
                          onMouseLeave={onMouseLeave}
                          onContextMenu={onContextMenu}
                          onClick={handleClick}
                          onTap={handleClick}
                        />
                        {(isSelected || hoveredShapeId === s.id) && renderLabel(s.points[0], s.points[1])}
                      </Group>
                    );
                  }

                  if (s.type === 'polygon' && s.points.length >= 6) {
                    return (
                      <Group key={s.id}>
                        <Line
                          id={s.id} x={0} y={0}
                          points={s.points}
                          rotation={s.rotation || 0}
                          stroke={strokeColor} strokeWidth={strokeWidth}
                          fill={hexToRgba(strokeColor, fillAlpha)}
                          closed={true}
                          draggable={canvasMode === 'select' && !s.locked}
                          onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                          onDragEnd={handleTransform} onTransformEnd={handleTransform}
                          onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onContextMenu={onContextMenu}
                          onClick={handleClick} onTap={handleClick}
                        />
                        {(isSelected || hoveredShapeId === s.id) && renderLabel(s.points[0], s.points[1])}
                        
                        {/* Draggable Polygon Vertices (P1 Improvement) */}
                        {isSelected && !s.locked && Array.from({ length: s.points.length / 2 }).map((_, vIdx) => (
                          <Circle
                            key={`vertex-${s.id}-${vIdx}`}
                            x={s.points[vIdx * 2]}
                            y={s.points[vIdx * 2 + 1]}
                            radius={5 / zoom}
                            fill="#ffffff"
                            stroke="#ef4444"
                            strokeWidth={1.5 / zoom}
                            draggable
                            onDragMove={(e) => handleVertexDrag(vIdx, s, e)}
                            onDragEnd={() => handleVertexDragEnd(s)}
                          />
                        ))}
                      </Group>
                    );
                  }

                  if (s.type === 'freehand' && s.points.length >= 6) {
                    return (
                      <Group key={s.id}>
                        <Line
                          id={s.id} x={0} y={0}
                          points={s.points}
                          tension={0.4}
                          stroke={strokeColor} strokeWidth={strokeWidth}
                          fill={hexToRgba(strokeColor, fillAlpha)}
                          closed={true}
                          draggable={canvasMode === 'select' && !s.locked}
                          onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                          onDragEnd={handleTransform} onTransformEnd={handleTransform}
                          onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onContextMenu={onContextMenu}
                          onClick={handleClick} onTap={handleClick}
                        />
                        {(isSelected || hoveredShapeId === s.id) && renderLabel(s.points[0], s.points[1])}
                      </Group>
                    );
                  }

                  if (s.type === 'arrow' && s.points.length === 4) {
                    return (
                      <Group key={s.id}>
                        <KonvaArrow
                          id={s.id} x={0} y={0}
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
                          onClick={handleClick} onTap={handleClick}
                        />
                        {(isSelected || hoveredShapeId === s.id) && renderLabel(s.points[0], s.points[1])}
                      </Group>
                    );
                  }

                  if (s.type === 'point' && s.points.length === 2) {
                    return (
                      <Group key={s.id}>
                        <Circle
                          id={s.id} x={s.points[0]} y={s.points[1]}
                          radius={6 / zoom}
                          rotation={s.rotation || 0}
                          fill={strokeColor} stroke="#ffffff" strokeWidth={1.5 / zoom}
                          draggable={canvasMode === 'select' && !s.locked}
                          onDragStart={(e) => { selectShape(s.id); selectedNodeRef.current = e.target; }}
                          onDragEnd={handleTransform} onTransformEnd={handleTransform}
                          onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onContextMenu={onContextMenu}
                          onClick={handleClick} onTap={handleClick}
                        />
                        {(isSelected || hoveredShapeId === s.id) && renderLabel(s.points[0], s.points[1])}
                      </Group>
                    );
                  }

                  return null;
                })}
              </Group>

              {/* Drawing Guides Layer */}
              <Group>
                {(() => {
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
                      {canvasMode === 'freehand' && drawingPoints.length >= 4 && (
                        <Line points={drawingPoints} stroke="#ef4444" strokeWidth={gSW} tension={0.4} opacity={0.7} />
                      )}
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

              {/* Transform Node Overlay */}
              {canvasMode === 'select' && selectedShapeId && (() => {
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
                  />
                );
              })()}
            </Layer>
          </Stage>

          {/* Hover Tooltip overlay */}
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
                <div className="font-bold text-white truncate">{hc?.name || 'Unknown'}</div>
                <div className="text-slate-400 font-medium capitalize">{hs.type} &bull; {Math.round((hs.confidence ?? 1) * 100)}% conf</div>
                {hs.tags && hs.tags.length > 0 && <div className="text-slate-500 mt-0.5 truncate dark:text-slate-400">{hs.tags.join(', ')}</div>}
              </div>
            );
          })()}

          {/* Right-click Context Menu */}
          {contextMenu && (() => {
            const cs = shapes.find(s => s.id === contextMenu.shapeId);
            return (
              <div
                className="absolute z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl py-1.5 w-52 text-xs dark:bg-slate-900 dark:border-slate-800"
                style={{ left: contextMenu.x, top: contextMenu.y }}
              >
                {[
                  { label: 'Duplicate', icon: Copy, action: () => { selectShape(contextMenu.shapeId); duplicateSelected(); setContextMenu(null); } },
                  { label: 'Copy', icon: Clipboard, action: () => { selectShape(contextMenu.shapeId); copySelected(); setContextMenu(null); } },
                ].map(item => (
                  <button key={item.label} onClick={item.action} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 cursor-pointer transition rounded-lg mx-1 dark:hover:bg-indigo-950/40 dark:text-slate-300 dark:hover:text-indigo-300" style={{width: 'calc(100% - 8px)'}}>
                    <item.icon className="h-3.5 w-3.5" />{item.label}
                  </button>
                ))}
                <div className="border-t border-slate-100 my-1 dark:border-slate-800" />
                <button onClick={() => { bringToFront(contextMenu.shapeId); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 text-slate-650 cursor-pointer transition rounded-lg mx-1 dark:hover:bg-slate-800 dark:text-slate-400" style={{width: 'calc(100% - 8px)'}}>
                  <ArrowUpToLine className="h-3.5 w-3.5" />Bring to Front
                </button>
                <button onClick={() => { sendToBack(contextMenu.shapeId); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 text-slate-650 cursor-pointer transition rounded-lg mx-1 dark:hover:bg-slate-800 dark:text-slate-400" style={{width: 'calc(100% - 8px)'}}>
                  <ArrowDownToLine className="h-3.5 w-3.5" />Send to Back
                </button>
                {cs && (
                  <>
                    <div className="border-t border-slate-100 my-1 dark:border-slate-800" />
                    <button onClick={() => { setShapes(prev => prev.map(s => s.id === contextMenu.shapeId ? {...s, visible: !s.visible} : s)); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 text-slate-600 cursor-pointer transition rounded-lg mx-1 dark:hover:bg-slate-800 dark:text-slate-400" style={{width: 'calc(100% - 8px)'}}>
                      <Eye className="h-3.5 w-3.5" />{cs.visible === false ? 'Show' : 'Hide'}
                    </button>
                    <button onClick={() => { setShapes(prev => prev.map(s => s.id === contextMenu.shapeId ? {...s, locked: !s.locked} : s)); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-slate-50 text-slate-600 cursor-pointer transition rounded-lg mx-1 dark:hover:bg-slate-800 dark:text-slate-400" style={{width: 'calc(100% - 8px)'}}>
                      <Lock className="h-3.5 w-3.5" />{cs.locked ? 'Unlock' : 'Lock'}
                    </button>
                    <div className="border-t border-slate-100 my-1 dark:border-slate-800" />
                    <button onClick={() => { selectShape(contextMenu.shapeId); deleteActiveShape(); setContextMenu(null); }} className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-rose-50 text-rose-600 cursor-pointer transition rounded-lg mx-1 dark:hover:bg-rose-950/60 dark:text-rose-400" style={{width: 'calc(100% - 8px)'}}>
                      <Trash2 className="h-3.5 w-3.5" />Delete
                    </button>
                  </>
                )}
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-12 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3 dark:bg-slate-900 dark:border-slate-800">
          <div className="h-8 w-8 border-4 border-indigo-650 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-slate-500 font-bold dark:text-slate-400">Rendering canvas viewport...</span>
        </div>
      )}
    </div>
  );
}
