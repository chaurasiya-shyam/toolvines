import React from 'react';
import { Eye, EyeOff, Lock, Unlock, Edit3, Trash2, Plus, Search, Save } from 'lucide-react';
import { Category, CustomFieldSchema, Shape } from '../utils/annotationTypes';

interface SidebarProps {
  isRightSidebarOpen: boolean;
  setIsRightSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  sidebarTab: 'tools' | 'properties' | 'export' | 'stats';
  setSidebarTab: (tab: any) => void;
  pages: string[];
  shapes: Shape[];
  categories: Category[];
  activeCategoryId: string;
  setActiveCategoryId: (id: string) => void;
  newCategoryName: string;
  setNewCategoryName: (val: string) => void;
  handleAddCategory: () => void;
  showGrid: boolean;
  setShowGrid: (show: boolean) => void;
  gridSize: number;
  setGridSize: (size: number) => void;
  confidenceFilter: number;
  setConfidenceFilter: (val: number) => void;
  layerSearch: string;
  setLayerSearch: (val: string) => void;
  selectedShapeIds: string[];
  selectedShapeId: string | null;
  activeShape: Shape | undefined;
  deleteActiveShape: () => void;
  saveHistory: (newShapes: Shape[]) => void;
  setShapes: (shapes: Shape[] | ((prev: Shape[]) => Shape[])) => void;
  customFieldSchema: CustomFieldSchema[];
  setCustomFieldSchema: React.Dispatch<React.SetStateAction<CustomFieldSchema[]>>;
  newFieldName: string;
  setNewFieldName: (val: string) => void;
  newFieldType: 'text' | 'boolean';
  setNewFieldType: (val: 'text' | 'boolean') => void;
  showAddFieldPopup: boolean;
  setShowAddFieldPopup: React.Dispatch<React.SetStateAction<boolean>>;
  triggerManualSave: () => void;
  bulkApplyClass: (catId: string) => void;
  bulkApplyBorderWidth: (width: number) => void;
  bulkApplyColor: (colorHex: string) => void;
  bulkResetColor: () => void;
  bulkApplyTags: (tagsStr: string) => void;
  bulkApplyMetadataField: (key: string, val: any) => void;
  jsonFileInputRef: React.RefObject<HTMLInputElement | null>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  exportCOCO: () => void;
  exportLabelMe: () => void;
  exportYOLO: () => void;
  exportPascalVOC: () => void;
  exportCSV: () => void;
  exportAsPng: () => void;
  copyJsonToClipboard: () => void;
  pageShapes: Record<number, Shape[]>;
  selectShape: (id: string | null, isMulti?: boolean) => void;
  setCanvasMode: (mode: any) => void;
  toggleCategoryVisibility: (catId: string) => void;
  hiddenCategories: Set<string>;
}

export function AnnotationSidebar({
  isRightSidebarOpen, setIsRightSidebarOpen, sidebarTab, setSidebarTab, pages, shapes, categories,
  activeCategoryId, setActiveCategoryId, newCategoryName, setNewCategoryName, handleAddCategory, showGrid, setShowGrid,
  gridSize, setGridSize, confidenceFilter, setConfidenceFilter, layerSearch, setLayerSearch,
  selectedShapeIds, selectedShapeId, activeShape, deleteActiveShape, saveHistory, setShapes,
  customFieldSchema, setCustomFieldSchema, newFieldName, setNewFieldName, newFieldType, setNewFieldType,
  showAddFieldPopup, setShowAddFieldPopup, triggerManualSave, bulkApplyClass, bulkApplyBorderWidth,
  bulkApplyColor, bulkResetColor, bulkApplyTags, bulkApplyMetadataField, jsonFileInputRef, fileInputRef,
  handleImageUpload, exportCOCO, exportLabelMe, exportYOLO, exportPascalVOC, exportCSV, exportAsPng,
  copyJsonToClipboard, pageShapes, selectShape, setCanvasMode, toggleCategoryVisibility, hiddenCategories
}: SidebarProps) {
  if (!isRightSidebarOpen) return null;

  return (
    <aside className="w-80 lg:w-88 border-l border-slate-200 bg-white flex flex-col justify-between overflow-hidden shrink-0 shadow-sm z-25 animate-in slide-in-from-right duration-250 dark:border-slate-800 dark:bg-slate-900">
      <div className="p-4 flex flex-col h-full justify-between space-y-4 overflow-hidden">
        <div className="space-y-4 flex-1 flex flex-col overflow-hidden">
          {/* Sidebar Header */}
          <div className="flex justify-between items-center border-b border-slate-100 pb-2 shrink-0 select-none dark:border-slate-800">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold uppercase text-slate-700 tracking-wider dark:text-slate-300">Parameters</span>
            </div>
            <button
              onClick={() => setIsRightSidebarOpen(false)}
              className="text-[10px] text-slate-400 hover:text-slate-600 font-semibold cursor-pointer"
              aria-label="Close Sidebar"
            >
              ✕
            </button>
          </div>

          {/* Sub-tabs header */}
          <div className="flex bg-slate-100/80 p-1 rounded-xl shrink-0 select-none border border-slate-200/25 dark:bg-slate-800 dark:border-slate-800">
            {[
              { id: 'tools', label: 'Tools' },
              { id: 'properties', label: 'Props' },
              { id: 'export', label: 'Export' },
              { id: 'stats', label: 'Stats' }
            ].map(tab => {
              const active = sidebarTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSidebarTab(tab.id as any)}
                  className={`flex-1 py-1 text-[10px] font-bold rounded-lg cursor-pointer transition ${active
                      ? 'bg-white text-indigo-650 shadow-sm border border-slate-200/30 dark:bg-slate-900 dark:border-slate-800 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-750 dark:text-slate-400'
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Scrollable tab content */}
          <div className="flex-1 overflow-y-auto pr-0.5 space-y-4">
            {/* Tab 1: Tools & Layers */}
            {sidebarTab === 'tools' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Active categories class tags list */}
                <div className="space-y-2.5">
                  <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Classification Classes</h3>
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {categories.map((cat) => {
                      const isActive = cat.id === activeCategoryId;
                      const catShapeCount = Object.values(pageShapes).flat().filter(s => s.categoryId === cat.id).length;
                      const isHidden = hiddenCategories.has(cat.id);
                      return (
                        <div
                          key={cat.id}
                          onClick={() => { setActiveCategoryId(cat.id); selectShape(null); }}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer select-none transition ${isActive
                              ? 'bg-indigo-50/70 border-indigo-200 text-indigo-755 font-bold shadow-sm dark:bg-indigo-950/40 dark:border-indigo-800'
                              : 'bg-slate-50 border-slate-200/80 text-slate-655 hover:bg-slate-100 dark:bg-slate-950/40 dark:border-slate-800 dark:hover:bg-slate-800 dark:text-slate-400'
                            }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/10 shrink-0 mr-2"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="text-xs truncate flex-1">{cat.name}</span>
                          <span className="text-[9px] text-slate-400 font-mono mr-1.5">{catShapeCount}</span>
                          <button
                            type="button"
                            onClick={e => { e.stopPropagation(); toggleCategoryVisibility(cat.id); }}
                            className="p-0.5 hover:text-indigo-600 text-slate-450 hover:bg-slate-250 rounded transition shrink-0 dark:hover:text-indigo-400"
                            title={isHidden ? 'Show class' : 'Hide class'}
                            aria-label={isHidden ? 'Show class' : 'Hide class'}
                          >
                            {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add new category tag */}
                  <div className="flex gap-1.5 pt-1.5">
                    <input aria-label="New category name"
                      type="text"
                      placeholder="New class tag..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
                      className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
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
                <div className="space-y-3 border-t border-slate-100 pt-3 select-none dark:border-slate-800">
                  <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Guides & Filters</h3>
                  
                  {/* Grid Toggle */}
                  <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                    <label htmlFor="grid-overlay-toggle" className="flex items-center gap-2 cursor-pointer select-none font-medium">
                      <input
                        id="grid-overlay-toggle"
                        type="checkbox"
                        checked={showGrid}
                        onChange={(e) => setShowGrid(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer dark:border-slate-700 dark:text-indigo-400"
                      />
                      Show Canvas Grid
                    </label>
                    {showGrid && (
                      <span className="text-[9px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded dark:text-slate-400 dark:bg-slate-800">
                        {gridSize}px
                      </span>
                    )}
                  </div>

                  {/* Grid Size Slider */}
                  {showGrid && (
                    <div className="space-y-1 pl-5 animate-in slide-in-from-top-1 duration-150">
                      <div className="flex justify-between text-[9px] text-slate-450">
                        <span>Cell Spacing</span>
                      </div>
                      <input aria-label="Cell Spacing"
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
                    <div className="flex justify-between text-xs text-slate-700 font-medium dark:text-slate-300">
                      <span>Confidence Filter</span>
                      <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        ≥ {Math.round(confidenceFilter * 100)}%
                      </span>
                    </div>
                    <input aria-label="Confidence Filter"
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
                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between select-none">
                    <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Layers Map</h3>
                    <div className="relative">
                      <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-450" />
                      <input aria-label="Layers Map"
                        type="text"
                        placeholder="Search..."
                        value={layerSearch}
                        onChange={e => setLayerSearch(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg pl-5 pr-2 py-0.5 text-[10px] outline-none focus:border-indigo-400 w-28 text-slate-805 dark:bg-slate-900 dark:border-slate-800"
                      />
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
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-755 font-bold shadow-sm dark:bg-indigo-950/40 dark:border-indigo-800'
                                : 'bg-slate-50 border-slate-200 text-slate-655 hover:bg-slate-100 dark:bg-slate-950/40 dark:border-slate-800 dark:hover:bg-slate-800 dark:text-slate-400'
                              }`}
                          >
                            <span className="truncate flex-1 max-w-32">
                              {idx + 1}. {cat ? cat.name : 'object'} ({s.type})
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  selectShape(s.id);
                                }}
                                className="p-0.5 hover:text-indigo-600 text-slate-450 hover:bg-slate-200 rounded transition dark:hover:text-indigo-400"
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
                                className="p-0.5 hover:text-indigo-600 text-slate-450 hover:bg-slate-200 rounded transition dark:hover:text-indigo-400"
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
                                className="p-0.5 hover:text-indigo-600 text-slate-450 hover:bg-slate-200 rounded transition dark:hover:text-indigo-400"
                                aria-label="Toggle lock"
                              >
                                {s.locked ? <Lock className="h-3.5 w-3.5 text-amber-500" /> : <Unlock className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    {shapes.length === 0 && (
                      <p className="text-[10px] text-slate-400 italic text-center py-2">No annotations drawn yet.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Properties panel */}
            {sidebarTab === 'properties' && (
              <div className="space-y-3 animate-in fade-in duration-200">
                {pages.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-450 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium dark:bg-slate-950/40 dark:border-slate-800">
                    No document loaded. Please upload a file first.
                  </div>
                ) : (
                  <>
                    {/* Selected shape attributes */}
                    {selectedShapeIds.length === 1 && activeShape ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="bg-indigo-100 text-indigo-700 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide dark:text-indigo-300 dark:bg-indigo-950/40">{activeShape.type}</span>
                            {activeShape.locked && <span className="bg-amber-100 text-amber-700 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 dark:text-amber-300 dark:bg-amber-950/40"><Lock className="h-2.5 w-2.5" />Locked</span>}
                          </div>
                          <button onClick={deleteActiveShape} className="text-[10px] text-rose-500 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-50 px-2 py-0.5 rounded-lg transition dark:hover:text-rose-300 dark:hover:bg-rose-950/60">
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </div>

                        {/* Class label select */}
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide dark:text-slate-400">Class Label</label>
                          <div className="relative flex items-center">
                            <select aria-label="Class Label"
                              value={activeShape.categoryId}
                              onChange={(e) => { const n = shapes.map(s => s.id === selectedShapeId ? { ...s, categoryId: e.target.value } : s); setShapes(n); saveHistory(n); }}
                              disabled={activeShape.locked}
                              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 cursor-pointer transition font-medium appearance-none dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                            >
                              {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                            {(() => {
                              const currentCat = categories.find(c => c.id === activeShape.categoryId);
                              return currentCat ? (
                                <span
                                  className="absolute left-3.5 w-2.5 h-2.5 rounded-full border border-black/10 pointer-events-none"
                                  style={{ backgroundColor: currentCat.color }}
                                />
                              ) : null;
                            })()}
                            <div className="absolute right-3.5 pointer-events-none text-slate-400 text-[10px] font-bold">
                              ▼
                            </div>
                          </div>
                        </div>

                        {/* Collapsible Advanced Properties */}
                        <details className="group border-t border-slate-100 pt-3 dark:border-slate-800" open>
                          <summary className="flex items-center justify-between text-[10px] font-bold text-slate-455 hover:text-indigo-650 uppercase tracking-wider cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden pb-1 dark:hover:text-indigo-400">
                            <span>Advanced Fields</span>
                            <span className="text-[9px] text-slate-400 transition-transform duration-200 group-open:rotate-180">▼</span>
                          </summary>
                          <div className="mt-3 space-y-3.5 animate-in fade-in duration-200">
                            {/* Color override */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide dark:text-slate-400">Color</label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const m = { ...(activeShape.metadata || {}) };
                                    delete m.color;
                                    const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: m } : s);
                                    setShapes(n); saveHistory(n);
                                  }}
                                  disabled={activeShape.locked}
                                  className="text-[9px] text-slate-400 hover:text-indigo-600 cursor-pointer transition font-semibold dark:hover:text-indigo-400"
                                >
                                  Reset to class
                                </button>
                              </div>
                              <div className="flex gap-2 items-center flex-wrap">
                                {['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#475569'].map(hex => {
                                  const active = activeShape.metadata?.color === hex;
                                  return (
                                    <button key={hex} type="button"
                                      onClick={() => { const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: { ...(s.metadata || {}), color: hex } } : s); setShapes(n); saveHistory(n); }}
                                      disabled={activeShape.locked}
                                      className={`w-5 h-5 rounded-full border-2 transition cursor-pointer shrink-0 ${active ? 'border-slate-800 ring-2 ring-offset-1 ring-indigo-400 scale-110' : 'border-white shadow-sm'}`}
                                      style={{ backgroundColor: hex }}
                                    />
                                  );
                                })}
                                
                                {/* Custom Color Picker Swatch */}
                                <div 
                                  className="relative flex items-center justify-center w-5 h-5 rounded-full border border-slate-350 hover:border-indigo-500 shadow-sm cursor-pointer overflow-hidden transition shrink-0 bg-linear-to-tr from-indigo-500 via-indigo-500 to-pink-500"
                                  title="Custom Color"
                                >
                                  <input aria-label="Shape color"
                                    type="color"
                                    value={activeShape.metadata?.color || '#4f46e5'}
                                    onChange={(e) => {
                                      const hex = e.target.value;
                                      const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: { ...(s.metadata || {}), color: hex } } : s);
                                      setShapes(n); saveHistory(n);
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
                              <div className="flex items-center justify-between select-none">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide dark:text-slate-400">Border Width</label>
                                <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded dark:text-indigo-400 dark:bg-indigo-950/40">
                                  {activeShape.metadata?.strokeWidth ?? (activeShape.type === 'line' ? 3 : 2)}px
                                </span>
                              </div>
                              <input aria-label="Border Width"
                                type="range" min="1" max="10"
                                value={activeShape.metadata?.strokeWidth ?? (activeShape.type === 'line' ? 3 : 2)}
                                onChange={(e) => { const v = parseInt(e.target.value); const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: { ...(s.metadata || {}), strokeWidth: v } } : s); setShapes(n); saveHistory(n); }}
                                disabled={activeShape.locked}
                                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 animate-none"
                              />
                            </div>

                            <div className="border-t border-slate-100 dark:border-slate-800" />

                            {/* Tags */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide dark:text-slate-400">Tags</label>
                              <input aria-label="Tags"
                                type="text"
                                value={(activeShape.tags ?? []).join(', ')}
                                onChange={(e) => { const t = e.target.value.split(',').map(t => t.trim()).filter(Boolean); const n = shapes.map(s => s.id === selectedShapeId ? { ...s, tags: t } : s); setShapes(n); saveHistory(n); }}
                                disabled={activeShape.locked}
                                placeholder="occluded, blurred, truncated…"
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition placeholder:text-slate-300 font-medium dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                              />
                            </div>

                            {/* Notes */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide dark:text-slate-400">Notes</label>
                              <textarea
                                rows={2}
                                value={activeShape.notes ?? ''}
                                onChange={(e) => { const n = shapes.map(s => s.id === selectedShapeId ? { ...s, notes: e.target.value } : s); setShapes(n); saveHistory(n); }}
                                disabled={activeShape.locked}
                                placeholder="Description or annotation notes…"
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 resize-none transition placeholder:text-slate-300 font-medium dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                              />
                            </div>

                            {/* Custom metadata fields list */}
                            {(customFieldSchema.length > 0 || showAddFieldPopup) && (
                              <div className="border-t border-slate-100 pt-3 space-y-2 dark:border-slate-800">
                                <div className="flex items-center justify-between">
                                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide dark:text-slate-400">Custom Fields</label>
                                  <button type="button" onClick={() => setShowAddFieldPopup(p => !p)}
                                    className={`text-[9px] font-bold px-2 py-0.5 rounded border cursor-pointer transition ${showAddFieldPopup ? 'bg-indigo-600 text-white border-transparent' : 'bg-white border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-indigo-400'}`}>
                                    + Add
                                  </button>
                                </div>
                                {customFieldSchema.map((field) => {
                                  const val = (activeShape.metadata ?? {})[field.key];
                                  if (field.type === 'boolean') return (
                                    <div key={field.key} className="flex items-center justify-between py-1">
                                      <label className="text-xs text-slate-700 font-bold select-none dark:text-slate-300">{field.label}</label>
                                      <input aria-label={field.label} type="checkbox" checked={!!val}
                                        onChange={(e) => { const m = { ...(activeShape.metadata ?? {}), [field.key]: e.target.checked }; const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: m } : s); setShapes(n); saveHistory(n); }}
                                        disabled={activeShape.locked}
                                        className="h-4 w-4 rounded border-slate-305 text-indigo-600 focus:ring-indigo-500 cursor-pointer dark:text-indigo-400" />
                                    </div>
                                  );
                                  return (
                                    <div key={field.key} className="space-y-1">
                                      <label className="text-[9px] font-bold text-slate-400 uppercase">{field.label}</label>
                                      <input aria-label={field.label} type="text" value={val ?? ''}
                                        onChange={(e) => { const m = { ...(activeShape.metadata ?? {}), [field.key]: e.target.value }; const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: m } : s); setShapes(n); saveHistory(n); }}
                                        disabled={activeShape.locked}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-808 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition dark:bg-slate-900 dark:border-slate-800" />
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {!showAddFieldPopup && customFieldSchema.length === 0 && (
                              <button type="button" onClick={() => setShowAddFieldPopup(true)}
                                className="w-full py-2 border border-dashed border-slate-200 rounded-xl text-[10px] font-bold text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/30 cursor-pointer transition dark:border-slate-800 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400">
                                + Add Custom Field
                              </button>
                            )}

                            {/* Add field inline form inside sidebar details */}
                            {showAddFieldPopup && (
                              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 animate-in fade-in duration-150 dark:bg-slate-950/40 dark:border-slate-800">
                                <div className="flex gap-1.5">
                                  <input aria-label="New field name" type="text" placeholder="Field name (e.g. Occurence)"
                                    value={newFieldName} onChange={e => setNewFieldName(e.target.value)}
                                    className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11px] outline-none focus:border-indigo-400 font-medium text-slate-800 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200" />
                                  <select aria-label="New field type" value={newFieldType} onChange={e => setNewFieldType(e.target.value as any)}
                                    className="bg-white border border-slate-200 rounded-lg px-1.5 py-1 text-[11px] outline-none cursor-pointer font-bold text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
                                    <option value="text">Text</option>
                                    <option value="boolean">Check</option>
                                  </select>
                                </div>
                                <div className="flex gap-1.5 justify-end">
                                  <button type="button" onClick={() => { setShowAddFieldPopup(false); setNewFieldName(''); }}
                                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800">Cancel</button>
                                  <button type="button" onClick={() => {
                                    const name = newFieldName.trim();
                                    if (!name) return;
                                    const key = name.toLowerCase().replace(/[^a-z0-9_]/g, '_');
                                    if (customFieldSchema.some(f => f.key === key)) return;
                                    setCustomFieldSchema([...customFieldSchema, { key, label: name, type: newFieldType }]);
                                    const n = shapes.map(s => s.id === selectedShapeId ? { ...s, metadata: { ...(s.metadata || {}), [key]: newFieldType === 'boolean' ? false : '' } } : s);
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
                          className="w-full mt-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm border border-transparent active:scale-[0.98]"
                        >
                          <Save className="h-4 w-4" /> Save Workspace
                        </button>
                      </div>
                    ) : selectedShapeIds.length > 1 ? (
                      <div className="space-y-3.5 bg-slate-50/50 p-3.5 border border-slate-200/60 rounded-2xl dark:bg-slate-950/40 dark:border-slate-800">
                        <div className="flex justify-between items-center border-b border-slate-200 pb-2 dark:border-slate-800">
                          <h3 className="text-xs font-bold uppercase text-slate-805 tracking-wider">Bulk Edit ({selectedShapeIds.length} items)</h3>
                          <button
                            onClick={deleteActiveShape}
                            className="text-xs text-rose-650 hover:text-rose-700 font-semibold flex items-center gap-1.5 cursor-pointer dark:text-rose-400 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" /> Delete All
                          </button>
                        </div>

                        <p className="text-[10px] text-indigo-705 font-bold bg-indigo-50/70 border border-indigo-100 rounded-lg p-2.5 leading-relaxed dark:bg-indigo-950/40 dark:border-indigo-900">
                          Applying properties below will automatically overwrite them on all {selectedShapeIds.length} selected items.
                        </p>

                        {/* Bulk Class Label */}
                        <div className="space-y-1 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
                          <label className="text-[9px] font-bold uppercase text-slate-400 block select-none">Bulk Class Label</label>
                          <select aria-label="Bulk Class Label"
                            onChange={(e) => bulkApplyClass(e.target.value)}
                            className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500 cursor-pointer dark:bg-slate-800 dark:border-slate-800 dark:text-slate-200"
                            defaultValue=""
                          >
                            <option value="" disabled>-- Select class to apply --</option>
                            {categories.map(c => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Bulk Border Width */}
                        <div className="space-y-1 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
                          <label className="text-[9px] font-bold uppercase text-slate-400 block select-none">Bulk Border Thickness</label>
                          <input aria-label="Bulk Border Thickness"
                            type="range"
                            min="1"
                            max="10"
                            onChange={(e) => bulkApplyBorderWidth(parseInt(e.target.value))}
                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 animate-none"
                          />
                        </div>

                        {/* Bulk Color Override */}
                        <div className="space-y-2 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
                          <label className="text-[9px] font-bold uppercase text-slate-400 block select-none">Bulk Color Override</label>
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
                                className="w-5 h-5 rounded-full border border-slate-200 transition cursor-pointer dark:border-slate-800"
                                style={{ backgroundColor: colorOpt.hex }}
                              />
                            ))}
                            <button
                              type="button"
                              onClick={bulkResetColor}
                              className="text-[9px] font-bold text-slate-550 hover:text-indigo-650 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded border border-slate-200 transition cursor-pointer font-sans dark:bg-slate-800 dark:border-slate-800 dark:text-slate-400 dark:hover:text-indigo-400"
                            >
                              Reset
                            </button>
                          </div>
                        </div>

                        {/* Bulk Tags */}
                        <div className="space-y-1 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
                          <label className="text-[9px] font-bold uppercase text-slate-400 block select-none">Bulk Tags</label>
                          <input aria-label="Bulk Tags"
                            type="text"
                            placeholder="e.g. occluded, blurred"
                            onChange={(e) => bulkApplyTags(e.target.value)}
                            className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:bg-slate-800 dark:border-slate-800 dark:text-slate-200"
                          />
                        </div>

                        {/* Bulk Custom Metadata Fields */}
                        {customFieldSchema.length > 0 && (
                          <div className="space-y-3 bg-white p-3 border border-slate-200/50 rounded-xl shadow-sm dark:bg-slate-900 dark:border-slate-800">
                            <h4 className="text-[10px] font-bold uppercase text-slate-405 tracking-wider block select-none">Bulk Schema Fields</h4>
                            {customFieldSchema.map((field) => {
                              if (field.type === 'boolean') {
                                  return (
                                    <div key={field.key} className="flex items-center justify-between py-1">
                                      <label className="text-xs text-slate-700 font-bold select-none dark:text-slate-300">{field.label}</label>
                                      <input aria-label="Bulk Schema Fields"
                                        type="checkbox"
                                        onChange={(e) => bulkApplyMetadataField(field.key, e.target.checked)}
                                        className="h-4.5 w-4.5 rounded border-slate-300 text-indigo-650 focus:ring-indigo-500 cursor-pointer animate-none dark:border-slate-700 dark:text-indigo-400"
                                      />
                                    </div>
                                  );
                              } else {
                                  return (
                                    <div key={field.key} className="space-y-1">
                                      <label className="text-[9px] font-bold uppercase text-slate-400 block select-none">{field.label}</label>
                                      <input aria-label="Value for all selected shapes"
                                        type="text"
                                        placeholder="Apply to all selected..."
                                        onChange={(e) => bulkApplyMetadataField(field.key, e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-805 outline-none focus:border-indigo-500 focus:bg-white transition dark:bg-slate-950/40 dark:border-slate-800"
                                      />
                                    </div>
                                  );
                              }
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-xs text-slate-450 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium dark:bg-slate-950/40 dark:border-slate-800">
                        Select shape layers to edit properties.
                      </div>
                    )}

                    {/* Document Actions inside tab */}
                    <div className="space-y-3.5 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                      <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Document Actions</h3>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => jsonFileInputRef.current?.click()}
                          className="py-2 px-3 border border-slate-200 hover:bg-slate-55 bg-white rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-700 cursor-pointer shadow-sm transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                        >
                          Import JSON
                        </button>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="py-2 px-3 border border-slate-200 hover:bg-slate-55 bg-white rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-700 cursor-pointer shadow-sm transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                        >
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
                  <div className="py-8 text-center text-xs text-slate-450 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium dark:bg-slate-950/40 dark:border-slate-800">
                    No data to export. Please upload a file first.
                  </div>
                ) : (
                  <>
                    <div className="bg-slate-50/55 p-3.5 border border-slate-200/80 rounded-2xl space-y-2.5 dark:bg-slate-950/40 dark:border-slate-800">
                      <h3 className="text-xs font-bold uppercase text-slate-850 tracking-wider select-none dark:text-slate-200">Export Format Guide</h3>
                      <ul className="text-[10px] space-y-1.5 text-slate-650 list-disc pl-4 font-medium dark:text-slate-400">
                        <li><strong>COCO JSON</strong>: bbox + segmentation for object detection</li>
                        <li><strong>LabelMe</strong>: All polygon paths and tags</li>
                        <li><strong>YOLO</strong>: Normalized class cx cy w h</li>
                        <li><strong>VOC XML</strong>: Pascal VOC bounding boxes (rectangles only)</li>
                        <li><strong>CSV</strong>: Flat spreadsheet of all annotations</li>
                        <li><strong>PNG</strong>: Canvas snapshot with annotation overlay</li>
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider select-none">AI Training Formats</h3>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button onClick={exportCOCO} disabled={shapes.length === 0}
                          className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-semibold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-300">COCO</button>
                        <button onClick={exportLabelMe} disabled={shapes.length === 0}
                          className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-semibold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-300">LabelMe</button>
                        <button onClick={exportYOLO} disabled={shapes.length === 0}
                          className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-semibold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-300">YOLO</button>
                        <button onClick={exportPascalVOC} disabled={shapes.length === 0}
                          className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-semibold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-300">VOC XML</button>
                        <button onClick={exportCSV} disabled={shapes.length === 0}
                          className="py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-semibold text-slate-700 disabled:opacity-40 shadow-sm transition cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-300">CSV</button>
                        <button onClick={exportAsPng}
                          className="py-2.5 bg-indigo-600 hover:bg-indigo-700 border border-indigo-700 rounded-xl text-[10px] font-semibold text-white shadow-sm transition cursor-pointer">PNG ✦</button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider select-none">Clipboard</h3>
                      <button onClick={copyJsonToClipboard} disabled={shapes.length === 0}
                        className="w-full py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold text-slate-705 disabled:opacity-40 shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800">
                        Copy JSON
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Tab 4: Stats */}
            {sidebarTab === 'stats' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                {pages.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-450 bg-slate-50/50 border border-slate-200 border-dashed rounded-xl select-none font-medium dark:bg-slate-950/40 dark:border-slate-800">
                    Load a document to see statistics.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { label: 'Total Annotations', value: Object.values(pageShapes).flat().length, color: 'text-indigo-600 dark:text-indigo-400' },
                        { label: 'This Page', value: shapes.length, color: 'text-violet-600 dark:text-violet-400' },
                        { label: 'Pages', value: pages.length, color: 'text-sky-600 dark:text-sky-400' },
                        { label: 'Classes', value: categories.length, color: 'text-emerald-600 dark:text-emerald-400' },
                      ].map(s => (
                        <div key={s.label} className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col items-center gap-0.5 select-none dark:bg-slate-950/40 dark:border-slate-800">
                          <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                          <div className="text-[9px] text-slate-500 font-bold text-center leading-tight dark:text-slate-400">{s.label}</div>
                        </div>
                      ))}
                    </div>

                    {categories.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider select-none">Per-Class Breakdown</h3>
                        <div className="space-y-1.5">
                          {categories.map(cat => {
                            const count = Object.values(pageShapes).flat().filter(s => s.categoryId === cat.id).length;
                            const total = Math.max(1, Object.values(pageShapes).flat().length);
                            const pct = Math.round((count / total) * 100);
                            return (
                              <div key={cat.id} className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                                <span className="text-[10px] font-bold text-slate-700 flex-1 truncate dark:text-slate-300">{cat.name}</span>
                                <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400">{count}</span>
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
                          <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider select-none">By Shape Type</h3>
                          <div className="flex flex-wrap gap-1.5">
                            {Object.entries(typeCounts).map(([type, cnt]) => (
                              <span key={type} className="bg-slate-100 border border-slate-200 px-2 py-1 rounded-lg text-[9px] font-bold text-slate-705 capitalize select-none dark:bg-slate-800 dark:border-slate-800">
                                {type} <span className="text-indigo-650 dark:text-indigo-400">{cnt}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {shapes.length > 0 && (() => {
                      const avgConf = shapes.reduce((acc, s) => acc + (s.confidence ?? 1), 0) / shapes.length;
                      return (
                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 flex items-center justify-between select-none dark:bg-emerald-950/40 dark:border-emerald-900">
                          <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Avg Confidence (page)</span>
                          <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{Math.round(avgConf * 100)}%</span>
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Global info / stats footer */}
        <div className="pt-3 border-t border-slate-200 text-[10px] text-slate-500 flex items-center justify-between font-semibold select-none dark:border-slate-800 dark:text-slate-400">
          <span>Active Shapes: {shapes.length}</span>
          <span>Pages: {pages.length}</span>
        </div>
      </div>
    </aside>
  );
}
