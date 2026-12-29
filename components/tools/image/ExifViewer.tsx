'use client';

import { useEffect, useState } from 'react';
import { FileJson, FileSpreadsheet, MapPin, Trash2, Camera } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackUpload, trackDownload } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

interface ExifData {
  make?: string;
  model?: string;
  dateTime?: string;
  isoSpeed?: number;
  exposureTime?: string;
  fNumber?: number;
  focalLength?: number;
  lensModel?: string;
  flash?: string;
  whiteBalance?: string;
  meteringMode?: string;
  width?: number;
  height?: number;
  latitude?: number;
  longitude?: number;
  gpsString?: string;
}

// ─── Minimal EXIF tag binary reader helpers ──────────────────────────────────
function readUint16(view: DataView, offset: number, littleEndian: boolean): number {
  return view.getUint16(offset, littleEndian);
}

function readUint32(view: DataView, offset: number, littleEndian: boolean): number {
  return view.getUint32(offset, littleEndian);
}

function readAscii(view: DataView, offset: number, length: number): string {
  let str = '';
  for (let i = 0; i < length - 1; i++) {
    const c = view.getUint8(offset + i);
    if (c === 0) break;
    str += String.fromCharCode(c);
  }
  return str.trim();
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number {
  const num = readUint32(view, offset, littleEndian);
  const den = readUint32(view, offset + 4, littleEndian);
  return den !== 0 ? num / den : 0;
}

function parseExifIfd(view: DataView, tiffStart: number): ExifData {
  const result: ExifData = {};
  try {
    const byteOrder = view.getUint16(tiffStart);
    const le = byteOrder === 0x4949; // Little endian
    const ifdOffset = readUint32(view, tiffStart + 4, le);
    const ifdEntries = readUint16(view, tiffStart + ifdOffset, le);
    let exifSubIfdOffset = 0;
    let gpsIfdOffset = 0;

    for (let i = 0; i < ifdEntries; i++) {
      const base = tiffStart + ifdOffset + 2 + i * 12;
      const tag = readUint16(view, base, le);
      const type = readUint16(view, base + 2, le);
      const count = readUint32(view, base + 4, le);
      const valueOffset = base + 8;

      try {
        switch (tag) {
          case 0x010f: // Make
            result.make = readAscii(view, tiffStart + readUint32(view, valueOffset, le), count);
            break;
          case 0x0110: // Model
            result.model = readAscii(view, tiffStart + readUint32(view, valueOffset, le), count);
            break;
          case 0x0132: // DateTime
            result.dateTime = readAscii(view, tiffStart + readUint32(view, valueOffset, le), count);
            break;
          case 0xa002: // PixelXDimension
            result.width = type === 3 ? readUint16(view, valueOffset, le) : readUint32(view, valueOffset, le);
            break;
          case 0xa003: // PixelYDimension
            result.height = type === 3 ? readUint16(view, valueOffset, le) : readUint32(view, valueOffset, le);
            break;
          case 0x8769: // ExifSubIFD pointer
            exifSubIfdOffset = tiffStart + readUint32(view, valueOffset, le);
            break;
          case 0x8825: // GPSInfo pointer
            gpsIfdOffset = tiffStart + readUint32(view, valueOffset, le);
            break;
        }
      } catch {}
    }

    if (exifSubIfdOffset > 0) {
      const subEntries = view.getUint16(exifSubIfdOffset, le);
      for (let i = 0; i < subEntries; i++) {
        const base = exifSubIfdOffset + 2 + i * 12;
        const tag = readUint16(view, base, le);
        const count = readUint32(view, base + 4, le);
        const valueOffset = base + 8;
        try {
          switch (tag) {
            case 0x8827: // ISO
              result.isoSpeed = readUint16(view, valueOffset, le);
              break;
            case 0x829a: { // ExposureTime
              const ptr = tiffStart + readUint32(view, valueOffset, le);
              const expNum = readUint32(view, ptr, le);
              const expDen = readUint32(view, ptr + 4, le);
              result.exposureTime = expDen !== 0 ? (expNum === 1 ? `1/${expDen}s` : `${(expNum / expDen).toFixed(3)}s`) : '';
              break;
            }
            case 0x829d: // FNumber
              result.fNumber = parseFloat(readRational(view, tiffStart + readUint32(view, valueOffset, le), le).toFixed(1));
              break;
            case 0x920a: // FocalLength
              result.focalLength = Math.round(readRational(view, tiffStart + readUint32(view, valueOffset, le), le));
              break;
            case 0xa434: // LensModel
              result.lensModel = readAscii(view, tiffStart + readUint32(view, valueOffset, le), count);
              break;
            case 0x9209: { // Flash
              const flashVal = readUint16(view, valueOffset, le);
              result.flash = (flashVal & 1) ? 'Fired' : 'Did not fire';
              break;
            }
            case 0xa403: { // WhiteBalance
              const wbVal = readUint16(view, valueOffset, le);
              result.whiteBalance = wbVal === 1 ? 'Manual' : 'Auto';
              break;
            }
            case 0x9207: { // MeteringMode
              const mmMap: Record<number, string> = { 1: 'Average', 2: 'Center-Weighted', 3: 'Spot', 5: 'Pattern', 6: 'Partial' };
              const mmVal = readUint16(view, valueOffset, le);
              result.meteringMode = mmMap[mmVal] || `Mode ${mmVal}`;
              break;
            }
          }
        } catch {}
      }
    }

    if (gpsIfdOffset > 0) {
      const gpsEntries = view.getUint16(gpsIfdOffset, le);
      let latRef = 'N';
      let lonRef = 'E';
      let latVal = [0, 0, 0];
      let lonVal = [0, 0, 0];

      for (let i = 0; i < gpsEntries; i++) {
        const base = gpsIfdOffset + 2 + i * 12;
        const tag = readUint16(view, base, le);
        const valueOffset = base + 8;
        try {
          if (tag === 1) {
            latRef = readAscii(view, valueOffset, 2) || 'N';
          } else if (tag === 2) {
            const gpsOffset = tiffStart + readUint32(view, valueOffset, le);
            latVal = [
              readRational(view, gpsOffset, le),
              readRational(view, gpsOffset + 8, le),
              readRational(view, gpsOffset + 16, le),
            ];
          } else if (tag === 3) {
            lonRef = readAscii(view, valueOffset, 2) || 'E';
          } else if (tag === 4) {
            const gpsOffset = tiffStart + readUint32(view, valueOffset, le);
            lonVal = [
              readRational(view, gpsOffset, le),
              readRational(view, gpsOffset + 8, le),
              readRational(view, gpsOffset + 16, le),
            ];
          }
        } catch {}
      }

      const convertDms = (dms: number[], ref: string) => {
        const d = dms[0] || 0;
        const m = dms[1] || 0;
        const s = dms[2] || 0;
        let dec = d + m / 60 + s / 3600;
        if (ref === 'S' || ref === 'W') {
          dec = -dec;
        }
        return parseFloat(dec.toFixed(6));
      };

      if (latVal[0] > 0 || lonVal[0] > 0) {
        result.latitude = convertDms(latVal, latRef);
        result.longitude = convertDms(lonVal, lonRef);
        result.gpsString = `${result.latitude.toFixed(5)}° ${latRef}, ${result.longitude.toFixed(5)}° ${lonRef}`;
      }
    }
  } catch {}
  return result;
}

async function parseExif(file: File): Promise<ExifData | null> {
  try {
    const buffer = await file.arrayBuffer();
    const view = new DataView(buffer);
    if (view.getUint16(0) !== 0xffd8) return null;

    let offset = 2;
    while (offset < view.byteLength - 1) {
      if (view.getUint8(offset) !== 0xff) break;
      const marker = view.getUint8(offset + 1);
      const segLen = view.getUint16(offset + 2);
      if (marker === 0xe1) {
        const exifHeader = readAscii(view, offset + 4, 6);
        if (exifHeader.startsWith('Exif')) {
          return parseExifIfd(view, offset + 10);
        }
      }
      offset += 2 + segLen;
    }
    return null;
  } catch {
    return null;
  }
}

export default function ExifViewer({ tool, workflowConfig }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string>('');
  const [exifData, setExifData] = useState<ExifData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Synchronize suggestions / presets from AI assistant
  useEffect(() => {
    if (!workflowConfig) return;
    const { searchQuery: query, notes } = workflowConfig;
    const timer = setTimeout(() => {
      if (query) {
        setSearchQuery(query);
      } else if (notes && notes.startsWith('focus:')) {
        setSearchQuery(notes.replace('focus:', ''));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [workflowConfig]);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setImageFile(file);
    setLoading(true);
    trackUpload(tool.id, file.name, file.size);

    const reader = new FileReader();
    reader.onload = async (e) => {
      setImageSrc(e.target?.result as string);
      try {
        const data = await parseExif(file);
        if (data && Object.keys(data).length > 0) {
          setExifData(data);
          success('EXIF metadata successfully extracted.');
        } else {
          setExifData({});
          info('No embedded EXIF metadata found in this image.');
        }
      } catch (err) {
        setExifData({});
        toastError('Failed to parse EXIF tags.');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImageFile(null);
    setImageSrc('');
    setExifData(null);
    info('Cleared.');
  };

  // Export metadata as JSON
  const handleExportJson = () => {
    if (!exifData || !imageFile) return;
    const jsonStr = JSON.stringify(exifData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const filename = `${imageFile.name.split('.')[0]}_exif.json`;
    exportOutputFile({ blob, filename, mimeType: 'application/json' });
    trackDownload(tool.id, filename, blob.size);
  };

  // Export metadata as CSV
  const handleExportCsv = () => {
    if (!exifData || !imageFile) return;
    const rows = [
      ['Metadata Tag', 'Value'],
      ['File Name', imageFile.name],
      ['File Size', `${(imageFile.size / 1024).toFixed(1)} KB`],
      ['Camera Make', exifData.make || 'N/A'],
      ['Camera Model', exifData.model || 'N/A'],
      ['Lens Model', exifData.lensModel || 'N/A'],
      ['Date Captured', exifData.dateTime || 'N/A'],
      ['ISO speed', exifData.isoSpeed ? String(exifData.isoSpeed) : 'N/A'],
      ['Exposure Time', exifData.exposureTime || 'N/A'],
      ['F-Number', exifData.fNumber ? `f/${exifData.fNumber}` : 'N/A'],
      ['Focal Length', exifData.focalLength ? `${exifData.focalLength}mm` : 'N/A'],
      ['Flash', exifData.flash || 'N/A'],
      ['White Balance', exifData.whiteBalance || 'N/A'],
      ['Metering Mode', exifData.meteringMode || 'N/A'],
      ['Dimensions', exifData.width ? `${exifData.width} × ${exifData.height} px` : 'N/A'],
      ['GPS String', exifData.gpsString || 'N/A'],
    ];

    const csvContent = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const filename = `${imageFile.name.split('.')[0]}_exif.csv`;
    exportOutputFile({ blob, filename, mimeType: 'text/csv' });
    trackDownload(tool.id, filename, blob.size);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Input Panel */}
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
              accept="image/jpeg,image/jpg,image/tiff"
              onFilesSelected={handleFilesSelected}
              sublabel="Use the original photo from the camera or phone"
            />
          ) : (
            <div className="space-y-4">
              <div className="border border-slate-100 p-2.5 rounded-xl bg-slate-50 flex items-center justify-center min-h-[180px] dark:border-slate-800 dark:bg-slate-950/40">
                <img src={imageSrc} className="max-h-[160px] max-w-full object-contain rounded" alt="" />
              </div>

              {exifData && Object.keys(exifData).length > 0 && (
                <div className="border-t border-slate-100 pt-4 space-y-3 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Save these details
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <FileJson className="h-4 w-4" /> Save JSON
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      <FileSpreadsheet className="h-4 w-4" /> Save CSV
                    </button>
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
                <p className="text-xs text-slate-500 font-medium dark:text-slate-400">Reading the photo…</p>
              </div>
            ) : !exifData ? (
              <div className="m-auto text-center text-slate-400 max-w-xs">
                <Camera className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload a photo to view camera profiles, shutter configurations, and GPS metrics.</p>
              </div>
            ) : Object.keys(exifData).length === 0 ? (
              <div className="m-auto text-center text-slate-400 max-w-xs">
                <span className="text-3xl block mb-2">ℹ️</span>
                <p className="text-xs font-semibold">This photo has no camera details. Apps like WhatsApp remove them, so try the original photo.</p>
              </div>
            ) : (
              <div className="space-y-4 w-full">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Photo details
                  </h4>
                  <input aria-label="Photo details"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tags (e.g. ISO, Model)..."
                    className="text-xs border border-slate-200 px-3 py-1.5 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 w-full sm:w-48 mt-1 sm:mt-0 dark:border-slate-800 dark:bg-slate-900"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    ['Camera Make', exifData.make],
                    ['Camera Model', exifData.model],
                    ['Lens Model', exifData.lensModel],
                    ['Capture Date/Time', exifData.dateTime],
                    ['ISO Speed', exifData.isoSpeed ? `ISO ${exifData.isoSpeed}` : undefined],
                    ['Aperture Ratio', exifData.fNumber ? `f/${exifData.fNumber}` : undefined],
                    ['Shutter Speed', exifData.exposureTime],
                    ['Focal Length', exifData.focalLength ? `${exifData.focalLength}mm` : undefined],
                    ['Flash', exifData.flash],
                    ['White Balance', exifData.whiteBalance],
                    ['Metering Mode', exifData.meteringMode],
                    ['Image Resolution', exifData.width ? `${exifData.width} × ${exifData.height} px` : undefined],
                  ].filter(([label, val]) => {
                    if (!searchQuery) return true;
                    if (!label) return false;
                    const q = searchQuery.toLowerCase();
                    return label.toLowerCase().includes(q) || (val && String(val).toLowerCase().includes(q));
                  }).map(([label, val]) => (
                    <div key={label} className="bg-white border border-slate-200/60 p-3 rounded-xl flex items-center justify-between dark:bg-slate-900 dark:border-slate-800">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{label}</span>
                        <span className="text-xs font-bold text-slate-800 mt-0.5 block dark:text-slate-200">{val || 'Not Recorded'}</span>
                      </div>
                      {val && <CopyBtn value={val} />}
                    </div>
                  ))}
                </div>

                {/* GPS map coordinate link */}
                {exifData.gpsString && exifData.latitude && exifData.longitude && (
                  <div className="bg-indigo-50/60 border border-indigo-100 p-4 rounded-xl space-y-3 dark:bg-indigo-950/40 dark:border-indigo-900">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="h-5 w-5 text-indigo-600 mt-0.5 shrink-0 dark:text-indigo-400" />
                        <div>
                          <p className="text-xs font-bold text-indigo-950 dark:text-indigo-300">This photo shows where it was taken</p>
                          <p className="text-[10px] font-mono text-indigo-800 mt-0.5 dark:text-indigo-300">{exifData.gpsString}</p>
                        </div>
                      </div>
                      <CopyBtn value={exifData.gpsString} />
                    </div>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${exifData.latitude},${exifData.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700 transition"
                    >
                      <MapPin className="h-3.5 w-3.5" /> View on Google Maps
                    </a>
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
