'use client';

import { useState, useEffect, useRef } from 'react';
import { Camera, Upload, Copy, ExternalLink, Trash2, Sliders, Play, Square, FileSpreadsheet, QrCode } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackUpload, trackDownload } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { copyText } from '@/lib/clipboard';

interface ScanHistoryItem {
  id: string;
  result: string;
  timestamp: number;
  type: 'camera' | 'upload' | 'clipboard';
}

async function loadJSQR(): Promise<any> {
  if (typeof window === 'undefined') return null;
  if ((window as any).jsQR) return (window as any).jsQR;

  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src*="jsQR"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve((window as any).jsQR), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = '/libs/jsqr/jsQR.min.js';
    script.onload = () => resolve((window as any).jsQR);
    script.onerror = () => reject(new Error('Failed to load QR scanner decoder.'));
    document.head.appendChild(script);
  });
}

export default function QrCodeScanner({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [scanMode, setScanMode] = useState<'upload' | 'camera'>('upload');
  const [scanResult, setQrScanResult] = useState<string>('');

  // Image source state
  const [imageSrc, setImageSrc] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Preprocessing filters
  const [boostContrast, setBoostContrast] = useState<boolean>(false);
  const [invertColors, setInvertColors] = useState<boolean>(false);

  // Camera stream states
  const [isScanningCamera, setIsScanningCamera] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number | null>(null);

  // Scan History
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('tv_qr_scan_history');
        if (stored) {
          return JSON.parse(stored);
        }
      } catch {}
    }
    return [];
  });

  const addHistoryItem = (result: string, type: 'camera' | 'upload' | 'clipboard') => {
    const newItem: ScanHistoryItem = {
      id: `scan-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      result,
      timestamp: Date.now(),
      type,
    };
    setScanHistory((prev) => {
      const updated = [newItem, ...prev].slice(0, 100); // Keep last 100 scans
      localStorage.setItem('tv_qr_scan_history', JSON.stringify(updated));
      return updated;
    });
  };

  const handleClearHistory = () => {
    setScanHistory([]);
    localStorage.removeItem('tv_qr_scan_history');
    info('Scan history cleared.');
  };

  const handleCopyResult = async (text: string = scanResult) => {
    if (!text) return;
    if (await copyText(text)) success('Copied scan result to clipboard.');
  };

  // Decode QR from Image Source using canvas rendering
  const decodeQrFromSrc = async (src: string, inputType: 'upload' | 'clipboard') => {
    const img = new Image();
    img.onload = async () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);

        let imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // Apply preprocessing pixel adjustments if requested
        if (boostContrast || invertColors) {
          const data = imgData.data;
          for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];

            if (invertColors) {
              r = 255 - r;
              g = 255 - g;
              b = 255 - b;
            }

            if (boostContrast) {
              const factor = 1.8; // Contrast factor
              r = Math.max(0, Math.min(255, (r - 128) * factor + 128));
              g = Math.max(0, Math.min(255, (g - 128) * factor + 128));
              b = Math.max(0, Math.min(255, (b - 128) * factor + 128));
            }

            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
          }
          ctx.putImageData(imgData, 0, 0);
          imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        }

        const jsQR = await loadJSQR();
        const code = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'both',
        });

        if (code && code.data) {
          setQrScanResult(code.data);
          addHistoryItem(code.data, inputType);
          success('QR Code decoded successfully.');
        } else {
          setQrScanResult('');
          toastError('Could not read QR code. Try picking a clearer image or toggling contrast/inversion filters.');
        }
      } catch (err) {
        toastError('Failed to parse image QR code.');
      }
    };
    img.src = src;
  };

  const handleFilesSelected = (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setImageFile(file);
    trackUpload(tool.id, file.name, file.size);

    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      setImageSrc(src);
      decodeQrFromSrc(src, 'upload');
    };
    reader.readAsDataURL(file);
  };

  // Listen for paste actions
  useEffect(() => {
    if (scanMode !== 'upload') return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file' && items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onload = (e) => {
              const src = e.target?.result as string;
              setImageSrc(src);
              decodeQrFromSrc(src, 'clipboard');
            };
            reader.readAsDataURL(file);
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [scanMode, boostContrast, invertColors]);

  // Camera Scanning Loops
  const startCamera = async () => {
    setCameraError('');
    setQrScanResult('');

    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not supported on this browser or connection.');
      toastError('Camera access not supported.');
      return;
    }

    setIsScanningCamera(true);

    setTimeout(async () => {
      try {
        const constraints = { video: { facingMode: 'environment' } };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', 'true');
          videoRef.current.play();
          animationFrameId.current = requestAnimationFrame(scanCameraFrame);
        } else {
          stream.getTracks().forEach((track) => track.stop());
          setIsScanningCamera(false);
          setCameraError('Video element initialization failed.');
        }
      } catch (err: any) {
        setIsScanningCamera(false);
        setCameraError(err.message || 'Camera access denied. Please allow permissions in settings.');
        toastError('Could not initialize camera stream.');
      }
    }, 50);
  };

  const stopCamera = () => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsScanningCamera(false);
  };

  const scanCameraFrame = async () => {
    if (!videoRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
      animationFrameId.current = requestAnimationFrame(scanCameraFrame);
      return;
    }

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      animationFrameId.current = requestAnimationFrame(scanCameraFrame);
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    try {
      const jsQR = await loadJSQR();
      const decoded = jsQR(imgData.data, imgData.width, imgData.height);
      if (decoded && decoded.data) {
        setQrScanResult(decoded.data);
        addHistoryItem(decoded.data, 'camera');
        stopCamera();
        success('QR Code scanned from camera feed.');
        return;
      }
    } catch {}

    animationFrameId.current = requestAnimationFrame(scanCameraFrame);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleClearWorkspace = () => {
    setImageFile(null);
    setImageSrc('');
    setQrScanResult('');
    stopCamera();
  };

  // Export history to CSV
  const handleExportHistory = () => {
    if (scanHistory.length === 0) return;
    const rows = [
      ['Timestamp', 'Source Type', 'Scan Content'],
      ...scanHistory.map((item) => [
        new Date(item.timestamp).toLocaleString(),
        item.type,
        item.result,
      ]),
    ];
    const csvContent = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const filename = `qr_scan_history_${Date.now()}.csv`;
    exportOutputFile({ blob, filename, mimeType: 'text/csv' });
    trackDownload(tool.id, filename, blob.size);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Input panel controls */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Scan a QR code</h3>
            {(imageSrc || isScanningCamera) && (
              <button
                type="button"
                onClick={handleClearWorkspace}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          {/* Mode toggle */}
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setScanMode('upload');
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                scanMode === 'upload'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Upload className="h-3.5 w-3.5" /> Upload Image File
            </button>
            <button
              type="button"
              onClick={() => {
                setImageFile(null);
                setImageSrc('');
                setQrScanResult('');
                setScanMode('camera');
                startCamera();
              }}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                scanMode === 'camera'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Camera className="h-3.5 w-3.5" /> Live Camera
            </button>
          </div>

          {/* File upload panel */}
          {scanMode === 'upload' && (
            <div className="space-y-4">
              <DropZone
                accept="image/*"
                onFilesSelected={handleFilesSelected}
              />

              {/* Mobile-only Direct Camera Scan Trigger */}
              <div className="flex md:hidden justify-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setScanMode('camera');
                    startCamera();
                  }}
                  className="tv-btn-primary w-full"
                >
                  <Camera className="h-4 w-4" /> Open Camera Directly
                </button>
              </div>

              {/* Adjustments filters */}
              <div className="border-t border-slate-100 pt-4 space-y-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-slate-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Hard to read? Try these
                  </span>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs text-slate-600 font-semibold cursor-pointer select-none dark:text-slate-400">
                    <input
                      type="checkbox"
                      checked={boostContrast}
                      onChange={(e) => {
                        setBoostContrast(e.target.checked);
                        if (imageSrc) decodeQrFromSrc(imageSrc, 'upload');
                      }}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:text-indigo-400"
                    />
                    Boost pixel contrast (low contrast codes)
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-600 font-semibold cursor-pointer select-none dark:text-slate-400">
                    <input
                      type="checkbox"
                      checked={invertColors}
                      onChange={(e) => {
                        setInvertColors(e.target.checked);
                        if (imageSrc) decodeQrFromSrc(imageSrc, 'upload');
                      }}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:text-indigo-400"
                    />
                    Invert image colors (dark mode QR codes)
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Camera controller panel */}
          {scanMode === 'camera' && (
            <div className="space-y-4">
              {!isScanningCamera ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="tv-btn-primary w-full"
                >
                  <Play className="h-4 w-4" /> Start Camera Scan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="tv-btn-danger w-full"
                >
                  <Square className="h-4 w-4" /> Stop Scanning
                </button>
              )}

              {cameraError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 font-semibold dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  {cameraError}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Scan outcome panel */}
        <div className={`min-w-0 lg:col-span-7 flex flex-col gap-4 ${isScanningCamera || scanResult ? 'order-first lg:order-none' : scanHistory.length === 0 ? 'max-lg:hidden' : ''}`}>
          <div className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px] dark:border-slate-800 dark:bg-slate-950/40">
            {isScanningCamera ? (
              // Live video viewport
              <div className="m-auto relative max-w-sm w-full border border-slate-200 bg-black rounded-2xl overflow-hidden aspect-[4/3] flex items-center justify-center dark:border-slate-800">
                <video ref={videoRef} className="h-full w-full object-cover" />
                <div className="absolute inset-0 border-[30px] border-black/40 flex items-center justify-center pointer-events-none">
                  {/* Aiming square bounds */}
                  <div className="h-40 w-40 border-2 border-indigo-500 relative">
                    <div className="absolute top-0 left-0 h-4 w-4 border-t-2 border-l-2 border-white -translate-x-0.5 -translate-y-0.5" />
                    <div className="absolute top-0 right-0 h-4 w-4 border-t-2 border-r-2 border-white translate-x-0.5 -translate-y-0.5" />
                    <div className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-white -translate-x-0.5 translate-y-0.5" />
                    <div className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-white translate-x-0.5 translate-y-0.5" />
                  </div>
                </div>
              </div>
            ) : scanResult ? (
              // Successful scan output card
              <div className="space-y-4 w-full m-auto max-w-md">
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-start gap-3 shadow-sm dark:bg-emerald-950/40 dark:border-emerald-900">
                  <QrCode className="h-8 w-8 text-emerald-600 mt-0.5 shrink-0 dark:text-emerald-400" />
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block dark:text-emerald-400">
                      What it says
                    </span>
                    <p className="text-sm font-semibold text-slate-800 break-words mt-1 dark:text-slate-200">
                      {scanResult}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyResult()}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-4 w-4" /> Copy Content
                  </button>
                  {scanResult.startsWith('http') && (
                    <a
                      href={scanResult}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tv-btn-primary flex-1"
                    >
                      <ExternalLink className="h-4 w-4" /> Visit Link
                    </a>
                  )}
                </div>
              </div>
            ) : (
              // Empty prompt state
              <div className="m-auto text-center text-slate-400 max-w-xs">
                <QrCode className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">
                  {scanMode === 'camera'
                    ? 'Turn on the camera and point it at a QR code.'
                    : 'Add a photo of a QR code to read it.'}
                </p>
              </div>
            )}
          </div>

          {/* Persistent Scan history logs panel */}
          {scanHistory.length > 0 && (
            <div className="border border-slate-200 bg-white p-4 rounded-2xl space-y-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Scan Logs History ({scanHistory.length})
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleExportHistory}
                    className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1 dark:text-indigo-400"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> Save CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 dark:text-rose-400"
                  >
                    Clear History
                  </button>
                </div>
              </div>

              <div className="max-h-[160px] overflow-y-auto divide-y divide-slate-100">
                {scanHistory.map((item) => (
                  <div key={item.id} className="py-2 flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span className="truncate flex-1 font-semibold max-w-[280px]">
                      {item.result}
                    </span>
                    <div className="flex items-center gap-3 ml-4 shrink-0 text-slate-400">
                      <span className="text-[10px] capitalize">via {item.type}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyResult(item.result)}
                        className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                        title="Copy content"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
