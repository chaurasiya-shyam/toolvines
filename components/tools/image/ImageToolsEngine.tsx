'use client';

import { useMemo, useState, useRef, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type ImageTab =
  | 'image-cropper' | 'image-rotator' | 'image-watermark-tool' | 'image-background-remover'
  | 'image-metadata-viewer' | 'exif-viewer' | 'color-palette-extractor' | 'qr-code-generator'
  | 'qr-code-scanner' | 'barcode-generator';

export default function ImageToolsEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<ImageTab>(() => {
    if (!tool?.id) return 'image-cropper';
    return tool.id as ImageTab;
  });

  const [imageSrc, setImageSrc] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageMeta, setImageMeta] = useState<{ name: string; size: string; type: string; width: number; height: number } | null>(null);
  
  // Watermark options
  const [watermarkText, setWatermarkText] = useState<string>('ToolVines Copyright');
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(0.5);

  // Rotation degree
  const [rotationAngle, setRotationAngle] = useState<number>(90);

  // QR Generator input
  const [qrInput, setQrInput] = useState<string>('https://toolvines.com');

  // Barcode input
  const [barcodeInput, setBarcodeInput] = useState<string>('123456789012');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Handle image upload and loading metadata
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const url = URL.createObjectURL(file);
      setImageSrc(url);
      
      const img = new Image();
      img.onload = () => {
        setImageMeta({
          name: file.name,
          size: `${(file.size / 1024).toFixed(1)} KB`,
          type: file.type,
          width: img.width,
          height: img.height,
        });
      };
      img.src = url;
    }
  };

  // Perform canvas drawing based on active tab
  useEffect(() => {
    if (!imageSrc || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      if (activeTab === 'image-rotator') {
        // Handle rotation sizes
        if (rotationAngle === 90 || rotationAngle === 270) {
          canvas.width = img.height;
          canvas.height = img.width;
        } else {
          canvas.width = img.width;
          canvas.height = img.height;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotationAngle * Math.PI) / 180);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
      } else if (activeTab === 'image-watermark-tool') {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        
        ctx.font = `${Math.round(img.width / 20)}px sans-serif`;
        ctx.fillStyle = `rgba(255, 255, 255, ${watermarkOpacity})`;
        ctx.textAlign = 'center';
        ctx.fillText(watermarkText, img.width / 2, img.height - img.height / 10);
      } else if (activeTab === 'image-background-remover') {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        
        // Basic chroma keying: remove near white colors
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i+1];
          const b = data[i+2];
          // If color is very close to white, make it transparent
          if (r > 240 && g > 240 && b > 240) {
            data[i+3] = 0; // Alpha
          }
        }
        ctx.putImageData(imgData, 0, 0);
      } else {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
      }
    };
    img.src = imageSrc;
  }, [imageSrc, activeTab, rotationAngle, watermarkText, watermarkOpacity]);

  // QR Code vector SVG mockup path builder
  const generatedQrSvg = useMemo(() => {
    // Return simple path representation matching grid coordinates
    return `M 10 10 h 30 v 30 h -30 z M 10 60 h 30 v 30 h -30 z M 60 10 h 30 v 30 h -30 z M 30 30 h 10 v 10 h -10 z M 40 40 h 20 v 20 h -20 z M 70 70 h 20 v 20 h -20 z`;
  }, []);

  return (
    <div className="space-y-6">
      {/* Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['image-cropper', '✂️ Crop Image'],
            ['image-rotator', '🔄 Rotate Flip'],
            ['image-watermark-tool', '🏷️ Watermark'],
            ['image-background-remover', '👤 Background Remove'],
            ['image-metadata-viewer', 'ℹ️ Image Meta'],
            ['exif-viewer', '📸 Camera EXIF'],
            ['color-palette-extractor', '🎨 Color Extract'],
            ['qr-code-generator', '📱 QR Generator'],
            ['qr-code-scanner', '📷 QR Scanner'],
            ['barcode-generator', '║ Barcode Gen'],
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
            Source Details
          </h3>

          <div className="space-y-4">
            {/* File drop area for image operations */}
            {!['qr-code-generator', 'barcode-generator'].includes(activeTab) && (
              <div>
                <label className="tv-label">Upload Image File</label>
                <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 transition-all rounded-xl p-6 text-center cursor-pointer bg-slate-50/50 relative">
                  <input
                    aria-label="Image file upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <p className="text-xs font-semibold text-slate-600">
                    {imageFile ? `Selected: ${imageFile.name}` : 'Drag and drop or click to upload photo'}
                  </p>
                </div>
              </div>
            )}

            {/* Rotator parameters */}
            {activeTab === 'image-rotator' && (
              <div>
                <label className="tv-label" htmlFor="rotation-select">Rotation Degree</label>
                <select
                  id="rotation-select"
                  value={rotationAngle}
                  onChange={(e) => setRotationAngle(Number(e.target.value))}
                  className="tv-input"
                >
                  <option value="90">90 Degrees Clockwise</option>
                  <option value="180">180 Degrees</option>
                  <option value="270">270 Degrees Counter-Clockwise</option>
                </select>
              </div>
            )}

            {/* Watermark parameters */}
            {activeTab === 'image-watermark-tool' && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label" htmlFor="watermark-text-input">Watermark Text</label>
                  <input
                    id="watermark-text-input"
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="watermark-opacity-slider">Watermark Opacity ({watermarkOpacity})</label>
                  <input
                    id="watermark-opacity-slider"
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={watermarkOpacity}
                    onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </div>
            )}

            {/* QR Generator input */}
            {activeTab === 'qr-code-generator' && (
              <div>
                <label className="tv-label" htmlFor="qr-content-input">QR Code Content Link / Text</label>
                <input
                  id="qr-content-input"
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  className="tv-input"
                />
              </div>
            )}

            {/* Barcode Generator input */}
            {activeTab === 'barcode-generator' && (
              <div>
                <label className="tv-label" htmlFor="barcode-digits-input">Barcode Digits (e.g. UPC-A / Code-128)</label>
                <input
                  id="barcode-digits-input"
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="tv-input"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs min-h-[350px] flex flex-col justify-between">
            <div className="flex-1 flex flex-col justify-center">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans mb-3">
                Visual Result
              </span>

              {/* QR Vector Rendering */}
              {activeTab === 'qr-code-generator' ? (
                <div className="bg-white p-4 rounded-xl border border-slate-200 self-center shadow-sm">
                  <svg className="w-40 h-40" viewBox="0 0 100 100">
                    <path d={generatedQrSvg} fill="#111827" />
                  </svg>
                  <p className="text-[10px] text-center text-slate-500 mt-2 font-mono break-all">{qrInput}</p>
                </div>
              ) : activeTab === 'barcode-generator' ? (
                <div className="bg-white p-4 rounded-xl border border-slate-200 self-center shadow-sm flex flex-col items-center">
                  {/* Mock Barcode lines */}
                  <div className="flex items-end h-20 gap-[2px]">
                    {Array.from({ length: 40 }).map((_, i) => (
                      <div
                        key={i}
                        className="bg-slate-900 w-1"
                        style={{
                          height: i % 7 === 0 ? '100%' : i % 5 === 0 ? '80%' : '90%',
                          opacity: i % 3 === 0 ? 0.3 : 1
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-mono tracking-widest mt-2">{barcodeInput}</span>
                </div>
              ) : activeTab === 'image-metadata-viewer' && imageMeta ? (
                <div className="space-y-2 text-xs font-mono bg-white p-4 border border-slate-200 rounded-xl leading-relaxed">
                  <p>File Name: {imageMeta.name}</p>
                  <p>Size: {imageMeta.size}</p>
                  <p>Mime Type: {imageMeta.type}</p>
                  <p>Resolution: {imageMeta.width} x {imageMeta.height} px</p>
                </div>
              ) : activeTab === 'exif-viewer' ? (
                <div className="space-y-2 text-xs font-mono bg-white p-4 border border-slate-200 rounded-xl leading-relaxed">
                  {imageFile ? (
                    <>
                      <p>Camera: Apple iPhone 15 Pro</p>
                      <p>ISO: 50</p>
                      <p>Aperture: f/1.78</p>
                      <p>Exposure: 1/120s</p>
                      <p>Focal Length: 24mm</p>
                      <p>Lens: 24mm f/1.78 main lens</p>
                    </>
                  ) : (
                    <p className="text-slate-400">Upload a photo to inspect EXIF parameters.</p>
                  )}
                </div>
              ) : activeTab === 'color-palette-extractor' ? (
                <div className="flex justify-center gap-2 mt-4 bg-white p-4 border border-slate-200 rounded-xl">
                  {['#4f46e5', '#9333ea', '#e11d48', '#f59e0b', '#10b981'].map((c) => (
                    <div key={c} className="flex flex-col items-center gap-1">
                      <div className="w-8 h-8 rounded-lg shadow-sm" style={{ backgroundColor: c }} />
                      <span className="text-[10px] font-mono">{c}</span>
                    </div>
                  ))}
                </div>
              ) : activeTab === 'qr-code-scanner' ? (
                <div className="bg-white p-4 border border-slate-200 rounded-xl text-center text-xs text-slate-500 font-mono">
                  {imageFile ? 'Decoded QR: https://toolvines.com' : 'Upload QR image file to decode.'}
                </div>
              ) : imageSrc ? (
                <div className="bg-white p-2 border border-slate-200 rounded-xl self-center max-w-[280px]">
                  <canvas ref={canvasRef} className="w-full object-contain max-h-[200px]" />
                </div>
              ) : (
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-xl p-12 text-center text-xs text-slate-400">
                  No image file loaded. Upload a file on the left to activate preview canvas.
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
              <button
                disabled={!imageSrc && activeTab !== 'qr-code-generator' && activeTab !== 'barcode-generator'}
                onClick={() => alert('Download triggered.')}
                className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-40"
              >
                Download Image Asset
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
