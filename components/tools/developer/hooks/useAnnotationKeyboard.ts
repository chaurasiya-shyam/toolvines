import { useEffect, useRef, useState } from 'react';
import { Shape, Category } from '../utils/annotationTypes';

interface KeyboardProps {
  canvasMode: string;
  setCanvasMode: (mode: any) => void;
  selectedShapeId: string | null;
  selectedShapeIds: string[];
  shapes: Shape[];
  categories: Category[];
  activeCategoryId: string;
  setActiveCategoryId: (id: string) => void;
  clipboard: Shape[];
  historyIndex: number;
  history: Shape[][];
  setDrawingPoints: (pts: number[]) => void;
  setDrawingStart: (start: any) => void;
  setContextMenu: (menu: any) => void;
  setIsSpacePressed: (pressed: boolean) => void;
  handleUndo: () => void;
  handleRedo: () => void;
  selectAll: () => void;
  copySelected: () => void;
  pasteShapes: () => void;
  duplicateSelected: () => void;
  deleteActiveShape: () => void;
  finishPolygon: () => void;
  setStatusMessage: (msg: string | null) => void;
  setShowShortcutModal: (show: boolean) => void;
  // Zoom & nudge precision helpers
  zoom: number;
  setZoom: (zoom: number) => void;
  setPanX: (x: number | ((p: number) => number)) => void;
  setPanY: (y: number | ((p: number) => number)) => void;
  imageSize: { width: number; height: number };
  canvasDimensions: { width: number; height: number };
  setShapes: (shapes: Shape[] | ((prev: Shape[]) => Shape[])) => void;
  saveHistory: (shapes: Shape[]) => void;
}

export function useAnnotationKeyboard({
  canvasMode, setCanvasMode,
  selectedShapeId, selectedShapeIds, shapes, categories,
  activeCategoryId, setActiveCategoryId,
  clipboard, historyIndex, history,
  setDrawingPoints, setDrawingStart, setContextMenu,
  setIsSpacePressed,
  handleUndo, handleRedo,
  selectAll, copySelected, pasteShapes, duplicateSelected, deleteActiveShape,
  finishPolygon, setStatusMessage, setShowShortcutModal,
  zoom, setZoom, setPanX, setPanY, imageSize, canvasDimensions,
  setShapes, saveHistory
}: KeyboardProps) {
  const shiftPressedRef = useRef<boolean>(false);
  const [shiftPressed, setShiftPressedState] = useState(false);

  const setShiftPressed = (val: boolean) => {
    shiftPressedRef.current = val;
    setShiftPressedState(val);
  };

  // Precision nudging helper
  const nudgeSelected = (dx: number, dy: number) => {
    if (selectedShapeIds.length === 0) return;
    const nextShapes = shapes.map(s => {
      if (selectedShapeIds.includes(s.id) && !s.locked) {
        let nextPoints = [...s.points];
        if (s.type === 'rectangle' || s.type === 'circle' || s.type === 'triangle' || s.type === 'line' || s.type === 'point' || s.type === 'arrow') {
          // Points formatting depends on shape type
          if (s.type === 'rectangle' || s.type === 'triangle') {
            nextPoints[0] += dx;
            nextPoints[1] += dy;
          } else if (s.type === 'circle') {
            nextPoints[0] += dx;
            nextPoints[1] += dy;
          } else if (s.type === 'point') {
            nextPoints[0] += dx;
            nextPoints[1] += dy;
          } else {
            // Line or arrow: adjust all coordinate pairs
            nextPoints = nextPoints.map((p, idx) => idx % 2 === 0 ? p + dx : p + dy);
          }
        } else if (s.type === 'polygon' || s.type === 'freehand') {
          nextPoints = nextPoints.map((p, idx) => idx % 2 === 0 ? p + dx : p + dy);
        }
        return {
          ...s,
          points: nextPoints.map(p => Math.round(p * 100) / 100)
        };
      }
      return s;
    });
    setShapes(nextShapes);
    saveHistory(nextShapes);
  };

  // Zoom incremental helpers
  const handleZoomIncrement = (factor: number) => {
    const nextZoom = Math.min(Math.max(zoom * factor, 0.15), 10);
    if (imageSize.width && imageSize.height) {
      const w = canvasDimensions.width;
      const h = canvasDimensions.height;
      const centerX = w / 2;
      const centerY = h / 2;

      setPanX(prevPanX => {
        const mousePointToX = (centerX - prevPanX) / zoom;
        let nextPanX = centerX - mousePointToX * nextZoom;
        if (imageSize.width * nextZoom < w) {
          nextPanX = (w - imageSize.width * nextZoom) / 2;
        }
        return nextPanX;
      });

      setPanY(prevPanY => {
        const mousePointToY = (centerY - prevPanY) / zoom;
        let nextPanY = centerY - mousePointToY * nextZoom;
        if (imageSize.height * nextZoom < h) {
          nextPanY = (h - imageSize.height * nextZoom) / 2;
        }
        return nextPanY;
      });
      setZoom(nextZoom);
    }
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') shiftPressedRef.current = true;

      const activeEl = document.activeElement?.tagName;
      if (activeEl === 'INPUT' || activeEl === 'TEXTAREA' || activeEl === 'SELECT') return;

      if (e.key === ' ') {
        e.preventDefault();
        setIsSpacePressed(true);
        return;
      }

      // Keyboard arrow precision nudges
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        if (e.key === 'ArrowLeft') nudgeSelected(-step, 0);
        if (e.key === 'ArrowRight') nudgeSelected(step, 0);
        if (e.key === 'ArrowUp') nudgeSelected(0, -step);
        if (e.key === 'ArrowDown') nudgeSelected(0, step);
        return;
      }

      // Zoom hotkeys
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIncrement(1.15);
        return;
      }
      if (e.key === '-') {
        e.preventDefault();
        handleZoomIncrement(0.85);
        return;
      }
      if (e.key === '0' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleResetZoom();
        return;
      }

      // Ctrl / Cmd shortcuts
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') { e.preventDefault(); handleUndo(); return; }
        if (e.key === 'y' || (e.shiftKey && e.key === 'Z')) { e.preventDefault(); handleRedo(); return; }
        if (e.key === 'a') { e.preventDefault(); selectAll(); return; }
        if (e.key === 'c') { e.preventDefault(); copySelected(); return; }
        if (e.key === 'v') { e.preventDefault(); pasteShapes(); return; }
        if (e.key === 'd') { e.preventDefault(); duplicateSelected(); return; }
        if (e.key === 's') {
          e.preventDefault();
          setStatusMessage('All changes auto-saved ✓');
          setTimeout(() => setStatusMessage(null), 2000);
          return;
        }
        return;
      }

      // Number keys 1-9 switch label classes
      if (/^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key) - 1;
        if (categories[idx]) {
          setActiveCategoryId(categories[idx].id);
          setStatusMessage(`Active class: ${categories[idx].name}`);
          setTimeout(() => setStatusMessage(null), 1200);
        }
        return;
      }

      // Toggle shortcuts / guide
      if (e.key === '?') { setShowShortcutModal(true); return; }

      // Tools switches
      const keyLower = e.key.toLowerCase();
      if (keyLower === 'v') setCanvasMode('select');
      if (keyLower === 'h') setCanvasMode('select');
      if (keyLower === 'r') setCanvasMode('rectangle');
      if (keyLower === 'c') setCanvasMode('circle');
      if (keyLower === 't') setCanvasMode('triangle');
      if (keyLower === 'l') setCanvasMode('line');
      if (keyLower === 'p') setCanvasMode('polygon');
      if (keyLower === 'f') setCanvasMode('freehand');
      if (keyLower === 'w') setCanvasMode('arrow');

      if (e.key === 'Delete' || e.key === 'Backspace') deleteActiveShape();

      if (e.key === 'Escape') {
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
      if (e.key === 'Shift') setShiftPressed(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    selectedShapeId, selectedShapeIds, shapes, canvasMode, categories, clipboard, zoom, imageSize, canvasDimensions,
    handleUndo, handleRedo, selectAll, copySelected, pasteShapes, duplicateSelected, deleteActiveShape, finishPolygon
  ]);

  return { shiftPressed };
}
