'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { Trash2, Palette } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackUpload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';


interface ExtractedColor {
  hex: string;
  rgb: string;
  hsl: string;
  cmyk: string;
  pct: number;
}

// Convert RGB to HSL
function rgbToHsl(r: number, g: number, b: number): string {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

// Convert RGB to CMYK
function rgbToCmyk(r: number, g: number, b: number): string {
  let c = 1 - r / 255;
  let m = 1 - g / 255;
  let y = 1 - b / 255;
  let k = Math.min(c, Math.min(m, y));

  if (k === 1) {
    return 'cmyk(0%, 0%, 0%, 100%)';
  }

  c = (c - k) / (1 - k);
  m = (m - k) / (1 - k);
  y = (y - k) / (1 - k);

  return `cmyk(${Math.round(c * 100)}%, ${Math.round(m * 100)}%, ${Math.round(y * 100)}%, ${Math.round(k * 100)}%)`;
}

// Convert RGB to HEX
function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => {
    const hex = c.toString(16);
    return hex.length === 1 ? `0${hex}` : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Convert HEX to full ExtractedColor object
function hexToColorObj(hex: string, pct: number = 0): ExtractedColor {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = isNaN(num) ? 0 : (num >> 16) & 255;
  const g = isNaN(num) ? 0 : (num >> 8) & 255;
  const b = isNaN(num) ? 0 : num & 255;
  return {
    hex,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: rgbToHsl(r, g, b),
    cmyk: rgbToCmyk(r, g, b),
    pct,
  };
}

export default function ColorPaletteExtractor({ tool, workflowConfig }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string>('');
  const [extractedColors, setExtractedColors] = useState<ExtractedColor[]>([]);
  const [paletteCount, setPaletteCount] = useState<number>(6);
  const [loading, setLoading] = useState<boolean>(false);

  // Secondary palettes generated from the primary dominant color
  const [selectedColor, setSelectedColor] = useState<ExtractedColor | null>(null);

  const handleFilesSelected = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setImageFile(file);
    trackUpload(tool.id, file.name, file.size);

    const reader = new FileReader();
    reader.onload = (e) => {
      setImageSrc(e.target?.result as string);
      setExtractedColors([]);
      setSelectedColor(null);
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImageSrc('');
    setExtractedColors([]);
    setSelectedColor(null);
    info('Cleared.');
  };

  // Export Palette as PNG Swatch Image
  const handleExportPngSwatch = () => {
    if (extractedColors.length === 0) return;
    const swatchW = 120;
    const swatchH = 160;
    const canvas = document.createElement('canvas');
    canvas.width = swatchW * extractedColors.length;
    canvas.height = swatchH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    extractedColors.forEach((color, i) => {
      // Swatch color block
      ctx.fillStyle = color.hex;
      ctx.fillRect(i * swatchW, 0, swatchW, 120);

      // Label background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(i * swatchW, 120, swatchW, 40);

      // Text hex label
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(color.hex, i * swatchW + swatchW / 2, 144);
    });

    canvas.toBlob((blob) => {
      if (!blob) return;
      const baseName = imageFile ? imageFile.name.split('.')[0] : 'palette';
      exportOutputFile({
        blob,
        filename: `${baseName}_palette_swatch.png`,
        mimeType: 'image/png',
      });
      success('Palette PNG swatch downloaded.');
    }, 'image/png');
  };

  const cssVariablesText = useMemo(() => {
    if (extractedColors.length === 0) return '';
    return `:root {\n` + extractedColors.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n') + `\n}`;
  }, [extractedColors]);

  // Extract palette
  const extractPalette = useCallback(() => {
    if (!imageSrc) return;
    setLoading(true);
    const startMs = Date.now();

    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setLoading(false);
          return;
        }

        // Draw scaled down version for fast pixel cluster parsing
        const w = 150;
        const h = Math.round(w * (img.naturalHeight / img.naturalWidth));
        canvas.width = w;
        canvas.height = h;

        ctx.drawImage(img, 0, 0, w, h);
        const pixelData = ctx.getImageData(0, 0, w, h).data;

        // Group pixels into color buckets of similarity
        const colorMap: Record<string, number> = {};
        const step = 4; // Sample every 4th pixel to speed up compilation

        for (let i = 0; i < pixelData.length; i += 4 * step) {
          const r = pixelData[i];
          const g = pixelData[i + 1];
          const b = pixelData[i + 2];
          const a = pixelData[i + 3];

          if (a < 128) continue; // Skip transparency

          // Quantize values to bucket similar colors before clustering
          const quantR = Math.round(r / 4) * 4;
          const quantG = Math.round(g / 4) * 4;
          const quantB = Math.round(b / 4) * 4;

          const key = `${quantR},${quantG},${quantB}`;
          colorMap[key] = (colorMap[key] || 0) + 1;
        }

        const rawColors = Object.entries(colorMap).map(([key, count]) => {
          const [r, g, b] = key.split(',').map(Number);
          return { r, g, b, count };
        });

        // Sort raw colors by frequency descending to prioritize dominant centers
        rawColors.sort((a, b) => b.count - a.count);

        interface Cluster {
          r: number;
          g: number;
          b: number;
          weight: number;
        }

        const clusters: Cluster[] = [];
        const deltaEThreshold = 36;

        for (const item of rawColors) {
          let merged = false;
          for (const cluster of clusters) {
            const dist = Math.sqrt(
              (cluster.r - item.r) ** 2 +
              (cluster.g - item.g) ** 2 +
              (cluster.b - item.b) ** 2
            );
            if (dist < deltaEThreshold) {
              const newWeight = cluster.weight + item.count;
              cluster.r = (cluster.r * cluster.weight + item.r * item.count) / newWeight;
              cluster.g = (cluster.g * cluster.weight + item.g * item.count) / newWeight;
              cluster.b = (cluster.b * cluster.weight + item.b * item.count) / newWeight;
              cluster.weight = newWeight;
              merged = true;
              break;
            }
          }

          if (!merged) {
            clusters.push({
              r: item.r,
              g: item.g,
              b: item.b,
              weight: item.count,
            });
          }
        }

        clusters.sort((a, b) => b.weight - a.weight);

        const totalSamples = clusters.reduce((sum, c) => sum + c.weight, 0);
        const topClusters = clusters.slice(0, paletteCount);

        const colors: ExtractedColor[] = topClusters.map((c) => {
          const r = Math.round(c.r);
          const g = Math.round(c.g);
          const b = Math.round(c.b);
          const pct = totalSamples > 0 ? parseFloat(((c.weight / totalSamples) * 100).toFixed(1)) : 0;

          return {
            hex: rgbToHex(r, g, b),
            rgb: `rgb(${r}, ${g}, ${b})`,
            hsl: rgbToHsl(r, g, b),
            cmyk: rgbToCmyk(r, g, b),
            pct,
          };
        });

        setExtractedColors(colors);
        if (colors.length > 0) {
          setSelectedColor(colors[0]);
        }
        trackSuccess(tool.id, Date.now() - startMs);
        success('Colors successfully extracted.');
      } catch (err: any) {
        trackError(tool.id, err.message || 'Palette extraction failure');
        toastError('Failed to extract color palette.');
      } finally {
        setLoading(false);
      }
    };
    img.src = imageSrc;
  }, [imageSrc, paletteCount, tool.id, success, toastError]);

  // Synchronize suggestions / presets from AI assistant
  useEffect(() => {
    if (!workflowConfig) return;
    const { colorCount } = workflowConfig;
    const timer = setTimeout(() => {
      if (colorCount) {
        setPaletteCount(colorCount);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig]);

  useEffect(() => {
    if (imageSrc) {
      const timer = setTimeout(() => {
        extractPalette();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [imageSrc, paletteCount, extractPalette]);

  // Generate design harmonics palette
  const generatedHarmonics = useMemo(() => {
    if (!selectedColor) return [];

    const hex = selectedColor.hex;
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;

    // Convert to hsl decimals for easier shift math
    const getHslRaw = (red: number, green: number, blue: number) => {
      const redVal = red / 255;
      const greenVal = green / 255;
      const blueVal = blue / 255;
      const max = Math.max(redVal, greenVal, blueVal);
      const min = Math.min(redVal, greenVal, blueVal);
      let h = 0;
      let s = 0;
      const l = (max + min) / 2;

      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case redVal:
            h = (greenVal - blueVal) / d + (greenVal < blueVal ? 6 : 0);
            break;
          case greenVal:
            h = (blueVal - redVal) / d + 2;
            break;
          case blueVal:
            h = (redVal - greenVal) / d + 4;
            break;
        }
        h /= 6;
      }
      return { h: h * 360, s: s * 100, l: l * 100 };
    };

    const hsl = getHslRaw(r, g, b);

    // Convert hsl back to hex
    const hslToHex = (h: number, s: number, l: number): string => {
      l /= 100;
      const a = (s * Math.min(l, 1 - l)) / 100;
      const f = (n: number) => {
        const k = (n + h / 30) % 12;
        const colorVal = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * colorVal).toString(16).padStart(2, '0');
      };
      return `#${f(0)}${f(8)}${f(4)}`;
    };

    const h = hsl.h;
    const s = hsl.s;
    const l = hsl.l;

    return [
      {
        name: 'Complementary',
        colors: [
          hex,
          hslToHex((h + 180) % 360, s, l),
          hslToHex(h, Math.max(10, s - 30), Math.min(90, l + 20)),
          hslToHex((h + 180) % 360, Math.max(10, s - 20), Math.max(10, l - 20)),
        ],
      },
      {
        name: 'Triadic',
        colors: [
          hex,
          hslToHex((h + 120) % 360, s, l),
          hslToHex((h + 240) % 360, s, l),
          hslToHex(h, Math.max(10, s - 20), Math.max(10, l - 30)),
        ],
      },
      {
        name: 'Monochromatic',
        colors: [
          hslToHex(h, s, Math.min(95, l + 25)),
          hslToHex(h, s, Math.min(85, l + 10)),
          hex,
          hslToHex(h, s, Math.max(10, l - 20)),
        ],
      },
      {
        name: 'Analogous',
        colors: [
          hslToHex((h - 30 + 360) % 360, s, l),
          hex,
          hslToHex((h + 30) % 360, s, l),
          hslToHex((h + 60) % 360, Math.max(10, s - 10), l),
        ],
      },
    ];
  }, [selectedColor]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings Side Panel */}
        <div className={imageSrc ? 'min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900' : 'min-w-0 lg:col-span-12'}>
          <div className={imageSrc ? 'flex items-center justify-between' : 'hidden'}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Options</h3>
            {imageSrc && (
              <button
                type="button"
                onClick={handleClearImage}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Start over
              </button>
            )}
          </div>

          {!imageSrc ? (
            <DropZone
              accept="image/*"
              onFilesSelected={handleFilesSelected}
              sublabel="JPG, PNG or WebP"
            />
          ) : (
            <div className="space-y-4">
              <div className="border border-slate-100 p-2.5 rounded-xl bg-slate-50 flex items-center justify-center min-h-[160px] dark:border-slate-800 dark:bg-slate-950/40">
                <img src={imageSrc} className="max-h-[140px] max-w-full object-contain rounded shadow-xs" alt="" />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                  <span>How many colours</span>
                  <span className="font-mono">{paletteCount}</span>
                </div>
                <input aria-label="How many colours"
                  type="range"
                  min="2"
                  max="12"
                  value={paletteCount}
                  onChange={(e) => setPaletteCount(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
                />
              </div>

              {extractedColors.length > 0 && (
                <div className="border-t border-slate-100 pt-3 space-y-2 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Save
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleExportPngSwatch}
                      className="rounded-xl border border-slate-200 bg-white py-2 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Save as picture
                    </button>
                    <CopyBtn value={cssVariablesText} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className={imageSrc ? 'order-first min-w-0 lg:order-none lg:col-span-7 flex flex-col gap-4' : 'hidden'}>
          <div className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px] dark:border-slate-800 dark:bg-slate-950/40">
            {loading ? (
              <div className="m-auto text-center space-y-2">
                <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs text-slate-500 font-medium dark:text-slate-400">Finding the colours…</p>
              </div>
            ) : extractedColors.length === 0 ? (
              <div className="m-auto text-center text-slate-400 max-w-xs">
                <Palette className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload an image on the left to extract the dominant color scheme.</p>
              </div>
            ) : (
              <div className="space-y-5 w-full">
                {/* Dominant Palette strip */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    Main colours
                  </h4>
                  <div className="h-14 w-full rounded-xl overflow-hidden flex shadow border border-slate-200/50 bg-white dark:border-slate-800 dark:bg-slate-900">
                    {extractedColors.map((color, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedColor(color)}
                        style={{
                          backgroundColor: color.hex,
                          width: `${color.pct}%`,
                          flexGrow: color.pct,
                        }}
                        className={`h-full cursor-pointer transition-transform relative group hover:scale-y-105 ${
                          selectedColor?.hex === color.hex ? 'ring-2 ring-indigo-500 ring-inset z-10' : ''
                        }`}
                        title={`${color.hex} (${color.pct}%)`}
                      />
                    ))}
                  </div>
                </div>

                {/* Selected Color details */}
                {selectedColor && (
                  <div className="grid md:grid-cols-12 gap-4 border-t border-slate-200/80 pt-4 dark:border-slate-800">
                    <div className="md:col-span-4 flex flex-col items-center justify-center bg-white border border-slate-200 rounded-xl p-4 shadow-xs dark:bg-slate-900 dark:border-slate-800">
                      <div
                        style={{ backgroundColor: selectedColor.hex }}
                        className="h-16 w-16 rounded-full shadow border border-slate-200/50 dark:border-slate-800"
                      />
                      <span className="text-sm font-bold text-slate-800 mt-2 dark:text-slate-200">{selectedColor.hex}</span>
                      {selectedColor.pct > 0 && (
                        <span className="text-[10px] font-bold text-slate-400 mt-0.5">{selectedColor.pct}% of Image</span>
                      )}
                    </div>

                    <div className="md:col-span-8 space-y-2">
                      {[
                        ['HEX Code', selectedColor.hex],
                        ['RGB Format', selectedColor.rgb],
                        ['HSL Format', selectedColor.hsl],
                        ['CMYK Process', selectedColor.cmyk],
                      ].map(([label, val]) => (
                        <div key={label} className="bg-white border border-slate-100 px-3 py-2 rounded-xl flex items-center justify-between text-xs dark:bg-slate-900 dark:border-slate-800">
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 block">{label}</span>
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{val}</span>
                          </div>
                          <CopyBtn value={val} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Harmonics / Secondary palettes */}
                {generatedHarmonics.length > 0 && (
                  <div className="border-t border-slate-200/80 pt-4 dark:border-slate-800">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Colours that go well together
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {generatedHarmonics.map((scheme: { name: string; colors: string[] }) => (
                        <div key={scheme.name} className="bg-white border border-slate-200/60 p-3.5 rounded-xl space-y-2 dark:bg-slate-900 dark:border-slate-800">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{scheme.name}</span>
                          <div className="flex gap-1.5">
                            {scheme.colors.map((c: string, i: number) => (
                              <div
                                key={i}
                                onClick={() => setSelectedColor(hexToColorObj(c))}
                                style={{ backgroundColor: c }}
                                className="h-10 flex-1 rounded-lg border border-slate-200/40 cursor-pointer transition dark:border-slate-800"
                                title={c}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

