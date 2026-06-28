'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Stage, Layer, Rect, Circle, Ellipse, Star, Arrow, Line, Text, Image as KonvaImage, Transformer } from 'react-konva';
import { CanvasElement, ElementStyles } from '@/lib/studio/types';
import { getAdjustedElements } from '@/lib/studio/registry';
import { getSymbolSvg } from './symbol-helper';

interface CanvasStageProps {
  toolId: string;
  elements: CanvasElement[];
  formData: Record<string, any>;
  selectedIds: string[];
  onSelect: (ids: string[]) => void;
  lang: 'en' | 'hi' | 'bilingual';
  width: number;
  height: number;
  pageCount?: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  panX: number;
  panY: number;
  onPanChange: (x: number, y: number) => void;
  onUpdateElementStyles: (
    idOrUpdates: string | { id: string; styles: Partial<ElementStyles> }[],
    styles?: Partial<ElementStyles>
  ) => void;
  resetTrigger?: number;
}

// Helper to resolve localized text strings (splits by ' / ')
function resolveLocalizedText(text: string, lang: 'en' | 'hi' | 'bilingual'): string {
  if (!text) return '';
  if (!text.includes(' / ')) return text;
  const parts = text.split(' / ');
  if (lang === 'en') return parts[0].trim();
  if (lang === 'hi') return parts[1]?.trim() ?? parts[0].trim();
  return text; // Bilingual
}

export default function CanvasStage({
  toolId,
  elements,
  formData,
  selectedIds,
  onSelect,
  lang,
  width,
  height,
  pageCount = 1,
  zoom,
  onZoomChange,
  panX,
  panY,
  onPanChange,
  onUpdateElementStyles,
  resetTrigger = 0
}: CanvasStageProps) {
  const stageRef = useRef<any>(null);
  const transformerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [images, setImages] = useState<Record<string, HTMLImageElement>>({});
  const [snapLines, setSnapLines] = useState<{ x?: number; y?: number }[]>([]);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [dragStartPos, setDragStartPos] = useState<Record<string, { x: number; y: number }>>({});

  const adjustedElements = getAdjustedElements(toolId, elements, formData, width, height);

  // ResizeObserver to track container actual dimensions
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Centering logic when template dimensions, reset trigger or container size changes
  useEffect(() => {
    if (containerSize.width === 0 || containerSize.height === 0) return;
    
    // Fit template width/height to container with padding
    const zoomX = (containerSize.width - 80) / width;
    const zoomY = (containerSize.height - 80) / height;
    const fitZoom = Math.min(zoomX, zoomY, 1.0);
    // Clamp zoom to prevent extremely small sizes
    const clampedZoom = Math.max(0.15, fitZoom);

    const px = (containerSize.width - width * clampedZoom) / 2;
    const py = (containerSize.height - height * clampedZoom) / 2;

    onZoomChange(clampedZoom);
    onPanChange(px, py);
  }, [width, height, resetTrigger, containerSize.width, containerSize.height]);

  // Load photos & image assets & SVG symbols
  useEffect(() => {
    adjustedElements.forEach(el => {
      let src = el.src || '';
      
      // If photoUrl is bound, load from formData
      if (el.bindKey && el.type === 'image') {
        src = formData[el.bindKey] || '';
      }

      // Check if text element represents a vector symbol to load
      if (el.type === 'text') {
        let displayText = el.text || '';
        if (el.bindKey) {
          const boundVal = formData[el.bindKey] ?? '';
          displayText = resolveLocalizedText(boundVal, lang);
        }
        const cleanSymbol = displayText.trim().replace(/[\ufe0f\ufe0e]/g, '');
        if (cleanSymbol === 'ganesha' || cleanSymbol === 'गणेश' || ['🕉', '🪔', '🔱', '🚩', '🌺', '🙏', '✨', '❤️', '🌸', '💼', '📱', '⚪', '💠', '🔷', '❖', '✦'].includes(cleanSymbol)) {
          const fill = el.styles.fill || '#000000';
          const svgKey = `symbol-${cleanSymbol}-${fill}`;
          if (!images[svgKey]) {
            const svgString = getSymbolSvg(cleanSymbol, fill);
            const img = new window.Image();
            const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            img.onload = () => {
              URL.revokeObjectURL(url);
              setImages(prev => ({ ...prev, [svgKey]: img }));
            };
            img.src = url;
          }
          return;
        }
      }

      if (src && !images[src]) {
        const img = new window.Image();
        img.src = src;
        img.onload = () => {
          setImages(prev => ({ ...prev, [src]: img }));
        };
      }
    });
  }, [adjustedElements, formData, images, lang]);

  // Keep transformer selection aligned
  useEffect(() => {
    if (transformerRef.current) {
      const stage = stageRef.current;
      if (!stage) return;

      const nodes = selectedIds
        .map(id => stage.findOne(`#node-${id}`))
        .filter(Boolean);

      if (typeof transformerRef.current.nodes === 'function') {
        transformerRef.current.nodes(nodes);
      }
      if (typeof transformerRef.current.getLayer === 'function') {
        const layer = transformerRef.current.getLayer();
        if (layer && typeof layer.batchDraw === 'function') {
          layer.batchDraw();
        }
      }
    }
  }, [selectedIds, elements]);

  // Handle stage selection / click
  const handleStageClick = (e: any) => {
    // If click on background or empty area, clear selection
    if (e.target === stageRef.current || e.target.name() === 'Background') {
      onSelect([]);
      return;
    }

    // Check if clicked element is part of selection
    const id = e.target.id().replace('node-', '');
    if (id) {
      // Toggle selection with Shift key
      if (e.evt.shiftKey) {
        if (selectedIds.includes(id)) {
          onSelect(selectedIds.filter(selectedId => selectedId !== id));
        } else {
          onSelect([...selectedIds, id]);
        }
      } else {
        onSelect([id]);
      }
    }
  };

  const handleStageDblClick = (e: any) => {
    if (e.target === stageRef.current || e.target.name() === 'Background') return;

    const id = e.target.id().replace('node-', '');
    if (!id) return;

    const el = elements.find(item => item.id === id);
    if (el && el.type === 'text') {
      if (!el.bindKey || el.id.startsWith('custom-')) {
        const currentVal = el.styles.text || '';
        const newVal = window.prompt('Edit custom text value / पाठ संपादित करें:', currentVal);
        if (newVal !== null) {
          onUpdateElementStyles(id, { text: newVal });
        }
      }
    }
  };

  // Zooming via mouse wheel
  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const scaleBy = 1.05;
    const oldScale = zoom;
    const pointer = stage.getPointerPosition();

    const mousePointTo = {
      x: (pointer.x - panX) / oldScale,
      y: (pointer.y - panY) / oldScale,
    };

    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    const clampedScale = Math.min(Math.max(newScale, 0.1), 5);

    onZoomChange(clampedScale);
    onPanChange(
      pointer.x - mousePointTo.x * clampedScale,
      pointer.y - mousePointTo.y * clampedScale
    );
  };

  const handleDragStart = (e: any, id: string) => {
    if (selectedIds.includes(id)) {
      const positions: Record<string, { x: number; y: number }> = {};
      selectedIds.forEach(selId => {
        const foundEl = elements.find(el => el.id === selId);
        if (foundEl) {
          positions[selId] = {
            x: foundEl.styles.x,
            y: foundEl.styles.y
          };
        }
      });
      setDragStartPos(positions);
    } else {
      onSelect([id]);
      const foundEl = elements.find(el => el.id === id);
      if (foundEl) {
        setDragStartPos({
          [id]: {
            x: foundEl.styles.x,
            y: foundEl.styles.y
          }
        });
      }
    }
  };

  // Snapping logic during drag
  const handleDragMove = (e: any, draggedId: string) => {
    const stage = stageRef.current;
    if (!stage) return;

    const dragNode = e.target;
    const dragRect = dragNode.getClientRect();

    const GUIDELINE_OFFSET = 5; // Pixels distance to snap
    const verticalLines: number[] = [];
    const horizontalLines: number[] = [];

    // Find boundaries of all other elements
    adjustedElements.forEach(el => {
      if (el.id === draggedId || el.locked) return;
      const targetNode = stage.findOne(`#node-${el.id}`);
      if (!targetNode) return;

      const targetRect = targetNode.getClientRect();

      // Check vertical alignments (Left, Center, Right)
      if (Math.abs(dragRect.x - targetRect.x) < GUIDELINE_OFFSET) {
        verticalLines.push(targetRect.x);
        dragNode.x(targetNode.x());
      }
      if (Math.abs((dragRect.x + dragRect.width) - (targetRect.x + targetRect.width)) < GUIDELINE_OFFSET) {
        verticalLines.push(targetRect.x + targetRect.width);
        dragNode.x(targetNode.x() + targetRect.width - dragRect.width);
      }
      if (Math.abs((dragRect.x + dragRect.width / 2) - (targetRect.x + targetRect.width / 2)) < GUIDELINE_OFFSET) {
        verticalLines.push(targetRect.x + targetRect.width / 2);
        dragNode.x(targetNode.x() + (targetRect.width - dragRect.width) / 2);
      }

      // Check horizontal alignments (Top, Middle, Bottom)
      if (Math.abs(dragRect.y - targetRect.y) < GUIDELINE_OFFSET) {
        horizontalLines.push(targetRect.y);
        dragNode.y(targetNode.y());
      }
      if (Math.abs((dragRect.y + dragRect.height) - (targetRect.y + targetRect.height)) < GUIDELINE_OFFSET) {
        horizontalLines.push(targetRect.y + targetRect.height);
        dragNode.y(targetNode.y() + targetRect.height - dragRect.height);
      }
      if (Math.abs((dragRect.y + dragRect.height / 2) - (targetRect.y + targetRect.height / 2)) < GUIDELINE_OFFSET) {
        horizontalLines.push(targetRect.y + targetRect.height / 2);
        dragNode.y(targetNode.y() + (targetRect.height - dragRect.height) / 2);
      }
    });

    const lines: { x?: number; y?: number }[] = [];
    verticalLines.forEach(x => lines.push({ x: (x - panX) / zoom }));
    horizontalLines.forEach(y => lines.push({ y: (y - panY) / zoom }));
    setSnapLines(lines);

    // Shift other selected elements by the same delta
    const startPos = dragStartPos[draggedId];
    if (startPos && selectedIds.includes(draggedId)) {
      const dx = dragNode.x() - startPos.x;
      const dy = dragNode.y() - startPos.y;

      selectedIds.forEach(selId => {
        if (selId === draggedId) return;
        const node = stage.findOne(`#node-${selId}`);
        const selStartPos = dragStartPos[selId];
        if (node && selStartPos) {
          node.x(selStartPos.x + dx);
          node.y(selStartPos.y + dy);
        }
      });
    }
  };

  const handleDragEnd = (e: any, id: string) => {
    setSnapLines([]);
    const dragNode = e.target;
    const startPos = dragStartPos[id];

    if (startPos && selectedIds.includes(id) && selectedIds.length > 1) {
      const dx = dragNode.x() - startPos.x;
      const dy = dragNode.y() - startPos.y;

      const updates = selectedIds.map(selId => {
        const selStartPos = dragStartPos[selId];
        return {
          id: selId,
          styles: {
            x: selStartPos ? selStartPos.x + dx : (selId === id ? dragNode.x() : 0),
            y: selStartPos ? selStartPos.y + dy : (selId === id ? dragNode.y() : 0)
          }
        };
      });
      onUpdateElementStyles(updates);
    } else {
      onUpdateElementStyles(id, {
        x: dragNode.x(),
        y: dragNode.y()
      });
    }
    setDragStartPos({});
  };

  const handleTransformEnd = (e: any, id: string) => {
    const node = e.target;
    onUpdateElementStyles(id, {
      x: node.x(),
      y: node.y(),
      width: node.width() * node.scaleX(),
      height: node.height() * node.scaleY(),
      rotation: node.rotation()
    });
    // Reset scale to prevent double scaling
    node.scaleX(1);
    node.scaleY(1);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-slate-100/60 dark:bg-slate-950/40 rounded-3xl border border-slate-200 dark:border-slate-800 ${
        isPanning ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <Stage
        ref={stageRef}
        width={containerSize.width}
        height={containerSize.height}
        x={panX}
        y={panY}
        scaleX={zoom}
        scaleY={zoom}
        onClick={handleStageClick}
        onDblClick={handleStageDblClick}
        onDblTap={handleStageDblClick}
        onWheel={handleWheel}
        draggable={true}
        onDragStart={(e) => {
          if (e.target === stageRef.current) {
            setIsPanning(true);
          } else {
            e.cancelBubble = true;
          }
        }}
        onDragEnd={(e) => {
          if (e.target === stageRef.current) {
            setIsPanning(false);
            onPanChange(e.target.x(), e.target.y());
          }
        }}
        className="outline-hidden"
      >
        <Layer>
          {adjustedElements.map((el) => {
            const isSelected = selectedIds.includes(el.id);
            let isVisible = el.visible !== false;

            // Hide empty optional fields
            if (el.hideIfEmptyKey) {
              const val = formData[el.hideIfEmptyKey];
              if (!val || (typeof val === 'string' && val.trim() === '')) {
                isVisible = false;
              }
            }

            // Hide photo frame bg and candidate photo if no photo URL is uploaded
            if (el.id === 'photo-frame-bg' || el.id === 'candidate-photo') {
              if (!formData['photoUrl']) {
                isVisible = false;
              }
            }

            if (!isVisible) return null;

            // Resolve bound values
            let displayText = el.text || '';
            if (el.bindKey) {
              const boundVal = formData[el.bindKey] ?? '';
              displayText = resolveLocalizedText(boundVal, lang);
            }

            // Resolve dynamic text split for field labels
            if (el.type === 'text' && !el.bindKey && el.text) {
              displayText = resolveLocalizedText(el.text, lang);
            }

            // Render Text Elements
            if (el.type === 'text') {
              const cleanSymbol = displayText.trim().replace(/[\ufe0f\ufe0e]/g, '');
              if (cleanSymbol === 'ganesha' || cleanSymbol === 'गणेश' || ['🕉', '🪔', '🔱', '🚩', '🌺', '🙏', '✨', '❤️', '🌸', '💼', '📱', '⚪', '💠', '🔷', '❖', '✦'].includes(cleanSymbol)) {
                const fill = el.styles.fill || '#000000';
                const svgKey = `symbol-${cleanSymbol}-${fill}`;
                const loadedImage = images[svgKey];
                if (loadedImage) {
                  return (
                    <KonvaImage
                      key={el.id}
                      id={`node-${el.id}`}
                      x={el.styles.x}
                      y={el.styles.y}
                      width={el.styles.width || 40}
                      height={el.styles.height || 40}
                      rotation={el.styles.rotation}
                      opacity={el.styles.opacity}
                      image={loadedImage}
                      draggable={!el.locked}
                      onDragStart={(e: any) => handleDragStart(e, el.id)}
                      onDragMove={(e: any) => handleDragMove(e, el.id)}
                      onDragEnd={(e: any) => handleDragEnd(e, el.id)}
                      onTransformEnd={(e: any) => handleTransformEnd(e, el.id)}
                    />
                  );
                }
              }

              return (
                <Text
                  key={el.id}
                  id={`node-${el.id}`}
                  x={el.styles.x}
                  y={el.styles.y}
                  width={el.styles.width}
                  height={el.styles.height}
                  rotation={el.styles.rotation}
                  opacity={el.styles.opacity}
                  text={displayText}
                  fill={el.styles.fill || '#000000'}
                  fontSize={el.styles.fontSize || 12}
                  fontFamily={el.styles.fontFamily || 'Arial'}
                  fontStyle={el.styles.fontWeight === 'bold' ? 'bold' : 'normal'}
                  align={el.styles.align || 'left'}
                  draggable={!el.locked}
                  onDragStart={(e: any) => handleDragStart(e, el.id)}
                  onDragMove={(e: any) => handleDragMove(e, el.id)}
                  onDragEnd={(e: any) => handleDragEnd(e, el.id)}
                  onTransformEnd={(e: any) => handleTransformEnd(e, el.id)}
                />
              );
            }

            // Render Image Elements
            if (el.type === 'image') {
              let src = el.src || '';
              if (el.bindKey) {
                src = formData[el.bindKey] || '';
              }
              const loadedImage = images[src];

              if (!loadedImage) {
                // Return a visual bounding rect placeholder
                return (
                  <Rect
                    key={el.id}
                    id={`node-${el.id}`}
                    x={el.styles.x}
                    y={el.styles.y}
                    width={el.styles.width}
                    height={el.styles.height}
                    rotation={el.styles.rotation}
                    stroke={isSelected ? '#3B82F6' : '#CCCCCC'}
                    strokeWidth={2}
                    dash={[4, 4]}
                  />
                );
              }

              return (
                <KonvaImage
                  key={el.id}
                  id={`node-${el.id}`}
                  x={el.styles.x}
                  y={el.styles.y}
                  width={el.styles.width}
                  height={el.styles.height}
                  rotation={el.styles.rotation}
                  opacity={el.styles.opacity}
                  image={loadedImage}
                  draggable={!el.locked}
                  onDragStart={(e: any) => handleDragStart(e, el.id)}
                  onDragMove={(e: any) => handleDragMove(e, el.id)}
                  onDragEnd={(e: any) => handleDragEnd(e, el.id)}
                  onTransformEnd={(e: any) => handleTransformEnd(e, el.id)}
                />
              );
            }

            // Render Custom Shapes (Rectangles/Circles)
            if (el.type === 'shape') {
              if (el.styles.shapeType === 'circle') {
                return (
                  <Circle
                    key={el.id}
                    id={`node-${el.id}`}
                    x={el.styles.x}
                    y={el.styles.y}
                    radius={el.styles.width / 2}
                    rotation={el.styles.rotation}
                    opacity={el.styles.opacity}
                    fill={el.styles.fill}
                    stroke={el.styles.stroke}
                    strokeWidth={el.styles.strokeWidth}
                    draggable={!el.locked}
                    name={el.name}
                    onDragStart={(e: any) => handleDragStart(e, el.id)}
                    onDragMove={(e: any) => handleDragMove(e, el.id)}
                    onDragEnd={(e: any) => handleDragEnd(e, el.id)}
                    onTransformEnd={(e: any) => handleTransformEnd(e, el.id)}
                  />
                );
              }

              return (
                <Rect
                  key={el.id}
                  id={`node-${el.id}`}
                  x={el.styles.x}
                  y={el.styles.y}
                  width={el.styles.width}
                  height={el.styles.height}
                  rotation={el.styles.rotation}
                  opacity={el.styles.opacity}
                  fill={el.styles.fill}
                  stroke={el.styles.stroke}
                  strokeWidth={el.styles.strokeWidth}
                  draggable={!el.locked}
                  name={el.name}
                  onDragStart={(e: any) => handleDragStart(e, el.id)}
                  onDragMove={(e: any) => handleDragMove(e, el.id)}
                  onDragEnd={(e: any) => handleDragEnd(e, el.id)}
                  onTransformEnd={(e: any) => handleTransformEnd(e, el.id)}
                />
              );
            }

            return null;
          })}

          {/* Alignment Snapping Guides */}
          {snapLines.map((line, idx) => {
            if (line.x !== undefined) {
              return (
                <Line
                  key={`v-${idx}`}
                  points={[line.x, 0, line.x, height]}
                  stroke="#FF0000"
                  strokeWidth={1}
                  dash={[4, 4]}
                />
              );
            }
            if (line.y !== undefined) {
              return (
                <Line
                  key={`h-${idx}`}
                  points={[0, line.y, width, line.y]}
                  stroke="#FF0000"
                  strokeWidth={1}
                  dash={[4, 4]}
                />
              );
            }
            return null;
          })}

          {/* Editor Page Divider Guides */}
          {toolId === 'resume-builder' && pageCount > 1 && Array.from({ length: pageCount - 1 }).map((_, i) => {
            const boundaryY = (i + 1) * 1100;
            return (
              <React.Fragment key={`page-divider-${i}`}>
                <Line
                  points={[0, boundaryY, width, boundaryY]}
                  stroke="#FF4F4F"
                  strokeWidth={2}
                  dash={[8, 6]}
                  opacity={0.8}
                />
                <Text
                  x={20}
                  y={boundaryY - 22}
                  text={`PAGE ${i + 1} ENDS HERE`}
                  fontSize={10}
                  fontFamily="sans-serif"
                  fontStyle="bold"
                  fill="#FF4F4F"
                  opacity={0.8}
                />
                <Text
                  x={20}
                  y={boundaryY + 8}
                  text={`PAGE ${i + 2} STARTS HERE`}
                  fontSize={10}
                  fontFamily="sans-serif"
                  fontStyle="bold"
                  fill="#4F9BFF"
                  opacity={0.8}
                />
              </React.Fragment>
            );
          })}

          {/* Interactive Element Transformer */}
          <Transformer
            ref={transformerRef}
            boundBoxFunc={(oldBox: any, newBox: any) => {
              // limit minimum sizes
              if (newBox.width < 10 || newBox.height < 10) {
                return oldBox;
              }
              return newBox;
            }}
            keepRatio={true}
            enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
          />
        </Layer>
      </Stage>
    </div>
  );
}
