'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type CssTab =
  | 'css-box-shadow-generator' | 'css-gradient-generator' | 'glassmorphism-generator' | 'neumorphism-generator'
  | 'flexbox-playground' | 'css-grid-generator' | 'svg-blob-generator' | 'svg-wave-generator'
  | 'css-animation-generator' | 'css-button-generator';

export default function CssUiEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<CssTab>(() => {
    if (!tool?.id) return 'css-box-shadow-generator';
    return tool.id as CssTab;
  });

  // Box Shadow States
  const [shadowX, setShadowX] = useState<number>(10);
  const [shadowY, setShadowY] = useState<number>(10);
  const [shadowBlur, setShadowBlur] = useState<number>(15);
  const [shadowSpread, setShadowSpread] = useState<number>(0);
  const [shadowColor, setShadowColor] = useState<string>('#000000');
  const [shadowOpacity, setShadowOpacity] = useState<number>(0.3);

  // Gradient States
  const [gradType, setGradType] = useState<'linear' | 'radial'>('linear');
  const [gradAngle, setGradAngle] = useState<number>(135);
  const [gradColorA, setGradColorA] = useState<string>('#4f46e5');
  const [gradColorB, setGradColorB] = useState<string>('#9333ea');

  // Glassmorphism States
  const [glassBlur, setGlassBlur] = useState<number>(8);
  const [glassOpacity, setGlassOpacity] = useState<number>(0.25);
  const [glassColor, setGlassColor] = useState<string>('#ffffff');

  // Neumorphism States
  const [neuColor, setNeuColor] = useState<string>('#e0e0e0');
  const [neuSize, setNeuSize] = useState<number>(20);
  const [neuBlur, setNeuBlur] = useState<number>(40);

  // Flexbox States
  const [flexDir, setFlexDir] = useState<string>('row');
  const [flexJustify, setFlexJustify] = useState<string>('center');
  const [flexAlign, setFlexAlign] = useState<string>('center');

  // Grid States
  const [gridCols, setGridCols] = useState<number>(3);
  const [gridRows, setGridRows] = useState<number>(2);
  const [gridGap, setGridGap] = useState<number>(10);

  // SVG Waves/Blob options
  const [waveHeight, setWaveHeight] = useState<number>(100);
  const [waveComplexity, setWaveComplexity] = useState<number>(4);

  // Button States
  const [btnPaddingX, setBtnPaddingX] = useState<number>(24);
  const [btnPaddingY, setBtnPaddingY] = useState<number>(12);
  const [btnBorderRadius, setBtnBorderRadius] = useState<number>(8);
  const [btnColor, setBtnColor] = useState<string>('#4f46e5');
  const [outputTab, setOutputTab] = useState<'css' | 'tailwind'>('css');

  // Visual styled outputs & codes
  const generatedStyle = useMemo(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        const r = parseInt(shadowColor.slice(1, 3), 16);
        const g = parseInt(shadowColor.slice(3, 5), 16);
        const b = parseInt(shadowColor.slice(5, 7), 16);
        return {
          boxShadow: `${shadowX}px ${shadowY}px ${shadowBlur}px ${shadowSpread}px rgba(${r}, ${g}, ${b}, ${shadowOpacity})`,
          background: '#ffffff',
          borderRadius: '16px',
        };
      case 'css-gradient-generator':
        return {
          background: gradType === 'linear'
            ? `linear-gradient(${gradAngle}deg, ${gradColorA}, ${gradColorB})`
            : `radial-gradient(circle, ${gradColorA}, ${gradColorB})`,
          borderRadius: '16px',
        };
      case 'glassmorphism-generator':
        const gr = parseInt(glassColor.slice(1, 3), 16);
        const gg = parseInt(glassColor.slice(3, 5), 16);
        const gb = parseInt(glassColor.slice(5, 7), 16);
        return {
          background: `rgba(${gr}, ${gg}, ${gb}, ${glassOpacity})`,
          backdropFilter: `blur(${glassBlur}px)`,
          border: `1px solid rgba(255, 255, 255, 0.25)`,
          borderRadius: '16px',
        };
      case 'neumorphism-generator':
        // Calculate offset shadows
        return {
          background: neuColor,
          boxShadow: `${neuSize}px ${neuSize}px ${neuBlur}px #bebebe, -${neuSize}px -${neuSize}px ${neuBlur}px #ffffff`,
          borderRadius: '16px',
        };
      case 'css-button-generator':
        return {
          padding: `${btnPaddingY}px ${btnPaddingX}px`,
          borderRadius: `${btnBorderRadius}px`,
          backgroundColor: btnColor,
          color: '#ffffff',
          fontWeight: 'bold',
          border: 'none',
          cursor: 'pointer',
        };
      default:
        return {};
    }
  }, [activeTab, shadowX, shadowY, shadowBlur, shadowSpread, shadowColor, shadowOpacity, gradType, gradAngle, gradColorA, gradColorB, glassBlur, glassOpacity, glassColor, neuColor, neuSize, neuBlur, btnPaddingX, btnPaddingY, btnBorderRadius, btnColor]);

  // Code snippets to display
  const cssCode = useMemo(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        return `box-shadow: ${generatedStyle.boxShadow};`;
      case 'css-gradient-generator':
        return `background: ${generatedStyle.background};`;
      case 'glassmorphism-generator':
        return `background: ${generatedStyle.background};\nbackdrop-filter: ${generatedStyle.backdropFilter};\nborder: ${generatedStyle.border};\nbox-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);`;
      case 'neumorphism-generator':
        return `background: ${generatedStyle.background};\nbox-shadow: ${generatedStyle.boxShadow};\nborder-radius: 16px;`;
      case 'flexbox-playground':
        return `display: flex;\nflex-direction: ${flexDir};\njustify-content: ${flexJustify};\nalign-items: ${flexAlign};`;
      case 'css-grid-generator':
        return `display: grid;\ngrid-template-columns: repeat(${gridCols}, 1fr);\ngrid-template-rows: repeat(${gridRows}, 1fr);\ngrid-gap: ${gridGap}px;`;
      case 'svg-blob-generator':
        return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">\n  <path fill="#4F46E5" d="M42.1,-56C54.4,-47.5,64.2,-35.1,68.9,-20.5C73.6,-5.9,73.1,10.9,67.3,25.9C61.4,41,50.1,54.4,36,61.9C21.9,69.5,4.9,71.2,-11.2,67.1C-27.3,62.9,-42.6,52.8,-53.4,39.6C-64.2,26.3,-70.6,9.9,-70.6,-6.6C-70.6,-23.1,-64.2,-39.8,-52.3,-48.5C-40.3,-57.2,-22.8,-58,-4.6,-52.5C13.6,-47,38.6,-55,42.1,-56Z" transform="translate(100 100)" />\n</svg>`;
      case 'svg-wave-generator':
        return `<svg viewBox="0 0 1440 320" xmlns="http://www.w3.org/2000/svg">\n  <path fill="#4F46E5" fill-opacity="1" d="M0,160L80,176C160,192,320,224,480,218.7C640,213,800,171,960,165.3C1120,160,1280,192,1360,208L1440,224L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z"></path>\n</svg>`;
      case 'css-animation-generator':
        return `@keyframes pulse {\n  0% { transform: scale(1); }\n  50% { transform: scale(1.05); }\n  100% { transform: scale(1); }\n}\n.animate-pulse {\n  animation: pulse 2s infinite ease-in-out;\n}`;
      case 'css-button-generator':
        return `.custom-btn {\n  padding: ${generatedStyle.padding};\n  border-radius: ${generatedStyle.borderRadius};\n  background-color: ${generatedStyle.backgroundColor};\n  color: #ffffff;\n  font-weight: bold;\n  border: none;\n  transition: all 0.2s ease;\n}\n.custom-btn:hover {\n  filter: brightness(1.1);\n  transform: translateY(-1px);\n}`;
      default:
        return '';
    }
  }, [activeTab, generatedStyle, flexDir, flexJustify, flexAlign, gridCols, gridRows, gridGap]);

  const tailwindCode = useMemo(() => {
    switch (activeTab) {
      case 'css-box-shadow-generator':
        const r = parseInt(shadowColor.slice(1, 3), 16);
        const g = parseInt(shadowColor.slice(3, 5), 16);
        const b = parseInt(shadowColor.slice(5, 7), 16);
        return `shadow-[${shadowX}px_${shadowY}px_${shadowBlur}px_${shadowSpread}px_rgba(${r},${g},${b},${shadowOpacity})] rounded-[16px]`;
      case 'css-gradient-generator':
        return `bg-[${
          gradType === 'linear'
            ? `linear-gradient(${gradAngle}deg,${gradColorA},${gradColorB})`
            : `radial-gradient(circle,${gradColorA},${gradColorB})`
        }] rounded-[16px]`;
      case 'glassmorphism-generator':
        const gr = parseInt(glassColor.slice(1, 3), 16);
        const gg = parseInt(glassColor.slice(3, 5), 16);
        const gb = parseInt(glassColor.slice(5, 7), 16);
        return `bg-[rgba(${gr},${gg},${gb},${glassOpacity})] backdrop-blur-[${glassBlur}px] border border-white/25 rounded-[16px] shadow-[0_8px_32px_0_rgba(31,38,135,0.37)]`;
      case 'neumorphism-generator':
        return `bg-[${neuColor}] shadow-[${neuSize}px_${neuSize}px_${neuBlur}px_#bebebe,-${neuSize}px_-${neuSize}px_${neuBlur}px_#ffffff] rounded-[16px]`;
      case 'flexbox-playground':
        return `flex flex-${flexDir} justify-${
          flexJustify === 'center' ? 'center' : flexJustify === 'start' ? 'start' : flexJustify === 'end' ? 'end' : flexJustify === 'between' ? 'between' : 'around'
        } items-${
          flexAlign === 'center' ? 'center' : flexAlign === 'start' ? 'start' : flexAlign === 'end' ? 'end' : 'stretch'
        }`;
      case 'css-grid-generator':
        return `grid grid-cols-${gridCols} grid-rows-${gridRows} gap-[${gridGap}px]`;
      case 'css-button-generator':
        return `px-[${btnPaddingX}px] py-[${btnPaddingY}px] rounded-[${btnBorderRadius}px] bg-[${btnColor}] text-white font-bold border-none cursor-pointer transition-all hover:brightness-110 hover:-translate-y-0.5`;
      default:
        return '';
    }
  }, [activeTab, shadowX, shadowY, shadowBlur, shadowSpread, shadowColor, shadowOpacity, gradType, gradAngle, gradColorA, gradColorB, glassBlur, glassOpacity, glassColor, neuColor, neuSize, neuBlur, flexDir, flexJustify, flexAlign, gridCols, gridRows, gridGap, btnPaddingX, btnPaddingY, btnBorderRadius, btnColor]);

  return (
    <div className="space-y-6">
      {/* Selector tabs */}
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
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Design Variables
          </h3>

          <div className="space-y-4">
            {/* Box Shadow Sliders */}
            {activeTab === 'css-box-shadow-generator' && (
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Offset X</span>
                    <span>{shadowX}px</span>
                  </div>
                  <input type="range" min="-50" max="50" value={shadowX} onChange={(e) => setShadowX(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Offset Y</span>
                    <span>{shadowY}px</span>
                  </div>
                  <input type="range" min="-50" max="50" value={shadowY} onChange={(e) => setShadowY(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Blur Radius</span>
                    <span>{shadowBlur}px</span>
                  </div>
                  <input type="range" min="0" max="100" value={shadowBlur} onChange={(e) => setShadowBlur(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Spread</span>
                    <span>{shadowSpread}px</span>
                  </div>
                  <input type="range" min="-20" max="50" value={shadowSpread} onChange={(e) => setShadowSpread(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label">Shadow Color</label>
                    <input type="color" value={shadowColor} onChange={(e) => setShadowColor(e.target.value)} className="w-full h-8 border rounded-md cursor-pointer" />
                  </div>
                  <div>
                    <label className="tv-label">Opacity ({shadowOpacity})</label>
                    <input type="range" min="0" max="1" step="0.05" value={shadowOpacity} onChange={(e) => setShadowOpacity(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                </div>
              </div>
            )}

            {/* Gradient Options */}
            {activeTab === 'css-gradient-generator' && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label">Gradient Shape</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                      <input type="radio" checked={gradType === 'linear'} onChange={() => setGradType('linear')} />
                      Linear
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                      <input type="radio" checked={gradType === 'radial'} onChange={() => setGradType('radial')} />
                      Radial
                    </label>
                  </div>
                </div>
                {gradType === 'linear' && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <span>Angle</span>
                      <span>{gradAngle}°</span>
                    </div>
                    <input type="range" min="0" max="360" value={gradAngle} onChange={(e) => setGradAngle(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label">Color A</label>
                    <input type="color" value={gradColorA} onChange={(e) => setGradColorA(e.target.value)} className="w-full h-8 border rounded-md cursor-pointer" />
                  </div>
                  <div>
                    <label className="tv-label">Color B</label>
                    <input type="color" value={gradColorB} onChange={(e) => setGradColorB(e.target.value)} className="w-full h-8 border rounded-md cursor-pointer" />
                  </div>
                </div>
              </div>
            )}

            {/* Glassmorphism Options */}
            {activeTab === 'glassmorphism-generator' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Backdrop Blur</span>
                    <span>{glassBlur}px</span>
                  </div>
                  <input type="range" min="0" max="40" value={glassBlur} onChange={(e) => setGlassBlur(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Opacity</span>
                    <span>{glassOpacity}</span>
                  </div>
                  <input type="range" min="0" max="1" step="0.05" value={glassOpacity} onChange={(e) => setGlassOpacity(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <label className="tv-label">Base Color</label>
                  <input type="color" value={glassColor} onChange={(e) => setGlassColor(e.target.value)} className="w-full h-8 border rounded-md cursor-pointer" />
                </div>
              </div>
            )}

            {/* Neumorphism */}
            {activeTab === 'neumorphism-generator' && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label">Background Color</label>
                  <input type="color" value={neuColor} onChange={(e) => setNeuColor(e.target.value)} className="w-full h-8 border rounded-md cursor-pointer" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Shadow Size</span>
                    <span>{neuSize}px</span>
                  </div>
                  <input type="range" min="5" max="50" value={neuSize} onChange={(e) => setNeuSize(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>Shadow Blur</span>
                    <span>{neuBlur}px</span>
                  </div>
                  <input type="range" min="5" max="80" value={neuBlur} onChange={(e) => setNeuBlur(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
              </div>
            )}

            {/* Flexbox Playground */}
            {activeTab === 'flexbox-playground' && (
              <div className="space-y-4 text-xs font-semibold">
                <div>
                  <label className="tv-label">flex-direction</label>
                  <select value={flexDir} onChange={(e) => setFlexDir(e.target.value)} className="tv-input">
                    <option value="row">row</option>
                    <option value="row-reverse">row-reverse</option>
                    <option value="column">column</option>
                    <option value="column-reverse">column-reverse</option>
                  </select>
                </div>
                <div>
                  <label className="tv-label">justify-content</label>
                  <select value={flexJustify} onChange={(e) => setFlexJustify(e.target.value)} className="tv-input">
                    <option value="flex-start">flex-start</option>
                    <option value="center">center</option>
                    <option value="flex-end">flex-end</option>
                    <option value="space-between">space-between</option>
                    <option value="space-around">space-around</option>
                  </select>
                </div>
                <div>
                  <label className="tv-label">align-items</label>
                  <select value={flexAlign} onChange={(e) => setFlexAlign(e.target.value)} className="tv-input">
                    <option value="stretch">stretch</option>
                    <option value="center">center</option>
                    <option value="flex-start">flex-start</option>
                    <option value="flex-end">flex-end</option>
                  </select>
                </div>
              </div>
            )}

            {/* Grid Builder */}
            {activeTab === 'css-grid-generator' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label">Columns ({gridCols})</label>
                    <input type="range" min="1" max="6" value={gridCols} onChange={(e) => setGridCols(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                  <div>
                    <label className="tv-label">Rows ({gridRows})</label>
                    <input type="range" min="1" max="6" value={gridRows} onChange={(e) => setGridRows(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                </div>
                <div>
                  <label className="tv-label">Grid Gap ({gridGap}px)</label>
                  <input type="range" min="0" max="40" value={gridGap} onChange={(e) => setGridGap(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
              </div>
            )}

            {/* Button Designer */}
            {activeTab === 'css-button-generator' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label">Padding X ({btnPaddingX}px)</label>
                    <input type="range" min="10" max="50" value={btnPaddingX} onChange={(e) => setBtnPaddingX(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                  <div>
                    <label className="tv-label">Padding Y ({btnPaddingY}px)</label>
                    <input type="range" min="5" max="30" value={btnPaddingY} onChange={(e) => setBtnPaddingY(Number(e.target.value))} className="w-full accent-indigo-600" />
                  </div>
                </div>
                <div>
                  <label className="tv-label">Border Radius ({btnBorderRadius}px)</label>
                  <input type="range" min="0" max="30" value={btnBorderRadius} onChange={(e) => setBtnBorderRadius(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
                <div>
                  <label className="tv-label">Button Color</label>
                  <input type="color" value={btnColor} onChange={(e) => setBtnColor(e.target.value)} className="w-full h-8 border rounded-md cursor-pointer" />
                </div>
              </div>
            )}

            {/* SVG Wave/Blob size */}
            {['svg-blob-generator', 'svg-wave-generator'].includes(activeTab) && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label">Shape Amplitude / Complexity</label>
                  <input type="range" min="1" max="10" value={waveComplexity} onChange={(e) => setWaveComplexity(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between min-h-[380px]">
            {/* Visual Preview Box */}
            <div className="flex-1 flex justify-center items-center bg-slate-100 rounded-xl p-4 min-h-[220px]">
              {activeTab === 'flexbox-playground' ? (
                <div
                  className="w-full h-full bg-white border border-slate-200 rounded-xl p-2 min-h-[160px]"
                  style={{
                    display: 'flex',
                    flexDirection: flexDir as any,
                    justifyContent: flexJustify,
                    alignItems: flexAlign,
                  }}
                >
                  <div className="w-10 h-10 bg-indigo-500 text-white font-bold flex justify-center items-center rounded-lg m-1">1</div>
                  <div className="w-10 h-10 bg-violet-500 text-white font-bold flex justify-center items-center rounded-lg m-1">2</div>
                  <div className="w-10 h-10 bg-fuchsia-500 text-white font-bold flex justify-center items-center rounded-lg m-1">3</div>
                </div>
              ) : activeTab === 'css-grid-generator' ? (
                <div
                  className="w-full h-full min-h-[160px]"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                    gridTemplateRows: `repeat(${gridRows}, 1fr)`,
                    gap: `${gridGap}px`,
                  }}
                >
                  {Array.from({ length: gridCols * gridRows }).map((_, i) => (
                    <div key={i} className="bg-indigo-200/50 border border-indigo-300 rounded-lg flex justify-center items-center font-bold text-indigo-700 text-xs py-3">
                      Cell {i + 1}
                    </div>
                  ))}
                </div>
              ) : activeTab === 'svg-blob-generator' ? (
                <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-40 h-40">
                  <path fill="#4F46E5" d="M42.1,-56C54.4,-47.5,64.2,-35.1,68.9,-20.5C73.6,-5.9,73.1,10.9,67.3,25.9C61.4,41,50.1,54.4,36,61.9C21.9,69.5,4.9,71.2,-11.2,67.1C-27.3,62.9,-42.6,52.8,-53.4,39.6C-64.2,26.3,-70.6,9.9,-70.6,-6.6C-70.6,-23.1,-64.2,-39.8,-52.3,-48.5C-40.3,-57.2,-22.8,-58,-4.6,-52.5C13.6,-47,38.6,-55,42.1,-56Z" transform="translate(100 100)" />
                </svg>
              ) : activeTab === 'svg-wave-generator' ? (
                <div className="w-full bg-white rounded-xl overflow-hidden shadow-sm">
                  <div className="h-24 bg-slate-50"></div>
                  <svg viewBox="0 0 1440 320" xmlns="http://www.w3.org/2000/svg" className="w-full">
                    <path fill="#4F46E5" fillOpacity="1" d="M0,160L80,176C160,192,320,224,480,218.7C640,213,800,171,960,165.3C1120,160,1280,192,1360,208L1440,224L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z"></path>
                  </svg>
                </div>
              ) : activeTab === 'css-animation-generator' ? (
                <div className="w-16 h-16 bg-indigo-600 rounded-2xl animate-pulse" />
              ) : activeTab === 'css-button-generator' ? (
                <button style={generatedStyle as any}>
                  Preview Button
                </button>
              ) : (
                <div
                  className="w-32 h-32 flex justify-center items-center font-bold text-xs"
                  style={generatedStyle as any}
                >
                  {activeTab.replace('-generator', '').toUpperCase()}
                </div>
              )}
            </div>

            {/* Generated Code Block */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                  {outputTab === 'tailwind' ? 'Tailwind Utility Classes' : 'Generated CSS Property'}
                </span>
                
                <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg text-[9px] font-bold">
                  <button
                    type="button"
                    onClick={() => setOutputTab('css')}
                    className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                      outputTab === 'css' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    CSS
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputTab('tailwind')}
                    className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                      outputTab === 'tailwind' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    Tailwind
                  </button>
                </div>
              </div>
              <textarea
                aria-label="Generated code"
                readOnly
                rows={4}
                value={outputTab === 'tailwind' ? tailwindCode : cssCode}
                className="tv-textarea font-mono text-xs bg-slate-50/50 cursor-default"
              />
            </div>

            <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
              <CopyBtn value={outputTab === 'tailwind' ? tailwindCode : cssCode} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
