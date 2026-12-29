'use client';

import { useId, useMemo, useState, useCallback } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { triggerDownload } from '@/lib/tool-utils';
import { buildBoxShadowCss, buildGradientCode, generateBlobSvgPath, generateWaveLayerPath, hexToRgb, normalizeHexColor, type GradientStop, type ShadowLayer } from '@/lib/developer/css-ui-generators';
import { Download, Plus, RefreshCw, RotateCcw, Trash2, ArrowLeftRight } from 'lucide-react';

type CssTab =
  | 'css-box-shadow-generator'
  | 'css-gradient-generator'
  | 'glassmorphism-generator'
  | 'flexbox-playground'
  | 'css-grid-generator'
  | 'svg-blob-generator'
  | 'svg-wave-generator';

function ColorInput({
  label,
  value,
  onChange,
  id,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  id?: string;
}) {
  const autoId = useId();
  const baseId = id || autoId;
  const [draft, setDraft] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setDraft(value);
  }

  const pickerSafe = normalizeHexColor(value, '#4f46e5');

  return (
    <div>
      <label className="tv-label" htmlFor={`${baseId}-hex`}>
        {label}
      </label>
      <div className="flex gap-2 mt-1">
        <input
          id={baseId}
          aria-label={`${label} color swatch`}
          type="color"
          value={pickerSafe}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange(e.target.value);
          }}
          className="h-9 w-12 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer shrink-0 bg-transparent"
        />
        <input
          id={`${baseId}-hex`}
          type="text"
          value={draft}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            if (/^#?[0-9a-fA-F]{3}$/.test(raw) || /^#?[0-9a-fA-F]{6}$/.test(raw)) {
              onChange(normalizeHexColor(raw, pickerSafe));
            }
          }}
          onBlur={() => setDraft(pickerSafe)}
          maxLength={7}
          className="tv-input font-mono text-xs flex-1"
          placeholder="#000000"
        />
      </div>
    </div>
  );
}

const DEFAULT_SHADOW_LAYERS: ShadowLayer[] = [
  { id: 's1', x: 0, y: 12, blur: 28, spread: -4, color: '#0f172a', opacity: 0.22, inset: false },
];

const DEFAULT_GRADIENT_STOPS: GradientStop[] = [
  { id: 'g1', color: '#4f46e5', position: 0 },
  { id: 'g2', color: '#ec4899', position: 100 },
];

export default function CssUiEngine({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<CssTab>(
    () => (tool?.id as CssTab) || 'css-box-shadow-generator'
  );

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as CssTab);
  }

  // ── Box Shadow Layers ──────────────────────────────────────────────────────
  const [shadowLayers, setShadowLayers] = useState<ShadowLayer[]>(DEFAULT_SHADOW_LAYERS);
  const [shadowBoxRadius, setShadowBoxRadius] = useState(16);
  const [shadowBoxBg, setShadowBoxBg] = useState('#ffffff');
  const [shadowCanvasBg, setShadowCanvasBg] = useState('#f1f5f9');

  // ── Gradient ───────────────────────────────────────────────────────────────
  const [gradType, setGradType] = useState<'linear' | 'radial' | 'conic'>('linear');
  const [gradAngle, setGradAngle] = useState(135);
  const [gradStops, setGradStops] = useState<GradientStop[]>(DEFAULT_GRADIENT_STOPS);

  // ── Glassmorphism ──────────────────────────────────────────────────────────
  const [glassBlur, setGlassBlur] = useState(12);
  const [glassOpacity, setGlassOpacity] = useState(0.25);
  const [glassSaturation, setGlassSaturation] = useState(140);
  const [glassRadius, setGlassRadius] = useState(20);
  const [glassBorderOpacity, setGlassBorderOpacity] = useState(0.3);
  const [glassColor, setGlassColor] = useState('#ffffff');
  const [glassBackdrop, setGlassBackdrop] = useState<'aurora' | 'sunset' | 'dark' | 'light'>('aurora');

  // ── Flexbox ────────────────────────────────────────────────────────────────
  const [flexDir, setFlexDir] = useState('row');
  const [flexJustify, setFlexJustify] = useState('center');
  const [flexAlign, setFlexAlign] = useState('center');
  const [flexWrap, setFlexWrap] = useState('wrap');
  const [flexAlignContent, setFlexAlignContent] = useState('normal');
  const [flexGap, setFlexGap] = useState(10);
  const [flexItems, setFlexItems] = useState<Array<{ id: number; grow: number; alignSelf: string }>>([
    { id: 1, grow: 0, alignSelf: 'auto' },
    { id: 2, grow: 0, alignSelf: 'auto' },
    { id: 3, grow: 0, alignSelf: 'auto' },
    { id: 4, grow: 0, alignSelf: 'auto' },
  ]);
  const [selectedFlexIdx, setSelectedFlexIdx] = useState<number>(0);

  // ── Grid ───────────────────────────────────────────────────────────────────
  const [gridCols, setGridCols] = useState(3);
  const [gridRows, setGridRows] = useState(2);
  const [gridRowGap, setGridRowGap] = useState(12);
  const [gridColGap, setGridColGap] = useState(12);
  const [gridHeroSpan, setGridHeroSpan] = useState<number>(1);
  const [gridAutoFit, setGridAutoFit] = useState(false);

  // ── SVG Blob ───────────────────────────────────────────────────────────────
  const [blobSeedHistory, setBlobSeedHistory] = useState<number[]>([42]);
  const [blobPoints, setBlobPoints] = useState(7);
  const [blobWobble, setBlobWobble] = useState(0.26);
  const [blobColor, setBlobColor] = useState('#4f46e5');
  const [blobColorB, setBlobColorB] = useState('#ec4899');
  const [blobFillMode, setBlobFillMode] = useState<'solid' | 'gradient' | 'outline'>('gradient');

  // ── SVG Wave ───────────────────────────────────────────────────────────────
  const [waveHeight, setWaveHeight] = useState(110);
  const [waveFrequency, setWaveFrequency] = useState(4);
  const [waveLayers, setWaveLayers] = useState(2);
  const [wavePhase, setWavePhase] = useState(0);
  const [waveFlip, setWaveFlip] = useState(false);
  const [waveStyle, setWaveStyle] = useState<'smooth' | 'sharp'>('smooth');
  const [waveColor, setWaveColor] = useState('#4f46e5');
  const [waveOpacity, setWaveOpacity] = useState(0.85);

  const [outputTab, setOutputTab] = useState<'css' | 'tailwind' | 'html'>('css');

  const resetTab = useCallback(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        setShadowLayers(DEFAULT_SHADOW_LAYERS);
        setShadowBoxRadius(16);
        setShadowBoxBg('#ffffff');
        setShadowCanvasBg('#f1f5f9');
        break;
      case 'css-gradient-generator':
        setGradType('linear');
        setGradAngle(135);
        setGradStops(DEFAULT_GRADIENT_STOPS);
        break;
      case 'glassmorphism-generator':
        setGlassBlur(12);
        setGlassOpacity(0.25);
        setGlassSaturation(140);
        setGlassRadius(20);
        setGlassBorderOpacity(0.3);
        setGlassColor('#ffffff');
        setGlassBackdrop('aurora');
        break;
      case 'flexbox-playground':
        setFlexDir('row');
        setFlexJustify('center');
        setFlexAlign('center');
        setFlexWrap('wrap');
        setFlexAlignContent('normal');
        setFlexGap(10);
        setFlexItems([
          { id: 1, grow: 0, alignSelf: 'auto' },
          { id: 2, grow: 0, alignSelf: 'auto' },
          { id: 3, grow: 0, alignSelf: 'auto' },
          { id: 4, grow: 0, alignSelf: 'auto' },
        ]);
        break;
      case 'css-grid-generator':
        setGridCols(3);
        setGridRows(2);
        setGridRowGap(12);
        setGridColGap(12);
        setGridHeroSpan(1);
        setGridAutoFit(false);
        break;
      case 'svg-blob-generator':
        setBlobSeedHistory([42]);
        setBlobPoints(7);
        setBlobWobble(0.26);
        setBlobColor('#4f46e5');
        setBlobColorB('#ec4899');
        setBlobFillMode('gradient');
        break;
      case 'svg-wave-generator':
        setWaveHeight(110);
        setWaveFrequency(4);
        setWaveLayers(2);
        setWavePhase(0);
        setWaveFlip(false);
        setWaveStyle('smooth');
        setWaveColor('#4f46e5');
        setWaveOpacity(0.85);
        break;
    }
  }, [activeTab]);

  // Derived computations
  const shadowResult = useMemo(() => buildBoxShadowCss(shadowLayers), [shadowLayers]);
  const gradientResult = useMemo(
    () => buildGradientCode({ type: gradType, angle: gradAngle, stops: gradStops }),
    [gradType, gradAngle, gradStops]
  );
  const glassRgb = hexToRgb(glassColor, '#ffffff');
  const currentBlobSeed = blobSeedHistory[blobSeedHistory.length - 1] ?? 42;
  const blobPath = useMemo(
    () => generateBlobSvgPath(blobPoints, currentBlobSeed, blobWobble),
    [blobPoints, currentBlobSeed, blobWobble]
  );

  const blobSvgMarkup = useMemo(() => {
    const safeA = normalizeHexColor(blobColor, '#4f46e5');
    const safeB = normalizeHexColor(blobColorB, '#ec4899');
    if (blobFillMode === 'outline') {
      return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">\n  <path fill="none" stroke="${safeA}" stroke-width="4" d="${blobPath}" />\n</svg>`;
    }
    if (blobFillMode === 'gradient') {
      return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">\n  <defs>\n    <linearGradient id="blobGrad" x1="0%" y1="0%" x2="100%" y2="100%">\n      <stop offset="0%" stop-color="${safeA}" />\n      <stop offset="100%" stop-color="${safeB}" />\n    </linearGradient>\n  </defs>\n  <path fill="url(#blobGrad)" d="${blobPath}" />\n</svg>`;
    }
    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">\n  <path fill="${safeA}" d="${blobPath}" />\n</svg>`;
  }, [blobColor, blobColorB, blobFillMode, blobPath]);

  const wavePaths = useMemo(() => {
    return Array.from({ length: waveLayers }, (_, idx) => ({
      id: idx,
      d: generateWaveLayerPath({
        height: Math.max(25, waveHeight - idx * 24),
        frequency: waveFrequency,
        phaseShift: wavePhase + idx,
        flipVertical: waveFlip,
        style: waveStyle,
      }),
      opacity:
        idx === waveLayers - 1
          ? waveOpacity
          : parseFloat(Math.max(0.2, waveOpacity * (0.35 + idx * 0.25)).toFixed(2)),
    }));
  }, [waveHeight, waveFrequency, waveLayers, wavePhase, waveFlip, waveStyle, waveOpacity]);

  const waveSvgMarkup = useMemo(() => {
    const safeW = normalizeHexColor(waveColor, '#4f46e5');
    const paths = wavePaths
      .map((p) => `  <path fill="${safeW}" fill-opacity="${p.opacity}" d="${p.d}" />`)
      .join('\n');
    return `<svg viewBox="0 0 1440 320" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">\n${paths}\n</svg>`;
  }, [waveColor, wavePaths]);

  const cssCode = useMemo(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        return `border-radius: ${shadowBoxRadius}px;\nbox-shadow: ${shadowResult.cssValue};`;
      case 'css-gradient-generator':
        return `background: ${gradientResult.cssValue};`;
      case 'glassmorphism-generator':
        return `background: rgba(${glassRgb[0]}, ${glassRgb[1]}, ${glassRgb[2]}, ${glassOpacity});\nbackdrop-filter: blur(${glassBlur}px) saturate(${glassSaturation}%);\n-webkit-backdrop-filter: blur(${glassBlur}px) saturate(${glassSaturation}%);\nborder-radius: ${glassRadius}px;\nborder: 1px solid rgba(255, 255, 255, ${glassBorderOpacity});\nbox-shadow: 0 8px 32px rgba(15, 23, 42, 0.22);`;
      case 'flexbox-playground':
        return `.flex-container {\n  display: flex;\n  flex-direction: ${flexDir};\n  justify-content: ${flexJustify};\n  align-items: ${flexAlign};\n  align-content: ${flexAlignContent};\n  flex-wrap: ${flexWrap};\n  gap: ${flexGap}px;\n}`;
      case 'css-grid-generator':
        return `.grid-container {\n  display: grid;\n  grid-template-columns: ${gridAutoFit ? 'repeat(auto-fit, minmax(180px, 1fr))' : `repeat(${gridCols}, 1fr)`};\n  grid-template-rows: repeat(${gridRows}, minmax(60px, 1fr));\n  row-gap: ${gridRowGap}px;\n  column-gap: ${gridColGap}px;\n}${gridHeroSpan > 1 ? `\n.grid-item-1 {\n  grid-column: span ${Math.min(gridHeroSpan, gridCols)};\n}` : ''}`;
      case 'svg-blob-generator':
        return blobSvgMarkup;
      case 'svg-wave-generator':
        return waveSvgMarkup;
      default:
        return '';
    }
  }, [
    activeTab,
    shadowBoxRadius,
    shadowResult,
    gradientResult,
    glassRgb,
    glassOpacity,
    glassBlur,
    glassSaturation,
    glassRadius,
    glassBorderOpacity,
    flexDir,
    flexJustify,
    flexAlign,
    flexAlignContent,
    flexWrap,
    flexGap,
    gridAutoFit,
    gridCols,
    gridRows,
    gridRowGap,
    gridColGap,
    gridHeroSpan,
    blobSvgMarkup,
    waveSvgMarkup,
  ]);

  const tailwindCode = useMemo(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        return `rounded-[${shadowBoxRadius}px] ${shadowResult.tailwindClass}`;
      case 'css-gradient-generator':
        return gradientResult.tailwindClass;
      case 'glassmorphism-generator':
        return `bg-[rgba(${glassRgb[0]},${glassRgb[1]},${glassRgb[2]},${glassOpacity})] backdrop-blur-[${glassBlur}px] backdrop-saturate-[${glassSaturation}%] rounded-[${glassRadius}px] border border-white/[${glassBorderOpacity}] shadow-[0_8px_32px_rgba(15,23,42,0.22)]`;
      case 'flexbox-playground': {
        const jMap: Record<string, string> = {
          'flex-start': 'justify-start',
          center: 'justify-center',
          'flex-end': 'justify-end',
          'space-between': 'justify-between',
          'space-around': 'justify-around',
          'space-evenly': 'justify-evenly',
        };
        const aMap: Record<string, string> = {
          stretch: 'items-stretch',
          center: 'items-center',
          'flex-start': 'items-start',
          'flex-end': 'items-end',
          baseline: 'items-baseline',
        };
        const dMap: Record<string, string> = {
          row: 'flex-row',
          'row-reverse': 'flex-row-reverse',
          column: 'flex-col',
          'column-reverse': 'flex-col-reverse',
        };
        return `flex ${dMap[flexDir] || 'flex-row'} ${jMap[flexJustify] || 'justify-center'} ${aMap[flexAlign] || 'items-center'} flex-${flexWrap} gap-[${flexGap}px]`;
      }
      case 'css-grid-generator':
        return gridAutoFit
          ? `grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-y-[${gridRowGap}px] gap-x-[${gridColGap}px]`
          : `grid grid-cols-${gridCols} grid-rows-${gridRows} gap-y-[${gridRowGap}px] gap-x-[${gridColGap}px]`;
      default:
        return '';
    }
  }, [
    activeTab,
    shadowBoxRadius,
    shadowResult,
    gradientResult,
    glassRgb,
    glassOpacity,
    glassBlur,
    glassSaturation,
    glassRadius,
    glassBorderOpacity,
    flexDir,
    flexJustify,
    flexAlign,
    flexWrap,
    flexGap,
    gridAutoFit,
    gridCols,
    gridRows,
    gridRowGap,
    gridColGap,
  ]);

  const htmlCode = useMemo(() => {
    if (activeTab === 'css-grid-generator') {
      const cells = Array.from(
        { length: gridCols * gridRows },
        (_, i) => `  <div class="grid-item grid-item-${i + 1}">${i + 1}</div>`
      ).join('\n');
      return `<div class="grid-container">\n${cells}\n</div>`;
    }
    if (activeTab === 'flexbox-playground') {
      const boxes = flexItems
        .map((it) => `  <div class="flex-item">${it.id}</div>`)
        .join('\n');
      return `<div class="flex-container">\n${boxes}\n</div>`;
    }
    return '';
  }, [activeTab, gridCols, gridRows, flexItems]);

  const isSvgTab = activeTab === 'svg-blob-generator' || activeTab === 'svg-wave-generator';
  const supportsHtmlTab = ['css-grid-generator', 'flexbox-playground'].includes(activeTab);

  const displayCode =
    outputTab === 'tailwind' && tailwindCode
      ? tailwindCode
      : outputTab === 'html' && htmlCode
        ? htmlCode
        : cssCode;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Controls Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              Settings
            </h3>
            <button
              type="button"
              onClick={resetTab}
              title="Reset to defaults"
              className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 transition cursor-pointer dark:text-slate-400 dark:hover:text-indigo-400"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div className="space-y-4">
            {/* ── 1. Multi-Layer Box Shadow ── */}
            {activeTab === 'css-box-shadow-generator' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    {
                      label: 'Subtle Card',
                      layers: [{ id: 'p1', x: 0, y: 4, blur: 12, spread: -2, color: '#0f172a', opacity: 0.12, inset: false }],
                    },
                    {
                      label: 'Floating Modal',
                      layers: [
                        { id: 'p2a', x: 0, y: 20, blur: 40, spread: -8, color: '#0f172a', opacity: 0.25, inset: false },
                        { id: 'p2b', x: 0, y: 4, blur: 10, spread: 0, color: '#4f46e5', opacity: 0.12, inset: false },
                      ],
                    },
                    {
                      label: 'Inner Glow',
                      layers: [{ id: 'p3', x: 0, y: 2, blur: 14, spread: 2, color: '#4f46e5', opacity: 0.35, inset: true }],
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setShadowLayers(preset.layers)}
                      className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-bold hover:border-indigo-400 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {shadowLayers.map((layer, idx) => (
                  <div
                    key={layer.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5 bg-slate-50/60 dark:bg-slate-950/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Layer {idx + 1}
                      </span>
                      {shadowLayers.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove shadow layer ${idx + 1}`}
                          onClick={() =>
                            setShadowLayers((prev) => prev.filter((item) => item.id !== layer.id))
                          }
                          className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer dark:hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {[
                      { key: 'x' as const, label: 'Offset X', min: -50, max: 50 },
                      { key: 'y' as const, label: 'Offset Y', min: -50, max: 50 },
                      { key: 'blur' as const, label: 'Blur Radius', min: 0, max: 100 },
                      { key: 'spread' as const, label: 'Spread Radius', min: -30, max: 50 },
                    ].map((s) => (
                      <div key={s.key}>
                        <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                          <label htmlFor={`sh-${layer.id}-${s.key}`}>{s.label}</label>
                          <span>{layer[s.key]}px</span>
                        </div>
                        <input
                          id={`sh-${layer.id}-${s.key}`}
                          type="range"
                          min={s.min}
                          max={s.max}
                          value={layer[s.key]}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setShadowLayers((prev) =>
                              prev.map((it) => (it.id === layer.id ? { ...it, [s.key]: val } : it))
                            );
                          }}
                          className="w-full accent-indigo-600 cursor-pointer"
                        />
                      </div>
                    ))}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <ColorInput
                        label="Shadow Color"
                        id={`sh-col-${layer.id}`}
                        value={layer.color}
                        onChange={(col) =>
                          setShadowLayers((prev) =>
                            prev.map((it) => (it.id === layer.id ? { ...it, color: col } : it))
                          )
                        }
                      />
                      <div>
                        <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                          <label htmlFor={`sh-op-${layer.id}`}>Opacity</label>
                          <span>{layer.opacity}</span>
                        </div>
                        <input
                          id={`sh-op-${layer.id}`}
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={layer.opacity}
                          onChange={(e) => {
                            const op = Number(e.target.value);
                            setShadowLayers((prev) =>
                              prev.map((it) => (it.id === layer.id ? { ...it, opacity: op } : it))
                            );
                          }}
                          className="w-full accent-indigo-600 cursor-pointer mt-2"
                        />
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={layer.inset}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setShadowLayers((prev) =>
                            prev.map((it) => (it.id === layer.id ? { ...it, inset: checked } : it))
                          );
                        }}
                        className="accent-indigo-600"
                      />
                      Inset Shadow
                    </label>
                  </div>
                ))}

                {shadowLayers.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      setShadowLayers((prev) => [
                        ...prev,
                        {
                          id: `s-${Date.now()}`,
                          x: 0,
                          y: 4,
                          blur: 10,
                          spread: 0,
                          color: '#000000',
                          opacity: 0.12,
                          inset: false,
                        },
                      ])
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-300 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 cursor-pointer dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Shadow Layer
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                      <label htmlFor="sh-card-radius">Card Radius</label>
                      <span>{shadowBoxRadius}px</span>
                    </div>
                    <input
                      id="sh-card-radius"
                      type="range"
                      min={0}
                      max={40}
                      value={shadowBoxRadius}
                      onChange={(e) => setShadowBoxRadius(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer mt-2"
                    />
                  </div>
                  <ColorInput label="Box Fill" id="sh-box-bg" value={shadowBoxBg} onChange={setShadowBoxBg} />
                  <ColorInput label="Canvas BG" id="sh-canvas-bg" value={shadowCanvasBg} onChange={setShadowCanvasBg} />
                </div>
              </div>
            )}

            {/* ── 2. Gradient Generator ── */}
            {activeTab === 'css-gradient-generator' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    {
                      label: 'Indigo Sunset',
                      stops: [
                        { id: '1', color: '#4f46e5', position: 0 },
                        { id: '2', color: '#ec4899', position: 50 },
                        { id: '3', color: '#f59e0b', position: 100 },
                      ],
                    },
                    {
                      label: 'Ocean Mint',
                      stops: [
                        { id: '4', color: '#06b6d4', position: 0 },
                        { id: '5', color: '#10b981', position: 100 },
                      ],
                    },
                    {
                      label: 'Midnight Neon',
                      stops: [
                        { id: '6', color: '#0f172a', position: 0 },
                        { id: '7', color: '#6366f1', position: 60 },
                        { id: '8', color: '#38bdf8', position: 100 },
                      ],
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setGradStops(preset.stops)}
                      className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-bold hover:border-indigo-400 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div>
                  <span className="tv-label block mb-1">Gradient Type</span>
                  <div className="flex gap-3">
                    {(['linear', 'radial', 'conic'] as const).map((t) => (
                      <label key={t} className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input type="radio" checked={gradType === t} onChange={() => setGradType(t)} className="accent-indigo-600" />
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>

                {gradType !== 'radial' && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                      <label htmlFor="grad-angle">Angle</label>
                      <span>{gradAngle}°</span>
                    </div>
                    <input
                      id="grad-angle"
                      type="range"
                      min={0}
                      max={360}
                      value={gradAngle}
                      onChange={(e) => setGradAngle(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                )}

                <div className="space-y-3">
                  {gradStops.map((stop, idx) => (
                    <div key={stop.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          Stop {idx + 1} ({stop.position}%)
                        </span>
                        {gradStops.length > 2 && (
                          <button
                            type="button"
                            aria-label={`Remove stop ${idx + 1}`}
                            onClick={() => setGradStops((prev) => prev.filter((s) => s.id !== stop.id))}
                            className="text-rose-500 hover:text-rose-700 cursor-pointer dark:hover:text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <ColorInput
                        label="Stop Color"
                        id={`grad-stop-${stop.id}`}
                        value={stop.color}
                        onChange={(col) =>
                          setGradStops((prev) =>
                            prev.map((s) => (s.id === stop.id ? { ...s, color: col } : s))
                          )
                        }
                      />
                      <input
                        aria-label={`Stop ${idx + 1} position percentage`}
                        type="range"
                        min={0}
                        max={100}
                        value={stop.position}
                        onChange={(e) => {
                          const pos = Number(e.target.value);
                          setGradStops((prev) =>
                            prev.map((s) => (s.id === stop.id ? { ...s, position: pos } : s))
                          );
                        }}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setGradStops((prev) => [
                          ...prev,
                          { id: `gs-${Date.now()}`, color: '#38bdf8', position: 50 },
                        ])
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-200 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 cursor-pointer dark:border-indigo-800 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Color Stop
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setGradStops((prev) =>
                          [...prev]
                            .reverse()
                            .map((s, i, arr) => ({
                              ...s,
                              position: arr[arr.length - 1 - i].position,
                            }))
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" /> Reverse
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── 3. Glassmorphism ── */}
            {activeTab === 'glassmorphism-generator' && (
              <div className="space-y-4">
                <div>
                  <span className="tv-label block mb-1">Backdrop Environment</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['aurora', 'sunset', 'dark', 'light'] as const).map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => setGlassBackdrop(bg)}
                        className={`py-1.5 rounded-lg text-xs font-bold border capitalize cursor-pointer ${glassBackdrop === bg ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'}`}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                </div>
                {[
                  { id: 'gl-blur', label: 'Backdrop Blur', value: glassBlur, set: setGlassBlur, min: 0, max: 40, step: 1, unit: 'px' },
                  { id: 'gl-op', label: 'Glass Opacity', value: glassOpacity, set: setGlassOpacity, min: 0, max: 0.9, step: 0.05, unit: '' },
                  { id: 'gl-sat', label: 'Saturation Boost', value: glassSaturation, set: setGlassSaturation, min: 100, max: 220, step: 5, unit: '%' },
                  { id: 'gl-rad', label: 'Border Radius', value: glassRadius, set: setGlassRadius, min: 0, max: 48, step: 2, unit: 'px' },
                  { id: 'gl-bd', label: 'Border Opacity', value: glassBorderOpacity, set: setGlassBorderOpacity, min: 0, max: 1, step: 0.05, unit: '' },
                ].map((s) => (
                  <div key={s.id}>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                      <label htmlFor={s.id}>{s.label}</label>
                      <span>{s.value}{s.unit}</span>
                    </div>
                    <input
                      id={s.id}
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={s.value}
                      onChange={(e) => s.set(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                ))}
                <ColorInput label="Glass Tint Color" value={glassColor} onChange={setGlassColor} id="glass-color" />
              </div>
            )}


            {/* ── 5. Flexbox Playground ── */}
            {activeTab === 'flexbox-playground' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Centered Hero', dir: 'column', just: 'center', align: 'center', wrap: 'nowrap', gap: 12 },
                    { label: 'Navbar Header', dir: 'row', just: 'space-between', align: 'center', wrap: 'nowrap', gap: 16 },
                    { label: 'Wrap Card Grid', dir: 'row', just: 'flex-start', align: 'stretch', wrap: 'wrap', gap: 12 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setFlexDir(p.dir);
                        setFlexJustify(p.just);
                        setFlexAlign(p.align);
                        setFlexWrap(p.wrap);
                        setFlexGap(p.gap);
                      }}
                      className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-bold hover:border-indigo-400 cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {[
                  { id: 'fx-dir', label: 'flex-direction', value: flexDir, set: setFlexDir, opts: ['row', 'row-reverse', 'column', 'column-reverse'] },
                  { id: 'fx-just', label: 'justify-content', value: flexJustify, set: setFlexJustify, opts: ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'] },
                  { id: 'fx-align', label: 'align-items', value: flexAlign, set: setFlexAlign, opts: ['stretch', 'center', 'flex-start', 'flex-end', 'baseline'] },
                  { id: 'fx-ac', label: 'align-content', value: flexAlignContent, set: setFlexAlignContent, opts: ['normal', 'center', 'flex-start', 'flex-end', 'space-between', 'stretch'] },
                  { id: 'fx-wrap', label: 'flex-wrap', value: flexWrap, set: setFlexWrap, opts: ['nowrap', 'wrap', 'wrap-reverse'] },
                ].map((sel) => (
                  <div key={sel.id}>
                    <label className="tv-label" htmlFor={sel.id}>{sel.label}</label>
                    <select id={sel.id} value={sel.value} onChange={(e) => sel.set(e.target.value)} className="tv-input">
                      {sel.opts.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                ))}

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                    <label htmlFor="fx-gap">Gap</label>
                    <span>{flexGap}px</span>
                  </div>
                  <input id="fx-gap" type="range" min={0} max={48} value={flexGap} onChange={(e) => setFlexGap(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Flex Items ({flexItems.length})</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setFlexItems((prev) =>
                            prev.length < 8 ? [...prev, { id: prev.length + 1, grow: 0, alignSelf: 'auto' }] : prev
                          )
                        }
                        className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-600 border border-indigo-200 cursor-pointer dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-800"
                      >
                        + Item
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFlexItems((prev) => (prev.length > 2 ? prev.slice(0, -1) : prev))
                        }
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 cursor-pointer dark:bg-slate-800 dark:text-slate-400"
                      >
                        - Item
                      </button>
                    </div>
                  </div>
                  {flexItems[selectedFlexIdx] && (
                    <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                      <span className="font-semibold text-slate-600 dark:text-slate-400">Selected Box #{selectedFlexIdx + 1}:</span>
                      <button
                        type="button"
                        onClick={() =>
                          setFlexItems((prev) =>
                            prev.map((it, i) =>
                              i === selectedFlexIdx ? { ...it, grow: it.grow === 0 ? 1 : 0 } : it
                            )
                          )
                        }
                        className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${flexItems[selectedFlexIdx].grow > 0 ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-300 dark:border-slate-700'}`}
                      >
                        flex-grow: {flexItems[selectedFlexIdx].grow}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── 6. CSS Grid Generator ── */}
            {activeTab === 'css-grid-generator' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: 'Bento Grid', c: 3, r: 2, span: 2 },
                    { label: 'Dashboard 4×3', c: 4, r: 3, span: 3 },
                    { label: '12-Col Layout', c: 6, r: 2, span: 1 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setGridAutoFit(false);
                        setGridCols(p.c);
                        setGridRows(p.r);
                        setGridHeroSpan(p.span);
                      }}
                      className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-[11px] font-bold hover:border-indigo-400 cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={gridAutoFit} onChange={(e) => setGridAutoFit(e.target.checked)} className="accent-indigo-600" />
                  Responsive auto-fit tracks (minmax 180px)
                </label>
                {[
                  { id: 'gr-col', label: 'Columns', value: gridCols, set: setGridCols, min: 1, max: 8, unit: '' },
                  { id: 'gr-row', label: 'Rows', value: gridRows, set: setGridRows, min: 1, max: 6, unit: '' },
                  { id: 'gr-rgap', label: 'Row Gap', value: gridRowGap, set: setGridRowGap, min: 0, max: 40, unit: 'px' },
                  { id: 'gr-cgap', label: 'Column Gap', value: gridColGap, set: setGridColGap, min: 0, max: 40, unit: 'px' },
                  { id: 'gr-span', label: 'Item 1 Column Span', value: gridHeroSpan, set: setGridHeroSpan, min: 1, max: gridCols, unit: '' },
                ].map((s) => (
                  <div key={s.id}>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                      <label htmlFor={s.id}>{s.label}</label>
                      <span>{s.value}{s.unit}</span>
                    </div>
                    <input id={s.id} type="range" min={s.min} max={s.max} value={s.value} onChange={(e) => s.set(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
                  </div>
                ))}
              </div>
            )}

            {/* ── 7. SVG Blob Generator ── */}
            {activeTab === 'svg-blob-generator' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                    <label htmlFor="blob-pts">Control Points</label>
                    <span>{blobPoints}</span>
                  </div>
                  <input id="blob-pts" type="range" min={4} max={14} value={blobPoints} onChange={(e) => setBlobPoints(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                    <label htmlFor="blob-wob">Wobble Complexity</label>
                    <span>{Math.round(blobWobble * 100)}%</span>
                  </div>
                  <input id="blob-wob" type="range" min={0.08} max={0.55} step={0.02} value={blobWobble} onChange={(e) => setBlobWobble(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
                </div>
                <div className="flex gap-2">
                  {(['solid', 'gradient', 'outline'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setBlobFillMode(m)}
                      className={`flex-1 py-1.5 rounded-xl border text-xs font-bold capitalize cursor-pointer ${blobFillMode === m ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ColorInput label="Primary Color" value={blobColor} onChange={setBlobColor} id="blob-color" />
                  {blobFillMode === 'gradient' && (
                    <ColorInput label="Gradient Color 2" value={blobColorB} onChange={setBlobColorB} id="blob-color-b" />
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBlobSeedHistory((h) => [...h.slice(-15), Math.round(Math.random() * 10000)])}
                    className="flex-1 flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Randomize Shape
                  </button>
                  {blobSeedHistory.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setBlobSeedHistory((h) => h.slice(0, -1))}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Previous
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ── 8. SVG Wave Generator ── */}
            {activeTab === 'svg-wave-generator' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWaveStyle((s) => (s === 'smooth' ? 'sharp' : 'smooth'))}
                    className="py-1.5 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:border-indigo-400 cursor-pointer dark:border-slate-800 dark:text-slate-300"
                  >
                    Style: {waveStyle === 'smooth' ? 'Smooth Bezier' : 'Sharp Geometric'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWaveFlip((f) => !f)}
                    className="py-1.5 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:border-indigo-400 cursor-pointer dark:border-slate-800 dark:text-slate-300"
                  >
                    Edge: {waveFlip ? 'Top Header' : 'Bottom Footer'}
                  </button>
                </div>
                {[
                  { id: 'wv-h', label: 'Wave Height', value: waveHeight, set: setWaveHeight, min: 30, max: 260, step: 5, unit: 'px' },
                  { id: 'wv-f', label: 'Wave Frequency', value: waveFrequency, set: setWaveFrequency, min: 1, max: 8, step: 1, unit: '' },
                  { id: 'wv-l', label: 'Stacked Layers', value: waveLayers, set: setWaveLayers, min: 1, max: 3, step: 1, unit: '' },
                  { id: 'wv-op', label: 'Front Opacity', value: waveOpacity, set: setWaveOpacity, min: 0.2, max: 1, step: 0.05, unit: '' },
                ].map((s) => (
                  <div key={s.id}>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1 dark:text-slate-400">
                      <label htmlFor={s.id}>{s.label}</label>
                      <span>{s.value}{s.unit}</span>
                    </div>
                    <input id={s.id} type="range" min={s.min} max={s.max} step={s.step} value={s.value} onChange={(e) => s.set(Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
                  </div>
                ))}
                <ColorInput label="Wave Fill Color" value={waveColor} onChange={setWaveColor} id="wave-color" />
                <button
                  type="button"
                  onClick={() => setWavePhase((p) => p + 1)}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Shift Wave Phase
                </button>
              </div>
            )}


          </div>
        </div>

        {/* Right Preview & Code Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-col justify-between min-h-[420px]">
            {/* Visual Canvas */}
            <div
              className="flex-1 flex justify-center items-center rounded-xl p-6 min-h-[220px] overflow-hidden relative transition-colors"
              style={
                activeTab === 'css-box-shadow-generator'
                    ? { backgroundColor: normalizeHexColor(shadowCanvasBg, '#f1f5f9') }
                    : activeTab === 'glassmorphism-generator'
                      ? {
                          background:
                            glassBackdrop === 'sunset'
                              ? 'linear-gradient(135deg, #f97316 0%, #ec4899 55%, #6366f1 100%)'
                              : glassBackdrop === 'dark'
                                ? 'radial-gradient(circle at top left, #312e81, #0f172a)'
                                : glassBackdrop === 'light'
                                  ? 'linear-gradient(135deg, #e0e7ff, #fce7f3)'
                                  : 'linear-gradient(135deg, #6366f1 0%, #06b6d4 50%, #ec4899 100%)',
                        }
                      : { background: '#f8fafc' }
              }
            >
              {activeTab === 'flexbox-playground' ? (
                <div
                  className="w-full h-full bg-white border border-slate-200 rounded-xl p-3 min-h-[180px] dark:bg-slate-900 dark:border-slate-800"
                  style={{
                    display: 'flex',
                    flexDirection: flexDir as React.CSSProperties['flexDirection'],
                    justifyContent: flexJustify,
                    alignItems: flexAlign,
                    alignContent: flexAlignContent,
                    flexWrap: flexWrap as React.CSSProperties['flexWrap'],
                    gap: `${flexGap}px`,
                  }}
                >
                  {flexItems.map((it, i) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setSelectedFlexIdx(i)}
                      className={`px-3.5 py-2 text-white font-bold flex justify-center items-center rounded-lg text-sm cursor-pointer transition ${
                        selectedFlexIdx === i ? 'ring-2 ring-slate-900' : ''
                      }`}
                      style={{
                        background: ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#f43f5e', '#14b8a6'][i % 8],
                        flexGrow: it.grow,
                        minWidth: '40px',
                        minHeight: '40px',
                      }}
                    >
                      {it.id}
                    </button>
                  ))}
                </div>
              ) : activeTab === 'css-grid-generator' ? (
                <div
                  className="w-full min-h-[180px]"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: gridAutoFit
                      ? 'repeat(auto-fit, minmax(120px, 1fr))'
                      : `repeat(${gridCols}, 1fr)`,
                    gridTemplateRows: `repeat(${gridRows}, minmax(42px, 1fr))`,
                    rowGap: `${gridRowGap}px`,
                    columnGap: `${gridColGap}px`,
                  }}
                >
                  {Array.from({ length: gridCols * gridRows }).map((_, i) => (
                    <div
                      key={i}
                      style={i === 0 && gridHeroSpan > 1 ? { gridColumn: `span ${Math.min(gridHeroSpan, gridCols)}` } : undefined}
                      className="bg-indigo-200 border border-indigo-300 rounded-lg flex justify-center items-center font-bold text-indigo-900 text-xs py-2"
                    >
                      {i + 1}
                    </div>
                  ))}
                </div>
              ) : activeTab === 'svg-blob-generator' ? (
                <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-48 h-48 drop-shadow-md">
                  {blobFillMode === 'gradient' && (
                    <defs>
                      <linearGradient id="blobPreviewGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={normalizeHexColor(blobColor, '#4f46e5')} />
                        <stop offset="100%" stopColor={normalizeHexColor(blobColorB, '#ec4899')} />
                      </linearGradient>
                    </defs>
                  )}
                  <path
                    fill={
                      blobFillMode === 'outline'
                        ? 'none'
                        : blobFillMode === 'gradient'
                          ? 'url(#blobPreviewGrad)'
                          : normalizeHexColor(blobColor, '#4f46e5')
                    }
                    stroke={blobFillMode === 'outline' ? normalizeHexColor(blobColor, '#4f46e5') : undefined}
                    strokeWidth={blobFillMode === 'outline' ? 4 : undefined}
                    d={blobPath}
                  />
                </svg>
              ) : activeTab === 'svg-wave-generator' ? (
                <div className="w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:border-slate-800">
                  {!waveFlip && <div className="h-12" />}
                  <svg viewBox="0 0 1440 320" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-36 block">
                    {wavePaths.map((p) => (
                      <path
                        key={p.id}
                        fill={normalizeHexColor(waveColor, '#4f46e5')}
                        fillOpacity={p.opacity}
                        d={p.d}
                      />
                    ))}
                  </svg>
                  {waveFlip && <div className="h-12" />}
                </div>
              ) : activeTab === 'glassmorphism-generator' ? (
                <div
                  className="w-52 h-36 flex justify-center items-center font-bold text-white text-xs text-center p-4"
                  style={{
                    background: `rgba(${glassRgb[0]}, ${glassRgb[1]}, ${glassRgb[2]}, ${glassOpacity})`,
                    backdropFilter: `blur(${glassBlur}px) saturate(${glassSaturation}%)`,
                    WebkitBackdropFilter: `blur(${glassBlur}px) saturate(${glassSaturation}%)`,
                    borderRadius: `${glassRadius}px`,
                    border: `1px solid rgba(255,255,255,${glassBorderOpacity})`,
                    boxShadow: '0 8px 32px rgba(15, 23, 42, 0.22)',
                  }}
                >
                  Glassmorphism Card
                </div>
              ) : (
                <div
                  className="w-44 h-32 flex justify-center items-center font-bold text-xs"
                  style={{
                    color: '#334155', // The card keeps its own colours in dark mode.
                    background:
                      activeTab === 'css-gradient-generator'
                        ? gradientResult.cssValue
                        : normalizeHexColor(shadowBoxBg, '#ffffff'),
                    borderRadius:
                      activeTab === 'css-box-shadow-generator' ? `${shadowBoxRadius}px` : '16px',
                    boxShadow:
                      activeTab === 'css-box-shadow-generator' ? shadowResult.cssValue : undefined,
                  }}
                >
                  {activeTab === 'css-box-shadow-generator' ? 'Elevation Card' : ''}
                </div>
              )}
            </div>

            {/* Output Tabs */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest font-sans">
                  {isSvgTab
                    ? 'SVG Markup'
                    : outputTab === 'tailwind'
                      ? 'Tailwind Classes'
                      : outputTab === 'html'
                        ? 'HTML Structure'
                        : 'Generated CSS'}
                </span>
                {!isSvgTab && (
                  <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setOutputTab('css')}
                      className={`px-2 py-0.5 rounded-md transition cursor-pointer ${outputTab === 'css' ? 'bg-white dark:bg-slate-900 text-indigo-700 shadow-xs dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      CSS
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutputTab('tailwind')}
                      className={`px-2 py-0.5 rounded-md transition cursor-pointer ${outputTab === 'tailwind' ? 'bg-white dark:bg-slate-900 text-indigo-700 shadow-xs dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      Tailwind
                    </button>
                    {supportsHtmlTab && (
                      <button
                        type="button"
                        onClick={() => setOutputTab('html')}
                        className={`px-2 py-0.5 rounded-md transition cursor-pointer ${outputTab === 'html' ? 'bg-white dark:bg-slate-900 text-indigo-700 shadow-xs dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}
                      >
                        HTML
                      </button>
                    )}
                  </div>
                )}
              </div>
              <textarea
                aria-label="Generated code"
                readOnly
                rows={isSvgTab ? 8 : 5}
                value={displayCode}
                className="tv-textarea font-mono text-xs bg-slate-50/50 dark:bg-slate-950/60 cursor-default"
              />
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
              {isSvgTab && (
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      new Blob([cssCode], { type: 'image/svg+xml;charset=utf-8' }),
                      `${activeTab === 'svg-blob-generator' ? 'blob' : 'wave'}.svg`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .svg
                </button>
              )}
              <CopyBtn value={displayCode} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
