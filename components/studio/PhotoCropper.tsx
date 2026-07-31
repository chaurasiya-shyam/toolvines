'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Trash2, X, RotateCw, ZoomIn, ZoomOut, Check } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';

interface PhotoCropperProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
}

export default function PhotoCropper({ value, onChange, label }: PhotoCropperProps) {
  const { success, error: toastError } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const closeCropper = () => {
    setIsOpen(false);
    setImageSrc(null);
    setZoom(1);
    setRotation(0);
    setDragOffset({ x: 0, y: 0 });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toastError('Please upload an image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImageSrc(event.target.result as string);
        setZoom(1);
        setRotation(0);
        setDragOffset({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!imageSrc) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setDragOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!imageSrc || e.touches.length !== 1) return;
    setIsDragging(true);
    setDragStart({
      x: e.touches[0].clientX - dragOffset.x,
      y: e.touches[0].clientY - dragOffset.y
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    setDragOffset({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y
    });
  };

  const handleCropSave = () => {
    if (!imageRef.current || !containerRef.current) return;

    const canvas = document.createElement('canvas');
    // Save output at a high-quality resolution (e.g. 360x480) for physical print layouts
    const targetWidth = 360;
    const targetHeight = 480;
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw background color
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    // Save context state
    ctx.save();
    
    // Move to center of canvas
    ctx.translate(targetWidth / 2, targetHeight / 2);

    // Apply rotation
    if (rotation !== 0) {
      ctx.rotate((rotation * Math.PI) / 180);
    }

    // Container bounds in DOM
    const containerRect = containerRef.current.getBoundingClientRect();
    const imageRect = imageRef.current.getBoundingClientRect();

    // Map DOM dimensions to canvas coordinates
    const scaleX = targetWidth / containerRect.width;
    const scaleY = targetHeight / containerRect.height;

    // Calculate image render width and height in DOM
    const renderW = imageRef.current.clientWidth * zoom;
    const renderH = imageRef.current.clientHeight * zoom;

    // Apply drag offset scaled to target size
    const offsetX = dragOffset.x * scaleX;
    const offsetY = dragOffset.y * scaleY;

    // Draw the image
    ctx.drawImage(
      imageRef.current,
      - (renderW * scaleX) / 2 + offsetX,
      - (renderH * scaleY) / 2 + offsetY,
      renderW * scaleX,
      renderH * scaleY
    );

    ctx.restore();

    // Export as JPG base64 for optimal size on canvas
    const croppedUrl = canvas.toDataURL('image/jpeg', 0.85);
    onChange(croppedUrl);
    closeCropper();
    success('Photo added successfully.');
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    success('Photo removed.');
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <div className="h-16 w-12 rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-white shrink-0">
            <img src={value} alt="Preview" className="h-full w-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{label}</p>
            <div className="flex gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Change Photo
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="text-[10px] font-black text-rose-600 hover:underline"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-350 dark:border-slate-800 rounded-2xl hover:border-indigo-500 bg-slate-50/50 dark:bg-slate-950/20 hover:bg-white dark:hover:bg-slate-950 transition w-full text-center group gap-2"
        >
          <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-white dark:bg-slate-900 shadow-xs text-slate-650 group-hover:text-indigo-600 transition">
            <Upload className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Add Profile Photo
            </span>
            <span className="text-[10px] text-slate-550 mt-0.5 block">
              Supports JPG, JPEG, and PNG
            </span>
          </div>
        </button>
      )}

      {/* Upload & Crop Modal dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-9999 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200 text-slate-900 font-sans">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Camera className="h-4 w-4 text-indigo-600" />
                Upload & Crop Photo
              </h3>
              <button
                type="button"
                onClick={closeCropper}
                className="p-1 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 flex flex-col items-center justify-center min-h-[300px]">
              {!imageSrc ? (
                // Upload trigger options
                <div className="space-y-4 w-full">
                  <div className="flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs transition cursor-pointer"
                    >
                      <Upload className="h-4 w-4" /> Choose from Gallery
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-black transition cursor-pointer"
                    >
                      <Camera className="h-4 w-4" /> Take Photo (Camera)
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 text-center">
                    Note: Your photo is processed entirely in your browser and is never stored on our servers.
                  </p>
                </div>
              ) : (
                // Interactive Cropper workspace
                <div className="space-y-5 w-full flex flex-col items-center">
                  {/* Crop viewport container (Fixed 3:4 aspect ratio box) */}
                  <div
                    ref={containerRef}
                    className="relative w-56 h-[298px] border-2 border-indigo-600 rounded-2xl overflow-hidden bg-slate-100 shadow-inner cursor-move touch-none flex items-center justify-center"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleMouseUp}
                  >
                    <img
                      ref={imageRef}
                      src={imageSrc}
                      alt="Crop Source"
                      draggable="false"
                      style={{
                        transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) rotate(${rotation}deg) scale(${zoom})`,
                        transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                        maxHeight: '100%',
                        maxWidth: '100%',
                        objectFit: 'contain'
                      }}
                    />
                    {/* Bounding box guide overlay */}
                    <div className="absolute inset-0 pointer-events-none border-2 border-slate-900/30 rounded-xl" />
                    <div className="absolute inset-0 pointer-events-none grid grid-cols-3 opacity-20">
                      <div className="border-r border-dashed border-slate-900" />
                      <div className="border-r border-dashed border-slate-900" />
                      <div />
                    </div>
                    <div className="absolute inset-0 pointer-events-none grid grid-rows-4 opacity-20">
                      <div className="border-b border-dashed border-slate-900" />
                      <div className="border-b border-dashed border-slate-900" />
                      <div className="border-b border-dashed border-slate-900" />
                      <div />
                    </div>
                  </div>

                  {/* Cropper controls */}
                  <div className="w-full space-y-4 border-t border-slate-200 pt-4">
                    {/* Zoom */}
                    <div>
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-wider text-slate-600">
                        <span>Zoom Fit</span>
                        <span>{zoom.toFixed(1)}x</span>
                      </div>
                      <div className="flex items-center gap-2.5 mt-1">
                        <button type="button" onClick={() => setZoom(z => Math.max(1, z - 0.2))} className="p-1 hover:text-slate-900 text-slate-600" aria-label="Zoom Out"><ZoomOut className="h-4 w-4" /></button>
                        <input
                          type="range"
                          min="1"
                          max="4"
                          step="0.1"
                          value={zoom}
                          onChange={(e) => setZoom(Number(e.target.value))}
                          className="w-full accent-indigo-600 cursor-pointer h-1 rounded bg-slate-200 outline-none"
                        />
                        <button type="button" onClick={() => setZoom(z => Math.min(4, z + 0.2))} className="p-1 hover:text-slate-900 text-slate-600" aria-label="Zoom In"><ZoomIn className="h-4 w-4" /></button>
                      </div>
                    </div>

                    {/* Rotation */}
                    <div>
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-wider text-slate-600">
                        <span>Rotate</span>
                        <span>{rotation}°</span>
                      </div>
                      <div className="flex items-center gap-2.5 mt-1">
                        <input
                          type="range"
                          min="-180"
                          max="180"
                          value={rotation}
                          onChange={(e) => setRotation(Number(e.target.value))}
                          className="w-full accent-indigo-600 cursor-pointer h-1 rounded bg-slate-200 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setRotation(r => (r + 90) % 360)}
                          className="p-1.5 hover:text-slate-900 text-slate-600 bg-slate-100 rounded-lg border border-slate-300"
                          title="Rotate 90°"
                          aria-label="Rotate 90 degrees"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-slate-200 px-5 py-4 bg-slate-50 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (imageSrc) {
                    setImageSrc(null);
                  } else {
                    closeCropper();
                  }
                }}
                className="px-4 py-2 border border-slate-300 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                {imageSrc ? 'Back' : 'Cancel'}
              </button>
              {imageSrc && (
                <button
                  type="button"
                  onClick={handleCropSave}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Check className="h-4 w-4" /> Apply & Save
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hidden standard file pickers */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
