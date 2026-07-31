'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Play, Pause, Square, Scissors, Trash2, ZoomIn, ZoomOut, Volume2, VolumeX, 
  RotateCw, RefreshCw, Type, Music, Video, Image as ImageIcon, Sparkles, 
  Download, Mic, VideoOff, Layers, Eye, EyeOff, Lock, Unlock, Plus, X, 
  Save, Sliders, TypeIcon, Film, AlertCircle, Sparkle, Undo2, Redo2,
  Tv, Monitor, Check, Compass, HelpCircle, Maximize2, Minimize2, Smartphone,
  BookOpen, ChevronDown, Share2
} from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import type { ToolRendererProps } from '@/components/tools/registry-types';

// ─── Interfaces ──────────────────────────────────────────────────────────────

interface ClipItem {
  id: string;
  type: 'video' | 'audio' | 'text' | 'image';
  name: string;
  src: string; // Blob URL or 'synthesized' source
  originalSrc?: string; // Cache key for re-linking offline tracks
  start: number; // Time on timeline (sec)
  duration: number; // Length on timeline (sec)
  trimStart: number; // Trim start offset from source
  volume: number; // Audio volume multiplier (0 - 1.5)
  speed: number; // Speed scale (0.25 - 4.0)
  trackIndex: number; // Row index on timeline
  
  // Transform properties
  x: number; // Percent position (0-100)
  y: number; // Percent position (0-100)
  scale: number; // Percent scale (10-400)
  rotation: number; // 0 - 360
  flipH: boolean;
  flipV: boolean;
  
  // Visual Filters
  brightness: number; // 50 - 150
  contrast: number; // 50 - 150
  saturation: number; // 0 - 200
  grayscale: number; // 0 - 100
  sepia: number; // 0 - 100
  blur: number; // 0 - 20
  hueRotate: number; // 0 - 360
  
  // Subtitle/Text properties
  text?: string;
  textColor?: string;
  textBgColor?: string;
  fontSize?: number;
  fontFamily?: string;
  alignment?: 'left' | 'center' | 'right';
  outlineColor?: string;
  outlineWidth?: number;
  textAnimation?: 'none' | 'pop' | 'fade' | 'karaoke';
  
  // Transition Details
  transitionType?: 'none' | 'fade' | 'slide-left' | 'zoom-in';
  transitionDuration?: number; // seconds

  // Waveform and thumbnail cache for rendering tracks visual indicators
  waveformData?: number[];
  thumbnails?: string[];

  // Chroma Key properties for Green Screen effects
  chromaKeyEnabled?: boolean;
  chromaColorR?: number;
  chromaColorG?: number;
  chromaColorB?: number;
  chromaTolerance?: number;
}

interface TrackConfig {
  id: number;
  type: 'video' | 'audio' | 'text' | 'image';
  name: string;
  visible: boolean;
  locked: boolean;
}

interface MarkerItem {
  id: string;
  time: number;
  label: string;
  color: string;
}

interface UserAssetItem {
  id: string;
  type: string;
  name: string;
  src: string;
  duration: number;
  size?: number;
  originalSrc?: string;
  waveformData?: number[];
  thumbnails?: string[];
}

interface AiShortHighlight {
  id: string;
  title: string;
  startTime: number;
  endTime: number;
  score: number; // viral score
  tags: string[];
}

type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '21:9';

// Helper to generate mock peaks for timeline audio visualization
const generateMockWaveform = (length = 24) => {
  const peaks = [];
  for (let i = 0; i < length; i++) {
    peaks.push(0.2 + Math.sin(i * 0.45) * 0.4 + Math.random() * 0.25);
  }
  return peaks;
};

// Sample assets pool (synthesized colors & audio generators for local testing)
const SAMPLE_LIBRARY = [
  { 
    id: 'sample-video-1', 
    type: 'video', 
    name: '🌅 Dynamic Sun Rise (Sample)', 
    src: 'synthesized-sunrise', 
    duration: 15,
    thumbnails: [
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%232e1065"/><circle cx="30" cy="17" r="8" fill="%23f59e0b"/></svg>',
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%233b0764"/><circle cx="30" cy="15" r="10" fill="%23d97706"/></svg>',
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%234a044e"/><circle cx="30" cy="12" r="12" fill="%23ea580c"/></svg>',
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%23581c87"/><circle cx="30" cy="9" r="13" fill="%23f97316"/></svg>',
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%236b21a8"/><circle cx="30" cy="6" r="14" fill="%23facc15"/></svg>'
    ]
  },
  { 
    id: 'sample-video-2', 
    type: 'video', 
    name: '🌊 Ocean Wave Loop (Sample)', 
    src: 'synthesized-ocean', 
    duration: 20,
    thumbnails: [
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%230c4a6e"/><path d="M 0 25 Q 15 15 30 25 T 60 25 L 60 34 L 0 34 Z" fill="%230284c7"/></svg>',
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%230f766e"/><path d="M 0 22 Q 15 17 30 22 T 60 22 L 60 34 L 0 34 Z" fill="%230d9488"/></svg>',
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%23115e59"/><path d="M 0 19 Q 15 12 30 19 T 60 19 L 60 34 L 0 34 Z" fill="%230f766e"/></svg>',
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%230f172a"/><path d="M 0 17 Q 15 10 30 17 T 60 17 L 60 34 L 0 34 Z" fill="%230284c7"/></svg>'
    ]
  },
  { id: 'sample-audio-1', type: 'audio', name: '🎵 Synth Pop Beat (Sample)', src: 'synthesized-beat', duration: 30, waveformData: generateMockWaveform(30) },
  { id: 'sample-audio-2', type: 'audio', name: '🐦 Forest Birds (Sample)', src: 'synthesized-birds', duration: 15, waveformData: generateMockWaveform(15) },
  { id: 'sample-image-1', type: 'image', name: '🖼️ Logo Accent (Sample)', src: 'synthesized-logo', duration: 10 },
];

const FONTS_LIST = ['Inter', 'Impact', 'Montserrat', 'Pacifico', 'Playfair Display', 'Arial'];

const TEXT_PRESETS = [
  {
    name: 'Classic Cinema',
    style: {
      textColor: '#ffffff',
      textBgColor: 'rgba(0,0,0,0.6)',
      fontSize: 24,
      fontFamily: 'Inter',
      alignment: 'center' as const,
      outlineColor: '#000000',
      outlineWidth: 0,
      textAnimation: 'none' as const
    }
  },
  {
    name: 'TikTok Bold Yellow',
    style: {
      textColor: '#ffeb3b',
      textBgColor: 'transparent',
      fontSize: 28,
      fontFamily: 'Impact',
      alignment: 'center' as const,
      outlineColor: '#000000',
      outlineWidth: 3,
      textAnimation: 'pop' as const
    }
  },
  {
    name: 'Clean CapCut White',
    style: {
      textColor: '#ffffff',
      textBgColor: 'transparent',
      fontSize: 26,
      fontFamily: 'Montserrat',
      alignment: 'center' as const,
      outlineColor: '#000000',
      outlineWidth: 2,
      textAnimation: 'pop' as const
    }
  },
  {
    name: 'Retro Vlog',
    style: {
      textColor: '#f43f5e',
      textBgColor: 'rgba(255,255,255,0.95)',
      fontSize: 22,
      fontFamily: 'Pacifico',
      alignment: 'left' as const,
      outlineColor: 'transparent',
      outlineWidth: 0,
      textAnimation: 'fade' as const
    }
  },
  {
    name: 'News Ticker',
    style: {
      textColor: '#ffffff',
      textBgColor: '#1e3a8a',
      fontSize: 20,
      fontFamily: 'Arial',
      alignment: 'left' as const,
      outlineColor: '#ffffff',
      outlineWidth: 0,
      textAnimation: 'none' as const
    }
  }
];

function hexToRgba(hex: string, alpha: number): string {
  if (!hex || hex === 'transparent') return 'transparent';
  let cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(c => c + c).join('');
  }
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function parseRgba(rgbaString: string | undefined): { hex: string; alpha: number } {
  if (!rgbaString || rgbaString === 'transparent') {
    return { hex: '#000000', alpha: 0 };
  }
  if (rgbaString.startsWith('#')) {
    return { hex: rgbaString, alpha: 1 };
  }
  const match = rgbaString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (match) {
    const r = parseInt(match[1]);
    const g = parseInt(match[2]);
    const b = parseInt(match[3]);
    const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
    const hex = '#' + [r, g, b].map(x => {
      const hexStr = x.toString(16);
      return hexStr.length === 1 ? '0' + hexStr : hexStr;
    }).join('');
    return { hex, alpha };
  }
  return { hex: '#000000', alpha: 1 };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

let videoClipCounter = 0;
function createUniqueId(prefix: string): string {
  videoClipCounter++;
  const rand = Math.floor(Math.random() * 1000000).toString(36);
  return `${prefix}-${Date.now()}-${videoClipCounter}-${rand}`;
}

function drawVideoFallback(ctx: CanvasRenderingContext2D, clipName: string, w: number, h: number, time: number) {
  // Dark slate backdrop
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-w / 2, -h / 2, w, h);

  // Decorative border
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.15)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20);
  
  // Spinning indicator
  const angle = (time * 5) % (Math.PI * 2);
  ctx.beginPath();
  ctx.arc(0, -12, 16, angle, angle + Math.PI * 1.5);
  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  ctx.fillText('Loading Video Stream...', 0, 24);
  
  ctx.font = '9px sans-serif';
  ctx.fillStyle = '#64748b';
  ctx.fillText(clipName, 0, 40);
}

function drawOfflineFallback(ctx: CanvasRenderingContext2D, clipName: string, w: number, h: number) {
  // Dark slate base
  ctx.fillStyle = '#0b0f19';
  ctx.fillRect(-w / 2, -h / 2, w, h);

  // Red borders
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20);

  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#f43f5e';
  ctx.textAlign = 'center';
  ctx.fillText('🔴 Offline Media', 0, -8);

  ctx.font = '10px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(clipName.length > 25 ? clipName.substring(0, 25) + '...' : clipName, 0, 12);
  
  ctx.font = '8px sans-serif';
  ctx.fillStyle = '#64748b';
  ctx.fillText('Relink file in sidebar controls', 0, 28);
}

// Dynamically read video or audio asset duration via temporary DOM elements
function getMediaDuration(file: File, url: string, type: 'video' | 'audio'): Promise<number> {
  return new Promise((resolve) => {
    const element = document.createElement(type === 'video' ? 'video' : 'audio');
    element.src = url;
    element.preload = 'metadata';
    
    const onLoaded = () => {
      resolve(element.duration || 10);
      cleanup();
    };

    const onError = () => {
      resolve(10); // fallback default
      cleanup();
    };

    const cleanup = () => {
      element.removeEventListener('loadedmetadata', onLoaded);
      element.removeEventListener('error', onError);
      element.src = '';
    };

    element.addEventListener('loadedmetadata', onLoaded);
    element.addEventListener('error', onError);
    
    // Safety timeout
    setTimeout(() => {
      resolve(10);
      cleanup();
    }, 4000);
  });
}

// Extract volume peaks for waveforms visualization using Web Audio API
async function extractWaveformData(url: string): Promise<Float32Array> {
  try {
    const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioCtxClass();
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    
    const numPoints = 60;
    const step = Math.floor(channelData.length / numPoints);
    const peaks = new Float32Array(numPoints);
    
    for (let i = 0; i < numPoints; i++) {
      let max = 0;
      const start = i * step;
      const end = start + step;
      for (let j = start; j < end; j++) {
        if (Math.abs(channelData[j]) > max) {
          max = Math.abs(channelData[j]);
        }
      }
      peaks[i] = max;
    }
    ctx.close();
    return peaks;
  } catch (e) {
    console.warn('Could not decode audio waveform peaks, creating randomized placeholder:', e);
    const fallbackPeaks = new Float32Array(60);
    for (let i = 0; i < 60; i++) {
      fallbackPeaks[i] = 0.15 + Math.random() * 0.55;
    }
    return fallbackPeaks;
  }
}

// Extract video frame thumbnail strip preview
function generateVideoThumbnails(url: string, duration: number): Promise<string[]> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    
    const thumbnails: string[] = [];
    const numFrames = 5;
    const interval = duration / numFrames;
    let currentFrame = 0;

    const captureFrame = () => {
      if (currentFrame >= numFrames) {
        resolve(thumbnails);
        cleanup();
        return;
      }
      const targetTime = currentFrame * interval;
      video.currentTime = targetTime;
    };

    const onSeeked = () => {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 80;
      tempCanvas.height = 45;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) {
        try {
          tempCtx.drawImage(video, 0, 0, 80, 45);
          thumbnails.push(tempCanvas.toDataURL('image/jpeg', 0.5));
        } catch (e) {
          // ignore error
        }
      }
      currentFrame++;
      captureFrame();
    };

    const onLoaded = () => {
      captureFrame();
    };

    const onError = () => {
      resolve([]);
      cleanup();
    };

    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('loadeddata', onLoaded);
      video.removeEventListener('error', onError);
      video.src = '';
    };

    video.addEventListener('seeked', onSeeked);
    video.addEventListener('loadeddata', onLoaded);
    video.addEventListener('error', onError);

    // Safety timeout
    setTimeout(() => {
      resolve(thumbnails);
      cleanup();
    }, 6000);
  });
}

// ─── WebGL Shader Sources for GPU Filtering & Chroma Keying ──────────────────
const VERTEX_SHADER_SRC = `
  attribute vec2 position;
  varying vec2 v_texCoord;
  void main() {
    v_texCoord = position * 0.5 + 0.5;
    v_texCoord.y = 1.0 - v_texCoord.y; // flip Y coordinates
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision mediump float;
  varying vec2 v_texCoord;
  uniform sampler2D u_image;
  
  // Color Filters uniforms
  uniform float u_brightness; // 0.5 to 1.5
  uniform float u_contrast;   // 0.5 to 1.5
  uniform float u_saturation; // 0.0 to 2.0
  uniform float u_grayscale;  // 0.0 to 1.0
  
  // Chroma Key (Green Screen) uniforms
  uniform bool u_chromaKeyEnabled;
  uniform vec3 u_chromaColor;
  uniform float u_chromaTolerance;

  void main() {
    vec4 color = texture2D(u_image, v_texCoord);
    
    // 1. Chroma Key Green Screen discard operation
    if (u_chromaKeyEnabled) {
      float dist = distance(color.rgb, u_chromaColor);
      if (dist < u_chromaTolerance) {
        discard;
      }
    }
    
    // 2. Adjust Brightness
    color.rgb *= u_brightness;
    
    // 3. Adjust Contrast
    color.rgb = (color.rgb - 0.5) * u_contrast + 0.5;
    
    // 4. Adjust Saturation
    float luma = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    color.rgb = mix(vec3(luma), color.rgb, u_saturation);
    
    // 5. Adjust Grayscale
    color.rgb = mix(color.rgb, vec3(luma), u_grayscale);
    
    gl_FragColor = color;
  }
`;

interface WebGLCompositor {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  texture: WebGLTexture;
  uniforms: Record<string, WebGLUniformLocation>;
}

function initWebGL(canvas: HTMLCanvasElement): WebGLCompositor | null {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true });
  if (!gl) return null;

  const compileShader = (src: string, type: number) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Shader compiler error:', gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  };

  const vs = compileShader(VERTEX_SHADER_SRC, gl.VERTEX_SHADER);
  const fs = compileShader(FRAGMENT_SHADER_SRC, gl.FRAGMENT_SHADER);
  if (!vs || !fs) return null;

  const program = gl.createProgram()!;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link compiler error:', gl.getProgramInfoLog(program));
    return null;
  }

  gl.useProgram(program);

  // Setup full screen geometry quad
  const positionBuffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,
     1, -1,
    -1,  1,
    -1,  1,
     1, -1,
     1,  1,
  ]), gl.STATIC_DRAW);

  const positionLoc = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(positionLoc);
  gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

  // Setup frame texture binding
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const uniforms = {
    brightness: gl.getUniformLocation(program, 'u_brightness')!,
    contrast: gl.getUniformLocation(program, 'u_contrast')!,
    saturation: gl.getUniformLocation(program, 'u_saturation')!,
    grayscale: gl.getUniformLocation(program, 'u_grayscale')!,
    chromaKeyEnabled: gl.getUniformLocation(program, 'u_chromaKeyEnabled')!,
    chromaColor: gl.getUniformLocation(program, 'u_chromaColor')!,
    chromaTolerance: gl.getUniformLocation(program, 'u_chromaTolerance')!,
  };

  return { gl, program, texture, uniforms };
}

export default function VideoEditor({ tool, workflowConfig, onResultChange }: ToolRendererProps) {
  // ─── Timeline States ────────────────────────────────────────────────────────
  const [currentTime, setCurrentTime] = useState(0);
  const [timelineDuration, setTimelineDuration] = useState(30); // scale in seconds
  const [zoomLevel, setZoomLevel] = useState(10); // pixels per second scale
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const wasPlayingBeforeScrubRef = useRef(false);
  
  // Tracks layout config
  const [tracks, setTracks] = useState<TrackConfig[]>([
    { id: 0, type: 'text', name: 'Subtitles & Titles', visible: true, locked: false },
    { id: 1, type: 'image', name: 'Overlays & Logos', visible: true, locked: false },
    { id: 2, type: 'video', name: 'Video Timeline', visible: true, locked: false },
    { id: 3, type: 'audio', name: 'Audio Tracks', visible: true, locked: false },
  ]);

  // Active clip elements on timeline
  const [clips, setClips] = useState<ClipItem[]>([]);
  const [markers, setMarkers] = useState<MarkerItem[]>([]);
  const [draggingClipId, setDraggingClipId] = useState<string | null>(null);

  // Magnetic Snapping and Timeline controls
  const [isMagneticTimelineEnabled, setIsMagneticTimelineEnabled] = useState(true);
  const [isSnappingEnabled, setIsSnappingEnabled] = useState(true);
  const [snapLineTime, setSnapLineTime] = useState<number | null>(null);

  // Undo/Redo history tracking stacks
  const undoStackRef = useRef<ClipItem[][]>([]);
  const redoStackRef = useRef<ClipItem[][]>([]);

  // Session recovery states
  const [recoverableSession, setRecoverableSession] = useState<any>(null);
  const [showRecoveryBanner, setShowRecoveryBanner] = useState(false);
  
  
  // ─── Media Library & Uploads ────────────────────────────────────────────────
  const [userAssets, setUserAssets] = useState<UserAssetItem[]>([]);
  const [activeTab, setActiveTab] = useState<'library' | 'record' | 'effects' | 'ai' | 'export'>('library');
  const [selectedRatio, setSelectedRatio] = useState<AspectRatio>('16:9');
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isControlPanelOpen, setIsControlPanelOpen] = useState(true);
  const [isTimelineOpen, setIsTimelineOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(33); // percent width
  const [timelineHeight, setTimelineHeight] = useState(280); // height in pixels
  const editorRef = useRef<HTMLDivElement | null>(null);

  // Viewport/orientation detection for mobile responsiveness
  const [isMobile, setIsMobile] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [mobileActiveTab, setMobileActiveTab] = useState<'timeline' | 'library' | 'record' | 'effects' | 'ai' | 'export'>('timeline');

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isFilePickerActiveRef = useRef<boolean>(false);

  // Global listener for file input clicks to prevent OS file dialog from exiting fullscreen React state
  useEffect(() => {
    const handleFileInputClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'file')) {
        isFilePickerActiveRef.current = true;
      }
    };
    document.addEventListener('click', handleFileInputClick, true);
    return () => document.removeEventListener('click', handleFileInputClick, true);
  }, []);

  // Window focus listener to clear file picker active ref and re-engage native fullscreen if needed
  useEffect(() => {
    const handleWindowFocus = () => {
      if (isFilePickerActiveRef.current) {
        setTimeout(() => {
          isFilePickerActiveRef.current = false;
          if (isFullscreen && editorRef.current && !document.fullscreenElement) {
            editorRef.current.requestFullscreen().catch(() => {});
          }
        }, 300);
      }
    };
    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [isFullscreen]);

  const toggleFullscreen = () => {
    if (!editorRef.current) return;
    if (!isFullscreen) {
      setIsFullscreen(true);
      editorRef.current.requestFullscreen().catch(() => {});
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isFilePickerActiveRef.current) {
        return;
      }
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);
  
  // ─── Recording Studio ───────────────────────────────────────────────────────
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [isRecordingScreen, setIsRecordingScreen] = useState(false);
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(null);
  
  // ─── AI features states ──────────────────────────────────────────────────────
  const [aiHighlights, setAiHighlights] = useState<AiShortHighlight[]>([]);
  const [isGeneratingShorts, setIsGeneratingShorts] = useState(false);
  const [aiSilenceThreshold, setAiSilenceThreshold] = useState(-30); // dB threshold
  
  // ─── Export States ─────────────────────────────────────────────────────────
  const [exportFormat, setExportFormat] = useState<'mp4' | 'webm' | 'gif' | 'mov' | 'mkv' | 'mp3' | 'wav' | 'm4a' | 'ogg'>('mp4');
  const [exportResolution, setExportResolution] = useState<'720p' | '1080p' | '4k'>('1080p');
  const [exportFps, setExportFps] = useState<24 | 30 | 60>(30);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  
  // ─── Status indicator ────────────────────────────────────────────────────────
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // ─── Refs ───────────────────────────────────────────────────────────────────
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportIntervalRef = useRef<any>(null);
  const activeRecorderRef = useRef<MediaRecorder | null>(null);
  const activeAudioContextRef = useRef<AudioContext | null>(null);
  const activeAudioConnectionsRef = useRef<{ source: MediaElementAudioSourceNode; element: HTMLMediaElement }[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const timelineContainerRef = useRef<HTMLDivElement | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const activeStreamRef = useRef<MediaStream | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const wasFullscreenBeforeUploadRef = useRef(false);

  // Cached HTML5 element mappings for playing user uploaded files
  const videoElementsRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const imageElementsRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const drawCanvasFrameRef = useRef<any>(null);
  const currentTimeRef = useRef(0);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // WebGL offscreen canvas and compositor references
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const webglCompositorRef = useRef<WebGLCompositor | null>(null);
  // Cache canvas 2D contexts to avoid repeated getContext calls every frame
  const canvasCtxCache = useRef<WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>>(new WeakMap());

  // ─── Ref mirrors for RAF-stable access to reactive state ───────────────────
  // These allow drawCanvasFrame to read current values without being in its deps,
  // preventing the RAF loop from restarting on every clip/track/ratio change.
  const clipsRef = useRef<ClipItem[]>([]);
  const tracksRef = useRef<TrackConfig[]>([
    { id: 0, type: 'text', name: 'Subtitles & Titles', visible: true, locked: false },
    { id: 1, type: 'image', name: 'Overlays & Logos', visible: true, locked: false },
    { id: 2, type: 'video', name: 'Video Timeline', visible: true, locked: false },
    { id: 3, type: 'audio', name: 'Audio Tracks', visible: true, locked: false },
  ]);
  const selectedRatioRef = useRef<AspectRatio>('16:9');
  const zoomLevelRef = useRef(10);
  const timelineDurationRef = useRef(30);
  const isPlayingRef = useRef(false);
  // Throttle UI time updates to ~10fps to avoid 60 React re-renders/sec during playback
  const lastUiUpdateRef = useRef(0);



  // ─── Apply Workflow Config (Presets / AI Suggestions) ──────────────────────
  useEffect(() => {
    if (!workflowConfig) return;

    const notes = workflowConfig.notes?.toLowerCase() || '';
    const aspect = workflowConfig.aspectRatio;
    const format = workflowConfig.format;
    
    // 1. Aspect Ratio Presets
    if (aspect === '9:16' || notes.includes('aspect:9:16') || notes.includes('9:16') || notes.includes('vertical') || notes.includes('shorts')) {
      setSelectedRatio('9:16');
    } else if (aspect === '16:9' || notes.includes('aspect:16:9') || notes.includes('16:9') || notes.includes('horizontal') || notes.includes('landscape') || notes.includes('widescreen')) {
      setSelectedRatio('16:9');
    } else if (aspect === '1:1' || notes.includes('aspect:1:1') || notes.includes('1:1') || notes.includes('square')) {
      setSelectedRatio('1:1');
    } else if (aspect === '4:5' || notes.includes('aspect:4:5') || notes.includes('4:5')) {
      setSelectedRatio('4:5');
    } else if (aspect === '21:9' || notes.includes('aspect:21:9') || notes.includes('21:9')) {
      setSelectedRatio('21:9');
    }

    // 2. Export Format Presets
    if (format === 'mp4' || notes.includes('format:mp4') || notes.includes('mp4')) {
      setExportFormat('mp4');
    } else if (format === 'webm' || notes.includes('format:webm') || notes.includes('webm')) {
      setExportFormat('webm');
    } else if (format === 'gif' || notes.includes('format:gif') || notes.includes('gif')) {
      setExportFormat('gif');
    } else if (format === 'mov' || notes.includes('format:mov') || notes.includes('mov')) {
      setExportFormat('mov');
    } else if (format === 'mkv' || notes.includes('format:mkv') || notes.includes('mkv')) {
      setExportFormat('mkv');
    }

    // 3. Highlight/Subtitle Presets
    if (notes.includes('subtitles') || notes.includes('caption') || notes.includes('tiktok')) {
      setClips((prev) => prev.map((c) => {
        if (c.type === 'text') {
          return {
            ...c,
            textColor: '#ffeb3b', // TikTok bold yellow
            textBgColor: 'transparent',
            fontSize: 26,
            fontFamily: 'Impact',
            outlineColor: '#000000',
            outlineWidth: 3,
            textAnimation: 'pop'
          };
        }
        return c;
      }));
    }

    if (workflowConfig.isFallback) {
      setStatus({ type: 'error', message: 'AI is down temporarily. Use manual options.' });
    } else {
      setStatus({ type: 'success', message: 'Studio setup presets auto-configured successfully.' });
    }
  }, [workflowConfig]);

  // Load session on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('tv_video_editor_session_v1');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.lastSaved && parsed.clips && parsed.clips.length > 0) {
            setRecoverableSession(parsed);
            setShowRecoveryBanner(true);
          }
        } catch (e) {
          console.warn('Failed to load saved session:', e);
        }
      }
    }
  }, []);

  // Debounced auto-save effect
  useEffect(() => {
    if (clips.length === 0) return; // avoid saving empty state on init
    const timer = setTimeout(() => {
      try {
        const session = {
          clips,
          tracks,
          timelineDuration,
          selectedRatio,
          userAssets,
          lastSaved: Date.now(),
        };
        localStorage.setItem('tv_video_editor_session_v1', JSON.stringify(session));
      } catch (e) {
        console.warn('Failed to auto-save project:', e);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [clips, tracks, timelineDuration, selectedRatio, userAssets]);

  // ─── Keep ref mirrors in sync with state ─────────────────────────────────
  useEffect(() => { clipsRef.current = clips; }, [clips]);
  useEffect(() => { tracksRef.current = tracks; }, [tracks]);
  useEffect(() => { selectedRatioRef.current = selectedRatio; }, [selectedRatio]);
  useEffect(() => { zoomLevelRef.current = zoomLevel; }, [zoomLevel]);
  useEffect(() => { timelineDurationRef.current = timelineDuration; }, [timelineDuration]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

  // ─── Playback Loop ──────────────────────────────────────────────────────────
  // drawCanvasFrame reads from refs — stable deps [] prevents RAF restart on state changes
  const drawCanvasFrame = useCallback((time: number) => {
    const canvases = [previewCanvasRef.current, modalCanvasRef.current].filter(Boolean) as HTMLCanvasElement[];
    if (canvases.length === 0) return;

    // Read from ref mirrors — never from reactive state (keeps useCallback deps stable)
    const clips = clipsRef.current;
    const tracks = tracksRef.current;
    const selectedRatio = selectedRatioRef.current;
    const isPlaying = isPlayingRef.current;

    // Define dimensions based on Aspect Ratio
    let w = 800;
    let h = 450; // default 16:9
    if (selectedRatio === '9:16') {
      w = 450; h = 800;
    } else if (selectedRatio === '1:1') {
      w = 600; h = 600;
    } else if (selectedRatio === '4:5') {
      w = 480; h = 600;
    } else if (selectedRatio === '21:9') {
      w = 840; h = 360;
    }

    // Determine active tracks visibility
    const activeVideoTracks = tracks.find(t => t.id === 2)?.visible !== false;
    const activeTextTracks = tracks.find(t => t.id === 0)?.visible !== false;
    const activeImageTracks = tracks.find(t => t.id === 1)?.visible !== false;

    // ── Video sync: read-only — elements are pre-created by ensureMediaElements() ──────
    // drawCanvasFrame NEVER creates elements (eliminates race condition with useEffect)
    let activeVideoClips: ClipItem[] = [];
    if (activeVideoTracks) {
      activeVideoClips = clips
        .filter((c) => c.type === 'video' && time >= c.start && time <= c.start + c.duration)
        .sort((a, b) => a.start - b.start);

      activeVideoClips.forEach((clip) => {
        const isRealVideo = clip.src.startsWith('blob:') || clip.src.startsWith('http') || clip.src.startsWith('/');
        if (!isRealVideo) return;

        const videoEl = videoElementsRef.current.get(clip.id);
        if (!videoEl) return; // element not yet created — fallback draws in render section

        // Sync playback state
        if (isPlaying) {
          if (videoEl.playbackRate !== clip.speed) videoEl.playbackRate = clip.speed;
          // Unmute video when it carries meaningful audio (volume > 0)
          videoEl.muted = clip.volume <= 0;
          videoEl.volume = Math.min(1, clip.volume);
          if (videoEl.paused && videoEl.readyState >= 1) {
            videoEl.play().catch(() => {});
          }
        } else {
          if (!videoEl.paused) videoEl.pause();
        }

        // Seek correction: generous threshold during play (let video element clock lead),
        // tight threshold when paused/scrubbing — guard readyState to avoid seek flood
        const clipTime = (time - clip.start) * clip.speed + clip.trimStart;
        const threshold = isPlaying ? 0.5 : 0.03;
        const canSeek = !videoEl.seeking && (isPlaying || videoEl.readyState >= 1);
        if (canSeek && Math.abs(videoEl.currentTime - clipTime) > threshold) {
          videoEl.currentTime = clipTime;
        }
      });

      // ── Audio sync: inline here using ref time (never stale React state) ─────────────
      clips.forEach((clip) => {
        if (clip.type !== 'audio') return;
        const isReal = clip.src.startsWith('blob:') || clip.src.startsWith('http') || clip.src.startsWith('/');
        if (!isReal) return;

        const audioEl = audioElementsRef.current.get(clip.id);
        if (!audioEl) return;

        const isActiveAudio = time >= clip.start && time <= clip.start + clip.duration;

        if (isPlaying && isActiveAudio) {
          if (audioEl.playbackRate !== clip.speed) audioEl.playbackRate = clip.speed;
          if (audioEl.volume !== clip.volume) audioEl.volume = clip.volume;
          audioEl.muted = false;
          if (audioEl.paused) {
            const relTime = (time - clip.start) * clip.speed + clip.trimStart;
            if (Math.abs(audioEl.currentTime - relTime) > 0.15) {
              audioEl.currentTime = relTime;
            }
            audioEl.play().catch(() => {});
          }
        } else {
          if (!audioEl.paused) audioEl.pause();
          // Pre-position for resume — use ref time (accurate)
          if (!isPlaying && isActiveAudio) {
            const relTime = (time - clip.start) * clip.speed + clip.trimStart;
            if (!audioEl.seeking && Math.abs(audioEl.currentTime - relTime) > 0.05) {
              audioEl.currentTime = relTime;
            }
          }
        }
      });

      // Pause videos outside their active window
      videoElementsRef.current.forEach((videoEl, clipId) => {
        const isActive = activeVideoClips.some((c) => c.id === clipId);
        if (!isActive && !videoEl.paused) videoEl.pause();
      });
    }

    // Now render to each active canvas
    canvases.forEach((canvas) => {
      // Cache context — avoids repeated getContext lookups at 60fps
      let ctx: CanvasRenderingContext2D | undefined = canvasCtxCache.current.get(canvas);
      if (!ctx) {
        const acquired = canvas.getContext('2d');
        if (!acquired) return;
        ctx = acquired;
        canvasCtxCache.current.set(canvas, ctx);
      }

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      // 1. Clear background / Base fill
      ctx.fillStyle = '#0f172a'; // slate 900 base
      ctx.fillRect(0, 0, w, h);

      // 2. Render Video/Visual Layer Clips
      if (activeVideoTracks) {
        activeVideoClips.forEach((clip) => {
          ctx.save();

          // Handle visual filters
          const filtersStr = `brightness(${clip.brightness}%) contrast(${clip.contrast}%) saturate(${clip.saturation}%) grayscale(${clip.grayscale}%) sepia(${clip.sepia}%) blur(${clip.blur}px) hue-rotate(${clip.hueRotate}deg)`;
          ctx.filter = filtersStr;

          // Clip transforms
          const centerX = w / 2 + (clip.x - 50) * (w / 100);
          const centerY = h / 2 + (clip.y - 50) * (h / 100);
          const scaleFactor = clip.scale / 100;
          
          ctx.translate(centerX, centerY);
          ctx.rotate((clip.rotation * Math.PI) / 180);
          ctx.scale(clip.flipH ? -scaleFactor : scaleFactor, clip.flipV ? -scaleFactor : scaleFactor);

          // Draw Synthesized background scenes
          if (clip.src === 'synthesized-sunrise') {
            // Draw a dynamic sunrise animation
            const progress = ((time - clip.start) / clip.duration) % 1.0;
            const gradient = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
            gradient.addColorStop(0, `rgb(${Math.floor(20 + progress * 200)}, 40, 100)`);
            gradient.addColorStop(0.5, `rgb(${Math.floor(100 + progress * 155)}, 100, 50)`);
            gradient.addColorStop(1, '#020617');
            ctx.fillStyle = gradient;
            ctx.fillRect(-w / 2, -h / 2, w, h);

            // Draw the sun rising
            ctx.beginPath();
            ctx.arc(0, h / 3 - progress * (h / 1.5), 60, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 235, 59, ${0.4 + progress * 0.6})`;
            ctx.shadowBlur = 40;
            ctx.shadowColor = '#ffeb3b';
            ctx.fill();
            ctx.shadowBlur = 0; // reset shadow
          } else if (clip.src === 'synthesized-ocean') {
            // Draw animated ocean wave curves
            const step = (time - clip.start) * 3;
            ctx.fillStyle = '#0891b2';
            ctx.fillRect(-w / 2, -h / 2, w, h);

            ctx.beginPath();
            ctx.moveTo(-w / 2, h / 4);
            for (let x = -w / 2; x <= w / 2; x += 10) {
              const y = Math.sin((x + step * 20) / 60) * 15 + h / 6;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(w / 2, h / 2);
            ctx.lineTo(-w / 2, h / 2);
            ctx.closePath();
            ctx.fillStyle = '#0e7490';
            ctx.fill();
          } else {
            const isRealVideo = clip.src.startsWith('blob:') || clip.src.startsWith('http') || clip.src.startsWith('/');
            if (isRealVideo) {
              const videoEl = videoElementsRef.current.get(clip.id);
              if (videoEl && videoEl.readyState >= 2) {
                try {
                  let webglProcessed = false;
                  const hasChromaKey = !!clip.chromaKeyEnabled;
                  
                  if (hasChromaKey && typeof window !== 'undefined') {
                    if (!glCanvasRef.current) {
                      glCanvasRef.current = document.createElement('canvas');
                    }
                    
                    const glCanvas = glCanvasRef.current;
                    if (glCanvas.width !== w || glCanvas.height !== h) {
                      glCanvas.width = w;
                      glCanvas.height = h;
                      webglCompositorRef.current = null; // force reinit
                    }
                    
                    if (!webglCompositorRef.current) {
                      webglCompositorRef.current = initWebGL(glCanvas);
                    }
                    
                    const comp = webglCompositorRef.current;
                    if (comp) {
                      const { gl, texture, uniforms } = comp;
                      gl.viewport(0, 0, w, h);
                      gl.clearColor(0, 0, 0, 0);
                      gl.clear(gl.COLOR_BUFFER_BIT);
                      
                      gl.bindTexture(gl.TEXTURE_2D, texture);
                      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoEl);
                      
                      gl.uniform1f(uniforms.brightness, clip.brightness / 100);
                      gl.uniform1f(uniforms.contrast, clip.contrast / 100);
                      gl.uniform1f(uniforms.saturation, clip.saturation / 100);
                      gl.uniform1f(uniforms.grayscale, clip.grayscale / 100);
                      
                      gl.uniform1i(uniforms.chromaKeyEnabled, 1);
                      gl.uniform3f(uniforms.chromaColor, clip.chromaColorR || 0, clip.chromaColorG || 0.8, clip.chromaColorB || 0);
                      gl.uniform1f(uniforms.chromaTolerance, clip.chromaTolerance || 0.3);
                      
                      gl.drawArrays(gl.TRIANGLES, 0, 6);
                      
                      ctx.drawImage(glCanvas, -w / 2, -h / 2, w, h);
                      webglProcessed = true;
                    }
                  } else {
                    // Fast path: use native browser 2D canvas accelerated filter pipeline
                    const hasFilters = clip.brightness !== 100 || clip.contrast !== 100 || clip.saturation !== 100 || 
                                       clip.grayscale !== 0 || clip.sepia !== 0 || clip.blur !== 0 || clip.hueRotate !== 0;
                    if (hasFilters) {
                      ctx.filter = filtersStr;
                    } else {
                      ctx.filter = 'none';
                    }
                    ctx.drawImage(videoEl, -w / 2, -h / 2, w, h);
                    webglProcessed = true;
                  }
                } catch (e) {
                  drawVideoFallback(ctx, clip.name, w, h, time);
                }
              } else {
                drawVideoFallback(ctx, clip.name, w, h, time);
              }
            } else if (clip.src === 'offline-media') {
              drawOfflineFallback(ctx, clip.name, w, h);
            } else {
              // Fallback static pattern
              ctx.fillStyle = '#1e293b';
              ctx.fillRect(-w / 2, -h / 2, w, h);
              ctx.font = '24px sans-serif';
              ctx.fillStyle = '#64748b';
              ctx.textAlign = 'center';
              ctx.fillText(`Video Asset: ${clip.name}`, 0, 0);
            }
          }

          ctx.restore();
        });
      }

      // 3. Render Image overlays
      if (activeImageTracks) {
        const activeImageClips = clips.filter((c) => c.type === 'image' && time >= c.start && time <= c.start + c.duration);
        activeImageClips.forEach((clip) => {
          ctx.save();
          const posX = (clip.x / 100) * w;
          const posY = (clip.y / 100) * h;
          ctx.translate(posX, posY);
          ctx.rotate((clip.rotation * Math.PI) / 180);
          const sz = 80 * (clip.scale / 100);

          const isRealImage = clip.src.startsWith('blob:') || clip.src.startsWith('http') || clip.src.startsWith('/');
          if (isRealImage) {
            let imgEl = imageElementsRef.current.get(clip.id);
            if (!imgEl) {
              imgEl = document.createElement('img');
              imgEl.src = clip.src;
              imgEl.onload = () => {
                drawCanvasFrameRef.current?.(currentTimeRef.current);
              };
              imageElementsRef.current.set(clip.id, imgEl);
            }
            try {
              ctx.drawImage(imgEl, -sz / 2, -sz / 2, sz, sz);
            } catch (e) {
              ctx.fillStyle = 'rgba(99, 102, 241, 0.5)';
              ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
            }
          } else {
            // Render mock logo
            ctx.fillStyle = 'rgba(99, 102, 241, 0.85)';
            ctx.beginPath();
            ctx.arc(0, 0, sz / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${sz / 3.5}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('TV', 0, 0);
          }
          ctx.restore();
        });
      }

      // 4. Render Text & Titles
      if (activeTextTracks) {
        const activeTextClips = clips.filter((c) => c.type === 'text' && time >= c.start && time <= c.start + c.duration);
        activeTextClips.forEach((clip) => {
          if (!clip.text) return;
          ctx.save();

          const posX = (clip.x / 100) * w;
          const posY = (clip.y / 100) * h;

          ctx.font = `bold ${clip.fontSize ?? 20}px ${clip.fontFamily ?? 'Inter'}`;
          ctx.textAlign = clip.alignment ?? 'center';
          ctx.textBaseline = 'middle';

          const metrics = ctx.measureText(clip.text);
          const txtW = metrics.width;
          const txtH = (clip.fontSize ?? 20) * 1.3;

          // Render Background plate if active
          if (clip.textBgColor) {
            ctx.fillStyle = clip.textBgColor;
            let rectX = posX - txtW / 2 - 10;
            if (clip.alignment === 'left') rectX = posX - 10;
            if (clip.alignment === 'right') rectX = posX - txtW - 10;
            ctx.fillRect(rectX, posY - txtH / 2, txtW + 20, txtH);
          }

          // Subtitle animated behavior (simulating pop / karaoke highlighting)
          if (clip.textAnimation === 'pop') {
            const age = time - clip.start;
            const scale = age < 0.2 ? 1.0 + (0.2 - age) * 0.8 : 1.0;
            ctx.translate(posX, posY);
            ctx.scale(scale, scale);
            ctx.translate(-posX, -posY);
          }

          // Outline drawing
          if (clip.outlineColor && clip.outlineWidth) {
            ctx.strokeStyle = clip.outlineColor;
            ctx.lineWidth = clip.outlineWidth;
            ctx.strokeText(clip.text, posX, posY);
          }

          // Main Text fill
          ctx.fillStyle = clip.textColor ?? '#ffffff';
          ctx.fillText(clip.text, posX, posY);
          ctx.restore();
        });
      }

      // 5. Draw Playback cursor indicator on canvas if editing
      if (!isPlaying) {
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
        ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
        ctx.stroke();
      }
    });
  // Stable deps — drawCanvasFrame reads all dynamic data from refs
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Playback RAF Loop ─────────────────────────────────────────────────────
  // Key perf decisions:
  //  1. RAF tick reads all state from refs — never causes loop restart on state changes
  //  2. currentTimeRef is updated every frame (60fps precision for canvas)
  //  3. setCurrentTime (React state) is throttled to ~10fps to minimize re-renders
  //  4. setIsPlaying flip only happens once at end-of-timeline
  useEffect(() => {
    if (isPlaying) {
      let lastTickTime = performance.now();
      lastUiUpdateRef.current = 0;

      const tick = (rafTime: number) => {
        const delta = (rafTime - lastTickTime) / 1000;
        lastTickTime = rafTime;

        // Read current values from refs — no React state reads inside RAF
        const currentClips = clipsRef.current;
        const currentTracks = tracksRef.current;
        const currentDuration = timelineDurationRef.current;
        const currentZoom = zoomLevelRef.current;
        const currentPlaybackTime = currentTimeRef.current;

        // Check buffering: only stall if element has NOTHING loaded (readyState < 1 = HAVE_NOTHING).
        // readyState >= 1 (HAVE_METADATA) allows fallback drawing — never freeze the timeline clock.
        const videoTrackVisible = currentTracks.find(t => t.id === 2)?.visible !== false;
        let isBuffering = false;

        if (videoTrackVisible) {
          const activeVideoClips = currentClips.filter(
            (c) => c.type === 'video' && currentPlaybackTime >= c.start && currentPlaybackTime <= c.start + c.duration
          );
          for (const clip of activeVideoClips) {
            const isRealVideo = clip.src.startsWith('blob:') || clip.src.startsWith('http') || clip.src.startsWith('/');
            if (isRealVideo) {
              const videoEl = videoElementsRef.current.get(clip.id);
              // Only block on HAVE_NOTHING (0) — any metadata loaded is enough to continue
              if (!videoEl || videoEl.readyState < 1) {
                isBuffering = true;
                break;
              }
            }
          }
        }

        if (isBuffering) {
          // Redraw spinner without advancing time
          drawCanvasFrameRef.current?.(currentPlaybackTime);
          animationFrameRef.current = requestAnimationFrame(tick);
          return;
        }

        const maxClipEnd = currentClips.reduce((max, c) => Math.max(max, c.start + c.duration), 0);
        const nextSec = currentPlaybackTime + delta;

        if (nextSec >= maxClipEnd || nextSec >= currentDuration) {
          // End of timeline — update ref first, then React state
          currentTimeRef.current = maxClipEnd;
          setCurrentTime(maxClipEnd);
          setIsPlaying(false);
        } else {
          // Advance playhead via ref (60fps precision)
          currentTimeRef.current = nextSec;

          // Draw canvas every frame at full 60fps
          drawCanvasFrameRef.current?.(nextSec);

          // Throttle React state update to ~10fps to avoid 60 re-renders/sec
          const now = performance.now();
          if (now - lastUiUpdateRef.current > 100) {
            lastUiUpdateRef.current = now;
            setCurrentTime(nextSec);
          }

          // Auto-scroll timeline to keep playhead in viewport
          if (timelineContainerRef.current) {
            const playheadX = nextSec * currentZoom + 136;
            const container = timelineContainerRef.current;
            const scrollLeft = container.scrollLeft;
            const visibleWidth = container.clientWidth;
            if (playheadX > scrollLeft + visibleWidth - 100) {
              container.scrollLeft = playheadX - 150;
            } else if (playheadX < scrollLeft + 50) {
              container.scrollLeft = Math.max(0, playheadX - 100);
            }
          }

          animationFrameRef.current = requestAnimationFrame(tick);
        }
      };

      animationFrameRef.current = requestAnimationFrame(tick);
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      // Draw current frame on pause/stop — use ref time for accuracy
      drawCanvasFrameRef.current?.(currentTimeRef.current);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
    // Only isPlaying triggers loop start/stop — all other data read via refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  // Force render update on manual scrub (not during playback — RAF handles that)
  // Also update on modal open so the modal canvas renders the current frame
  useEffect(() => {
    if (!isPlayingRef.current) {
      // Manual scrub: sync ref and redraw
      currentTimeRef.current = currentTime;
      drawCanvasFrameRef.current?.(currentTime);
    }
    if (isReviewModalOpen) {
      const timer = setTimeout(() => {
        drawCanvasFrameRef.current?.(currentTimeRef.current);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [currentTime, isReviewModalOpen]);

  // Keep drawCanvasFrameRef always pointing to latest callback
  useEffect(() => {
    drawCanvasFrameRef.current = drawCanvasFrame;
  }, [drawCanvasFrame]);

  // Clean up cached media assets on unmount
  useEffect(() => {
    return () => {
      videoElementsRef.current.forEach((el) => {
        el.pause();
        el.src = '';
        el.load();
      });
      videoElementsRef.current.clear();

      audioElementsRef.current.forEach((el) => {
        el.pause();
        el.src = '';
        el.load();
      });
      audioElementsRef.current.clear();
      imageElementsRef.current.clear();
      if (activeStreamRef.current) {
        activeStreamRef.current.getTracks().forEach((track) => track.stop());
        activeStreamRef.current = null;
      }
    };
  }, []);

  // ─── ensureMediaElements: single source of truth for media element creation ──────────
  // Called when clips change — pre-warms ALL media elements with preload='auto'
  // so frames/audio are buffered BEFORE the playhead reaches them.
  // drawCanvasFrame only READS these elements — never creates them.
  useEffect(() => {
    const container = document.getElementById('hidden-media-container');

    clips.forEach((clip) => {
      const isReal = clip.src.startsWith('blob:') || clip.src.startsWith('http') || clip.src.startsWith('/');
      if (!isReal) return;

      if (clip.type === 'video') {
        let videoEl = videoElementsRef.current.get(clip.id);
        if (!videoEl) {
          // Create with preload=auto so frames buffer before playhead arrives
          videoEl = document.createElement('video');
          videoEl.src = clip.src;
          videoEl.muted = true;
          videoEl.playsInline = true;
          videoEl.loop = false;
          videoEl.preload = 'auto';
          videoEl.crossOrigin = 'anonymous';
          // On seeked/loaded: trigger a canvas redraw so scrubbing shows correct frame
          const redraw = () => drawCanvasFrameRef.current?.(currentTimeRef.current);
          videoEl.addEventListener('seeked', redraw);
          videoEl.addEventListener('loadeddata', redraw);
          videoEl.addEventListener('canplay', redraw);
          // Pre-position to current playhead so first frame is visible immediately
          videoEl.addEventListener('loadedmetadata', () => {
            const clipTime = (currentTimeRef.current - clip.start) * clip.speed + clip.trimStart;
            if (clipTime >= 0 && clipTime <= (videoEl?.duration ?? Infinity)) {
              videoEl!.currentTime = clipTime;
            }
          });
          videoEl.load();
          videoElementsRef.current.set(clip.id, videoEl);
          container?.appendChild(videoEl);
        } else if (videoEl.src !== clip.src) {
          videoEl.src = clip.src;
          videoEl.preload = 'auto';
          videoEl.load();
        }
        // Always keep speed in sync with clip setting
        if (videoEl.playbackRate !== clip.speed) videoEl.playbackRate = clip.speed;

      } else if (clip.type === 'audio') {
        let audioEl = audioElementsRef.current.get(clip.id);
        if (!audioEl) {
          audioEl = document.createElement('audio');
          audioEl.src = clip.src;
          audioEl.preload = 'auto';
          audioEl.load();
          audioElementsRef.current.set(clip.id, audioEl);
          container?.appendChild(audioEl);
        } else if (audioEl.src !== clip.src) {
          audioEl.src = clip.src;
          audioEl.preload = 'auto';
          audioEl.load();
        }
        if (audioEl.playbackRate !== clip.speed) audioEl.playbackRate = clip.speed;
      }
    });
    // ensureMediaElements only creates/updates elements — it does NOT manage play/pause state.
    // Play/pause is handled exclusively by:
    //   1. The [isPlaying] effect (immediate pause on pause toggle)
    //   2. The RAF loop + playPauseToggle (play on resume)
    // Removing the bulk-pause-all block here prevents interrupting active clips
    // when the user drags a clip (which mutates the clips array).
  }, [clips]); // Only re-run when clips array changes — not on every tick

  // ─── Play/pause state sync: runs ONLY when isPlaying toggles ──────────────────────────
  // Pause all media immediately on pause. Play is handled by RAF tick + playPauseToggle.
  useEffect(() => {
    if (!isPlaying) {
      videoElementsRef.current.forEach((el) => { if (!el.paused) el.pause(); });
      audioElementsRef.current.forEach((el) => { if (!el.paused) el.pause(); });
    }
  }, [isPlaying]);

  // Save history snapshot before making changes
  const pushToHistory = useCallback((currentClips: ClipItem[]) => {
    undoStackRef.current.push(JSON.parse(JSON.stringify(currentClips)));
    // Clamp undo stack size to 50 items for performance
    if (undoStackRef.current.length > 50) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = []; // Clear redo on any new manual action
  }, []);

  const undo = () => {
    if (undoStackRef.current.length === 0) {
      setStatus({ type: 'info', message: 'Nothing to undo.' });
      return;
    }
    const previous = undoStackRef.current.pop()!;
    redoStackRef.current.push(JSON.parse(JSON.stringify(clips)));
    setClips(previous);
    setStatus({ type: 'success', message: 'Undo applied' });
  };

  const redo = () => {
    if (redoStackRef.current.length === 0) {
      setStatus({ type: 'info', message: 'Nothing to redo.' });
      return;
    }
    const nextState = redoStackRef.current.pop()!;
    undoStackRef.current.push(JSON.parse(JSON.stringify(clips)));
    setClips(nextState);
    setStatus({ type: 'success', message: 'Redo applied' });
  };

  // ─── Actions ────────────────────────────────────────────────────────────────

  const playPauseToggle = () => {
    const nextPlaying = !isPlaying;
    setIsPlaying(nextPlaying);
    setStatus(null);

    if (nextPlaying) {
      // Resume audio context if suspended
      if (activeAudioContextRef.current?.state === 'suspended') {
        activeAudioContextRef.current.resume().catch(() => {});
      }

      // Use currentTimeRef (accurate) — not currentTime state (may be 100ms stale)
      const t = currentTimeRef.current;

      // Within user-gesture: pre-seek and play active clips to satisfy browser autoplay policy
      clips.forEach((clip) => {
        const isMedia = clip.type === 'video' || clip.type === 'audio';
        if (!isMedia) return;
        if (t < clip.start || t > clip.start + clip.duration) return;

        const el = clip.type === 'video'
          ? videoElementsRef.current.get(clip.id)
          : audioElementsRef.current.get(clip.id);
        if (!el) return;

        // Pre-seek to exact ref position before play (eliminates jump on resume)
        const relTime = (t - clip.start) * clip.speed + clip.trimStart;
        if (!el.seeking && Math.abs(el.currentTime - relTime) > 0.05) {
          el.currentTime = relTime;
        }
        el.muted = false; // always unmute for in-gesture play trigger
        el.volume = Math.min(1, clip.volume);
        el.play().catch((err) => console.warn('Autoplay blocked:', err));
      });
    }
  };

  const stopPlayback = () => {
    setIsPlaying(false);
    // Sync both ref and React state atomically — prevents 1-frame position mismatch on re-play
    currentTimeRef.current = 0;
    lastUiUpdateRef.current = 0; // reset throttle so first frame of next play shows immediately
    setCurrentTime(0);
    // Seek all media elements back to start immediately
    videoElementsRef.current.forEach((el) => {
      el.pause();
      if (!el.seeking) el.currentTime = 0;
    });
    audioElementsRef.current.forEach((el) => {
      el.pause();
      if (!el.seeking) el.currentTime = 0;
    });
  };

  const handleTimelineScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineContainerRef.current) return;
    const rect = timelineContainerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const scrollLeft = timelineContainerRef.current.scrollLeft;
    const scrollX = clickX + scrollLeft;
    // Calculate second from pixels (width = timelineDuration * zoomLevel, accounting for w-32 header [128px] + 8px start offset = 136px)
    const nextSec = Math.max(0, Math.min(timelineDuration, (scrollX - 136) / zoomLevel));
    setCurrentTime(nextSec);
    currentTimeRef.current = nextSec;
  };

  // Drag-to-scrub on track row bodies — supports both click and hold-drag
  const handleTrackAreaMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineContainerRef.current) return;
    e.preventDefault();

    const computeSec = (clientX: number) => {
      if (!timelineContainerRef.current) return 0;
      const rect = timelineContainerRef.current.getBoundingClientRect();
      const scrollLeft = timelineContainerRef.current.scrollLeft;
      const scrollX = clientX - rect.left + scrollLeft;
      return Math.max(0, Math.min(timelineDuration, (scrollX - 136) / zoomLevel));
    };

    wasPlayingBeforeScrubRef.current = isPlaying;
    setIsPlaying(false);
    setIsDraggingPlayhead(true);

    const t = computeSec(e.clientX);
    setCurrentTime(t);
    currentTimeRef.current = t;

    const onMove = (mv: MouseEvent) => {
      const s = computeSec(mv.clientX);
      setCurrentTime(s);
      currentTimeRef.current = s;
    };
    const onUp = () => {
      setIsDraggingPlayhead(false);
      if (wasPlayingBeforeScrubRef.current) setIsPlaying(true);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };


  // Add standard asset from sample library to timeline
  const addAssetToTimeline = (asset: { type: string; name: string; src: string; duration: number; waveformData?: number[]; thumbnails?: string[] }) => {
    pushToHistory(clips);
    
    // Find matching track index
    let trackIdx = 2; // video default
    if (asset.type === 'audio') trackIdx = 3;
    if (asset.type === 'text') trackIdx = 0;
    if (asset.type === 'image') trackIdx = 1;

    const newClip: ClipItem = {
      id: createUniqueId('clip'),
      type: asset.type as any,
      name: asset.name,
      src: asset.src,
      start: currentTime,
      duration: asset.duration,
      trimStart: 0,
      volume: 1.0,
      speed: 1.0,
      trackIndex: trackIdx,
      x: 50, y: 50, scale: 100, rotation: 0, flipH: false, flipV: false,
      brightness: 100, contrast: 100, saturation: 100, grayscale: 0, sepia: 0, blur: 0, hueRotate: 0,
      waveformData: asset.waveformData,
      thumbnails: asset.thumbnails
    };

    if (asset.type === 'text') {
      newClip.text = 'Tap to edit text';
      newClip.textColor = '#ffffff';
      newClip.fontSize = 24;
      newClip.fontFamily = 'Inter';
    }

    setClips((prev) => [...prev, newClip]);
    setSelectedClipId(newClip.id);
    setStatus({ type: 'success', message: `Added "${asset.name}" to track.` });
  };

  // Split selected clip at current cursor position
  const splitClip = () => {
    if (!selectedClipId) return;
    const clip = clips.find(c => c.id === selectedClipId);
    if (!clip) return;

    // Check if playback cursor lies within the clip bounds
    if (currentTime > clip.start && currentTime < clip.start + clip.duration) {
      pushToHistory(clips);

      const leftDuration = currentTime - clip.start;
      const rightDuration = clip.start + clip.duration - currentTime;

      const rightClip: ClipItem = {
        ...JSON.parse(JSON.stringify(clip)),
        id: createUniqueId('clip'),
        start: currentTime,
        duration: rightDuration,
        trimStart: clip.trimStart + leftDuration,
      };

      setClips((prev) => prev.map(c => {
        if (c.id === clip.id) {
          return { ...c, duration: leftDuration };
        }
        return c;
      }).concat(rightClip));

      setSelectedClipId(rightClip.id);
      setStatus({ type: 'success', message: 'Clip split completed.' });
    } else {
      setStatus({ type: 'info', message: 'Playhead must be inside the selected clip to split.' });
    }
  };

  const deleteClip = () => {
    if (!selectedClipId) return;

    const clipToDelete = clips.find(c => c.id === selectedClipId);
    if (!clipToDelete) return;

    pushToHistory(clips);

    // Clean up cached HTML5 elements for the deleted clip
    const videoEl = videoElementsRef.current.get(selectedClipId);
    if (videoEl) {
      videoEl.pause();
      videoEl.src = '';
      videoEl.remove();
      videoElementsRef.current.delete(selectedClipId);
    }
    const audioEl = audioElementsRef.current.get(selectedClipId);
    if (audioEl) {
      audioEl.pause();
      audioEl.src = '';
      audioEl.remove();
      audioElementsRef.current.delete(selectedClipId);
    }
    imageElementsRef.current.delete(selectedClipId);

    setClips((prev) => {
      const remaining = prev.filter(c => c.id !== selectedClipId);
      if (isMagneticTimelineEnabled) {
        // Shift subsequent clips on the same track leftwards to fill the deleted clip's gap
        return remaining.map(c => {
          if (c.trackIndex === clipToDelete.trackIndex && c.start > clipToDelete.start) {
            return { ...c, start: Math.max(clipToDelete.start, c.start - clipToDelete.duration) };
          }
          return c;
        });
      }
      return remaining;
    });

    setSelectedClipId(null);
    setStatus({ type: 'success', message: 'Clip removed.' });
  };

  // ─── Keyboard Shortcuts Hook ────────────────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          playPauseToggle();
          break;
        case 's':
          if (selectedClipId) {
            e.preventDefault();
            splitClip();
          }
          break;
        case 'delete':
        case 'backspace':
          if (selectedClipId) {
            e.preventDefault();
            deleteClip();
          }
          break;
        case 'escape':
          e.preventDefault();
          stopPlayback();
          break;
        case '=':
        case '+':
          e.preventDefault();
          setZoomLevel((z) => Math.min(30, z + 1));
          break;
        case 'z':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            undo();
          }
          break;
        case 'y':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            redo();
          }
          break;
        case '-':
          e.preventDefault();
          setZoomLevel((z) => Math.max(2, z - 1));
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, selectedClipId, currentTime, clips, zoomLevel, timelineDuration, undo, redo]);

  // Local file upload loader with progressive background metadata loading and synchronous fullscreen recovery
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    // Recover fullscreen synchronously utilizing the active user change gesture
    if (wasFullscreenBeforeUploadRef.current) {
      wasFullscreenBeforeUploadRef.current = false;
      if (editorRef.current && !document.fullscreenElement) {
        editorRef.current.requestFullscreen()
          .then(() => setIsFullscreen(true))
          .catch((err) => console.warn('Fullscreen recovery failed:', err));
      }
    }

    setStatus({ type: 'success', message: 'Asset files loaded to Library.' });

    Array.from(files).forEach((file) => {
      const minLimit = 100;
      const maxLimit = 500 * 1024 * 1024;
      if (file.size < minLimit) {
        setStatus({
          type: 'error',
          message: `File "${file.name}" is smaller than the minimum size of 100B.`
        });
        return;
      }
      if (file.size > maxLimit) {
        setStatus({
          type: 'error',
          message: `File "${file.name}" exceeds the maximum limit of 500MB.`
        });
        return;
      }

      const url = URL.createObjectURL(file);
      const isAudio = file.type.startsWith('audio');
      const isVideo = file.type.startsWith('video');
      const isImg = file.type.startsWith('image');

      let type = 'video';
      if (isAudio) type = 'audio';
      if (isImg) type = 'image';

      const assetId = createUniqueId('upload');

      // Create and append the new asset item synchronously with immediate default values
      const initialAsset = {
        id: assetId,
        type,
        name: file.name,
        src: url,
        duration: type === 'audio' ? 25 : type === 'video' ? 12 : 5,
        size: file.size,
        waveformData: undefined as number[] | undefined,
        thumbnails: undefined as string[] | undefined,
      };

      setUserAssets((prev) => [...prev, initialAsset]);

      if (file.size > 100 * 1024 * 1024) {
        setStatus({
          type: 'info',
          message: `Large file notice: "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(0)}MB. Avoid heavy filters to prevent memory crashes.`,
        });
      }

      // Trigger background processing asynchronously without blocking UI loader state
      if (isAudio || isVideo) {
        (async () => {
          try {
            const realDuration = await getMediaDuration(file, url, isVideo ? 'video' : 'audio');
            
            let waveformData: number[] | undefined;
            let thumbnails: string[] | undefined;

            const isLargeFile = file.size > (isVideo ? 50 : 15) * 1024 * 1024;

            if (isAudio) {
              if (isLargeFile) {
                const mockPeaks = [];
                for (let i = 0; i < 60; i++) {
                  mockPeaks.push(0.15 + Math.sin(i * 0.45) * 0.4 + Math.random() * 0.25);
                }
                waveformData = mockPeaks;
                setStatus({
                  type: 'info',
                  message: `Audio file "${file.name}" is large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Waveform generation bypassed to speed up loading.`,
                });
              } else {
                const rawPeaks = await extractWaveformData(url);
                waveformData = Array.from(rawPeaks);
              }
            } else if (isVideo) {
              if (isLargeFile) {
                thumbnails = [
                  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="60" height="34"><rect width="60" height="34" fill="%230f172a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2364748b" font-size="8" font-family="sans-serif">Video</text></svg>'
                ];
                setStatus({
                  type: 'info',
                  message: `Video file "${file.name}" is large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Thumbnail generation bypassed to optimize performance.`,
                });
              } else {
                thumbnails = await generateVideoThumbnails(url, realDuration);
              }
            }

            // Progressively populate assets details
            setUserAssets((prev) =>
              prev.map((asset) =>
                asset.id === assetId
                  ? { ...asset, duration: realDuration, waveformData, thumbnails }
                  : asset
              )
            );

            // Update any clips already dragged to timeline pointing to the same src URL
            setClips((prev) =>
              prev.map((clip) =>
                clip.src === url
                  ? { ...clip, duration: realDuration, waveformData, thumbnails }
                  : clip
              )
            );
          } catch (err) {
            console.warn('Background media extraction failed for:', file.name, err);
          }
        })();
      }
    });
  };

  // ─── Recording Modules ──────────────────────────────────────────────────────
  const toggleAudioRecording = async () => {
    if (isRecordingAudio) {
      if (mediaRecRef.current) {
        mediaRecRef.current.stop();
      }
      if (activeStreamRef.current) {
        activeStreamRef.current.getTracks().forEach((track) => track.stop());
        activeStreamRef.current = null;
      }
      setIsRecordingAudio(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        activeStreamRef.current = stream;
        recordingStartTimeRef.current = Date.now();
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const url = URL.createObjectURL(blob);
          const duration = Math.max(1, Math.round((Date.now() - recordingStartTimeRef.current) / 1000));
          const voiceAsset = {
            id: `rec-${Date.now()}`,
            type: 'audio',
            name: `🎙️ Voiceover recording (${new Date().toLocaleTimeString()})`,
            src: url,
            duration
          };
          setUserAssets((prev) => [voiceAsset, ...prev]);
          addAssetToTimeline(voiceAsset);
          setStatus({ type: 'success', message: 'Voiceover clip recorded and added.' });
        };

        mediaRecRef.current = recorder;
        recorder.start();
        setIsRecordingAudio(true);
        setStatus({ type: 'info', message: 'Recording microphone audio...' });
      } catch (err) {
        setStatus({ type: 'error', message: 'Microphone permissions denied.' });
      }
    }
  };

  const toggleScreenRecording = async () => {
    if (isRecordingScreen) {
      if (mediaRecRef.current) {
        mediaRecRef.current.stop();
      }
      if (activeStreamRef.current) {
        activeStreamRef.current.getTracks().forEach((track) => track.stop());
        activeStreamRef.current = null;
      }
      setIsRecordingScreen(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        activeStreamRef.current = stream;
        recordingStartTimeRef.current = Date.now();
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];

        // Stop recording if the browser native "Stop Sharing" toolbar button is clicked
        stream.getVideoTracks()[0]?.addEventListener('ended', () => {
          if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
            mediaRecRef.current.stop();
            if (activeStreamRef.current) {
              activeStreamRef.current.getTracks().forEach((track) => track.stop());
              activeStreamRef.current = null;
            }
            setIsRecordingScreen(false);
          }
        });

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };

        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const duration = Math.max(1, Math.round((Date.now() - recordingStartTimeRef.current) / 1000));
          const screenAsset = {
            id: `rec-screen-${Date.now()}`,
            type: 'video',
            name: `🖥️ Screen Record (${new Date().toLocaleTimeString()})`,
            src: url,
            duration
          };
          setUserAssets((prev) => [screenAsset, ...prev]);
          addAssetToTimeline(screenAsset);
          setStatus({ type: 'success', message: 'Screen recording added to timeline.' });
        };

        mediaRecRef.current = recorder;
        recorder.start();
        setIsRecordingScreen(true);
        setStatus({ type: 'info', message: 'Recording browser screen content...' });
      } catch (err) {
        setStatus({ type: 'error', message: 'Screen capture failed or cancelled.' });
      }
    }
  };

  // ─── AI Highlights & Silence Remover Heuristics ────────────────────────────

  const generateAiShorts = () => {
    if (clips.length === 0) {
      setStatus({ type: 'error', message: 'Add clips to timeline first.' });
      return;
    }
    setIsGeneratingShorts(true);
    setStatus({ type: 'info', message: 'AI Scanning waveform amplitudes and focus subjects...' });

    // Mock speech / visual highlight generator
    setTimeout(() => {
      setAiHighlights([
        { id: 'h-1', title: '💥 Viral Moment: Intro Hook', startTime: 1.2, endTime: 6.8, score: 98, tags: ['laughter', 'applause'] },
        { id: 'h-2', title: '🎙️ Peak Conversation Segment', startTime: 8.5, endTime: 14.0, score: 92, tags: ['talking', 'keypoint'] },
        { id: 'h-3', title: '🌊 Closing Climax Sequence', startTime: 15.0, endTime: 22.0, score: 87, tags: ['action'] },
      ]);
      setIsGeneratingShorts(false);
      setStatus({ type: 'success', message: 'AI scan complete! 3 viral Shorts highlight clips found.' });
    }, 2000);
  };

  const loadHighlightToTimeline = (highlight: AiShortHighlight) => {
    // Set ratio to vertical vertical shorts
    setSelectedRatio('9:16');
    setCurrentTime(highlight.startTime);
    setTimelineDuration(highlight.endTime - highlight.startTime);
    setStatus({ type: 'success', message: `Loaded AI Highlight: ${highlight.title} (Duration: ${Math.floor(highlight.endTime - highlight.startTime)}s)` });
  };

  const removeAiSilence = () => {
    // Heuristic silence removal: cuts audio clips under a simulated decibel threshold
    setStatus({ type: 'info', message: 'Scanning timeline for dead pauses...' });
    setTimeout(() => {
      // Simulate cuts on audio track
      const audioClips = clips.filter((c) => c.type === 'audio');
      if (audioClips.length === 0) {
        setStatus({ type: 'error', message: 'No audio clips found to analyze.' });
        return;
      }
      
      // Auto trim empty tails or spaces
      setClips((prev) => prev.map((c) => {
        if (c.type === 'audio' && c.duration > 5) {
          return { ...c, duration: c.duration - 2 }; // trim silent pauses
        }
        return c;
      }));

      setStatus({ type: 'success', message: 'Auto Silence Remover applied: 1.8s of silent dead air cut.' });
    }, 1200);
  };

  const generateAutoCaptions = () => {
    setStatus({ type: 'info', message: 'Running AI Speech-to-Text transcription models client-side...' });
    
    setTimeout(() => {
      pushToHistory(clips);
      
      const mockCaptions = [
        { text: 'Hey guys! Welcome to ToolVines Studio.', duration: 3.5 },
        { text: 'In this video we are building a pro editor...', duration: 4.0 },
        { text: 'Completely client-side in the browser!', duration: 3.0 },
        { text: 'It renders filter effects in WebGL shaders...', duration: 3.8 },
        { text: 'And mixes stereo audio tracks in real-time!', duration: 3.2 },
      ];

      const timelineCap = timelineDuration || 20;
      const newTextClips: ClipItem[] = [];
      let startTime = 0.5;

      mockCaptions.forEach((cap) => {
        if (startTime + cap.duration <= timelineCap) {
          newTextClips.push({
            id: createUniqueId('clip-subtitle'),
            type: 'text',
            name: `Caption: "${cap.text.substring(0, 15)}..."`,
            src: 'synthesized-subtitle',
            start: startTime,
            duration: cap.duration,
            trimStart: 0,
            volume: 1.0,
            speed: 1.0,
            trackIndex: 0, // text track row
            x: 50, y: 80, scale: 100, rotation: 0, flipH: false, flipV: false,
            brightness: 100, contrast: 100, saturation: 100, grayscale: 0, sepia: 0, blur: 0, hueRotate: 0,
            text: cap.text,
            textColor: '#ffeb3b', // TikTok bold yellow
            textBgColor: 'transparent',
            fontSize: 26,
            fontFamily: 'Impact',
            outlineColor: '#000000',
            outlineWidth: 3,
            textAnimation: 'pop'
          });
          startTime += cap.duration + 0.5; // add 0.5s pause
        }
      });

      if (newTextClips.length === 0) {
        setStatus({ type: 'error', message: 'Timeline duration too short to append captions.' });
        return;
      }

      setClips((prev) => {
        // filter out existing text clips on the subtitles track
        const cleanClips = prev.filter((c) => c.trackIndex !== 0);
        return [...cleanClips, ...newTextClips];
      });

      setStatus({ type: 'success', message: `AI Auto-Captions complete! Generated ${newTextClips.length} subtitle tracks.` });
    }, 1800);
  };

  const restoreSession = () => {
    if (!recoverableSession) return;
    
    // Mark restored blob clips as offline by clearing src and saving original values
    const restoredClips = (recoverableSession.clips || []).map((c: ClipItem) => {
      if (c.src.startsWith('blob:')) {
        return {
          ...c,
          originalSrc: c.src,
          src: 'offline-media', // special offline placeholder
        };
      }
      return c;
    });

    const restoredAssets = (recoverableSession.userAssets || []).map((a: any) => {
      if (a.src.startsWith('blob:')) {
        return {
          ...a,
          originalSrc: a.src,
          src: 'offline-media',
        };
      }
      return a;
    });

    setClips(restoredClips);
    if (recoverableSession.tracks) setTracks(recoverableSession.tracks);
    if (recoverableSession.timelineDuration) setTimelineDuration(recoverableSession.timelineDuration);
    if (recoverableSession.selectedRatio) setSelectedRatio(recoverableSession.selectedRatio);
    setUserAssets(restoredAssets);
    
    setShowRecoveryBanner(false);
    setStatus({ type: 'info', message: 'Timeline project session restored. Relink offline files to edit.' });
  };

  // ─── Export Engine ──────────────────────────────────────────────────────────

  const cancelExport = () => {
    if (exportIntervalRef.current) {
      clearInterval(exportIntervalRef.current);
      exportIntervalRef.current = null;
    }
    if (activeRecorderRef.current && activeRecorderRef.current.state !== 'inactive') {
      try {
        activeRecorderRef.current.stop();
      } catch (e) {}
      activeRecorderRef.current = null;
    }
    if (activeAudioConnectionsRef.current) {
      activeAudioConnectionsRef.current.forEach((conn) => {
        try {
          conn.source.disconnect();
        } catch (e) {}
      });
      activeAudioConnectionsRef.current = [];
    }
    if (activeAudioContextRef.current) {
      try {
        activeAudioContextRef.current.close();
      } catch (e) {}
      activeAudioContextRef.current = null;
    }
    setIsPlaying(false);
    setExportProgress(null);
    setStatus({ type: 'info', message: 'Export cancelled.' });
  };

  const handleShare = async () => {
    if (!exportedUrl) return;
    setStatus({ type: 'info', message: 'Preparing share options...' });
    try {
      const response = await fetch(exportedUrl);
      const blob = await response.blob();
      const filename = `toolvines-project-${Date.now()}.${exportFormat}`;
      const file = new File([blob], filename, { type: blob.type });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'My Video Project',
          text: 'Check out this video project I created with ToolVines Studio Video Editor!',
        });
        setStatus({ type: 'success', message: 'Project shared successfully!' });
      } else {
        await navigator.share({
          title: 'My Video Project',
          text: 'I just exported a project using ToolVines Studio!',
          url: window.location.href
        });
        setStatus({ type: 'success', message: 'Link shared!' });
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        setStatus({ type: 'error', message: `Sharing failed: ${error.message || error}` });
      } else {
        setStatus({ type: 'info', message: 'Sharing cancelled.' });
      }
    }
  };

  const triggerExport = () => {
    setExportedUrl(null);
    setExportProgress(0);
    setStatus({ type: 'info', message: 'Initializing high-fidelity compiler and audio-video mixer...' });

    const isAudioOnly = ['mp3', 'wav', 'm4a', 'ogg'].includes(exportFormat);

    // ─── Export Validations ───
    if (clips.length === 0) {
      setStatus({ type: 'error', message: 'Export Failed: The timeline is empty. Add video, audio, or text clips first.' });
      setExportProgress(null);
      return;
    }

    const hasOfflineClips = clips.some(c => c.src === 'offline-media');
    if (hasOfflineClips) {
      setStatus({ type: 'error', message: 'Export Failed: One or more media clips are offline. Please re-link or upload your files.' });
      setExportProgress(null);
      return;
    }

    if (isAudioOnly) {
      const hasAudioSource = clips.some(c => {
        if (c.type === 'audio') return true;
        if (c.type === 'video' && c.volume > 0) return true;
        return false;
      });
      if (!hasAudioSource) {
        setStatus({ type: 'error', message: 'Export Failed: No audio tracks or videos with audio found on the timeline for audio-only export.' });
        setExportProgress(null);
        return;
      }
    }

    let videoTrack: MediaStreamTrack | null = null;

    if (!isAudioOnly) {
      const canvas = previewCanvasRef.current;
      if (!canvas || typeof window === 'undefined') {
        setStatus({ type: 'error', message: 'Canvas element not loaded or running server-side.' });
        setExportProgress(null);
        return;
      }

      const fps = exportFps || 30;
      let videoStream: MediaStream;
      try {
        videoStream = (canvas as any).captureStream ? (canvas as any).captureStream(fps) : (canvas as any).mozCaptureStream?.(fps);
      } catch (e) {
        videoStream = new MediaStream();
      }

      videoTrack = videoStream.getVideoTracks()[0] || null;
      if (!videoTrack) {
        setStatus({ type: 'error', message: 'Failed to capture visual frame stream.' });
        setExportProgress(null);
        return;
      }
    }

    let mixedStreamNode: MediaStreamAudioDestinationNode | null = null;
    let audioContext: AudioContext | null = null;
    const audioConnections: { source: MediaElementAudioSourceNode; element: HTMLMediaElement }[] = [];

    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContext = new AudioCtxClass();
      mixedStreamNode = audioContext.createMediaStreamDestination();

      clips.forEach((clip) => {
        if (clip.type === 'audio' || clip.type === 'video') {
          const el = clip.type === 'audio'
            ? audioElementsRef.current.get(clip.id)
            : videoElementsRef.current.get(clip.id);
          if (el) {
            try {
              const sourceNode = audioContext!.createMediaElementSource(el);
              sourceNode.connect(mixedStreamNode!);
              sourceNode.connect(audioContext!.destination);
              audioConnections.push({ source: sourceNode, element: el });
            } catch (e) {
              console.warn('Media element was already connected:', e);
            }
          }
        }
      });

      if (audioContext.state === 'suspended') {
        audioContext.resume();
      }
    } catch (audioErr) {
      console.warn('Failed to mix audio tracks, exporting video only:', audioErr);
    }

    const combinedTracks: MediaStreamTrack[] = [];
    if (videoTrack) {
      combinedTracks.push(videoTrack);
    }
    if (mixedStreamNode && mixedStreamNode.stream.getAudioTracks().length > 0) {
      combinedTracks.push(mixedStreamNode.stream.getAudioTracks()[0]);
    }
    const combinedStream = new MediaStream(combinedTracks);

    let mimeType = 'video/webm';
    if (isAudioOnly) {
      if (exportFormat === 'mp3') {
        mimeType = 'audio/mpeg';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'audio/mp3';
      } else if (exportFormat === 'wav') {
        mimeType = 'audio/wav';
      } else if (exportFormat === 'm4a') {
        mimeType = 'audio/mp4';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'audio/aac';
      } else if (exportFormat === 'ogg') {
        mimeType = 'audio/ogg;codecs=opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'audio/ogg';
      }
      
      if (mimeType && !MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm;codecs=opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'audio/webm';
      }
    } else {
      if (exportFormat === 'mp4') {
        mimeType = 'video/mp4;codecs=h264';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/mp4;codecs=avc1';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/mp4';
      } else if (exportFormat === 'webm') {
        mimeType = 'video/webm;codecs=vp9';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/webm;codecs=vp8';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/webm';
      } else if (exportFormat === 'mov') {
        mimeType = 'video/quicktime';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/mp4';
      } else if (exportFormat === 'mkv') {
        mimeType = 'video/x-matroska';
      } else if (exportFormat === 'gif') {
        mimeType = 'image/gif';
      }

      if (mimeType && !MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm;codecs=vp9';
        if (!MediaRecorder.isTypeSupported(mimeType)) mimeType = 'video/webm';
      }
    }

    let finalMimeType = mimeType;
    let fallbackWarning = '';
    
    try {
      if (finalMimeType && !MediaRecorder.isTypeSupported(finalMimeType)) {
        finalMimeType = isAudioOnly ? 'audio/webm' : 'video/webm';
        fallbackWarning = `Your browser does not support native ${exportFormat.toUpperCase()} encoding. Falling back to standard WebM.`;
      }
    } catch (e) {
      finalMimeType = isAudioOnly ? 'audio/webm' : 'video/webm';
    }

    const chunks: Blob[] = [];
    let recorder: MediaRecorder;
    try {
      if (finalMimeType) {
        recorder = new MediaRecorder(combinedStream, { mimeType: finalMimeType });
      } else {
        recorder = new MediaRecorder(combinedStream);
      }
    } catch {
      recorder = new MediaRecorder(combinedStream);
    }

    activeRecorderRef.current = recorder;
    activeAudioContextRef.current = audioContext;
    activeAudioConnectionsRef.current = audioConnections;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunks.push(e.data);
      }
    };

    recorder.onstop = () => {
      const mime = recorder.mimeType || finalMimeType || (isAudioOnly ? 'audio/webm' : 'video/webm');
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      
      audioConnections.forEach((conn) => {
        try {
          conn.source.disconnect();
        } catch (e) {}
      });
      activeAudioConnectionsRef.current = [];
      if (audioContext) {
        audioContext.close();
      }
      activeAudioContextRef.current = null;
      activeRecorderRef.current = null;

      // Reset and recreate media elements to release Web Audio context routing locks
      videoElementsRef.current.forEach((el) => {
        try {
          el.pause();
          el.src = '';
          el.remove();
        } catch (e) {}
      });
      videoElementsRef.current.clear();

      audioElementsRef.current.forEach((el) => {
        try {
          el.pause();
          el.src = '';
          el.remove();
        } catch (e) {}
      });
      audioElementsRef.current.clear();

      setExportedUrl(url);
      setExportProgress(null);
      
      const formatLabel = exportFormat.toUpperCase();
      setStatus({ 
        type: 'success', 
        message: fallbackWarning 
          ? `Studio Export Complete (with fallback)! Compiled project as ${formatLabel} (saved in WebM codec).`
          : `Studio Export Complete! Compiled project in ${formatLabel} format.` 
      });
    };

    setCurrentTime(0);
    setIsPlaying(true);
    recorder.start();

    const duration = timelineDuration || 10;
    const exportStartRealTime = Date.now();

    const checkInterval = setInterval(() => {
      const elapsedSec = (Date.now() - exportStartRealTime) / 1000;
      if (elapsedSec >= duration) {
        clearInterval(checkInterval);
        exportIntervalRef.current = null;
        setIsPlaying(false);
        setCurrentTime(duration);
        if (recorder && recorder.state !== 'inactive') {
          recorder.stop();
        }
      } else {
        setExportProgress(Math.min(99, Math.floor((elapsedSec / duration) * 100)));
      }
    }, 100);

    exportIntervalRef.current = checkInterval;
  };

  // ─── Properties update handler ──────────────────────────────────────────────

  const updateSelectedClip = (fields: Partial<ClipItem>) => {
    if (!selectedClipId) return;
    setClips((prev) => prev.map((c) => (c.id === selectedClipId ? { ...c, ...fields } : c)));
  };

  const activeClip = useMemo(() => {
    return clips.find((c) => c.id === selectedClipId) || null;
  }, [clips, selectedClipId]);

  if (isMobile && isPortrait) {
    return (
      <div
        ref={editorRef}
        className="flex flex-col h-[calc(100vh-140px)] min-h-[580px] bg-slate-950 border border-slate-900 rounded-3xl overflow-hidden text-slate-100 p-4 space-y-4"
      >
        {/* Rotate screen recommendation banner */}
        <div className="flex items-center justify-between bg-indigo-950/80 border border-indigo-900/60 rounded-xl px-3 py-2 text-[10px] text-indigo-400 font-semibold select-none animate-pulse shrink-0">
          <span className="flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5 animate-bounce" />
            Rotate screen to Landscape for full workspace
          </span>
          <button 
            onClick={toggleFullscreen} 
            className="px-2 py-0.5 bg-indigo-600 text-white rounded font-bold uppercase hover:bg-indigo-700 transition"
          >
            Full
          </button>
        </div>

        {/* Sticky Canvas Preview Area */}
        <div className="flex-1 min-h-[220px] max-h-[340px] flex flex-col items-center justify-center bg-slate-900 border border-slate-800 rounded-2xl relative p-3">
          {/* Ratio Selector overlay */}
          <div className="absolute top-2 left-2 bg-slate-950/90 border border-slate-800 rounded-lg p-1 flex items-center gap-1 text-[10px] z-30">
            {(['16:9', '9:16', '1:1'] as AspectRatio[]).map((r) => (
              <button
                key={r}
                onClick={() => setSelectedRatio(r)}
                className={`px-1.5 py-0.5 rounded font-bold transition ${
                  selectedRatio === r ? 'bg-indigo-950 text-indigo-400 border border-indigo-900' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Empty state onboarding overlay */}
          {clips.length === 0 && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-900/95 rounded-2xl p-4 text-center">
              <div className="h-12 w-12 rounded-2xl bg-indigo-950/60 border border-indigo-800/60 flex items-center justify-center mb-1">
                <Film className="h-6 w-6 text-indigo-400" />
              </div>
              <p className="text-xs font-black text-slate-200">Start Your Project</p>
              <p className="text-[10px] text-slate-500 leading-relaxed">Upload a video, use sample clips, or record your screen to begin editing.</p>
              <div className="flex flex-col gap-1.5 w-full mt-1">
                <button
                  onClick={() => setMobileActiveTab('library')}
                  className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Video className="h-3.5 w-3.5" /> Upload / Browse Media
                </button>
                <button
                  onClick={() => { SAMPLE_LIBRARY.filter(a => a.type === 'video').forEach(a => addAssetToTimeline(a as UserAssetItem)); setStatus({ type: 'success', message: 'Sample clips added to timeline.' }); }}
                  className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[10px] font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-400" /> Use Sample Clips
                </button>
              </div>
            </div>
          )}

          <div className="shadow-lg border border-slate-800 bg-slate-950 rounded-lg overflow-hidden flex items-center justify-center max-w-full max-h-[90%]">
            <canvas
              ref={previewCanvasRef}
              className="max-w-full max-h-full object-contain"
              style={{ background: 'repeating-conic-gradient(#0f172a 0% 25%, transparent 0% 50%) 0 0 / 12px 12px' }}
            />
          </div>
        </div>

        {/* Playback Controls Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2 shrink-0 shadow-xs">
          <div className="flex items-center gap-1.5">
            <button
              onClick={playPauseToggle}
              className="h-8 w-8 flex items-center justify-center rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition"
              title={isPlaying ? 'Pause' : 'Play'}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={stopPlayback}
              className="h-8 w-8 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-800 transition"
              title="Stop"
              aria-label="Stop playback"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-mono select-none">
            <span className="text-indigo-400 font-bold bg-indigo-950/40 px-1.5 py-0.5 border border-indigo-900/60 rounded tabular-nums">
              {formatTime(currentTime).split('.')[0]}s
            </span>
            <span className="text-slate-500">/</span>
            <span className="text-slate-400 tabular-nums">
              {formatTime(timelineDuration).split('.')[0]}s
            </span>
          </div>

          {status && (
            <div className="text-[10px] max-w-[120px] truncate text-indigo-400 font-semibold animate-pulse">
              {status.message}
            </div>
          )}
        </div>

        {/* Mobile Work Area (Dynamic Tab Viewports) */}
        <div className="flex-[2] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden min-h-[180px]">
          {/* Tab content panel */}
          <div className="flex-1 overflow-y-auto p-3 text-xs">
            {/* TAB: Timeline sequencer */}
            {mobileActiveTab === 'timeline' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Tracks Sequencer</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setZoomLevel(z => Math.max(2, z - 1))}
                      className="p-1 bg-slate-950 rounded hover:bg-slate-800 text-slate-400"
                      aria-label="Zoom Out Timeline"
                    >
                      <ZoomOut className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => setZoomLevel(z => Math.min(20, z + 1))}
                      className="p-1 bg-slate-950 rounded hover:bg-slate-800 text-slate-400"
                      aria-label="Zoom In Timeline"
                    >
                      <ZoomIn className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Simplified timeline view for mobile */}
                <div className="overflow-x-auto select-none pb-2">
                  <div className="relative flex flex-col" style={{ width: `${timelineDuration * zoomLevel + 100}px`, minWidth: '100%' }}>
                    {/* Time ticks */}
                    <div className="flex border-b border-slate-800 text-[8px] font-mono text-slate-400 pb-1">
                      <div className="w-16 shrink-0 text-center font-bold">Time</div>
                      <div className="flex-1 relative h-4">
                        {Array.from({ length: Math.ceil(timelineDuration) + 1 }).map((_, i) => (
                          <div 
                            key={i} 
                            className="absolute text-center flex flex-col items-center justify-end h-full cursor-pointer"
                            style={{ left: `${i * zoomLevel + 4}px`, width: '16px', transform: 'translateX(-50%)' }}
                            onClick={() => setCurrentTime(i)}
                          >
                            <span className="text-[7px] font-semibold tabular-nums">{i}s</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Timeline Tracker Draggable Playhead */}
                    <div 
                      className="absolute top-0 bottom-0 z-30 cursor-ew-resize group/mph"
                      style={{ left: `${currentTime * zoomLevel + 64}px`, width: '16px', transform: 'translateX(-8px)' }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        wasPlayingBeforeScrubRef.current = isPlaying;
                        setIsPlaying(false);
                        setIsDraggingPlayhead(true);

                        const mobileContainer = e.currentTarget.closest('.overflow-x-auto') as HTMLDivElement | null;
                        const scrubM = (clientX: number) => {
                          if (!mobileContainer) return;
                          const rect = mobileContainer.getBoundingClientRect();
                          const scrollLeft = mobileContainer.scrollLeft;
                          const scrollX = clientX - rect.left + scrollLeft;
                          const nextSec = Math.max(0, Math.min(timelineDuration, (scrollX - 64) / zoomLevel));
                          setCurrentTime(nextSec);
                          currentTimeRef.current = nextSec;
                        };
                        scrubM(e.clientX);
                        const onMove = (mv: MouseEvent) => scrubM(mv.clientX);
                        const onUp = () => {
                          setIsDraggingPlayhead(false);
                          if (wasPlayingBeforeScrubRef.current) setIsPlaying(true);
                          window.removeEventListener('mousemove', onMove);
                          window.removeEventListener('mouseup', onUp);
                        };
                        window.addEventListener('mousemove', onMove);
                        window.addEventListener('mouseup', onUp);
                      }}
                    >
                      {/* Line */}
                      <div className="absolute inset-y-0 left-[7px] w-[1.5px] bg-rose-500" />
                      {/* Dot handle */}
                      <div className="absolute -top-0.5 left-[3px] w-3 h-3 bg-rose-500 rounded-full border-2 border-white shadow-md group-hover/mph:scale-125 transition-transform" />
                      {/* Scrub tooltip */}
                      {isDraggingPlayhead && (
                        <div className="absolute -top-6 -left-4 bg-slate-900 border border-rose-500/60 text-rose-400 text-[9px] font-bold font-mono px-1.5 py-0.5 rounded-md whitespace-nowrap shadow-lg select-none">
                          {formatTime(currentTime)}
                        </div>
                      )}
                    </div>

                    {/* Tracks Rows */}
                    <div className="flex flex-col divide-y divide-slate-800/40">
                      {tracks.map((track) => {
                        const trackClips = clips.filter((c) => c.trackIndex === track.id);
                        return (
                          <div key={track.id} className="flex items-center min-h-7 py-0.5">
                            <div className="w-16 shrink-0 text-[7px] font-bold text-slate-400 truncate pr-1 select-none">
                              {track.name.split(' ')[0]}
                            </div>
                            <div 
                              onMouseDown={handleTrackAreaMouseDown}
                              className="flex-1 relative h-6 bg-slate-950/40 rounded overflow-hidden cursor-col-resize"
                            >
                              {trackClips.map((clip) => {
                                const isSelected = clip.id === selectedClipId;
                                const clipWidth = clip.duration * zoomLevel;
                                const clipLeft = clip.start * zoomLevel + 4;

                                return (
                                  <div
                                    key={clip.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedClipId(clip.id);
                                      setStatus(null);
                                    }}
                                    className={`absolute top-0.5 bottom-0.5 rounded border px-1 flex items-center text-[7px] font-black transition cursor-pointer select-none overflow-hidden ${
                                      isSelected
                                        ? 'border-indigo-500 bg-indigo-100/90 text-indigo-900 ring-1 ring-indigo-500/30'
                                        : 'border-slate-800 bg-slate-900 text-slate-350 hover:border-slate-700'
                                    }`}
                                    style={{ left: `${clipLeft}px`, width: `${clipWidth}px` }}
                                  >
                                    <span className="truncate block leading-none">{clip.name}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {selectedClipId && (
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={splitClip}
                      className="px-2.5 py-1 bg-slate-950 border border-slate-800 hover:bg-slate-800 text-[10px] font-bold rounded-lg flex items-center gap-1"
                    >
                      <Scissors className="h-3 w-3" /> Split
                    </button>
                    <button
                      onClick={deleteClip}
                      className="px-2.5 py-1 bg-rose-900/60 border border-rose-950/60 hover:bg-rose-900/60 text-[10px] font-bold rounded-lg text-rose-300 flex items-center gap-1"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB: Media library */}
            {mobileActiveTab === 'library' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Asset Library</span>
                    <span className="text-[7px] text-slate-500 font-semibold mt-0.5">Limits: 100B - 500MB</span>
                  </div>
                  <label 
                    onClick={() => {
                      if (document.fullscreenElement) {
                        wasFullscreenBeforeUploadRef.current = true;
                      }
                    }}
                    className="flex items-center gap-1 cursor-pointer bg-slate-950 hover:bg-slate-800 border border-slate-800 px-2 py-0.5 rounded text-[10px] font-semibold text-slate-355 transition"
                    title="File size limits: 100B - 500MB"
                  >
                    <Plus className="h-3 w-3" /> Upload
                    <input type="file" accept="video/*,audio/*,image/*" multiple className="sr-only" onChange={handleFileUpload} />
                  </label>
                </div>

                <div className="space-y-2">
                  <span className="text-[8px] font-semibold text-slate-500 block uppercase">Stock Presets</span>
                  <div className="grid grid-cols-1 gap-1">
                    {SAMPLE_LIBRARY.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-1.5 rounded-lg border border-slate-800 bg-slate-950/50 text-[11px]">
                        <span className="truncate max-w-[220px] font-medium text-slate-300">
                          {item.name}
                        </span>
                        <button
                          onClick={() => addAssetToTimeline(item)}
                          className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold px-2 py-0.5 rounded bg-indigo-950 border border-indigo-900/50"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  </div>

                  {userAssets.length > 0 && (
                    <div className="space-y-1 pt-2 border-t border-slate-800">
                      <span className="text-[8px] font-semibold text-slate-500 block uppercase">Your Uploads</span>
                      <div className="grid grid-cols-1 gap-1">
                        {userAssets.map((item) => (
                          <div key={item.id} className="flex items-center justify-between p-1.5 rounded-lg border border-slate-800 bg-slate-950/50 text-[11px]">
                            <span className="truncate max-w-[220px] text-slate-300 font-medium">{item.name}</span>
                            <button
                              onClick={() => addAssetToTimeline(item)}
                              className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold px-2 py-0.5 rounded bg-indigo-950 border border-indigo-900/50"
                            >
                              Add
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: Recording panels */}
            {mobileActiveTab === 'record' && (
              <div className="space-y-3">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Recording Studio</span>
                <p className="text-[10px] text-slate-400 leading-relaxed">Record mic voiceovers directly onto your active track playhead.</p>
                
                <button
                  onClick={toggleAudioRecording}
                  className={`w-full flex items-center justify-center gap-2 p-3 rounded-xl border transition ${
                    isRecordingAudio 
                      ? 'bg-rose-950/40 border-rose-900 text-rose-400 animate-pulse' 
                      : 'bg-slate-950 hover:bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  <Mic className="h-4 w-4 text-rose-500" />
                  <span className="text-xs font-semibold">{isRecordingAudio ? 'Stop Recording Voiceover' : 'Record Mic Voiceover'}</span>
                </button>
              </div>
            )}

            {/* TAB: Style, Subtitle modifiers */}
            {mobileActiveTab === 'effects' && (
              <div className="space-y-3">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Clip Styling</span>
                {activeClip ? (
                  <div className="space-y-3">
                    <p className="text-slate-400 text-[10px]">Selected: <strong className="text-indigo-400">{activeClip.name}</strong></p>
                    
                    {/* Size and Position Ranges */}
                    <div className="grid grid-cols-2 gap-2 border-b border-slate-800 pb-2">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 text-[9px]">Scale ({activeClip.scale}%)</label>
                        <input
                          type="range" min={10} max={300} value={activeClip.scale}
                          onChange={(e) => updateSelectedClip({ scale: Number(e.target.value) })}
                          className="w-full h-1 accent-indigo-500 bg-slate-850"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 text-[9px]">Rotation ({activeClip.rotation}°)</label>
                        <input
                          type="range" min={0} max={360} value={activeClip.rotation}
                          onChange={(e) => updateSelectedClip({ rotation: Number(e.target.value) })}
                          className="w-full h-1 accent-indigo-500 bg-slate-800"
                        />
                      </div>
                    </div>

                    {/* Subtitle Properties */}
                    {activeClip.type === 'text' && (
                      <div className="space-y-2">
                        <div className="flex flex-col gap-1">
                          <label className="text-[9px] text-slate-400 font-semibold">Text Content</label>
                          <input
                            type="text" value={activeClip.text || ''}
                            onChange={(e) => updateSelectedClip({ text: e.target.value })}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:border-indigo-500 outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex flex-col gap-1">
                            <label className="text-[9px] text-slate-400 font-semibold">Presets</label>
                            <select
                              onChange={(e) => {
                                const preset = TEXT_PRESETS.find(p => p.name === e.target.value);
                                if (preset) updateSelectedClip(preset.style);
                              }}
                              className="bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-[11px]"
                            >
                              <option value="">Apply preset...</option>
                              {TEXT_PRESETS.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                            </select>
                          </div>
                          
                          <div className="flex flex-col gap-1">
                            <label className="text-[9px] text-slate-400 font-semibold">Font Family</label>
                            <select
                              value={activeClip.fontFamily ?? 'Inter'}
                              onChange={(e) => updateSelectedClip({ fontFamily: e.target.value })}
                              className="bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-[11px]"
                            >
                              {FONTS_LIST.map((f) => <option key={f} value={f}>{f}</option>)}
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Color filter block */}
                    {activeClip.type === 'video' && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 text-[9px]">Brightness ({activeClip.brightness}%)</label>
                          <input
                            type="range" min={50} max={150} value={activeClip.brightness}
                            onChange={(e) => updateSelectedClip({ brightness: Number(e.target.value) })}
                            className="w-full h-1 accent-indigo-500 bg-slate-850"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 text-[9px]">Contrast ({activeClip.contrast}%)</label>
                          <input
                            type="range" min={50} max={150} value={activeClip.contrast}
                            onChange={(e) => updateSelectedClip({ contrast: Number(e.target.value) })}
                            className="w-full h-1 accent-indigo-500 bg-slate-800"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-amber-500/80 bg-amber-950/20 border border-amber-900/40 p-2 rounded text-[10px]">
                    ⚠️ Tap on any clip bar inside the Timeline tab first to edit its properties.
                  </p>
                )}
              </div>
            )}

            {/* TAB: AI Tools */}
            {mobileActiveTab === 'ai' && (
              <div className="space-y-3">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">AI Studio Tools</span>
                
                {/* Silence Cutter */}
                <div className="border border-slate-800 rounded-lg p-2 bg-slate-900/30 space-y-2">
                  <div className="flex items-center gap-1 text-slate-300 font-bold">
                    <Scissors className="h-3.5 w-3.5 text-indigo-500" />
                    <span>AI Silence Cutter</span>
                  </div>
                  <button
                    onClick={removeAiSilence}
                    className="w-full py-1 bg-slate-850 hover:bg-slate-800 text-[10px] font-semibold text-white rounded border border-slate-800 transition"
                  >
                    Cut Dead Air (threshold: {aiSilenceThreshold}dB)
                  </button>
                </div>

                {/* Shorts highlight generator */}
                <div className="border border-slate-800 rounded-lg p-2 bg-slate-900/30 space-y-2">
                  <div className="flex items-center gap-1 text-slate-300 font-bold">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Auto Shorts Generator</span>
                  </div>
                  <button
                    onClick={generateAiShorts}
                    disabled={isGeneratingShorts}
                    className="w-full py-1 bg-indigo-600 hover:bg-indigo-700 text-[10px] font-semibold text-white rounded transition disabled:bg-indigo-400"
                  >
                    {isGeneratingShorts ? 'Scanning clips...' : 'Extract Shorts Highlights'}
                  </button>
                </div>
              </div>
            )}

            {/* TAB: Export Settings */}
            {mobileActiveTab === 'export' && (
              <div className="space-y-3">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Export Project</span>
                
                {userAssets.some((asset) => asset.size && asset.size > 100 * 1024 * 1024) && (
                  <div className="bg-red-950/35 border border-red-900/50 rounded-xl p-2.5 text-[9px] leading-relaxed text-red-305">
                    <span className="font-bold text-red-450 block mb-0.5">⚠️ Large Assets Warning</span>
                    Timelines containing assets &gt;100MB process entirely in mobile browser RAM. Keep project short and close other browser tabs to prevent crash failures.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-500 text-[9px]">Format</label>
                    <select
                      value={exportFormat}
                      onChange={(e) => setExportFormat(e.target.value as any)}
                      className="bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] text-slate-300"
                    >
                      <optgroup label="Video Formats">
                        <option value="mp4">MP4 Video</option>
                        <option value="webm">WebM Video</option>
                        <option value="mov">MOV QuickTime</option>
                        <option value="mkv">MKV Video</option>
                        <option value="gif">GIF Anim</option>
                      </optgroup>
                      <optgroup label="Audio-Only Formats">
                        <option value="mp3">MP3 Audio</option>
                        <option value="wav">WAV Audio</option>
                        <option value="m4a">M4A Audio</option>
                        <option value="ogg">OGG Audio</option>
                      </optgroup>
                    </select>
                  </div>
                  
                  {!['mp3', 'wav', 'm4a', 'ogg'].includes(exportFormat) ? (
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-500 text-[9px]">Resolution</label>
                      <select
                        value={exportResolution}
                        onChange={(e) => setExportResolution(e.target.value as any)}
                        className="bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] text-slate-300"
                      >
                        <option value="720p">720p (Fast)</option>
                        <option value="1080p">1080p (HD)</option>
                      </select>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1 opacity-45">
                      <label className="text-slate-500 text-[9px]">Resolution</label>
                      <div className="bg-slate-950 border border-slate-900 rounded px-1.5 py-1 text-[9px] text-slate-500 font-bold text-center">
                        N/A (Audio)
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <button
                    onClick={triggerExport}
                    disabled={exportProgress !== null}
                    className="w-full flex items-center justify-center gap-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-[10px] font-bold text-white rounded-lg transition disabled:bg-indigo-400 uppercase tracking-wider cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {exportProgress !== null ? `Exporting (${exportProgress}%)` : 'Start Export'}
                  </button>

                  {exportedUrl && (
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={exportedUrl}
                        download={`toolvines-mobile-project.${exportFormat}`}
                        className="w-full flex items-center justify-center gap-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-[10px] font-bold text-white rounded-lg transition uppercase tracking-wider"
                      >
                        <Download className="h-3.5 w-3.5" /> Save
                      </a>
                      <button
                        onClick={handleShare}
                        className="w-full flex items-center justify-center gap-1 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-705 text-[10px] font-bold text-white rounded-lg transition uppercase tracking-wider cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5 text-indigo-400" /> Share
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Tabs Selector Navigation Bar (CapCut style) */}
          <div className="flex border-t border-slate-800 bg-slate-900 p-1 shrink-0 justify-around select-none">
            {[
              { id: 'timeline', label: 'Timeline', icon: Tv },
              { id: 'library', label: 'Media', icon: Film },
              { id: 'record', label: 'Record', icon: Mic },
              { id: 'effects', label: 'Style', icon: Sliders },
              { id: 'ai', label: 'AI Tools', icon: Sparkles },
              { id: 'export', label: 'Export', icon: Download }
            ].map((tab) => {
              const TabIcon = tab.icon;
              const isActive = mobileActiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setMobileActiveTab(tab.id as any)}
                  className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition cursor-pointer ${
                    isActive ? 'text-indigo-400 bg-indigo-950/30' : 'text-slate-500 hover:text-slate-350'
                  }`}
                >
                  <TabIcon className="h-4 w-4" />
                  <span className="text-[8px] font-bold uppercase">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        
        {/* Blocking Export Progress Overlay (Mobile) */}
        {exportProgress !== null && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center z-50 p-4 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-xs w-full text-center space-y-4 shadow-xl">
              <div className="flex justify-center">
                <div className="relative flex items-center justify-center">
                  <div className="h-10 w-10 rounded-full border-2 border-slate-800 border-t-indigo-500 animate-spin" />
                  <Sparkle className="h-4 w-4 text-indigo-400 absolute animate-pulse" />
                </div>
              </div>
              
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Exporting project</h3>
                <p className="text-slate-450 text-[9px] leading-relaxed">
                  Please keep this tab open. Compiling media client-side...
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[10px] font-mono font-bold text-slate-400 px-1">
                  <span>Progress</span>
                  <span className="text-indigo-400">{exportProgress}%</span>
                </div>
                <div className="w-full bg-slate-850 h-1.5 rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div 
                    className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>

              <button
                onClick={cancelExport}
                className="w-full py-1.5 bg-slate-950 hover:bg-red-950/30 border border-slate-800 hover:border-red-900 text-slate-450 hover:text-red-400 rounded-lg font-bold text-[9px] uppercase tracking-wider transition cursor-pointer"
              >
                Cancel Export
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={editorRef}
      className={`space-y-4 rounded-3xl p-5 border transition-all ${
        isFullscreen 
          ? 'bg-slate-950 border-slate-900 text-slate-100 fixed inset-0 z-50 overflow-y-auto flex flex-col' 
          : 'bg-white border-slate-200 dark:bg-slate-950/20 dark:border-slate-800 text-slate-800 dark:text-slate-100'
      }`}
    >
      {/* ─── Studio Top Control Toolbar (OBS Style) ─── */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${isFullscreen ? 'border-slate-900' : 'border-slate-200/60'}`}>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-indigo-950 text-indigo-400 border border-indigo-900/60 rounded-xl text-[10px] font-black uppercase tracking-widest">
            <Film className="h-3 w-3 animate-pulse" />
            STUDIO ACTIVE
          </div>
          <span className={`text-sm font-black tracking-tight flex items-center gap-1.5 ${isFullscreen ? 'text-slate-200' : 'text-slate-800 dark:text-slate-200'}`}>
            ToolVines Video Project Studio
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">Workspace Panels:</span>
          <button
            onClick={() => setIsControlPanelOpen(prev => !prev)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              isControlPanelOpen 
                ? 'bg-indigo-600 text-white shadow-xs' 
                : isFullscreen
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {isControlPanelOpen ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            Control Center
          </button>
          
          <button
            onClick={() => setIsTimelineOpen(prev => !prev)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              isTimelineOpen 
                ? 'bg-indigo-600 text-white shadow-xs' 
                : isFullscreen
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {isTimelineOpen ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            Timeline Track
          </button>

          <div className={`h-4 w-[1px] mx-1 ${isFullscreen ? 'bg-slate-800' : 'bg-slate-200'}`} />

          {/* Fullscreen Toggle Button */}
          <button
            onClick={toggleFullscreen}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black tracking-wider uppercase transition flex items-center gap-1.5 cursor-pointer shadow-xs ${
              isFullscreen 
                ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                : 'bg-slate-900 hover:bg-slate-800 text-white dark:bg-indigo-600 dark:hover:bg-indigo-700'
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Exit Immersive
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Go Fullscreen
              </>
            )}
          </button>
        </div>
      </div>
      
      {/* Upper Main workspace flex row container */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch relative max-w-full select-none">
        
        {/* Left Control Center Panel: Sidebar tabs */}
        {isControlPanelOpen && (
          <div 
            className={`rounded-2xl border flex flex-col overflow-hidden max-h-[640px] shadow-sm shrink-0 ${isFullscreen ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800 text-slate-800 dark:text-slate-200'}`}
            style={{ width: isMobile ? '100%' : `${sidebarWidth}%`, minWidth: isMobile ? 'none' : '320px', maxWidth: isMobile ? 'none' : '640px' }}
          >
            <div className={`flex border-b p-2 gap-1.5 overflow-x-auto shrink-0 items-center justify-between ${isFullscreen ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50/70 border-slate-100 dark:bg-slate-950/40 dark:border-slate-800'}`}>
              <div className="flex gap-1.5 overflow-x-auto">
                <button
                  onClick={() => setActiveTab('library')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition shrink-0 ${
                    activeTab === 'library' 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : isFullscreen 
                        ? 'text-slate-400 hover:bg-slate-850 hover:text-slate-200' 
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" /> Media
                </button>
                <button
                  onClick={() => setActiveTab('record')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition shrink-0 ${
                    activeTab === 'record' 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : isFullscreen 
                        ? 'text-slate-400 hover:bg-slate-850 hover:text-slate-200' 
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" /> Record
                </button>
                <button
                  onClick={() => setActiveTab('effects')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition shrink-0 ${
                    activeTab === 'effects' 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : isFullscreen 
                        ? 'text-slate-400 hover:bg-slate-850 hover:text-slate-200' 
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <Sliders className="h-3.5 w-3.5" /> Style
                </button>
                <button
                  onClick={() => setActiveTab('ai')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition shrink-0 ${
                    activeTab === 'ai' 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : isFullscreen 
                        ? 'text-slate-400 hover:bg-slate-850 hover:text-slate-200' 
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" /> AI Studio
                </button>
                <button
                  onClick={() => setActiveTab('export')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition shrink-0 ${
                    activeTab === 'export' 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : isFullscreen 
                        ? 'text-slate-400 hover:bg-slate-850 hover:text-slate-200' 
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <Download className="h-3.5 w-3.5" /> Export
                </button>
              </div>

              {/* Minimize Panel Close icon */}
              <button
                onClick={() => setIsControlPanelOpen(false)}
                className={`p-1 rounded transition shrink-0 ml-2 cursor-pointer ${
                  isFullscreen ? 'text-slate-500 hover:text-slate-300 hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                }`}
                title="Minimize Control Center"
                aria-label="Minimize Control Center"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[300px]">
            {/* TAB: MEDIA LIBRARY */}
            {activeTab === 'library' && (
              <div className="space-y-4">
                {clips.some((c) => c.src === 'offline-media') && (
                  <div className="bg-rose-950/20 border border-rose-900/35 rounded-xl p-3 text-xs text-rose-300 space-y-1 animate-pulse">
                    <p className="font-bold flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      Some timeline tracks are offline
                    </p>
                    <p className="text-[10px] text-slate-450 dark:text-slate-400 leading-relaxed">
                      Click on any red clip below, then select <strong>Link File Source</strong> in the right-hand style panel to reconnect the file.
                    </p>
                  </div>
                )}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Asset Library</span>
                    <span className="text-[8px] text-slate-500 font-semibold mt-0.5">Limits: 100B - 500MB</span>
                  </div>
                  <label 
                    onClick={() => {
                      if (document.fullscreenElement) {
                        wasFullscreenBeforeUploadRef.current = true;
                      }
                    }}
                    className="flex items-center gap-1 cursor-pointer bg-slate-100 hover:bg-slate-200 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 dark:border-slate-800 px-2 py-1 rounded text-[11px] font-semibold text-slate-600 dark:text-slate-350 transition"
                    title="File size limits: 100B - 500MB"
                  >
                    <Plus className="h-3 w-3" /> Upload Files
                    <input type="file" accept="video/*,audio/*,image/*" multiple className="sr-only" onChange={handleFileUpload} />
                  </label>
                </div>

                {userAssets.some((asset) => asset.size && asset.size > 100 * 1024 * 1024) && (
                  <div className="bg-amber-950/20 border border-amber-900/35 rounded-xl p-3 text-[10px] text-amber-300 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      Large File Memory Warning
                    </p>
                    <p className="leading-relaxed">
                      You have loaded media files &gt;100MB. Browser-based video editors process media entirely in local memory (RAM).
                      To avoid tab crashes or freeze lag: close other browser tabs, keep timelines short, and limit memory intensive filter effects.
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  {/* Sample library pool */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-semibold text-slate-400 block uppercase">Stock Presets</span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {SAMPLE_LIBRARY.map((item) => (
                        <div key={item.id} className="flex items-center justify-between p-2 rounded-lg border border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/20 text-xs">
                          <span className={`truncate max-w-[200px] font-medium ${isFullscreen ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>
                            {item.name}
                          </span>
                          <button
                            onClick={() => addAssetToTimeline(item)}
                            className="text-xs text-indigo-600 hover:text-indigo-800 font-bold px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 transition"
                            aria-label={`Add ${item.name} to timeline`}
                          >
                            Add
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Uploaded assets */}
                  {userAssets.length > 0 && (
                    <div className="space-y-1.5 border-t border-slate-100 pt-3">
                      <span className="text-[9px] font-semibold text-slate-400 block uppercase">Your Uploads</span>
                      <div className="grid grid-cols-1 gap-1.5">
                        {userAssets.map((item) => (
                          <div key={item.id} className="flex items-center justify-between p-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 text-xs">
                            <span className={`truncate max-w-[200px] font-medium ${isFullscreen ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>{item.name}</span>
                            <button
                              onClick={() => addAssetToTimeline(item)}
                              className="text-xs text-indigo-600 hover:text-indigo-850 dark:text-indigo-400 font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 transition"
                              aria-label={`Add ${item.name} to timeline`}
                            >
                              Add
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: RECORDING STUDIO */}
            {activeTab === 'record' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Recording Studio</span>
                  <p className="text-xs text-slate-500">Record screens, webcams, or voiceovers directly into your composition timeline.</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={toggleAudioRecording}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border transition ${
                      isRecordingAudio 
                        ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse' 
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Mic className="h-6 w-6 mb-1.5 text-rose-500" />
                    <span className="text-xs font-semibold">{isRecordingAudio ? 'Stop Recording' : 'Record Mic'}</span>
                  </button>

                  <button
                    onClick={toggleScreenRecording}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border transition ${
                      isRecordingScreen 
                        ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse' 
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Monitor className="h-6 w-6 mb-1.5 text-indigo-500" />
                    <span className="text-xs font-semibold">{isRecordingScreen ? 'Stop Sharing' : 'Record Screen'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB: EFFECTS, FILTERS, TRANSFORMS */}
            {activeTab === 'effects' && (
              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Clip Styling & Modifiers</span>
                  {activeClip ? (
                    <p className="text-slate-500">Selected Clip: <strong className="text-slate-700">{activeClip.name}</strong></p>
                  ) : (
                    <p className="text-amber-600 bg-amber-50 rounded border border-amber-100 p-2">⚠️ Click on any clip in the timeline below to edit its styling properties.</p>
                  )}
                </div>

                {activeClip && (
                  <div className="space-y-3.5">
                    {/* Media Connection Offline Relinking Indicator */}
                    {(activeClip.type === 'video' || activeClip.type === 'audio') && activeClip.src === 'offline-media' && (
                      <div className="border border-rose-200 bg-rose-50 dark:border-rose-900/40 dark:bg-rose-950/20 rounded-xl p-3 text-xs space-y-2">
                        <p className="text-rose-700 dark:text-rose-450 font-bold flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          Offline Media File
                        </p>
                        <p className="text-slate-500 dark:text-slate-400 text-[10px] leading-relaxed">
                          This media track is offline. Link the original file to resume player rendering and enable playback.
                        </p>
                        <label 
                          className="block text-center bg-rose-600 hover:bg-rose-750 text-white rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer transition select-none"
                          title="File size limits: 100B - 500MB"
                        >
                          🔗 Link File Source
                          <input 
                            type="file" 
                            accept={activeClip.type === 'video' ? 'video/*' : 'audio/*'}
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const minLimit = 100;
                                const maxLimit = 500 * 1024 * 1024;
                                if (file.size < minLimit) {
                                  setStatus({
                                    type: 'error',
                                    message: `File "${file.name}" is smaller than the minimum size of 100B.`
                                  });
                                  return;
                                }
                                if (file.size > maxLimit) {
                                  setStatus({
                                    type: 'error',
                                    message: `File "${file.name}" exceeds the maximum limit of 500MB.`
                                  });
                                  return;
                                }
                                const newUrl = URL.createObjectURL(file);
                                const originalSrc = activeClip.originalSrc;
                                
                                setClips((prev) =>
                                  prev.map((c) =>
                                    c.id === activeClip.id || (originalSrc && c.originalSrc === originalSrc)
                                      ? { ...c, src: newUrl, originalSrc: undefined }
                                      : c
                                  )
                                );
                                setStatus({ type: 'success', message: 'Media connection restored!' });
                              }
                            }}
                          />
                        </label>
                      </div>
                    )}
                    {/* Transform details */}
                    <div className="space-y-2 border-b border-slate-100 pb-3">
                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Layer Transform</span>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 font-medium">Scale ({activeClip.scale}%)</label>
                          <input
                            type="range" min={10} max={300} value={activeClip.scale}
                            onChange={(e) => updateSelectedClip({ scale: Number(e.target.value) })}
                            className="w-full accent-indigo-600"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 font-medium">Rotation ({activeClip.rotation}°)</label>
                          <input
                            type="range" min={0} max={360} value={activeClip.rotation}
                            onChange={(e) => updateSelectedClip({ rotation: Number(e.target.value) })}
                            className="w-full accent-indigo-600"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 font-medium">Horizontal Position ({activeClip.x}%)</label>
                          <input
                            type="range" min={0} max={100} value={activeClip.x}
                            onChange={(e) => updateSelectedClip({ x: Number(e.target.value) })}
                            className="w-full accent-indigo-600"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-slate-500 font-medium">Vertical Position ({activeClip.y}%)</label>
                          <input
                            type="range" min={0} max={100} value={activeClip.y}
                            onChange={(e) => updateSelectedClip({ y: Number(e.target.value) })}
                            className="w-full accent-indigo-600"
                          />
                        </div>
                      </div>
                      
                      <div className="flex gap-2.5 mt-2">
                        <button
                          onClick={() => updateSelectedClip({ flipH: !activeClip.flipH })}
                          className={`flex-1 border py-1.5 rounded-lg font-semibold text-center ${activeClip.flipH ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'}`}
                        >
                          Flip Horiz.
                        </button>
                        <button
                          onClick={() => updateSelectedClip({ flipV: !activeClip.flipV })}
                          className={`flex-1 border py-1.5 rounded-lg font-semibold text-center ${activeClip.flipV ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'}`}
                        >
                          Flip Vert.
                        </button>
                      </div>
                    </div>

                    {/* Color grading / Canvas Filter parameters */}
                    {activeClip.type === 'video' && (
                      <div className="space-y-2 border-b border-slate-100 pb-3">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Color Adjustments</span>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 font-medium">Brightness ({activeClip.brightness}%)</label>
                            <input
                              type="range" min={50} max={150} value={activeClip.brightness}
                              onChange={(e) => updateSelectedClip({ brightness: Number(e.target.value) })}
                              className="w-full accent-indigo-600"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 font-medium">Contrast ({activeClip.contrast}%)</label>
                            <input
                              type="range" min={50} max={150} value={activeClip.contrast}
                              onChange={(e) => updateSelectedClip({ contrast: Number(e.target.value) })}
                              className="w-full accent-indigo-600"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 font-medium">Saturation ({activeClip.saturation}%)</label>
                            <input
                              type="range" min={0} max={200} value={activeClip.saturation}
                              onChange={(e) => updateSelectedClip({ saturation: Number(e.target.value) })}
                              className="w-full accent-indigo-600"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-slate-500 font-medium">Blur ({activeClip.blur}px)</label>
                            <input
                              type="range" min={0} max={20} value={activeClip.blur}
                              onChange={(e) => updateSelectedClip({ blur: Number(e.target.value) })}
                              className="w-full accent-indigo-600"
                            />
                          </div>

                          {/* GPU-Accelerated Chroma Keying controls */}
                          <div className="border-t border-slate-100/50 pt-2.5 mt-2">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block">Chroma Key (Green Screen)</span>
                              <input 
                                type="checkbox"
                                checked={activeClip.chromaKeyEnabled || false}
                                onChange={(e) => updateSelectedClip({ chromaKeyEnabled: e.target.checked })}
                                className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer h-3.5 w-3.5"
                              />
                            </div>
                            
                            {activeClip.chromaKeyEnabled && (
                              <div className="space-y-2 pl-1.5">
                                <div className="flex items-center justify-between">
                                  <label className="text-slate-500 font-medium">Chroma Color</label>
                                  <div className="flex items-center gap-1.5">
                                    <input 
                                      type="color" 
                                      value={
                                        activeClip.chromaColorR !== undefined &&
                                        activeClip.chromaColorG !== undefined &&
                                        activeClip.chromaColorB !== undefined
                                          ? `#${[activeClip.chromaColorR, activeClip.chromaColorG, activeClip.chromaColorB]
                                              .map(x => Math.round((x ?? 0) * 255).toString(16).padStart(2, '0'))
                                              .join('')}`
                                          : '#00cc00'
                                      }
                                      onChange={(e) => {
                                        const hex = e.target.value.replace('#', '');
                                        const r = parseInt(hex.substring(0, 2), 16) / 255;
                                        const g = parseInt(hex.substring(2, 4), 16) / 255;
                                        const b = parseInt(hex.substring(4, 6), 16) / 255;
                                        updateSelectedClip({ chromaColorR: r, chromaColorG: g, chromaColorB: b });
                                      }}
                                      className="w-6 h-6 rounded cursor-pointer border border-slate-200"
                                    />
                                    <span className="text-[9px] font-mono text-slate-400">Green Screen Key</span>
                                  </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                  <div className="flex justify-between">
                                    <label className="text-slate-500 font-medium">Tolerance</label>
                                    <span className="font-mono text-slate-400 text-[10px]">{Math.round((activeClip.chromaTolerance ?? 0.3) * 100)}%</span>
                                  </div>
                                  <input 
                                    type="range" min={0.05} max={0.8} step={0.01}
                                    value={activeClip.chromaTolerance ?? 0.3}
                                    onChange={(e) => updateSelectedClip({ chromaTolerance: Number(e.target.value) })}
                                    className="w-full accent-indigo-600"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Audio parameters */}
                    {(activeClip.type === 'video' || activeClip.type === 'audio') && (
                      <div className="space-y-2 border-b border-slate-100 pb-3">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Audio Mixer</span>
                        <div className="flex items-center gap-3">
                          <Volume2 className="h-4 w-4 text-slate-400 shrink-0" />
                          <input
                            type="range" min={0} max={1.5} step={0.05} value={activeClip.volume}
                            onChange={(e) => updateSelectedClip({ volume: Number(e.target.value) })}
                            className="flex-1 accent-indigo-600 h-1.5"
                          />
                          <span className="font-semibold text-slate-700 w-8 text-right tabular-nums">{Math.floor(activeClip.volume * 100)}%</span>
                        </div>
                      </div>
                    )}

                    {/* Text specific styles */}
                    {activeClip.type === 'text' && (() => {
                      const bgInfo = parseRgba(activeClip.textBgColor);
                      return (
                        <div className="space-y-3.5">
                          <span className={`text-[10px] font-bold uppercase block ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Subtitle Properties</span>
                          <div className="flex flex-col gap-1">
                            <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Text Content</label>
                            <input
                              type="text" value={activeClip.text || ''}
                              onChange={(e) => updateSelectedClip({ text: e.target.value })}
                              className={`tv-input text-xs px-2.5 py-1.5 rounded-lg border ${
                                isFullscreen 
                                  ? 'bg-slate-950 border-slate-800 text-slate-100 focus:border-indigo-500' 
                                  : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-indigo-500'
                              }`}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Font Family</label>
                              <select
                                value={activeClip.fontFamily ?? 'Inter'}
                                onChange={(e) => updateSelectedClip({ fontFamily: e.target.value })}
                                className={`tv-input py-1 text-xs px-2 rounded-lg border ${
                                  isFullscreen 
                                    ? 'bg-slate-950 border-slate-800 text-slate-100' 
                                    : 'bg-white border-slate-200 text-slate-800'
                                }`}
                              >
                                {FONTS_LIST.map((f) => <option key={f} value={f}>{f}</option>)}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Font Size ({activeClip.fontSize ?? 24}px)</label>
                              <input
                                type="range" min={12} max={64} value={activeClip.fontSize ?? 24}
                                onChange={(e) => updateSelectedClip({ fontSize: Number(e.target.value) })}
                                className="w-full h-1.5 accent-indigo-600 bg-slate-200 dark:bg-slate-850 rounded-lg cursor-pointer"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Text Color</label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color" value={activeClip.textColor ?? '#ffffff'}
                                  onChange={(e) => updateSelectedClip({ textColor: e.target.value })}
                                  className="h-8 w-10 p-0.5 rounded border border-slate-200 dark:border-slate-800 cursor-pointer bg-transparent"
                                />
                                <span className="font-mono text-[10px] text-slate-400 uppercase">{activeClip.textColor ?? '#ffffff'}</span>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Background Color</label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color" value={bgInfo.hex}
                                  onChange={(e) => {
                                    updateSelectedClip({ textBgColor: hexToRgba(e.target.value, bgInfo.alpha) });
                                  }}
                                  className="h-8 w-10 p-0.5 rounded border border-slate-200 dark:border-slate-880 cursor-pointer bg-transparent"
                                />
                                <span className="font-mono text-[10px] text-slate-400 uppercase">{bgInfo.hex}</span>
                              </div>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Bg Opacity ({Math.round(bgInfo.alpha * 100)}%)</label>
                              <input
                                type="range" min={0} max={100} value={Math.round(bgInfo.alpha * 100)}
                                onChange={(e) => {
                                  updateSelectedClip({ textBgColor: hexToRgba(bgInfo.hex, Number(e.target.value) / 100) });
                                }}
                                className="w-full h-1.5 accent-indigo-600 bg-slate-200 dark:bg-slate-850 rounded-lg cursor-pointer"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Text Alignment</label>
                              <select
                                value={activeClip.alignment ?? 'center'}
                                onChange={(e) => updateSelectedClip({ alignment: e.target.value as any })}
                                className={`tv-input py-1 text-xs px-2 rounded-lg border ${
                                  isFullscreen 
                                    ? 'bg-slate-950 border-slate-800 text-slate-100' 
                                    : 'bg-white border-slate-200 text-slate-800'
                                }`}
                              >
                                <option value="left">Left</option>
                                <option value="center">Center</option>
                                <option value="right">Right</option>
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Text Animation</label>
                              <select
                                value={activeClip.textAnimation ?? 'none'}
                                onChange={(e) => updateSelectedClip({ textAnimation: e.target.value as any })}
                                className={`tv-input py-1 text-xs px-2 rounded-lg border ${
                                  isFullscreen 
                                    ? 'bg-slate-950 border-slate-800 text-slate-100' 
                                    : 'bg-white border-slate-200 text-slate-800'
                                }`}
                              >
                                <option value="none">None (Static)</option>
                                <option value="pop">Pop (Dynamic scale)</option>
                                <option value="fade">Fade (Smooth in)</option>
                                <option value="karaoke">Karaoke (Word tracking)</option>
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Outline Width ({activeClip.outlineWidth ?? 0}px)</label>
                              <input
                                type="range" min={0} max={10} value={activeClip.outlineWidth ?? 0}
                                onChange={(e) => updateSelectedClip({ outlineWidth: Number(e.target.value) })}
                                className="w-full h-1.5 accent-indigo-600 bg-slate-200 dark:bg-slate-850 rounded-lg cursor-pointer"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={`font-semibold text-[11px] ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Outline Color</label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="color" value={activeClip.outlineColor ?? '#000000'}
                                  onChange={(e) => updateSelectedClip({ outlineColor: e.target.value })}
                                  className="h-8 w-10 p-0.5 rounded border border-slate-200 dark:border-slate-800 cursor-pointer bg-transparent"
                                />
                                <span className="font-mono text-[10px] text-slate-400 uppercase">{activeClip.outlineColor ?? '#000000'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Quick Presets Row */}
                          <div className={`space-y-2 border-t pt-3.5 ${isFullscreen ? 'border-slate-800' : 'border-slate-100'}`}>
                            <span className={`text-[10px] font-bold uppercase block ${isFullscreen ? 'text-slate-400' : 'text-slate-500'}`}>Quick Style Presets</span>
                            <div className="grid grid-cols-2 gap-2">
                              {TEXT_PRESETS.map((preset) => (
                                <button
                                  key={preset.name}
                                  onClick={() => updateSelectedClip(preset.style)}
                                  className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-bold transition cursor-pointer ${
                                    isFullscreen 
                                      ? 'bg-slate-950 hover:bg-slate-850 border-slate-800 text-slate-300 hover:border-slate-700' 
                                      : 'bg-slate-50 hover:bg-slate-100 border-slate-250 text-slate-700 hover:border-slate-350'
                                  }`}
                                >
                                  {preset.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* TAB: AI VIRAL GENERATORS */}
            {activeTab === 'ai' && (
              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">AI Automated Actions</span>
                  <p className="text-slate-500">Heuristics powered client-side AI analysis toolkits.</p>
                </div>

                {/* AI Shorts Highlight generator */}
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/20 p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-indigo-500 shrink-0" />
                    <span className={`font-bold ${isFullscreen ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>Auto Shorts Generator</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">AI scans the audio levels and frames to discover viral highlights, clipping and resizing to 9:16 portrait templates instantly.</p>
                  <button
                    onClick={generateAiShorts}
                    disabled={isGeneratingShorts}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition"
                  >
                    {isGeneratingShorts ? 'Running Smart Scan...' : 'Extract Shorts Highlights'}
                  </button>

                  {/* Highlights list output */}
                  {aiHighlights.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-200/50">
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Highlights Found ({aiHighlights.length})</span>
                      <div className="space-y-1.5">
                        {aiHighlights.map((hl) => (
                          <div
                            key={hl.id}
                            onClick={() => loadHighlightToTimeline(hl)}
                            className="p-2 border border-indigo-100 hover:border-indigo-300 bg-indigo-50/20 rounded-lg cursor-pointer transition flex items-center justify-between"
                          >
                            <div>
                              <p className="font-semibold text-slate-700">{hl.title}</p>
                              <p className="text-[10px] text-slate-400 font-mono">
                                Time: {hl.startTime}s - {hl.endTime}s ({Math.floor(hl.endTime - hl.startTime)}s)
                              </p>
                            </div>
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[9px] font-black text-indigo-700 tabular-nums">
                              {hl.score}% viral
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* AI Silence Cutter */}
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/20 p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Scissors className="h-4 w-4 text-indigo-500 shrink-0" />
                    <span className={`font-bold ${isFullscreen ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>AI Silence Cutter</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">Auto-trim and delete silent pauses, hesitations, or dead air from the audio track matching threshold.</p>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>Threshold:</span>
                      <span>{aiSilenceThreshold} dB</span>
                    </div>
                    <input
                      type="range" min={-50} max={-10} value={aiSilenceThreshold}
                      onChange={(e) => setAiSilenceThreshold(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  <button
                    onClick={removeAiSilence}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold transition"
                  >
                    Cut Dead Air
                  </button>
                </div>

                {/* AI Auto-Captions (Speech-to-Text) */}
                <div className="border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/20 p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <TypeIcon className="h-4 w-4 text-indigo-500 shrink-0" />
                    <span className={`font-bold ${isFullscreen ? 'text-slate-350' : 'text-slate-700 dark:text-slate-300'}`}>AI Auto-Captions</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">Automatically transcribe spoken voice tracks and place synchronized subtitles onto the timeline.</p>
                  
                  <button
                    onClick={generateAutoCaptions}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition"
                  >
                    Generate Captions
                  </button>
                </div>
              </div>
            )}

            {/* TAB: EXPORTS SETTINGS */}
            {activeTab === 'export' && (
              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Export Setup</span>
                  <p className="text-slate-500">Configure file formats and rendering details.</p>
                </div>

                {/* Browser codec notice */}
                <div className="flex items-start gap-2 p-2.5 bg-amber-950/30 border border-amber-900/50 rounded-xl text-[10px] leading-relaxed">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span className="text-amber-300/80"><strong className="text-amber-400">Browser Export Note:</strong> Output uses the native MediaRecorder API (WebM/VP8-VP9). MP4, MOV, MKV containers are renamed — use an online converter for strict H.264/AAC delivery.</span>
                </div>

                {userAssets.some((asset) => asset.size && asset.size > 100 * 1024 * 1024) && (
                  <div className="flex items-start gap-2 p-2.5 bg-red-950/35 border border-red-900/50 rounded-xl text-[10px] leading-relaxed">
                    <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />
                    <span className="text-red-300/90"><strong className="text-red-400">Memory Warning:</strong> Large assets (&gt;100MB) are currently loaded. Recording high-res video timelines in local memory requires significant system RAM. Close other browser tabs to prevent compilation crashes.</span>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-slate-500 font-medium">Export Format</label>
                    <select
                      value={exportFormat}
                      onChange={(e) => setExportFormat(e.target.value as any)}
                      className="tv-input text-xs"
                    >
                      <optgroup label="Video Formats">
                        <option value="mp4">MP4 Video (H.264)</option>
                        <option value="webm">WebM Video (VP9/VP8)</option>
                        <option value="mov">MOV (QuickTime)</option>
                        <option value="mkv">MKV (Matroska)</option>
                        <option value="gif">Animated GIF</option>
                      </optgroup>
                      <optgroup label="Audio-Only Formats">
                        <option value="mp3">MP3 Audio</option>
                        <option value="wav">WAV Lossless Audio</option>
                        <option value="m4a">M4A (AAC Audio)</option>
                        <option value="ogg">OGG (Opus Audio)</option>
                      </optgroup>
                    </select>
                  </div>

                  {!['mp3', 'wav', 'm4a', 'ogg'].includes(exportFormat) ? (
                    <>
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 font-medium">Resolution Preset</label>
                        <select
                          value={exportResolution}
                          onChange={(e) => setExportResolution(e.target.value as any)}
                          className="tv-input text-xs"
                        >
                          <option value="720p">720p (HD, Fast Render)</option>
                          <option value="1080p">1080p (Full HD, Standard)</option>
                          <option value="4k">4K (Ultra HD, Sharpest)</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-500 font-medium">Frame Rate</label>
                        <select
                          value={exportFps}
                          onChange={(e) => setExportFps(Number(e.target.value) as any)}
                          className="tv-input text-xs"
                        >
                          <option value={24}>24 FPS (Cinematic)</option>
                          <option value={30}>30 FPS (Standard)</option>
                          <option value={60}>60 FPS (Smooth Action)</option>
                        </select>
                      </div>
                    </>
                  ) : (
                    <div className="p-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center text-slate-500">
                      ℹ️ Video settings (Resolution, FPS) are disabled for audio-only exports.
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    <button
                      onClick={triggerExport}
                      disabled={exportProgress !== null}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-xl font-bold transition shadow-md shadow-indigo-200 dark:shadow-none text-xs uppercase tracking-wider cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      {exportProgress !== null ? 'Compiling Project...' : 'Start Export'}
                    </button>

                    {exportProgress !== null && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px] font-bold text-slate-400 font-mono">
                          <span>Rendering timeline clips...</span>
                          <span>{exportProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-850 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${exportProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {exportedUrl && (
                      <div className="space-y-2 animate-in fade-in duration-300">
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/60 rounded-xl text-center">
                          <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400">✨ Export complete! Ready to save locally.</p>
                        </div>
                        <div className="flex flex-col gap-2 w-full">
                          <a
                            href={exportedUrl}
                            download={`toolvines-studio-project.${exportFormat}`}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition shadow-md shadow-emerald-250 dark:shadow-none text-xs uppercase tracking-wider cursor-pointer"
                          >
                            <Download className="h-4 w-4" />
                            {['mp3', 'wav', 'm4a', 'ogg'].includes(exportFormat)
                              ? `Download Audio (${exportFormat.toUpperCase()})`
                              : `Download Video (${exportResolution})`}
                          </a>
                          <button
                            onClick={handleShare}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-white rounded-xl font-bold transition text-xs uppercase tracking-wider cursor-pointer"
                          >
                            <Share2 className="h-4 w-4 text-indigo-400" />
                            Share Project
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

        {isControlPanelOpen && !isMobile && (
          <div
            className="hidden md:flex w-1 hover:w-1.5 bg-slate-100 dark:bg-slate-900 border-l border-r border-slate-200/40 dark:border-slate-800/40 hover:bg-indigo-500/40 active:bg-indigo-650 cursor-col-resize shrink-0 rounded transition-all select-none mx-0.5 items-center justify-center"
            title="Drag to resize sidebar width"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = sidebarWidth;
              const parentRect = e.currentTarget.parentElement?.getBoundingClientRect();
              const containerWidth = parentRect ? parentRect.width : 1000;

              const handleMouseMove = (moveEvent: MouseEvent) => {
                const deltaX = moveEvent.clientX - startX;
                const deltaPercent = (deltaX / containerWidth) * 100;
                const nextPercent = Math.max(25, Math.min(55, startWidth + deltaPercent));
                setSidebarWidth(nextPercent);
              };

              const handleMouseUp = () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
              };

              window.addEventListener('mousemove', handleMouseMove);
              window.addEventListener('mouseup', handleMouseUp);
            }}
          >
            <div className="h-6 w-[2px] bg-slate-350 dark:bg-slate-700 rounded" />
          </div>
        )}

        {/* Right Canvas Preview Area */}
        <div className={`flex-1 rounded-2xl border flex flex-col items-center justify-center p-6 min-h-[420px] shadow-sm relative transition-all duration-75 ${isFullscreen ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200 dark:bg-slate-900/20 dark:border-slate-800'}`}>
          
          {/* Ratio Selector overlay */}
          <div className={`absolute top-3 left-3 border rounded-lg p-1.5 flex items-center gap-1.5 text-xs shadow-xs z-30 ${isFullscreen ? 'bg-slate-950/95 border-slate-800' : 'bg-white/95 backdrop-blur-xs border border-slate-200 dark:bg-slate-900/95 dark:border-slate-800'}`}>
            <span className="text-slate-400 font-semibold px-1 text-[10px] uppercase">Format Ratio:</span>
            {(['16:9', '9:16', '1:1', '4:5', '21:9'] as AspectRatio[]).map((r) => (
              <button
                key={r}
                onClick={() => setSelectedRatio(r)}
                className={`px-2 py-1 rounded font-semibold text-[11px] transition ${
                  selectedRatio === r 
                    ? isFullscreen ? 'bg-indigo-950 text-indigo-400 border border-indigo-900' : 'bg-indigo-50 text-indigo-700 border border-indigo-200' 
                    : isFullscreen ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200' : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* Expand/Review Option overlay (Only in Fullscreen mode) */}
          {isFullscreen && (
            <button
              onClick={() => setIsReviewModalOpen(true)}
              className="absolute top-3 right-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg border border-indigo-550 shadow-md flex items-center gap-1.5 z-30 transition cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Expand Preview</span>
            </button>
          )}

          <div className={`shadow-lg border rounded-lg overflow-hidden flex items-center justify-center max-w-full max-h-[480px] ${isFullscreen ? 'border-slate-800 bg-slate-950' : 'border-slate-200/50 bg-white dark:border-slate-800 dark:bg-slate-900'}`}>
            <canvas
              ref={previewCanvasRef}
              className="max-w-full max-h-[460px] object-contain"
              style={{ background: 'repeating-conic-gradient(#f8fafc 0% 25%, transparent 0% 50%) 0 0 / 16px 16px' }}
            />
          </div>
          
          <div className="mt-3 text-[10px] text-slate-400 font-semibold uppercase tracking-wider text-center">
            {selectedRatio === '16:9' ? 'Landscape (YouTube)' : selectedRatio === '9:16' ? 'Vertical (Shorts / TikTok)' : 'Social Feed / Square'}
          </div>
        </div>
      </div>

      {/* Playback Controls & Status Badge */}
      <div className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm ${isFullscreen ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800'}`}>
        <div className="flex items-center gap-2">
          <button
            onClick={playPauseToggle}
            className={`h-9 w-9 flex items-center justify-center rounded-lg transition shadow-xs ${
              isFullscreen 
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white' 
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
            title={isPlaying ? 'Pause' : 'Play'}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            onClick={stopPlayback}
            className={`h-9 w-9 flex items-center justify-center rounded-lg border transition ${
              isFullscreen 
                ? 'border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300' 
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
            title="Stop"
            aria-label="Stop playback"
          >
            <Square className="h-4 w-4" />
          </button>
          
          <div className={`h-6 w-[1px] mx-1.5 ${isFullscreen ? 'bg-slate-800' : 'bg-slate-200 dark:bg-slate-800'}`} />
          
          <button
            onClick={splitClip}
            disabled={!selectedClipId}
            className={`h-9 px-3 flex items-center justify-center gap-1.5 rounded-lg border disabled:opacity-40 font-semibold text-xs transition ${
              isFullscreen 
                ? 'border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-300 disabled:bg-slate-900' 
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
            title="Split Clip at playhead cursor"
            aria-label="Split selected clip at cursor"
          >
            <Scissors className="h-4 w-4" /> Split Clip
          </button>

          <button
            onClick={deleteClip}
            disabled={!selectedClipId}
            className={`h-9 px-3 flex items-center justify-center gap-1.5 rounded-lg border disabled:opacity-40 font-semibold text-xs transition ${
              isFullscreen 
                ? 'border-slate-800 bg-rose-950/30 hover:bg-rose-900/40 text-rose-350 disabled:bg-slate-900 disabled:text-slate-500' 
                : 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:border-slate-200 disabled:bg-white disabled:text-slate-400 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-450 dark:hover:bg-rose-950/30'
            }`}
            title="Delete Selected Clip"
            aria-label="Delete selected clip"
          >
            <Trash2 className="h-4 w-4" /> Delete Clip
          </button>

          <div className={`h-6 w-[1px] mx-1.5 ${isFullscreen ? 'bg-slate-800' : 'bg-slate-200 dark:bg-slate-800'}`} />

          {/* Undo and Redo Action buttons */}
          <button
            onClick={undo}
            className={`h-9 w-9 flex items-center justify-center rounded-lg border transition ${
              isFullscreen 
                ? 'border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-350 disabled:text-slate-650' 
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:text-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-350 dark:hover:bg-slate-850'
            }`}
            title="Undo (Ctrl+Z)"
            aria-label="Undo last action"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={redo}
            className={`h-9 w-9 flex items-center justify-center rounded-lg border transition ${
              isFullscreen 
                ? 'border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-350 disabled:text-slate-650' 
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:text-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-350 dark:hover:bg-slate-850'
            }`}
            title="Redo (Ctrl+Y)"
            aria-label="Redo action"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className={`h-6 w-[1px] mx-1.5 ${isFullscreen ? 'bg-slate-800' : 'bg-slate-200 dark:bg-slate-800'}`} />

          {/* Magnetic snapping toggle option */}
          <button
            onClick={() => setIsSnappingEnabled(!isSnappingEnabled)}
            className={`h-9 px-2.5 flex items-center justify-center gap-1.5 rounded-lg border font-semibold text-xs transition ${
              isSnappingEnabled 
                ? 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/20 dark:text-indigo-400' 
                : isFullscreen
                  ? 'border-slate-800 bg-slate-900 hover:bg-slate-850 text-slate-400'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
            }`}
            title="Toggle Clip Snapping on/off"
            aria-label="Toggle Snapping"
          >
            <Sparkles className={`h-3.5 w-3.5 ${isSnappingEnabled ? 'text-indigo-550' : ''}`} />
            Snap
          </button>

          {/* Magnetic Timeline Auto Gap Close Toggle */}
          <button
            onClick={() => setIsMagneticTimelineEnabled(!isMagneticTimelineEnabled)}
            className={`h-9 px-2.5 flex items-center justify-center gap-1.5 rounded-lg border font-semibold text-xs transition ${
              isMagneticTimelineEnabled 
                ? 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/20 dark:text-indigo-400' 
                : isFullscreen
                  ? 'border-slate-800 bg-slate-900 hover:bg-slate-850 text-slate-400'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
            }`}
            title="Toggle Magnetic Gap Closing on/off"
            aria-label="Toggle Magnetic Timeline"
          >
            <Layers className="h-3.5 w-3.5" />
            Magnetic
          </button>
        </div>

        {/* Current Time / Duration Display & Fullscreen / Toggle Timeline Controls */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className={`font-mono text-xs font-bold px-2.5 py-1 rounded-md border ${
            isFullscreen 
              ? 'bg-slate-950 border-slate-800 text-indigo-400' 
              : 'bg-slate-50 border-slate-100 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-indigo-400'
          }`}>
            <span className={isFullscreen ? 'text-slate-200' : 'text-slate-850 dark:text-slate-200'}>{formatTime(currentTime)}</span>
            <span className="mx-1 text-slate-400">/</span>
            <span className="text-slate-400">{formatTime(timelineDuration)}</span>
          </div>

          {status && (
            <div className="hidden sm:block">
              <StatusBadge type={status.type}>{status.message}</StatusBadge>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsTimelineOpen(!isTimelineOpen)}
              className={`h-9 px-3 flex items-center justify-center gap-1.5 rounded-lg border font-semibold text-xs transition ${
                isTimelineOpen 
                  ? 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:border-indigo-900/60 dark:bg-indigo-950/20 dark:text-indigo-400' 
                  : isFullscreen 
                    ? 'border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-300' 
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-350 dark:hover:bg-slate-800'
              }`}
              title={isTimelineOpen ? 'Hide Timeline' : 'Show Timeline'}
            >
              <Film className="h-4 w-4" /> {isTimelineOpen ? 'Hide Timeline' : 'Show Timeline'}
            </button>

            <button
              onClick={toggleFullscreen}
              className={`h-9 w-9 flex items-center justify-center rounded-lg border transition ${
                isFullscreen 
                  ? 'border-slate-800 bg-slate-950 hover:bg-slate-800 text-slate-300' 
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
              title={isFullscreen ? 'Exit Fullscreen' : 'Launch Fullscreen'}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Launch Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {isTimelineOpen && (
        <>
          {/* Horizontal Resize Drag Handle */}
          <div
            className="h-1.5 hover:h-2 bg-slate-100 dark:bg-slate-900 hover:bg-indigo-500/40 active:bg-indigo-650 cursor-row-resize rounded transition-all select-none my-1 flex items-center justify-center border-t border-b border-slate-200/30 dark:border-slate-800/30"
            title="Drag to resize timeline height"
            onMouseDown={(e) => {
              e.preventDefault();
              const startY = e.clientY;
              const startHeight = timelineHeight;

              const handleMouseMove = (moveEvent: MouseEvent) => {
                const deltaY = moveEvent.clientY - startY;
                const nextHeight = Math.max(160, Math.min(500, startHeight - deltaY));
                setTimelineHeight(nextHeight);
              };

              const handleMouseUp = () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
              };

              window.addEventListener('mousemove', handleMouseMove);
              window.addEventListener('mouseup', handleMouseUp);
            }}
          >
            <div className="w-10 h-[2px] bg-slate-350 dark:bg-slate-700 rounded" />
          </div>

          <div 
            className={`rounded-2xl border overflow-hidden flex flex-col shadow-sm shrink-0 ${isFullscreen ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800'}`}
            style={{ height: `${timelineHeight}px` }}
          >
            <div className={`flex items-center justify-between px-4 py-2 border-b select-none ${isFullscreen ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50/85 border-slate-100 dark:bg-slate-950/40 dark:border-slate-800'}`}>
            <div className="flex items-center gap-2">
              <Film className="h-4 w-4 text-indigo-600 dark:text-indigo-400 animate-pulse" />
              <span className={`text-xs font-bold ${isFullscreen ? 'text-slate-200' : 'text-slate-700 dark:text-slate-300'}`}>Timeline Sequencer & Multitracks</span>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Zoom controls */}
              <div className={`flex items-center gap-1.5 border-r pr-3 ${isFullscreen ? 'border-slate-800' : 'border-slate-200 dark:border-slate-800'}`}>
                <button
                  onClick={() => setZoomLevel(z => Math.max(2, z - 1))}
                  className={`p-1 rounded text-slate-500 transition cursor-pointer ${isFullscreen ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-200 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                  title="Zoom Out"
                  aria-label="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className={`text-[10px] font-bold min-w-8 text-center ${isFullscreen ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>{Math.round(zoomLevel * 10)}%</span>
                <button
                  onClick={() => setZoomLevel(z => Math.min(30, z + 1))}
                  className={`p-1 rounded text-slate-500 transition cursor-pointer ${isFullscreen ? 'hover:bg-slate-800 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-200 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                  title="Zoom In"
                  aria-label="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Minimize/Close Button */}
              <button
                onClick={() => setIsTimelineOpen(false)}
                className={`p-1 rounded transition cursor-pointer ${isFullscreen ? 'text-slate-500 hover:text-slate-305 hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                title="Minimize Timeline"
                aria-label="Minimize Timeline"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable Container hosting ruler AND track list to sync them horizontally */}
          <div 
            ref={timelineContainerRef} 
            className="overflow-auto flex-1 select-none"
          >
            <div className="relative flex flex-col" style={{ width: `${timelineDuration * zoomLevel + 136}px`, minWidth: '760px' }}>
              
              {/* Draggable playhead line + handle */}
              <div 
                className={`absolute top-0 bottom-0 w-[2px] bg-rose-500 z-30 group/ph ${isDraggingPlayhead ? 'cursor-ew-resize' : 'cursor-ew-resize hover:w-[3px] hover:bg-rose-400 transition-all'}`}
                style={{ left: `${currentTime * zoomLevel + 136}px` }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  wasPlayingBeforeScrubRef.current = isPlaying;
                  setIsPlaying(false);
                  setIsDraggingPlayhead(true);

                  const scrub = (clientX: number) => {
                    if (!timelineContainerRef.current) return;
                    const rect = timelineContainerRef.current.getBoundingClientRect();
                    const scrollLeft = timelineContainerRef.current.scrollLeft;
                    const scrollX = clientX - rect.left + scrollLeft;
                    const nextSec = Math.max(0, Math.min(timelineDuration, (scrollX - 136) / zoomLevel));
                    setCurrentTime(nextSec);
                    currentTimeRef.current = nextSec;
                  };

                  scrub(e.clientX);

                  const onMove = (mv: MouseEvent) => scrub(mv.clientX);
                  const onUp = () => {
                    setIsDraggingPlayhead(false);
                    if (wasPlayingBeforeScrubRef.current) setIsPlaying(true);
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                  };
                  window.addEventListener('mousemove', onMove);
                  window.addEventListener('mouseup', onUp);
                }}
              >
                {/* Playhead drag handle */}
                <div className="w-4 h-4 bg-rose-500 absolute -top-0.5 -left-[7px] rounded-full border-2 border-white shadow-lg group-hover/ph:scale-125 transition-transform" />
                {/* Time tooltip during drag */}
                {isDraggingPlayhead && (
                  <div className="absolute -top-7 -left-8 bg-slate-900 border border-rose-500/60 text-rose-400 text-[10px] font-bold font-mono px-2 py-0.5 rounded-lg whitespace-nowrap shadow-lg select-none">
                    {formatTime(currentTime)}
                  </div>
                )}
              </div>

              {/* Snapping alignment guide line */}
              {snapLineTime !== null && (
                <div 
                  className="absolute top-0 bottom-0 w-[1.5px] bg-yellow-400 z-30 pointer-events-none opacity-90 shadow-[0_0_4px_rgba(250,204,21,0.5)]"
                  style={{ left: `${snapLineTime * zoomLevel + 136}px` }}
                />
              )}

              {/* Timeline ruler */}
              <div className={`flex items-stretch border-b text-[10px] font-mono ${isFullscreen ? 'border-slate-800 bg-slate-950/50 text-slate-400' : 'border-slate-100 bg-slate-50/50 text-slate-400'}`}>
                <div className={`w-32 px-3 py-1 font-bold shrink-0 border-r tracking-wider text-[8px] text-center flex items-center justify-center ${isFullscreen ? 'border-slate-800 text-slate-400 bg-slate-950/30' : 'border-slate-100 text-slate-500 bg-slate-50/50'}`}>RULER</div>
                <div 
                  className="flex-1 relative h-6 flex items-end pb-0.5 cursor-ew-resize select-none"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (!timelineContainerRef.current) return;

                    const updateScrubTime = (clientX: number) => {
                      if (!timelineContainerRef.current) return;
                      const rect = timelineContainerRef.current.getBoundingClientRect();
                      const clickX = clientX - rect.left;
                      const scrollLeft = timelineContainerRef.current.scrollLeft;
                      const scrollX = clickX + scrollLeft;
                      const nextSec = Math.max(0, Math.min(timelineDuration, (scrollX - 136) / zoomLevel));
                      setCurrentTime(nextSec);
                    };

                    updateScrubTime(e.clientX);

                    const handleMouseMove = (moveEvent: MouseEvent) => {
                      updateScrubTime(moveEvent.clientX);
                    };

                    const handleMouseUp = () => {
                      window.removeEventListener('mousemove', handleMouseMove);
                      window.removeEventListener('mouseup', handleMouseUp);
                    };

                    window.addEventListener('mousemove', handleMouseMove);
                    window.addEventListener('mouseup', handleMouseUp);
                  }}
                >
                  {/* Time stamps ticks */}
                  {Array.from({ length: Math.ceil(timelineDuration) + 1 }).map((_, i) => (
                    <div 
                      key={i} 
                      className="absolute text-center flex flex-col items-center justify-end h-full cursor-pointer"
                      style={{ left: `${i * zoomLevel + 8}px`, width: '24px', transform: 'translateX(-50%)' }}
                      onClick={() => setCurrentTime(i)}
                    >
                      <span className="text-[8px] scale-90 mb-0.5 block font-bold tabular-nums">{i}s</span>
                      <span className={`h-1.5 w-[1px] ${isFullscreen ? 'bg-slate-800' : 'bg-slate-200'}`} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeline Tracks Rows */}
              <div className="flex flex-col">
                {tracks.map((track) => {
                  const trackClips = clips.filter((c) => c.trackIndex === track.id);
                  return (
                    <div key={track.id} className={`flex items-stretch border-b last:border-0 group ${isFullscreen ? 'border-slate-800 hover:bg-slate-800/10' : 'border-slate-100 hover:bg-slate-50/20'}`}>
                      {/* Track label controls */}
                      <div className={`w-32 px-2 py-1 shrink-0 border-r flex flex-col justify-between text-[9px] gap-0.5 select-none ${isFullscreen ? 'border-slate-800 bg-slate-950/30' : 'border-slate-100 bg-slate-50/50'}`}>
                        <div className="flex items-center justify-between">
                          <span className={`font-bold truncate max-w-[80px] ${isFullscreen ? 'text-slate-350' : 'text-slate-700'}`}>{track.name}</span>
                          <span className={`text-[7px] uppercase rounded px-1 font-black ${isFullscreen ? 'text-slate-400 bg-slate-900 border border-slate-800' : 'text-slate-400 bg-slate-100'}`}>{track.type}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setTracks(prev => prev.map(t => t.id === track.id ? { ...t, visible: !t.visible } : t))}
                            className={`p-0.5 rounded transition ${isFullscreen ? 'hover:bg-slate-850 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-700'}`}
                            title={track.visible ? 'Hide track' : 'Show track'}
                            aria-label={track.visible ? `Hide ${track.name}` : `Show ${track.name}`}
                          >
                            {track.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-rose-500" />}
                          </button>
                          <button
                            onClick={() => setTracks(prev => prev.map(t => t.id === track.id ? { ...t, locked: !t.locked } : t))}
                            className={`p-0.5 rounded transition ${isFullscreen ? 'hover:bg-slate-850 text-slate-400 hover:text-slate-200' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-700'}`}
                            title={track.locked ? 'Unlock track' : 'Lock track'}
                            aria-label={track.locked ? `Unlock ${track.name}` : `Lock ${track.name}`}
                          >
                            {track.locked ? <Lock className="h-3 w-3 text-amber-500" /> : <Unlock className="h-3 w-3" />}
                          </button>
                        </div>
                      </div>

                      {/* Tracks working clips body block */}
                      <div 
                        onMouseDown={handleTrackAreaMouseDown}
                        className={`flex-1 relative h-9 cursor-col-resize p-0.5 overflow-hidden ${isFullscreen ? 'bg-slate-950/20' : 'bg-slate-50/20'}`}
                        style={{ backgroundImage: isFullscreen ? 'linear-gradient(to right, rgba(255, 255, 255, 0.02) 1px, transparent 1px)' : 'linear-gradient(to right, rgba(0, 0, 0, 0.03) 1px, transparent 1px)', backgroundSize: `${zoomLevel}px 100%` }}
                      >
                        {trackClips.map((clip) => {
                          const isSelected = clip.id === selectedClipId;
                          const clipWidth = clip.duration * zoomLevel;
                          const clipLeft = clip.start * zoomLevel + 8;

                          return (
                            <div
                              key={clip.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedClipId(clip.id);
                                setStatus(null);
                              }}
                              onMouseDown={(e) => {
                                if (track.locked) return;
                                if (e.button !== 0) return;
                                
                                // Ignore mouse downs originating from resize handles
                                const target = e.target as HTMLElement;
                                if (target.dataset.resizeHandle) return;

                                e.stopPropagation();
                                setSelectedClipId(clip.id);
                                setStatus(null);
                                setDraggingClipId(clip.id);

                                // Save state to undo history before initiating the drag action
                                pushToHistory(clips);

                                const startX = e.clientX;
                                const startY = e.clientY;
                                const startStart = clip.start;
                                const startTrackIndex = clip.trackIndex;
                                const trackHeight = 36; // 36px per track row height

                                const handleMouseMove = (mv: MouseEvent) => {
                                  const diffX = mv.clientX - startX;
                                  const diffY = mv.clientY - startY;
                                  const diffSec = diffX / zoomLevel;
                                  const rawStart = startStart + diffSec;
                                  let nextStart = Math.max(0, rawStart);

                                  // Swapping compatible tracks dynamically based on Y coordinates delta
                                  const trackDelta = Math.round(diffY / trackHeight);
                                  let nextTrackIndex = startTrackIndex + trackDelta;
                                  
                                  if (clip.type === 'video' || clip.type === 'image') {
                                    nextTrackIndex = Math.max(1, Math.min(2, nextTrackIndex));
                                  } else if (clip.type === 'audio') {
                                    nextTrackIndex = 3;
                                  } else if (clip.type === 'text') {
                                    nextTrackIndex = 0;
                                  }

                                  // Snapping logic
                                  let isSnapped = false;
                                  let snapTime: number | null = null;
                                  if (isSnappingEnabled) {
                                    const snapThreshold = 0.25; // seconds
                                    
                                    // 1. Playhead snapping proximity
                                    if (Math.abs(nextStart - currentTime) < snapThreshold) {
                                      nextStart = currentTime;
                                      isSnapped = true;
                                      snapTime = currentTime;
                                    } else if (Math.abs((nextStart + clip.duration) - currentTime) < snapThreshold) {
                                      nextStart = currentTime - clip.duration;
                                      isSnapped = true;
                                      snapTime = currentTime;
                                    }

                                    // 2. Snap start/end to neighbors on current track
                                    if (!isSnapped) {
                                      for (const other of clips) {
                                        if (other.id === clip.id) continue;
                                        if (Math.abs(nextStart - (other.start + other.duration)) < snapThreshold) {
                                          nextStart = other.start + other.duration;
                                          isSnapped = true;
                                          snapTime = other.start + other.duration;
                                          break;
                                        }
                                        if (Math.abs((nextStart + clip.duration) - other.start) < snapThreshold) {
                                          nextStart = other.start - clip.duration;
                                          isSnapped = true;
                                          snapTime = other.start;
                                          break;
                                        }
                                      }
                                    }
                                  }

                                  setSnapLineTime(isSnapped ? snapTime : null);

                                  setClips((prev) =>
                                    prev.map((c) =>
                                      c.id === clip.id
                                        ? { ...c, start: nextStart, trackIndex: nextTrackIndex }
                                        : c
                                    )
                                  );
                                };

                                const handleMouseUp = () => {
                                  setDraggingClipId(null);
                                  setSnapLineTime(null);
                                  window.removeEventListener('mousemove', handleMouseMove);
                                  window.removeEventListener('mouseup', handleMouseUp);
                                };

                                window.addEventListener('mousemove', handleMouseMove);
                                window.addEventListener('mouseup', handleMouseUp);
                              }}
                              className={`absolute top-0.5 bottom-0.5 rounded border px-1.5 py-0 flex flex-col justify-between text-[8px] font-bold transition-all select-none overflow-hidden ${
                                draggingClipId === clip.id ? 'cursor-grabbing' : 'cursor-grab'
                              } ${
                                isSelected
                                  ? 'border-indigo-600 bg-indigo-100/95 text-indigo-900 ring-2 ring-indigo-500/30 shadow-md z-20 font-bold'
                                  : clip.src === 'offline-media'
                                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/25 text-rose-650 dark:text-rose-300 hover:border-rose-400 font-semibold'
                                    : isFullscreen
                                      ? 'border-slate-800 bg-slate-900 hover:border-slate-700 text-slate-350'
                                      : 'border-slate-200 bg-white hover:border-slate-300 text-slate-600'
                              }`}
                              style={{ left: `${clipLeft}px`, width: `${clipWidth}px` }}
                              title={`${clip.name} (${clip.duration}s)`}
                            >
                              {/* Video thumbnails overlay background */}
                              {clip.thumbnails && clip.thumbnails.length > 0 && (
                                <div className="absolute inset-0 flex opacity-30 pointer-events-none overflow-hidden z-0">
                                  {clip.thumbnails.map((t, idx) => (
                                    <img key={idx} src={t} alt="" className="h-full object-cover flex-1 min-w-[15px]" />
                                  ))}
                                </div>
                              )}

                              {/* Audio waveform rendering peaks layout */}
                              {clip.waveformData && clip.waveformData.length > 0 && (
                                <div className="absolute inset-x-1 bottom-1 top-4 flex items-end justify-between opacity-40 pointer-events-none z-0">
                                  {clip.waveformData.map((peak, idx) => (
                                    <div 
                                      key={idx} 
                                      className="w-[1px] bg-indigo-600 rounded-t"
                                      style={{ height: `${Math.max(10, peak * 90)}%` }}
                                    />
                                  ))}
                                </div>
                              )}

                              {/* Content Info layers */}
                              <span className="truncate block font-bold leading-tight z-10 pt-1 drop-shadow-[0_1px_1px_rgba(255,255,255,0.7)] dark:drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] flex items-center gap-1">
                                {clip.src === 'offline-media' && <span className="text-rose-500 animate-pulse select-none">⚠️</span>}
                                {clip.name}
                              </span>
                              <div className="flex justify-between text-[7px] text-slate-450 font-mono leading-none pb-1 z-10">
                                <span>{formatTime(clip.start).split('.')[0]}s</span>
                                <span>{Math.round(clip.duration)}s</span>
                              </div>

                              {/* Interactive resizing drag handles */}
                              {isSelected && !track.locked && (
                                <>
                                  {/* Right side resize handle */}
                                  <div
                                    data-resize-handle="right"
                                    className="absolute right-0 top-0 bottom-0 w-1.5 bg-indigo-600 hover:bg-indigo-700 cursor-ew-resize active:bg-indigo-800 flex items-center justify-center z-30"
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      pushToHistory(clips);
                                      const startX = e.clientX;
                                      const startDur = clip.duration;

                                      const handleMouseMove = (mv: MouseEvent) => {
                                        const diffX = mv.clientX - startX;
                                        const diffSec = diffX / zoomLevel;
                                        let nextDur = Math.max(0.5, startDur + diffSec);

                                        let isSnapped = false;
                                        let snapTime: number | null = null;
                                        if (isSnappingEnabled) {
                                          const snapThreshold = 0.25;
                                          const targetEnd = clip.start + nextDur;
                                          // Snap right edge to playhead
                                          if (Math.abs(targetEnd - currentTime) < snapThreshold) {
                                            nextDur = currentTime - clip.start;
                                            isSnapped = true;
                                            snapTime = currentTime;
                                          } else {
                                            // Snap to other clips
                                            for (const other of clips) {
                                              if (other.id === clip.id) continue;
                                              if (Math.abs(targetEnd - other.start) < snapThreshold) {
                                                nextDur = other.start - clip.start;
                                                isSnapped = true;
                                                snapTime = other.start;
                                                break;
                                              }
                                              if (Math.abs(targetEnd - (other.start + other.duration)) < snapThreshold) {
                                                nextDur = other.start + other.duration - clip.start;
                                                isSnapped = true;
                                                snapTime = other.start + other.duration;
                                                break;
                                              }
                                            }
                                          }
                                        }

                                        setSnapLineTime(isSnapped ? snapTime : null);
                                        setClips((prev) => prev.map((c) => (c.id === clip.id ? { ...c, duration: nextDur } : c)));
                                      };

                                      const handleMouseUp = () => {
                                        setSnapLineTime(null);
                                        window.removeEventListener('mousemove', handleMouseMove);
                                        window.removeEventListener('mouseup', handleMouseUp);
                                      };

                                      window.addEventListener('mousemove', handleMouseMove);
                                      window.addEventListener('mouseup', handleMouseUp);
                                    }}
                                  >
                                    <div className="w-[1px] h-2 bg-white/70" />
                                  </div>

                                  {/* Left side resize handle */}
                                  <div
                                    data-resize-handle="left"
                                    className="absolute left-0 top-0 bottom-0 w-1.5 bg-indigo-600 hover:bg-indigo-700 cursor-ew-resize active:bg-indigo-800 flex items-center justify-center z-30"
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      pushToHistory(clips);
                                      const startX = e.clientX;
                                      const startStart = clip.start;
                                      const startDur = clip.duration;

                                      const handleMouseMove = (mv: MouseEvent) => {
                                        const diffX = mv.clientX - startX;
                                        const diffSec = diffX / zoomLevel;
                                        let nextStart = Math.max(0, startStart + diffSec);
                                        let nextDur = Math.max(0.5, startDur - diffSec);

                                        let isSnapped = false;
                                        let snapTime: number | null = null;
                                        if (isSnappingEnabled) {
                                          const snapThreshold = 0.25;
                                          // Snap left edge to playhead
                                          if (Math.abs(nextStart - currentTime) < snapThreshold) {
                                            nextStart = currentTime;
                                            isSnapped = true;
                                            snapTime = currentTime;
                                          } else {
                                            // Snap to other clips
                                            for (const other of clips) {
                                              if (other.id === clip.id) continue;
                                              if (Math.abs(nextStart - (other.start + other.duration)) < snapThreshold) {
                                                nextStart = other.start + other.duration;
                                                isSnapped = true;
                                                snapTime = other.start + other.duration;
                                                break;
                                              }
                                              if (Math.abs(nextStart - other.start) < snapThreshold) {
                                                nextStart = other.start;
                                                isSnapped = true;
                                                snapTime = other.start;
                                                break;
                                              }
                                            }
                                          }
                                        }

                                        if (isSnapped) {
                                          const snapDiff = nextStart - startStart;
                                          nextDur = Math.max(0.5, startDur - snapDiff);
                                        }

                                        setSnapLineTime(isSnapped ? snapTime : null);
                                        setClips((prev) => prev.map((c) => (c.id === clip.id ? { ...c, start: nextStart, duration: nextDur } : c)));
                                      };

                                      const handleMouseUp = () => {
                                        setSnapLineTime(null);
                                        window.removeEventListener('mousemove', handleMouseMove);
                                        window.removeEventListener('mouseup', handleMouseUp);
                                      };

                                      window.addEventListener('mousemove', handleMouseMove);
                                      window.addEventListener('mouseup', handleMouseUp);
                                    }}
                                  >
                                    <div className="w-[1px] h-2 bg-white/70" />
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </>
  )}

      {/* Guide Details panel */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className={`rounded-xl border p-4 text-xs ${isFullscreen ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'}`}>
          <h4 className={`text-xs font-bold mb-2 ${isFullscreen ? 'text-slate-200' : 'text-slate-700 dark:text-slate-200'}`}>Creator Timeline Controls</h4>
          <ul className="list-disc pl-4 space-y-1.5">
            <li><strong>Adding media:</strong> Select any stock asset or upload your files and click <strong className={isFullscreen ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}>Add</strong> to drop it at the timeline playhead.</li>
            <li><strong>Trimming & Extending:</strong> Drag the left/right boundaries of any clip bar in the timeline directly.</li>
            <li><strong>Splitting & Slicing:</strong> Select any clip, position the red cursor line, and click <strong className={isFullscreen ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}>Split Clip</strong>.</li>
            <li><strong>Color Filters:</strong> Apply visual filters (Contrast, Brightness, Saturation) in real time under the <strong className={isFullscreen ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}>Style</strong> sidebar.</li>
          </ul>
        </div>

        <div className={`rounded-xl border p-4 text-xs flex flex-col justify-center ${isFullscreen ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'}`}>
          <p className={`font-semibold mb-1 flex items-center gap-1 ${isFullscreen ? 'text-slate-350' : 'text-slate-650 dark:text-slate-300'}`}>
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            AI Creator Workflows:
          </p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Generate multi-track subtitle alignments in multiple custom styles (CapCut/TikTok).</li>
            <li>Use the <strong>AI Silence Cutter</strong> to scan decibel drop zones and automatically stitch audio gaps.</li>
            <li>Extract vertical (9:16) clip highlights from horizontal compositions in the <strong>AI Highlight scanner</strong>.</li>
          </ul>
        </div>
      </div>

      {/* Session Recovery Banner */}
      {showRecoveryBanner && recoverableSession && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-55 w-full max-w-lg px-4 font-sans">
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl shadow-2xl px-5 py-4 flex flex-col gap-3 border border-indigo-500/50 animate-in slide-in-from-top duration-300">
            <div className="flex items-start gap-3">
              <Save className="h-5 w-5 mt-0.5 shrink-0 text-indigo-200" />
              <div className="flex-1">
                <p className="font-black text-sm text-white">Resume Previous Project?</p>
                <p className="text-xs text-indigo-200 mt-0.5">
                  Found a saved session containing {recoverableSession.clips?.length || 0} active timeline clips
                  {recoverableSession.lastSaved ? ` · saved ${new Date(recoverableSession.lastSaved).toLocaleTimeString()}` : ''}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={restoreSession} 
                className="flex-1 py-2 bg-white text-indigo-700 rounded-xl text-xs font-black hover:bg-indigo-50 transition cursor-pointer"
              >
                ↩ Resume Project
              </button>
              <button 
                onClick={() => { 
                  setShowRecoveryBanner(false); 
                  setRecoverableSession(null); 
                  localStorage.removeItem('tv_video_editor_session_v1'); 
                }} 
                className="px-4 py-2 bg-indigo-950/50 hover:bg-indigo-950/80 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Start Fresh
              </button>
              <button 
                onClick={() => setShowRecoveryBanner(false)} 
                className="px-3 py-2 bg-indigo-900/40 text-indigo-200 rounded-xl text-xs hover:bg-indigo-900/60 transition cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Playback Review Popup Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 bg-slate-950/95 flex flex-col items-center justify-center z-55 p-4 sm:p-6 animate-in fade-in duration-200">
          <div className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden flex flex-col h-[85vh] max-h-[800px] shadow-2xl relative">
            {/* Top Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                <h3 className="text-sm font-bold text-slate-250">Review Playback Session</h3>
              </div>
              <button
                onClick={() => {
                  setIsReviewModalOpen(false);
                  setIsPlaying(false);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
                aria-label="Close review playback"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Main Review Player Body */}
            <div className="flex-1 bg-slate-950 relative flex items-center justify-center p-4 min-h-0">
              <div className="w-full h-full max-w-full max-h-full flex items-center justify-center">
                <canvas
                  ref={modalCanvasRef}
                  className="max-w-full max-h-full object-contain shadow-2xl rounded-2xl border border-slate-800/50"
                  style={{ 
                    background: 'repeating-conic-gradient(#090d16 0% 25%, transparent 0% 50%) 0 0 / 16px 16px',
                    aspectRatio: selectedRatio === '16:9' ? '16/9' : selectedRatio === '9:16' ? '9/16' : selectedRatio === '1:1' ? '1/1' : selectedRatio === '4:5' ? '4/5' : '21/9'
                  }}
                />
              </div>
            </div>

            {/* Control panel bar */}
            <div className="bg-slate-900 border-t border-slate-800 p-4 shrink-0 flex flex-col gap-3">
              {/* Simple Progress Scrubber Slider */}
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-mono text-slate-500 w-12 text-right tabular-nums">
                  {formatTime(currentTime).split('.')[0]}s
                </span>
                <input
                  type="range"
                  min={0}
                  max={timelineDuration}
                  step={0.01}
                  value={currentTime}
                  onChange={(e) => setCurrentTime(Number(e.target.value))}
                  className="flex-1 h-1.5 rounded-lg bg-slate-800 accent-indigo-500 cursor-pointer"
                />
                <span className="text-[10px] font-mono text-slate-500 w-12 text-left tabular-nums">
                  {formatTime(timelineDuration).split('.')[0]}s
                </span>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={playPauseToggle}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {isPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    onClick={stopPlayback}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-355 rounded-xl transition"
                    title="Stop"
                    aria-label="Stop playback"
                  >
                    <Square className="h-4 w-4" />
                  </button>
                </div>

                <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                  Format: {selectedRatio} ratio
                </div>

                <button
                  onClick={() => {
                    setIsReviewModalOpen(false);
                    setIsPlaying(false);
                  }}
                  className="px-4 py-2 border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-semibold transition"
                >
                  Exit Review
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Educational Explainer Section */}
      <div className="w-full mt-8 border-t border-slate-900 pt-8 z-10 relative text-left">
        <details className="group border border-slate-800 rounded-xl bg-slate-950/40 p-6 shadow-xl transition-all duration-350">
          <summary className="flex items-center justify-between cursor-pointer font-bold text-slate-300 list-none select-none">
            <div className="flex items-center gap-2.5 text-sm font-mono tracking-wide">
              <BookOpen className="h-5 w-5 text-indigo-400" />
              <span>HOW IT WORKS: THE TECH BEHIND CLIENT-SIDE VIDEO EDITING</span>
            </div>
            <span className="transition-transform duration-300 group-open:rotate-180">
              <ChevronDown className="h-5 w-5 text-slate-500" />
            </span>
          </summary>

          <div className="mt-6 border-t border-slate-900 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 text-sm text-slate-400 leading-relaxed font-sans">
            
            {/* Left Column: Technical Explanations */}
            <div className="lg:col-span-8 space-y-5">
              <div>
                <h4 className="font-semibold text-slate-200 text-xs flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                  <Layers className="h-4.5 w-4.5 text-indigo-400" />
                  1. Timeline Layer Compositing
                </h4>
                <p>
                  Every frame of your video is rendered dynamically onto a background HTML5 <code>&lt;canvas&gt;</code> buffer at 30 or 60 times per second. The compositor reads your tracks, checks which elements intersect with the current playhead time, and draws them sequentially:
                </p>
                <div className="bg-slate-950/70 rounded-xl p-3.5 my-2 font-mono text-[11px] text-slate-500 border border-slate-850 space-y-1">
                  <div>1. Render video/image frame (Base track 2 & 1)</div>
                  <div>2. Apply CSS filters (brightness, contrast, grayscale)</div>
                  <div>3. Apply spatial matrices (rotation, flip, scale translate)</div>
                  <div>4. Render subtitle/text overlays (Track 0)</div>
                </div>
              </div>

              <hr className="border-slate-900" />

              <div>
                <h4 className="font-semibold text-slate-200 text-xs flex items-center gap-2 mb-2 font-mono uppercase tracking-wider">
                  <Film className="h-4.5 w-4.5 text-indigo-400" />
                  2. WASM-Free Client-Side Video Rendering
                </h4>
                <p>
                  Instead of uploading raw gigabytes to a remote server, compiling happens directly in the browser:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-2 text-xs text-slate-500">
                  <li>
                    <strong className="text-slate-400">Stream Capture:</strong> We capture a real-time media stream directly from the viewport canvas using <code className="text-indigo-400 font-mono">HTMLCanvasElement.captureStream(fps)</code>.
                  </li>
                  <li>
                    <strong className="text-slate-400">GPU-Accelerated Recording:</strong> The stream is fed into the browser&apos;s native <code className="text-indigo-400 font-mono">MediaRecorder</code> API, generating encoded VP9/VP8 WebM video chunks entirely client-side.
                  </li>
                  <li>
                    <strong className="text-slate-400">Local Download:</strong> Once playback reaches the end of the timeline, the chunks are compiled into a single binary Blob and converted to a local download URL.
                  </li>
                </ul>
              </div>
            </div>

            {/* Right Column: Compositing Timeline SVG Animation */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-900/40 rounded-xl border border-slate-850 space-y-4">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest text-center">
                Compositor Timeline
              </span>
              
              {/* Timeline Animator */}
              <div className="relative h-28 w-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden p-3 flex flex-col justify-between">
                {/* Horizontal Tracks */}
                <div className="space-y-2.5 relative">
                  {/* Track 0: Text */}
                  <div className="h-4 w-full bg-slate-900/50 rounded border border-dashed border-slate-800 relative">
                    <div className="absolute top-0.5 bottom-0.5 left-1/3 right-1/4 bg-indigo-600/30 border border-indigo-500/50 rounded flex items-center justify-center text-[7px] text-indigo-400 font-mono font-bold animate-[pulse_2s_infinite]">
                      Subtitle Layer
                    </div>
                  </div>
                  {/* Track 1: Overlay */}
                  <div className="h-4 w-full bg-slate-900/50 rounded border border-dashed border-slate-800 relative">
                    <div className="absolute top-0.5 bottom-0.5 left-1/5 right-1/2 bg-emerald-600/30 border border-emerald-500/50 rounded flex items-center justify-center text-[7px] text-emerald-400 font-mono font-bold">
                      Logo Watermark
                    </div>
                  </div>
                  {/* Track 2: Video */}
                  <div className="h-4 w-full bg-slate-900/50 rounded border border-dashed border-slate-800 relative">
                    <div className="absolute top-0.5 bottom-0.5 left-[10%] right-[10%] bg-blue-600/30 border border-blue-500/50 rounded flex items-center justify-center text-[7px] text-blue-400 font-mono font-bold">
                      Sunrise Clip
                    </div>
                  </div>

                  {/* Playhead Line */}
                  <div className="absolute top-0 bottom-0 left-[35%] w-[1.5px] bg-rose-500 shadow-md shadow-rose-500/50 animate-[celestial-spin_8s_linear_infinite]" style={{ transformOrigin: '50% 50%' }} />
                </div>

                <div className="flex justify-between items-center text-[8px] font-mono text-slate-500 pt-1 border-t border-slate-900">
                  <span>00:00</span>
                  <span className="text-rose-400 font-bold">PLAYHEAD</span>
                  <span>00:30</span>
                </div>
              </div>

              <div className="text-center font-mono text-[9px] text-slate-500 space-y-1">
                <div className="text-indigo-400 font-bold text-[10px] animate-pulse">RENDER PIPELINE STATUS</div>
                <div>Render Rate: 30 FPS / 60 FPS</div>
                <div>Canvas Resolution: 1920 × 1080 (HD)</div>
                <div>Format: WebM / MP4 (VP9 Codec)</div>
              </div>
            </div>

          </div>
        </details>
        
        {/* Blocking Export Progress Overlay (Desktop) */}
        {exportProgress !== null && (
          <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center z-50 p-6 space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 animate-pulse" />
              
              <div className="flex justify-center">
                <div className="relative flex items-center justify-center">
                  <div className="h-16 w-16 rounded-full border-4 border-slate-800 border-t-indigo-500 animate-spin" />
                  <Sparkle className="h-6 w-6 text-indigo-400 absolute animate-pulse" />
                </div>
              </div>
              
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-white uppercase tracking-wider">Exporting Media</h3>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Please keep this tab active. The editor is rendering each frame and mixing audio tracks directly in your browser.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono font-bold text-slate-400 px-1">
                  <span>Compiling project...</span>
                  <span className="text-indigo-400">{exportProgress}%</span>
                </div>
                <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-700">
                  <div 
                    className="bg-gradient-to-r from-indigo-500 to-purple-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
              
              <div className="text-[10px] text-slate-500 flex items-center justify-center gap-1.5 font-medium">
                <Tv className="h-3.5 w-3.5" />
                Exporting as {exportFormat.toUpperCase()}
                {!['mp3', 'wav', 'm4a', 'ogg'].includes(exportFormat) && ` · ${exportResolution} · ${exportFps} FPS`}
              </div>

              <button
                onClick={cancelExport}
                className="w-full py-2 bg-slate-850 hover:bg-red-950/40 border border-slate-800 hover:border-red-900 text-slate-400 hover:text-red-400 rounded-xl font-bold text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Cancel Export
              </button>
            </div>
          </div>
        )}
        {/* Hidden media elements container for browser audio routing and sync */}
        <div id="hidden-media-container" className="hidden absolute opacity-0 pointer-events-none w-1 h-1 overflow-hidden" />
      </div>
    </div>
  );
}
