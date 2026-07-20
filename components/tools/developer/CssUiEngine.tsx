'use client';

import { useMemo, useState, useCallback } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { RefreshCw, RotateCcw } from 'lucide-react';

type CssTab =
  | 'css-box-shadow-generator'
  | 'css-gradient-generator'
  | 'glassmorphism-generator'
  | 'neumorphism-generator'
  | 'flexbox-playground'
  | 'css-grid-generator'
  | 'svg-blob-generator'
  | 'svg-wave-generator'
  | 'css-animation-generator'
  | 'css-button-generator';

// ─── Helpers ────────────────────────────────────────────────────────────────

function adjustHex(hex: string, amount: number): string {
  const clamp = (n: number) => Math.min(255, Math.max(0, n));
  const r = clamp(parseInt(hex.slice(1, 3), 16) + amount);
  const g = clamp(parseInt(hex.slice(3, 5), 16) + amount);
  const b = clamp(parseInt(hex.slice(5, 7), 16) + amount);
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

// Dynamic blob path generation using bezier curves
function generateBlobPath(numPoints: number, seed: number): string {
  const cx = 100, cy = 100, baseR = 55;
  const pts = Array.from({ length: numPoints }, (_, i) => {
    const angle = (i / numPoints) * Math.PI * 2 - Math.PI / 2;
    const noise =
      0.75 +
      0.25 * Math.sin(seed * 2.7 + i * 1.93) +
      0.12 * Math.cos(seed * 1.3 + i * 3.7);
    const r = baseR * noise;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });

  const n = pts.length;
  const path = pts
    .map((p, i) => {
      const next = pts[(i + 1) % n];
      const prev = pts[(i - 1 + n) % n];
      const nextNext = pts[(i + 2) % n];
      const cp1x = p.x + (next.x - prev.x) * 0.2;
      const cp1y = p.y + (next.y - prev.y) * 0.2;
      const cp2x = next.x - (nextNext.x - p.x) * 0.2;
      const cp2y = next.y - (nextNext.y - p.y) * 0.2;
      return `C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${next.x.toFixed(1)},${next.y.toFixed(1)}`;
    })
    .join(' ');

  return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} ${path} Z`;
}

// Dynamic wave path generation
function generateWavePath(height: number, frequency: number): string {
  const W = 1440, H = 320;
  const baseY = H - Math.max(20, height);
  const segs = Math.max(2, frequency) * 2;
  const sw = W / segs;
  let d = `M0,${baseY}`;
  for (let i = 0; i < segs; i++) {
    const amp = height * 0.38;
    const y1 = i % 2 === 0 ? baseY - amp : baseY + amp * 0.55;
    const y2 = i % 2 === 0 ? baseY + amp * 0.35 : baseY - amp * 0.7;
    d += ` C${(i * sw + sw * 0.33).toFixed(1)},${y1.toFixed(1)} ${(i * sw + sw * 0.67).toFixed(1)},${y2.toFixed(1)} ${((i + 1) * sw).toFixed(1)},${baseY.toFixed(1)}`;
  }
  return d + ` L${W},${H} L0,${H} Z`;
}

// Animation keyframes definitions
type AnimType =
  | 'fade'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'bounce'
  | 'rotate'
  | 'pulse'
  | 'shake'
  | 'zoom-in'
  | 'flip-x';

const ANIM_KEYFRAMES: Record<AnimType, { name: string; frames: string }> = {
  fade: {
    name: 'fadeIn',
    frames: `from { opacity: 0; }\n  to { opacity: 1; }`,
  },
  'slide-up': {
    name: 'slideUp',
    frames: `from { transform: translateY(40px); opacity: 0; }\n  to { transform: translateY(0); opacity: 1; }`,
  },
  'slide-down': {
    name: 'slideDown',
    frames: `from { transform: translateY(-40px); opacity: 0; }\n  to { transform: translateY(0); opacity: 1; }`,
  },
  'slide-left': {
    name: 'slideLeft',
    frames: `from { transform: translateX(50px); opacity: 0; }\n  to { transform: translateX(0); opacity: 1; }`,
  },
  bounce: {
    name: 'bounce',
    frames: `0%, 100% { transform: translateY(0); animation-timing-function: cubic-bezier(0.8,0,1,1); }\n  50% { transform: translateY(-24px); animation-timing-function: cubic-bezier(0,0,0.2,1); }`,
  },
  rotate: {
    name: 'spin',
    frames: `from { transform: rotate(0deg); }\n  to { transform: rotate(360deg); }`,
  },
  pulse: {
    name: 'pulse',
    frames: `0%, 100% { transform: scale(1); opacity: 1; }\n  50% { transform: scale(1.12); opacity: 0.85; }`,
  },
  shake: {
    name: 'shake',
    frames: `0%, 100% { transform: translateX(0); }\n  15%, 45%, 75% { transform: translateX(-8px); }\n  30%, 60%, 90% { transform: translateX(8px); }`,
  },
  'zoom-in': {
    name: 'zoomIn',
    frames: `from { transform: scale(0.5); opacity: 0; }\n  to { transform: scale(1); opacity: 1; }`,
  },
  'flip-x': {
    name: 'flipX',
    frames: `from { transform: perspective(400px) rotateX(90deg); opacity: 0; }\n  to { transform: perspective(400px) rotateX(0deg); opacity: 1; }`,
  },
};

// Hex text input alongside color picker helper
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
  return (
    <div>
      <label className="tv-label" htmlFor={id}>
        {label}
      </label>
      <div className="flex gap-2 mt-1">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 border rounded-lg cursor-pointer shrink-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const v = e.target.value;
            if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChange(v.length === 7 ? v : value);
            else if (/^[0-9a-fA-F]{6}$/.test(v)) onChange('#' + v);
          }}
          maxLength={7}
          className="tv-input font-mono text-xs flex-1"
          placeholder="#000000"
        />
      </div>
    </div>
  );
}

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULTS = {
  shadowX: 10, shadowY: 10, shadowBlur: 15, shadowSpread: 0,
  shadowColor: '#000000', shadowOpacity: 0.3, shadowInset: false,
  gradType: 'linear' as const, gradAngle: 135,
  gradColorA: '#4f46e5', gradColorB: '#9333ea',
  gradColorC: '#ec4899', gradUseThird: false,
  gradStop1: 0, gradStop2: 100,
  glassBlur: 8, glassOpacity: 0.25, glassColor: '#ffffff',
  neuColor: '#e0e0e0', neuSize: 20, neuBlur: 40, neuStyle: 'flat' as 'flat' | 'concave' | 'convex',
  flexDir: 'row', flexJustify: 'center', flexAlign: 'center', flexWrap: 'nowrap', flexGap: 8,
  gridCols: 3, gridRows: 2, gridGap: 10,
  blobSeed: 42, blobPoints: 6, blobColor: '#4f46e5',
  waveHeight: 100, waveFrequency: 4, waveColor: '#4f46e5',
  animType: 'fade' as AnimType, animDuration: 1.0, animTiming: 'ease', animIteration: '1', animDelay: 0,
  btnPaddingX: 24, btnPaddingY: 12, btnBorderRadius: 8,
  btnColor: '#4f46e5', btnText: 'Click Me', btnFontSize: 14,
  btnVariant: 'solid' as 'solid' | 'outline' | 'ghost' | 'gradient',
};

export default function CssUiEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<CssTab>(() => {
    if (!tool?.id) return 'css-box-shadow-generator';
    return tool.id as CssTab;
  });

  // Box Shadow
  const [shadowX, setShadowX] = useState(DEFAULTS.shadowX);
  const [shadowY, setShadowY] = useState(DEFAULTS.shadowY);
  const [shadowBlur, setShadowBlur] = useState(DEFAULTS.shadowBlur);
  const [shadowSpread, setShadowSpread] = useState(DEFAULTS.shadowSpread);
  const [shadowColor, setShadowColor] = useState(DEFAULTS.shadowColor);
  const [shadowOpacity, setShadowOpacity] = useState(DEFAULTS.shadowOpacity);
  const [shadowInset, setShadowInset] = useState(DEFAULTS.shadowInset);

  // Gradient
  const [gradType, setGradType] = useState<'linear' | 'radial' | 'conic'>(DEFAULTS.gradType);
  const [gradAngle, setGradAngle] = useState(DEFAULTS.gradAngle);
  const [gradColorA, setGradColorA] = useState(DEFAULTS.gradColorA);
  const [gradColorB, setGradColorB] = useState(DEFAULTS.gradColorB);
  const [gradColorC, setGradColorC] = useState(DEFAULTS.gradColorC);
  const [gradUseThird, setGradUseThird] = useState(DEFAULTS.gradUseThird);

  // Glassmorphism
  const [glassBlur, setGlassBlur] = useState(DEFAULTS.glassBlur);
  const [glassOpacity, setGlassOpacity] = useState(DEFAULTS.glassOpacity);
  const [glassColor, setGlassColor] = useState(DEFAULTS.glassColor);

  // Neumorphism
  const [neuColor, setNeuColor] = useState(DEFAULTS.neuColor);
  const [neuSize, setNeuSize] = useState(DEFAULTS.neuSize);
  const [neuBlur, setNeuBlur] = useState(DEFAULTS.neuBlur);
  const [neuStyle, setNeuStyle] = useState<'flat' | 'concave' | 'convex'>(DEFAULTS.neuStyle);

  // Flexbox
  const [flexDir, setFlexDir] = useState(DEFAULTS.flexDir);
  const [flexJustify, setFlexJustify] = useState(DEFAULTS.flexJustify);
  const [flexAlign, setFlexAlign] = useState(DEFAULTS.flexAlign);
  const [flexWrap, setFlexWrap] = useState(DEFAULTS.flexWrap);
  const [flexGap, setFlexGap] = useState(DEFAULTS.flexGap);

  // Grid
  const [gridCols, setGridCols] = useState(DEFAULTS.gridCols);
  const [gridRows, setGridRows] = useState(DEFAULTS.gridRows);
  const [gridGap, setGridGap] = useState(DEFAULTS.gridGap);

  // SVG Blob
  const [blobSeed, setBlobSeed] = useState(DEFAULTS.blobSeed);
  const [blobPoints, setBlobPoints] = useState(DEFAULTS.blobPoints);
  const [blobColor, setBlobColor] = useState(DEFAULTS.blobColor);

  // SVG Wave
  const [waveHeight, setWaveHeight] = useState(DEFAULTS.waveHeight);
  const [waveFrequency, setWaveFrequency] = useState(DEFAULTS.waveFrequency);
  const [waveColor, setWaveColor] = useState(DEFAULTS.waveColor);

  // Animation
  const [animType, setAnimType] = useState<AnimType>(DEFAULTS.animType);
  const [animDuration, setAnimDuration] = useState(DEFAULTS.animDuration);
  const [animTiming, setAnimTiming] = useState(DEFAULTS.animTiming);
  const [animIteration, setAnimIteration] = useState(DEFAULTS.animIteration);
  const [animDelay, setAnimDelay] = useState(DEFAULTS.animDelay);
  const [animPreviewKey, setAnimPreviewKey] = useState(0);

  // Button
  const [btnPaddingX, setBtnPaddingX] = useState(DEFAULTS.btnPaddingX);
  const [btnPaddingY, setBtnPaddingY] = useState(DEFAULTS.btnPaddingY);
  const [btnBorderRadius, setBtnBorderRadius] = useState(DEFAULTS.btnBorderRadius);
  const [btnColor, setBtnColor] = useState(DEFAULTS.btnColor);
  const [btnText, setBtnText] = useState(DEFAULTS.btnText);
  const [btnFontSize, setBtnFontSize] = useState(DEFAULTS.btnFontSize);
  const [btnVariant, setBtnVariant] = useState<'solid' | 'outline' | 'ghost' | 'gradient'>(DEFAULTS.btnVariant);

  const [outputTab, setOutputTab] = useState<'css' | 'tailwind'>('css');

  const resetTab = useCallback(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        setShadowX(DEFAULTS.shadowX); setShadowY(DEFAULTS.shadowY);
        setShadowBlur(DEFAULTS.shadowBlur); setShadowSpread(DEFAULTS.shadowSpread);
        setShadowColor(DEFAULTS.shadowColor); setShadowOpacity(DEFAULTS.shadowOpacity);
        setShadowInset(DEFAULTS.shadowInset); break;
      case 'css-gradient-generator':
        setGradType(DEFAULTS.gradType); setGradAngle(DEFAULTS.gradAngle);
        setGradColorA(DEFAULTS.gradColorA); setGradColorB(DEFAULTS.gradColorB);
        setGradColorC(DEFAULTS.gradColorC); setGradUseThird(DEFAULTS.gradUseThird); break;
      case 'glassmorphism-generator':
        setGlassBlur(DEFAULTS.glassBlur); setGlassOpacity(DEFAULTS.glassOpacity);
        setGlassColor(DEFAULTS.glassColor); break;
      case 'neumorphism-generator':
        setNeuColor(DEFAULTS.neuColor); setNeuSize(DEFAULTS.neuSize);
        setNeuBlur(DEFAULTS.neuBlur); setNeuStyle(DEFAULTS.neuStyle); break;
      case 'flexbox-playground':
        setFlexDir(DEFAULTS.flexDir); setFlexJustify(DEFAULTS.flexJustify);
        setFlexAlign(DEFAULTS.flexAlign); setFlexWrap(DEFAULTS.flexWrap); setFlexGap(DEFAULTS.flexGap); break;
      case 'css-grid-generator':
        setGridCols(DEFAULTS.gridCols); setGridRows(DEFAULTS.gridRows); setGridGap(DEFAULTS.gridGap); break;
      case 'svg-blob-generator':
        setBlobSeed(DEFAULTS.blobSeed); setBlobPoints(DEFAULTS.blobPoints); setBlobColor(DEFAULTS.blobColor); break;
      case 'svg-wave-generator':
        setWaveHeight(DEFAULTS.waveHeight); setWaveFrequency(DEFAULTS.waveFrequency); setWaveColor(DEFAULTS.waveColor); break;
      case 'css-animation-generator':
        setAnimType(DEFAULTS.animType); setAnimDuration(DEFAULTS.animDuration);
        setAnimTiming(DEFAULTS.animTiming); setAnimIteration(DEFAULTS.animIteration);
        setAnimDelay(DEFAULTS.animDelay); break;
      case 'css-button-generator':
        setBtnPaddingX(DEFAULTS.btnPaddingX); setBtnPaddingY(DEFAULTS.btnPaddingY);
        setBtnBorderRadius(DEFAULTS.btnBorderRadius); setBtnColor(DEFAULTS.btnColor);
        setBtnText(DEFAULTS.btnText); setBtnFontSize(DEFAULTS.btnFontSize);
        setBtnVariant(DEFAULTS.btnVariant); break;
    }
  }, [activeTab]);

  // ─── Computed values ──────────────────────────────────────────────────────

  const [shadowR, shadowG, shadowB] = hexToRgb(shadowColor);

  const blobPath = useMemo(
    () => generateBlobPath(blobPoints, blobSeed),
    [blobPoints, blobSeed]
  );

  const wavePath = useMemo(
    () => generateWavePath(waveHeight, waveFrequency),
    [waveHeight, waveFrequency]
  );

  const neuDark = useMemo(() => adjustHex(neuColor, -35), [neuColor]);
  const neuLight = useMemo(() => adjustHex(neuColor, 40), [neuColor]);

  const glassRgb = hexToRgb(glassColor);

  const gradientCss = useMemo(() => {
    const stops = gradUseThird
      ? `${gradColorA}, ${gradColorC}, ${gradColorB}`
      : `${gradColorA}, ${gradColorB}`;
    if (gradType === 'linear') return `linear-gradient(${gradAngle}deg, ${stops})`;
    if (gradType === 'radial') return `radial-gradient(circle, ${stops})`;
    return `conic-gradient(from ${gradAngle}deg, ${stops})`;
  }, [gradType, gradAngle, gradColorA, gradColorB, gradColorC, gradUseThird]);

  const btnStyle = useMemo(() => {
    const base = {
      padding: `${btnPaddingY}px ${btnPaddingX}px`,
      borderRadius: `${btnBorderRadius}px`,
      fontSize: `${btnFontSize}px`,
      fontWeight: 'bold',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      border: '2px solid transparent',
    } as React.CSSProperties;
    switch (btnVariant) {
      case 'solid':
        return { ...base, backgroundColor: btnColor, color: '#fff', border: 'none' };
      case 'outline':
        return { ...base, backgroundColor: 'transparent', color: btnColor, border: `2px solid ${btnColor}` };
      case 'ghost':
        return { ...base, backgroundColor: `${btnColor}18`, color: btnColor, border: 'none' };
      case 'gradient':
        return { ...base, background: `linear-gradient(135deg, ${btnColor}, ${adjustHex(btnColor, -50)})`, color: '#fff', border: 'none' };
      default:
        return base;
    }
  }, [btnPaddingX, btnPaddingY, btnBorderRadius, btnColor, btnFontSize, btnVariant]);

  const neuShadow = useMemo(() => {
    if (neuStyle === 'flat') return `${neuSize}px ${neuSize}px ${neuBlur}px ${neuDark}, -${neuSize}px -${neuSize}px ${neuBlur}px ${neuLight}`;
    if (neuStyle === 'concave') return `inset ${neuSize}px ${neuSize}px ${neuBlur}px ${neuDark}, inset -${neuSize}px -${neuSize}px ${neuBlur}px ${neuLight}`;
    return `${neuSize}px ${neuSize}px ${neuBlur}px ${neuDark}, -${neuSize}px -${neuSize}px ${neuBlur}px ${neuLight}, inset 2px 2px 5px ${neuLight}, inset -2px -2px 5px ${neuDark}`;
  }, [neuStyle, neuSize, neuBlur, neuDark, neuLight]);

  const animInfo = ANIM_KEYFRAMES[animType] || ANIM_KEYFRAMES.fade;
  const animCss = `@keyframes ${animInfo.name} {\n  ${animInfo.frames}\n}\n\n.element {\n  animation: ${animInfo.name} ${animDuration}s ${animTiming} ${animDelay}s ${animIteration};\n}`;
  const animInlineStyle = `tvAnim ${animDuration}s ${animTiming} ${animDelay}s ${animIteration}`;
  const animKeyframesInline = `@keyframes tvAnim { ${animInfo.frames.replace(/\n  /g, ' ')} }`;

  // ─── CSS Code ─────────────────────────────────────────────────────────────

  const cssCode = useMemo(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        return `box-shadow: ${shadowInset ? 'inset ' : ''}${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowSpread}px rgba(${shadowR}, ${shadowG}, ${shadowB}, ${shadowOpacity});`;
      case 'css-gradient-generator':
        return `background: ${gradientCss};`;
      case 'glassmorphism-generator':
        return `background: rgba(${glassRgb[0]}, ${glassRgb[1]}, ${glassRgb[2]}, ${glassOpacity});\nbackdrop-filter: blur(${glassBlur}px);\n-webkit-backdrop-filter: blur(${glassBlur}px);\nborder: 1px solid rgba(255, 255, 255, 0.25);\nbox-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.18);`;
      case 'neumorphism-generator':
        return `background: ${neuColor};\nbox-shadow: ${neuShadow};\nborder-radius: 16px;`;
      case 'flexbox-playground':
        return `display: flex;\nflex-direction: ${flexDir};\njustify-content: ${flexJustify};\nalign-items: ${flexAlign};\nflex-wrap: ${flexWrap};\ngap: ${flexGap}px;`;
      case 'css-grid-generator':
        return `display: grid;\ngrid-template-columns: repeat(${gridCols}, 1fr);\ngrid-template-rows: repeat(${gridRows}, 1fr);\ngap: ${gridGap}px;`;
      case 'svg-blob-generator':
        return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">\n  <path fill="${blobColor}" d="${blobPath}" />\n</svg>`;
      case 'svg-wave-generator':
        return `<svg viewBox="0 0 1440 320" xmlns="http://www.w3.org/2000/svg">\n  <path fill="${waveColor}" fill-opacity="1" d="${wavePath}" />\n</svg>`;
      case 'css-animation-generator':
        return animCss;
      case 'css-button-generator': {
        const variant = btnVariant;
        if (variant === 'solid')
          return `.btn {\n  padding: ${btnPaddingY}px ${btnPaddingX}px;\n  border-radius: ${btnBorderRadius}px;\n  background-color: ${btnColor};\n  color: #fff;\n  font-size: ${btnFontSize}px;\n  font-weight: bold;\n  border: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn:hover { filter: brightness(1.1); transform: translateY(-1px); }`;
        if (variant === 'outline')
          return `.btn {\n  padding: ${btnPaddingY}px ${btnPaddingX}px;\n  border-radius: ${btnBorderRadius}px;\n  background: transparent;\n  color: ${btnColor};\n  font-size: ${btnFontSize}px;\n  font-weight: bold;\n  border: 2px solid ${btnColor};\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn:hover { background: ${btnColor}18; }`;
        if (variant === 'ghost')
          return `.btn {\n  padding: ${btnPaddingY}px ${btnPaddingX}px;\n  border-radius: ${btnBorderRadius}px;\n  background: ${btnColor}18;\n  color: ${btnColor};\n  font-size: ${btnFontSize}px;\n  font-weight: bold;\n  border: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn:hover { background: ${btnColor}30; }`;
        return `.btn {\n  padding: ${btnPaddingY}px ${btnPaddingX}px;\n  border-radius: ${btnBorderRadius}px;\n  background: linear-gradient(135deg, ${btnColor}, ${adjustHex(btnColor, -50)});\n  color: #fff;\n  font-size: ${btnFontSize}px;\n  font-weight: bold;\n  border: none;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n.btn:hover { filter: brightness(1.08); transform: translateY(-1px); }`;
      }
      default:
        return '';
    }
  }, [activeTab, shadowInset, shadowX, shadowY, shadowBlur, shadowSpread, shadowR, shadowG, shadowB, shadowOpacity, gradientCss, glassRgb, glassOpacity, glassBlur, neuColor, neuShadow, flexDir, flexJustify, flexAlign, flexWrap, flexGap, gridCols, gridRows, gridGap, blobColor, blobPath, waveColor, wavePath, animCss, btnVariant, btnPaddingX, btnPaddingY, btnBorderRadius, btnColor, btnFontSize]);

  const tailwindCode = useMemo(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        return `shadow-[${shadowInset ? 'inset_' : ''}${shadowX}px_${shadowY}px_${shadowBlur}px_${shadowSpread}px_rgba(${shadowR},${shadowG},${shadowB},${shadowOpacity})]`;
      case 'css-gradient-generator':
        return `bg-[${gradientCss.replace(/ /g, '_')}] rounded-2xl`;
      case 'glassmorphism-generator':
        return `bg-[rgba(${glassRgb[0]},${glassRgb[1]},${glassRgb[2]},${glassOpacity})] backdrop-blur-[${glassBlur}px] border border-white/25 rounded-2xl`;
      case 'neumorphism-generator':
        return `bg-[${neuColor}] shadow-[${neuShadow.replace(/ /g, '_')}] rounded-2xl`;
      case 'flexbox-playground':
        return `flex flex-${flexDir.replace('row-reverse', 'row-reverse').replace('column-reverse', 'col-reverse').replace('column', 'col')} justify-${flexJustify.replace('flex-', '').replace('space-', '')} items-${flexAlign.replace('flex-', '')} flex-${flexWrap} gap-[${flexGap}px]`;
      case 'css-grid-generator':
        return `grid grid-cols-${gridCols} grid-rows-${gridRows} gap-[${gridGap}px]`;
      case 'css-button-generator':
        return `px-[${btnPaddingX}px] py-[${btnPaddingY}px] rounded-[${btnBorderRadius}px] bg-[${btnColor}] text-white text-[${btnFontSize}px] font-bold border-none cursor-pointer transition-all hover:brightness-110 hover:-translate-y-0.5`;
      default:
        return '';
    }
  }, [activeTab, shadowInset, shadowX, shadowY, shadowBlur, shadowSpread, shadowR, shadowG, shadowB, shadowOpacity, gradientCss, glassRgb, glassOpacity, glassBlur, neuColor, neuShadow, flexDir, flexJustify, flexAlign, flexWrap, flexGap, gridCols, gridRows, gridGap, btnPaddingX, btnPaddingY, btnBorderRadius, btnColor, btnFontSize]);

  const displayCode = outputTab === 'tailwind' ? tailwindCode : cssCode;

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Tab Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['css-box-shadow-generator', '👥 Box Shadow'],
            ['css-gradient-generator', '🌈 Gradients'],
            ['glassmorphism-generator', '🥛 Glass UI'],
            ['neumorphism-generator', '📱 Neumorphism'],
            ['flexbox-playground', '📦 Flexbox'],
            ['css-grid-generator', '🏁 Grid Builder'],
            ['svg-blob-generator', '💧 SVG Blob'],
            ['svg-wave-generator', '🌊 SVG Wave'],
            ['css-animation-generator', '🎬 Animation'],
            ['css-button-generator', '🔘 Buttons UI'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Input Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Design Variables
            </h3>
            <button
              type="button"
              onClick={resetTab}
              title="Reset to defaults"
              className="flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-slate-700 border border-slate-200 rounded-lg px-2 py-1 transition cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div className="space-y-4">
            {/* ── Box Shadow ── */}
            {activeTab === 'css-box-shadow-generator' && (
              <div className="space-y-3">
                {[
                  { label: 'Offset X', value: shadowX, set: setShadowX, min: -50, max: 50, unit: 'px' },
                  { label: 'Offset Y', value: shadowY, set: setShadowY, min: -50, max: 50, unit: 'px' },
                  { label: 'Blur Radius', value: shadowBlur, set: setShadowBlur, min: 0, max: 100, unit: 'px' },
                  { label: 'Spread', value: shadowSpread, set: setShadowSpread, min: -20, max: 50, unit: 'px' },
                ].map(({ label, value, set, min, max, unit }) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <span>{label}</span><span>{value}{unit}</span>
                    </div>
                    <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-4">
                  <ColorInput label="Shadow Color" value={shadowColor} onChange={setShadowColor} id="shadow-color" />
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <span>Opacity</span><span>{shadowOpacity}</span>
                    </div>
                    <input type="range" min={0} max={1} step={0.05} value={shadowOpacity} onChange={(e) => setShadowOpacity(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={shadowInset} onChange={(e) => setShadowInset(e.target.checked)} className="accent-indigo-600" />
                  Inset Shadow
                </label>
              </div>
            )}

            {/* ── Gradient ── */}
            {activeTab === 'css-gradient-generator' && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label">Gradient Type</label>
                  <div className="flex gap-3 mt-1">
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
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <span>Angle</span><span>{gradAngle}°</span>
                    </div>
                    <input type="range" min={0} max={360} value={gradAngle} onChange={(e) => setGradAngle(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <ColorInput label="Color A" value={gradColorA} onChange={setGradColorA} id="grad-a" />
                  <ColorInput label="Color B" value={gradColorB} onChange={setGradColorB} id="grad-b" />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={gradUseThird} onChange={(e) => setGradUseThird(e.target.checked)} className="accent-indigo-600" />
                  Add 3rd Color Stop
                </label>
                {gradUseThird && (
                  <ColorInput label="Color C (Middle Stop)" value={gradColorC} onChange={setGradColorC} id="grad-c" />
                )}
              </div>
            )}

            {/* ── Glassmorphism ── */}
            {activeTab === 'glassmorphism-generator' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Backdrop Blur</span><span>{glassBlur}px</span>
                  </div>
                  <input type="range" min={0} max={40} value={glassBlur} onChange={(e) => setGlassBlur(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Glass Opacity</span><span>{glassOpacity}</span>
                  </div>
                  <input type="range" min={0} max={1} step={0.05} value={glassOpacity} onChange={(e) => setGlassOpacity(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <ColorInput label="Glass Color" value={glassColor} onChange={setGlassColor} id="glass-color" />
              </div>
            )}

            {/* ── Neumorphism ── */}
            {activeTab === 'neumorphism-generator' && (
              <div className="space-y-4">
                <ColorInput label="Background Color" value={neuColor} onChange={setNeuColor} id="neu-color" />
                <div>
                  <label className="tv-label">Style</label>
                  <div className="flex gap-3 mt-1">
                    {(['flat', 'concave', 'convex'] as const).map((s) => (
                      <label key={s} className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input type="radio" checked={neuStyle === s} onChange={() => setNeuStyle(s)} className="accent-indigo-600" />
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>
                {[
                  { label: 'Shadow Size', value: neuSize, set: setNeuSize, min: 5, max: 50 },
                  { label: 'Shadow Blur', value: neuBlur, set: setNeuBlur, min: 5, max: 80 },
                ].map(({ label, value, set, min, max }) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <span>{label}</span><span>{value}px</span>
                    </div>
                    <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                ))}
                <div className="flex items-center gap-3 text-[10px] text-slate-500 bg-slate-50 rounded-lg p-2 border border-slate-100">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: neuLight }} />
                  Light: {neuLight}
                  <div className="w-3 h-3 rounded-full flex-shrink-0 ml-2" style={{ background: neuDark }} />
                  Dark: {neuDark}
                </div>
              </div>
            )}

            {/* ── Flexbox ── */}
            {activeTab === 'flexbox-playground' && (
              <div className="space-y-4">
                {[
                  { label: 'flex-direction', value: flexDir, set: setFlexDir, opts: ['row', 'row-reverse', 'column', 'column-reverse'] },
                  { label: 'justify-content', value: flexJustify, set: setFlexJustify, opts: ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'] },
                  { label: 'align-items', value: flexAlign, set: setFlexAlign, opts: ['stretch', 'center', 'flex-start', 'flex-end', 'baseline'] },
                  { label: 'flex-wrap', value: flexWrap, set: setFlexWrap, opts: ['nowrap', 'wrap', 'wrap-reverse'] },
                ].map(({ label, value, set, opts }) => (
                  <div key={label}>
                    <label className="tv-label">{label}</label>
                    <select value={value} onChange={(e) => set(e.target.value)} className="tv-input">
                      {opts.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                ))}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Gap</span><span>{flexGap}px</span>
                  </div>
                  <input type="range" min={0} max={48} value={flexGap} onChange={(e) => setFlexGap(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
              </div>
            )}

            {/* ── Grid ── */}
            {activeTab === 'css-grid-generator' && (
              <div className="space-y-4">
                {[
                  { label: 'Columns', value: gridCols, set: setGridCols, min: 1, max: 8 },
                  { label: 'Rows', value: gridRows, set: setGridRows, min: 1, max: 6 },
                  { label: 'Gap', value: gridGap, set: setGridGap, min: 0, max: 40, unit: 'px' },
                ].map(({ label, value, set, min, max, unit }) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <span>{label}</span><span>{value}{unit || ''}</span>
                    </div>
                    <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                ))}
              </div>
            )}

            {/* ── SVG Blob ── */}
            {activeTab === 'svg-blob-generator' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Smoothness (Points)</span><span>{blobPoints}</span>
                  </div>
                  <input type="range" min={4} max={12} value={blobPoints} onChange={(e) => setBlobPoints(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <ColorInput label="Fill Color" value={blobColor} onChange={setBlobColor} id="blob-color" />
                <button
                  type="button"
                  onClick={() => setBlobSeed(Math.random() * 100)}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Randomize Shape
                </button>
              </div>
            )}

            {/* ── SVG Wave ── */}
            {activeTab === 'svg-wave-generator' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Wave Height</span><span>{waveHeight}px</span>
                  </div>
                  <input type="range" min={20} max={280} value={waveHeight} onChange={(e) => setWaveHeight(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Frequency (Waves)</span><span>{waveFrequency}</span>
                  </div>
                  <input type="range" min={1} max={8} value={waveFrequency} onChange={(e) => setWaveFrequency(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <ColorInput label="Wave Color" value={waveColor} onChange={setWaveColor} id="wave-color" />
              </div>
            )}

            {/* ── Animation ── */}
            {activeTab === 'css-animation-generator' && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label">Animation Type</label>
                  <select value={animType} onChange={(e) => { setAnimType(e.target.value as AnimType); setAnimPreviewKey((k) => k + 1); }} className="tv-input">
                    {(Object.keys(ANIM_KEYFRAMES) as AnimType[]).map((t) => (
                      <option key={t} value={t}>{t.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Duration</span><span>{animDuration}s</span>
                  </div>
                  <input type="range" min={0.2} max={5} step={0.1} value={animDuration} onChange={(e) => setAnimDuration(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Delay</span><span>{animDelay}s</span>
                  </div>
                  <input type="range" min={0} max={3} step={0.1} value={animDelay} onChange={(e) => setAnimDelay(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <label className="tv-label" htmlFor="anim-timing">Timing Function</label>
                  <select id="anim-timing" value={animTiming} onChange={(e) => setAnimTiming(e.target.value)} className="tv-input">
                    {['ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear', 'cubic-bezier(0.34,1.56,0.64,1)'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="tv-label" htmlFor="anim-iter">Iteration Count</label>
                  <select id="anim-iter" value={animIteration} onChange={(e) => setAnimIteration(e.target.value)} className="tv-input">
                    {['1', '2', '3', 'infinite'].map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setAnimPreviewKey((k) => k + 1)}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Replay Animation
                </button>
              </div>
            )}

            {/* ── Button Generator ── */}
            {activeTab === 'css-button-generator' && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label" htmlFor="btn-text-input">Button Label</label>
                  <input id="btn-text-input" type="text" value={btnText} onChange={(e) => setBtnText(e.target.value)} className="tv-input" placeholder="Click Me" maxLength={40} />
                </div>
                <div>
                  <label className="tv-label">Variant</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['solid', 'outline', 'ghost', 'gradient'] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setBtnVariant(v)}
                        className={`py-1.5 text-xs font-bold rounded-xl border transition cursor-pointer ${btnVariant === v ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'}`}
                      >
                        {v.charAt(0).toUpperCase() + v.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1"><span>Padding X</span><span>{btnPaddingX}px</span></div>
                    <input type="range" min={8} max={60} value={btnPaddingX} onChange={(e) => setBtnPaddingX(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1"><span>Padding Y</span><span>{btnPaddingY}px</span></div>
                    <input type="range" min={4} max={30} value={btnPaddingY} onChange={(e) => setBtnPaddingY(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1"><span>Border Radius</span><span>{btnBorderRadius}px</span></div>
                  <input type="range" min={0} max={50} value={btnBorderRadius} onChange={(e) => setBtnBorderRadius(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1"><span>Font Size</span><span>{btnFontSize}px</span></div>
                  <input type="range" min={10} max={24} value={btnFontSize} onChange={(e) => setBtnFontSize(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <ColorInput label="Button Color" value={btnColor} onChange={setBtnColor} id="btn-color" />
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between min-h-[400px]">
            {/* Visual Preview */}
            <div className="flex-1 flex justify-center items-center rounded-xl p-4 min-h-[200px] overflow-hidden relative"
              style={activeTab === 'glassmorphism-generator' ? {
                background: 'linear-gradient(135deg, #6366f1 0%, #ec4899 50%, #f59e0b 100%)',
              } : { background: '#f1f5f9' }}
            >
              {activeTab === 'flexbox-playground' ? (
                <div className="w-full h-full bg-white border border-slate-200 rounded-xl p-2 min-h-[160px]"
                  style={{ display: 'flex', flexDirection: flexDir as any, justifyContent: flexJustify, alignItems: flexAlign, flexWrap: flexWrap as any, gap: `${flexGap}px` }}
                >
                  {['1', '2', '3', '4', '5'].map((n, i) => (
                    <div key={n} className="w-10 h-10 text-white font-bold flex justify-center items-center rounded-lg text-sm shrink-0"
                      style={{ background: ['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981'][i] }}
                    >{n}</div>
                  ))}
                </div>
              ) : activeTab === 'css-grid-generator' ? (
                <div className="w-full min-h-[160px]" style={{ display: 'grid', gridTemplateColumns: `repeat(${gridCols}, 1fr)`, gridTemplateRows: `repeat(${gridRows}, minmax(36px,1fr))`, gap: `${gridGap}px` }}>
                  {Array.from({ length: gridCols * gridRows }).map((_, i) => (
                    <div key={i} className="bg-indigo-100 border border-indigo-200 rounded-lg flex justify-center items-center font-bold text-indigo-700 text-[10px] py-2">
                      {i + 1}
                    </div>
                  ))}
                </div>
              ) : activeTab === 'svg-blob-generator' ? (
                <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-44 h-44 drop-shadow-lg">
                  <path fill={blobColor} d={blobPath} />
                </svg>
              ) : activeTab === 'svg-wave-generator' ? (
                <div className="w-full rounded-xl overflow-hidden">
                  <div className="h-16 bg-slate-200/60" />
                  <svg viewBox="0 0 1440 320" xmlns="http://www.w3.org/2000/svg" className="w-full block">
                    <path fill={waveColor} fillOpacity="1" d={wavePath} />
                  </svg>
                </div>
              ) : activeTab === 'css-animation-generator' ? (
                <>
                  <style>{animKeyframesInline}</style>
                  <div
                    key={animPreviewKey}
                    className="w-16 h-16 bg-indigo-600 rounded-2xl shadow-lg"
                    style={{ animation: animInlineStyle }}
                  />
                </>
              ) : activeTab === 'css-button-generator' ? (
                <button style={btnStyle as React.CSSProperties}>{btnText}</button>
              ) : activeTab === 'glassmorphism-generator' ? (
                <div className="w-40 h-32 flex justify-center items-center font-bold text-white text-xs text-center p-4 rounded-2xl"
                  style={{
                    background: `rgba(${glassRgb[0]}, ${glassRgb[1]}, ${glassRgb[2]}, ${glassOpacity})`,
                    backdropFilter: `blur(${glassBlur}px)`,
                    WebkitBackdropFilter: `blur(${glassBlur}px)`,
                    border: '1px solid rgba(255,255,255,0.25)',
                    boxShadow: '0 8px 32px 0 rgba(31,38,135,0.18)',
                  }}
                >
                  Glass Effect Preview
                </div>
              ) : activeTab === 'neumorphism-generator' ? (
                <div className="w-32 h-32 rounded-2xl flex justify-center items-center font-bold text-xs"
                  style={{ background: neuColor, boxShadow: neuShadow, color: neuColor === '#e0e0e0' ? '#888' : '#333' }}
                >
                  Neumorphism
                </div>
              ) : (
                <div
                  className="w-36 h-28 flex justify-center items-center font-bold text-xs rounded-2xl"
                  style={{
                    background: activeTab === 'css-gradient-generator' ? gradientCss : undefined,
                    boxShadow: activeTab === 'css-box-shadow-generator'
                      ? `${shadowInset ? 'inset ' : ''}${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowSpread}px rgba(${shadowR},${shadowG},${shadowB},${shadowOpacity})`
                      : undefined,
                    backgroundColor: activeTab === 'css-box-shadow-generator' ? '#fff' : undefined,
                  }}
                >
                  {activeTab === 'css-box-shadow-generator' ? '🟦' : ''}
                </div>
              )}
            </div>

            {/* Generated Code */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest font-sans">
                  {outputTab === 'tailwind' ? 'Tailwind Classes' : 'Generated CSS'}
                </span>
                {!['svg-blob-generator', 'svg-wave-generator', 'css-animation-generator'].includes(activeTab) && (
                  <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg text-[9px] font-bold">
                    {(['css', 'tailwind'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setOutputTab(t)}
                        className={`px-2 py-0.5 rounded-md transition cursor-pointer ${outputTab === t ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'}`}
                      >
                        {t === 'css' ? 'CSS' : 'Tailwind'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <textarea
                aria-label="Generated code"
                readOnly
                rows={activeTab === 'css-animation-generator' || activeTab === 'svg-blob-generator' || activeTab === 'svg-wave-generator' ? 8 : 4}
                value={displayCode}
                className="tv-textarea font-mono text-xs bg-slate-50/50 cursor-default"
              />
            </div>

            <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
              <CopyBtn value={displayCode} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
