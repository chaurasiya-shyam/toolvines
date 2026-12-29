import React from 'react';
import { Upload, RotateCcw, FileJson, Settings, ChevronLeft, ChevronRight, BookOpen, Moon, Sun, BarChart2, ZoomIn, ZoomOut, Save, Sparkles } from 'lucide-react';
import { Category, truncateFilename } from '../utils/annotationTypes';

interface HeaderProps {
  imageName: string;
  imageSize: { width: number; height: number };
  pages: string[];
  activePageIndex: number;
  setActivePageIndex: React.Dispatch<React.SetStateAction<number>>;
  categories: Category[];
  activeCategoryId: string;
  setActiveCategoryId: (id: string) => void;
  isLeftDrawerOpen: boolean;
  setIsLeftDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isRightSidebarOpen: boolean;
  setIsRightSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSidebarTab: (tab: any) => void;
  isDarkMode: boolean;
  setIsDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  setShowShortcutModal: React.Dispatch<React.SetStateAction<boolean>>;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  lastSaved: number | null;
  triggerManualSave: () => void;
  formatTimeAgo: (ts: number) => string;
  handleAiAutoLabel: () => void;
  isAutoLabeling: boolean;
  jsonFileInputRef: React.RefObject<HTMLInputElement | null>;
}

export function AnnotationHeader({
  imageName, imageSize, pages, activePageIndex, setActivePageIndex,
  categories, activeCategoryId, setActiveCategoryId,
  isLeftDrawerOpen, setIsLeftDrawerOpen, isRightSidebarOpen, setIsRightSidebarOpen, setSidebarTab,
  isDarkMode, setIsDarkMode, setShowShortcutModal, isFullscreen, toggleFullscreen,
  lastSaved, triggerManualSave, formatTimeAgo, handleAiAutoLabel, isAutoLabeling, jsonFileInputRef
}: HeaderProps) {
  const activeCat = categories.find(c => c.id === activeCategoryId);

  return (
    <header className="flex justify-between items-center bg-white border border-slate-200 rounded-xl px-4 py-2 mb-3 shadow-sm shrink-0 select-none dark:bg-slate-900 dark:border-slate-800">
      {/* Left: Brand + File Info */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-bold text-xs text-indigo-650 tracking-wider uppercase shrink-0 dark:text-indigo-400">Annotation Tool</span>
        {pages.length > 0 ? (
          <>
            <span className="text-slate-300 font-light select-none shrink-0">|</span>
            <div className="flex items-center gap-1.5 bg-slate-100/80 px-2.5 py-1 rounded-full border border-slate-200/30 min-w-0 dark:bg-slate-800 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-700 font-sans truncate max-w-36 dark:text-slate-300" title={imageName}>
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
                className="hidden sm:flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 px-2 py-1 rounded-lg shrink-0 cursor-pointer transition dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/60 dark:border-emerald-900"
                title={`Click to save manually (Last saved ${formatTimeAgo(lastSaved)})`}
              >
                <Save className="h-3 w-3" />
                <span>{formatTimeAgo(lastSaved)}</span>
              </button>
            )}
          </>
        ) : (
          <span className="text-[10px] bg-slate-100 px-2.5 py-1 rounded-full font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">No document loaded</span>
        )}
      </div>



      {/* Right: Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Page nav */}
        {pages.length > 1 && (
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 mr-1 dark:bg-slate-950/40 dark:border-slate-800">
            <button type="button" onClick={() => setActivePageIndex(prev => Math.max(0, prev - 1))} disabled={activePageIndex === 0}
              className="p-1 hover:bg-slate-200 rounded text-slate-600 disabled:opacity-30 cursor-pointer transition dark:text-slate-400" title="Previous Page">
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="text-[10px] font-bold text-slate-700 select-none px-0.5 dark:text-slate-300">
              {activePageIndex + 1}/{pages.length}
            </span>
            <button type="button" onClick={() => setActivePageIndex(prev => Math.min(pages.length - 1, prev + 1))} disabled={activePageIndex === pages.length - 1}
              className="p-1 hover:bg-slate-200 rounded text-slate-600 disabled:opacity-30 cursor-pointer transition dark:text-slate-400" title="Next Page">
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
              className="p-1.5 hover:bg-indigo-50 hover:text-indigo-650 rounded-lg text-slate-400 transition cursor-pointer flex items-center justify-center shrink-0 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
              title="AI Auto-Label Shapes"
              aria-label="AI Auto-Label"
            >
              {isAutoLabeling ? (
                <RotateCcw className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
              ) : (
                <Sparkles className="h-4 w-4 text-indigo-500 animate-pulse" />
              )}
            </button>

            <button onClick={() => jsonFileInputRef.current?.click()}
              className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-250 rounded-xl text-slate-700 transition cursor-pointer flex items-center gap-1.5 shadow-xs text-[10px] font-bold dark:bg-slate-950/40 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
              title="Import JSON Overlay" aria-label="Import JSON">
              <Upload className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span className="hidden sm:inline">Import JSON</span>
            </button>

            <button onClick={() => setIsLeftDrawerOpen(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-bold transition duration-205 flex items-center gap-1.5 cursor-pointer ${isLeftDrawerOpen
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300'
                  : 'bg-white border-slate-250 text-slate-700 hover:bg-slate-50 shadow-xs dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:border-slate-800'
                }`}
              title="Toggle JSON Editor & Dataset Overlay (Paste/Edit JSON)" aria-label="JSON Editor">
              <FileJson className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">JSON Dataset Overlay</span>
            </button>

            <button onClick={() => { setSidebarTab('stats'); setIsRightSidebarOpen(true); }}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition cursor-pointer dark:hover:bg-slate-800 dark:hover:text-indigo-400"
              title="Annotation Stats" aria-label="Annotation Stats">
              <BarChart2 className="h-4 w-4" />
            </button>

            <button onClick={() => setIsRightSidebarOpen(prev => !prev)}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${isRightSidebarOpen
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300'
                  : 'border-transparent text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              title="Toggle Properties Panel" aria-label="Properties Panel">
              <Settings className="h-4 w-4" />
            </button>
          </>
        )}

        <button
          onClick={() => setIsDarkMode(p => !p)}
          className={`p-1.5 rounded-lg transition cursor-pointer ${isDarkMode ? 'bg-slate-800 text-yellow-300 hover:bg-slate-700' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'}`}
          title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Dark Mode"
        >
          {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Keyboard shortcuts / Guide */}
        <button
          onClick={() => setShowShortcutModal(true)}
          className="p-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-250 text-amber-700 hover:text-amber-805 rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-sm dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/60"
          title="Open Annotation Guide & Keyboard Shortcuts (?)"
          aria-label="Keyboard Shortcuts Guide"
        >
          <BookOpen className="h-4 w-4" />
          <span className="hidden lg:inline text-xs font-bold text-amber-800 dark:text-amber-200">Guide</span>
        </button>

        <span className="text-slate-300 font-light select-none mx-0.5">|</span>

        {/* PRIMARY fullscreen Focus Mode trigger */}
        <button
          onClick={toggleFullscreen}
          id="fullscreen-toggle-btn"
          className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${isFullscreen
              ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100 shadow-sm dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-300 dark:hover:bg-amber-950/60'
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
  );
}
