'use client';

import { checkImageReadable } from '@/lib/validation';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Image as ImageIcon, Download, Layers, AlertCircle, Sparkle, Undo2, Redo2, 
  Tv, Monitor, Smartphone, FileCode2, Share2, ArrowLeftRight, MonitorCheck, 
  Paintbrush, Type
} from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { sanitizeDownloadFilename } from '@/lib/validation';
import JSZip from 'jszip';

// ─── Interfaces ──────────────────────────────────────────────────────────────

interface AssetShape {
  id: string;
  type: 'arrow' | 'circle' | 'square' | 'text' | 'sticker';
  content: string; // Emoji, sticker name, or text content
  x: number; // Percent of canvas width (0-100)
  y: number; // Percent of canvas height (0-100)
  size: number;
  rotation: number;
  color: string;
}

// Predefined backgrounds
const GRADIENT_PRESETS = [
  { name: 'Cosmic Sunset', from: '#ff7e5f', to: '#feb47b' },
  { name: 'Aurora', from: '#a1c4fd', to: '#c2e9fb' },
  { name: 'Ocean Breeze', from: '#2b5876', to: '#4e4376' },
  { name: 'Neon Dreams', from: '#f857a6', to: '#ff5858' },
  { name: 'Deep Purple', from: '#6a11cb', to: '#2575fc' },
  { name: 'Royal Garden', from: '#0ba360', to: '#3cba92' },
  { name: 'Slate Gray', from: '#29323c', to: '#485563' }
];

let mockupAssetCounter = 0;
function generateUniqueAssetId() {
  mockupAssetCounter++;
  return `asset-${Date.now()}-${mockupAssetCounter}-${Math.random().toString(36).substr(2, 9)}`;
}

export default function ScreenshotMockupSuite({ tool, workflowConfig, onResultChange }: ToolRendererProps) {
  // ─── Core Editor State ──────────────────────────────────────────────────────
  const [activeMode, setActiveMode] = useState<
    'beautifier' | 'browser' | 'device' | 'code' | 'social' | 'youtube' | 'store' | 'comparison' | 'product'
  >('beautifier');

  // Input states
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [mainImageFile, setMainImageFile] = useState<File | null>(null);
  const [afterImage, setAfterImage] = useState<string | null>(null); // For before/after mode
  const [afterImageFile, setAfterImageFile] = useState<File | null>(null);

  // Background states
  const [bgType, setBgType] = useState<'solid' | 'gradient' | 'mesh' | 'blur' | 'pattern'>('gradient');
  const [solidColor, setSolidColor] = useState('#6366f1');
  const [gradient1, setGradient1] = useState('#818cf8');
  const [gradient2, setGradient2] = useState('#c084fc');
  const [patternType, setPatternType] = useState<'dots' | 'grid' | 'stripes'>('dots');

  // Canvas styling states
  const [padding, setPadding] = useState(48);
  const [borderRadius, setBorderRadius] = useState(16);
  const [shadowBlur, setShadowBlur] = useState(24);
  const [shadowColor, setShadowColor] = useState('rgba(0, 0, 0, 0.3)');
  const [reflection, setReflection] = useState(false);
  const [scale, setScale] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [borderWidth, setBorderWidth] = useState(0);
  const [borderColor, setBorderColor] = useState('#ffffff');
  const [aspectRatio, setAspectRatio] = useState<'auto' | '16:9' | '4:3' | '1:1' | '9:16'>('auto');

  // Mode Specific - Browser
  const [frameType, setFrameType] = useState<'chrome' | 'safari' | 'firefox'>('chrome');
  const [browserUrl, setBrowserUrl] = useState('https://toolvines.com');
  const [browserTab, setBrowserTab] = useState('ToolVines Studio');
  const [browserTheme, setBrowserTheme] = useState<'dark' | 'light'>('dark');

  // Mode Specific - Device Mockup
  const [deviceType, setDeviceType] = useState<'iphone' | 'ipad' | 'macbook' | 'imac' | 'monitor'>('iphone');
  const [deviceColor, setDeviceColor] = useState<'silver' | 'spacegray' | 'gold' | 'black'>('spacegray');

  // Mode Specific - Code Screenshot
  const [codeText, setCodeText] = useState(`// Welcome to ToolVines Code Beautifier
const greeting = "Hello Developer!";
console.log(greeting);

function processData(items) {
  return items.map(item => ({
    ...item,
    processed: true
  }));
}`);
  const [codeLanguage, setCodeLanguage] = useState('javascript');
  const [codeTheme, setCodeTheme] = useState<'dark' | 'light' | 'dracula' | 'monokai'>('dracula');
  const [codeFontSize, setCodeFontSize] = useState(14);
  const [codeLineNumbers, setCodeLineNumbers] = useState(true);

  // Mode Specific - Social Mockup
  const [socialPlatform, setSocialPlatform] = useState<'instagram' | 'twitter' | 'linkedin'>('twitter');
  const [socialName, setSocialName] = useState('Jane Doe');
  const [socialHandle, setSocialHandle] = useState('@janedoe');
  const [socialText, setSocialText] = useState('Loving the new visual beautification workspace on ToolVines! Renders fast and runs 100% locally. 🚀');
  const [socialLikes, setSocialLikes] = useState('2.4K');
  const [socialReposts, setSocialReposts] = useState('184');

  // Mode Specific - YouTube Thumbnail
  const [ytTitle, setYtTitle] = useState('How I Built a Premium SaaS Studio in 24 Hours!');
  const [ytChannel, setYtChannel] = useState('DevCreator Studio');
  const [ytViews, setYtViews] = useState('105K views');
  const [ytDuration, setYtDuration] = useState('12:35');
  const [ytLayout, setYtLayout] = useState<'desktop-search' | 'mobile-feed' | 'suggested'>('desktop-search');

  // Mode Specific - App Store Banner
  const [storeCaption, setStoreCaption] = useState('SECURE & PRIVATE EDITING');
  const [storeSubCaption, setStoreSubCaption] = useState('Processing stays 100% inside your browser');
  const [storeBannerTheme, setStoreBannerTheme] = useState<'top' | 'bottom'>('top');

  // Mode Specific - Before / After
  const [comparisonSplit, setComparisonSplit] = useState(50); // percentage split

  // Mode Specific - Product Mockup
  const [productType, setProductType] = useState<'mug' | 'tshirt' | 'businesscard' | 'poster'>('businesscard');

  // Asset overlays library
  const [assets, setAssets] = useState<AssetShape[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  // Undo/Redo History
  const [history, setHistory] = useState<any[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // UI Status
  const [status, setStatus] = useState<UiStatus | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'png' | 'webp' | 'jpeg' | 'pdf'>('png');
  const [exportResolution, setExportResolution] = useState<number>(2); // 1x, 2x (HD), 3x (Ultra HD)

  const previewContainerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const afterFileInputRef = useRef<HTMLInputElement>(null);

  // ─── Default Sample Graphics ───────────────────────────────────────────────
  useEffect(() => {
    // Generate a default screenshot pattern so users can see visual changes instantly
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 500;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Draw background
      const grad = ctx.createLinearGradient(0, 0, 800, 500);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 500);

      // Draw stylized card
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      
      // Draw UI dashboard shapes
      ctx.beginPath();
      ctx.roundRect(50, 50, 700, 400, 12);
      ctx.fill();
      ctx.stroke();

      // Top bar of mockup
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.roundRect(50, 50, 700, 45, [12, 12, 0, 0]);
      ctx.fill();

      // Mock traffic lights
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(80, 72, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(100, 72, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(120, 72, 6, 0, Math.PI * 2);
      ctx.fill();

      // Draw some mock content lines
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillRect(80, 140, 200, 16);
      ctx.fillRect(80, 175, 450, 12);
      ctx.fillRect(80, 205, 380, 12);

      // Draw standard graphs
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(80, 360);
      ctx.bezierCurveTo(200, 260, 350, 400, 500, 280);
      ctx.lineTo(720, 340);
      ctx.stroke();

      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      ctx.arc(500, 280, 6, 0, Math.PI * 2);
      ctx.fill();

      const dataUrl = canvas.toDataURL();
      setTimeout(() => {
        setMainImage(dataUrl);
      }, 0);
    }
  }, []);

  // ─── Undo / Redo History Tracker ──────────────────────────────────────────
  const captureState = useCallback(() => {
    const currentState = {
      activeMode,
      bgType,
      solidColor,
      gradient1,
      gradient2,
      patternType,
      padding,
      borderRadius,
      shadowBlur,
      shadowColor,
      reflection,
      scale,
      rotation,
      borderWidth,
      borderColor,
      aspectRatio,
      frameType,
      browserUrl,
      browserTab,
      browserTheme,
      deviceType,
      deviceColor,
      codeText,
      codeLanguage,
      codeTheme,
      codeFontSize,
      codeLineNumbers,
      socialPlatform,
      socialName,
      socialHandle,
      socialText,
      socialLikes,
      socialReposts,
      ytTitle,
      ytChannel,
      ytViews,
      ytDuration,
      ytLayout,
      storeCaption,
      storeSubCaption,
      storeBannerTheme,
      comparisonSplit,
      productType,
      assets: JSON.stringify(assets)
    };

    setHistory(prev => {
      const trimmed = prev.slice(0, historyIndex + 1);
      return [...trimmed, currentState];
    });
    setHistoryIndex(prev => prev + 1);
  }, [
    activeMode, bgType, solidColor, gradient1, gradient2, patternType,
    padding, borderRadius, shadowBlur, shadowColor, reflection, scale,
    rotation, borderWidth, borderColor, aspectRatio, frameType, browserUrl,
    browserTab, browserTheme, deviceType, deviceColor, codeText, codeLanguage,
    codeTheme, codeFontSize, codeLineNumbers, socialPlatform, socialName,
    socialHandle, socialText, socialLikes, socialReposts, ytTitle, ytChannel,
    ytViews, ytDuration, ytLayout, storeCaption, storeSubCaption,
    storeBannerTheme, comparisonSplit, productType, assets, historyIndex
  ]);

  const undo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      applyState(history[prevIndex]);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      applyState(history[nextIndex]);
    }
  };

  const applyState = (state: any) => {
    if (!state) return;
    setActiveMode(state.activeMode);
    setBgType(state.bgType);
    setSolidColor(state.solidColor);
    setGradient1(state.gradient1);
    setGradient2(state.gradient2);
    setPatternType(state.patternType);
    setPadding(state.padding);
    setBorderRadius(state.borderRadius);
    setShadowBlur(state.shadowBlur);
    setShadowColor(state.shadowColor);
    setReflection(state.reflection);
    setScale(state.scale);
    setRotation(state.rotation);
    setBorderWidth(state.borderWidth);
    setBorderColor(state.borderColor);
    setAspectRatio(state.aspectRatio);
    setFrameType(state.frameType);
    setBrowserUrl(state.browserUrl);
    setBrowserTab(state.browserTab);
    setBrowserTheme(state.browserTheme);
    setDeviceType(state.deviceType);
    setDeviceColor(state.deviceColor);
    setCodeText(state.codeText);
    setCodeLanguage(state.codeLanguage);
    setCodeTheme(state.codeTheme);
    setCodeFontSize(state.codeFontSize);
    setCodeLineNumbers(state.codeLineNumbers);
    setSocialPlatform(state.socialPlatform);
    setSocialName(state.socialName);
    setSocialHandle(state.socialHandle);
    setSocialText(state.socialText);
    setSocialLikes(state.socialLikes);
    setSocialReposts(state.socialReposts);
    setYtTitle(state.ytTitle);
    setYtChannel(state.ytChannel);
    setYtViews(state.ytViews);
    setYtDuration(state.ytDuration);
    setYtLayout(state.ytLayout);
    setStoreCaption(state.storeCaption);
    setStoreSubCaption(state.storeSubCaption);
    setStoreBannerTheme(state.storeBannerTheme);
    setComparisonSplit(state.comparisonSplit);
    setProductType(state.productType);
    try {
      setAssets(JSON.parse(state.assets));
    } catch (e) {}
  };

  // Capture setup configuration on change
  useEffect(() => {
    const timer = setTimeout(() => {
      // Prevent double registering on mount
      if (history.length === 0) {
        captureState();
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [history.length, captureState]);

  // ─── Input Upload Handlers ──────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, isAfter: boolean = false) => {
    const file = e.target.files?.[0];
    // Clear the picker so the same file can be chosen again.
    e.target.value = '';
    if (file) {
      processUpload(file, isAfter);
    }
  };

  const processUpload = async (file: File, isAfter: boolean = false) => {
    if (!file.type.startsWith('image/')) {
      setStatus(errorStatus('Please upload an image file (PNG, JPG, WEBP).'));
      return;
    }
    const problem = await checkImageReadable(file);
    if (problem) {
      setStatus(errorStatus(problem));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (isAfter) {
        setAfterImage(reader.result as string);
        setAfterImageFile(file);
      } else {
        setMainImage(reader.result as string);
        setMainImageFile(file);
      }
      setStatus(successStatus(`Loaded ${file.name} successfully.`));
      captureState();
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, isAfter: boolean = false) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processUpload(file, isAfter);
    }
  };

  const handlePaste = useCallback((e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            processUpload(file);
            break;
          }
        }
      }
    }
  }, []);

  useEffect(() => {
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handlePaste]);

  // ─── Preset Applier ────────────────────────────────────────────────────────
  const applyPresetConfig = (presetId: string) => {
    switch (presetId) {
      case 'beautifier-mesh':
        setActiveMode('beautifier');
        setBgType('mesh');
        setShadowBlur(32);
        setBorderRadius(24);
        break;
      case 'chrome-mockup':
        setActiveMode('browser');
        setFrameType('chrome');
        setBgType('solid');
        setSolidColor('#6366f1');
        break;
      case 'device-iphone':
        setActiveMode('device');
        setDeviceType('iphone');
        setBgType('blur');
        setShadowBlur(24);
        break;
      case 'code-carbon':
        setActiveMode('code');
        setBgType('gradient');
        setGradient1('#0f172a');
        setGradient2('#1e293b');
        setPadding(40);
        break;
      case 'before-after-split':
        setActiveMode('comparison');
        setComparisonSplit(50);
        break;
    }
    captureState();
  };

  // ─── Asset Overlays Handlers ────────────────────────────────────────────────
  const addAsset = (type: 'arrow' | 'circle' | 'square' | 'text' | 'sticker', content = '') => {
    const newAsset: AssetShape = {
      id: generateUniqueAssetId(),
      type,
      content: content || (type === 'text' ? 'New Text' : '⭐️'),
      x: 50,
      y: 50,
      size: type === 'text' ? 24 : 48,
      rotation: 0,
      color: '#3b82f6'
    };
    setAssets(prev => [...prev, newAsset]);
    setSelectedAssetId(newAsset.id);
    captureState();
  };

  const removeAsset = (id: string) => {
    setAssets(prev => prev.filter(a => a.id !== id));
    if (selectedAssetId === id) setSelectedAssetId(null);
    captureState();
  };

  const updateAsset = (id: string, updates: Partial<AssetShape>) => {
    setAssets(prev => prev.map(a => a.id === id ? { ...a, ...updates } : a));
    captureState();
  };

  // ─── Canvas HD Exporter Pipeline ──────────────────────────────────────────
  const drawExporterCanvas = async (scaleFactor: number): Promise<HTMLCanvasElement> => {
    return new Promise(async (resolve, reject) => {
      // 1. Establish dimensions
      const baseW = 1200;
      let baseH = 800;
      if (aspectRatio === '16:9') baseH = 675;
      else if (aspectRatio === '4:3') baseH = 900;
      else if (aspectRatio === '1:1') baseH = 1200;
      else if (aspectRatio === '9:16') baseH = 2133;

      const canvas = document.createElement('canvas');
      canvas.width = baseW * scaleFactor;
      canvas.height = baseH * scaleFactor;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Cannot initialize export canvas context'));
        return;
      }

      ctx.scale(scaleFactor, scaleFactor);

      // 2. Draw Background
      ctx.clearRect(0, 0, baseW, baseH);
      if (bgType === 'solid') {
        ctx.fillStyle = solidColor;
        ctx.fillRect(0, 0, baseW, baseH);
      } else if (bgType === 'gradient') {
        const grad = ctx.createLinearGradient(0, 0, baseW, baseH);
        grad.addColorStop(0, gradient1);
        grad.addColorStop(1, gradient2);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, baseW, baseH);
      } else if (bgType === 'mesh') {
        // Draw primary fill
        ctx.fillStyle = '#4f46e5';
        ctx.fillRect(0, 0, baseW, baseH);

        // Radial gradient 1
        const radGrad1 = ctx.createRadialGradient(baseW * 0.2, baseH * 0.3, 50, baseW * 0.2, baseH * 0.3, 500);
        radGrad1.addColorStop(0, 'rgba(236, 72, 153, 0.6)');
        radGrad1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = radGrad1;
        ctx.fillRect(0, 0, baseW, baseH);

        // Radial gradient 2
        const radGrad2 = ctx.createRadialGradient(baseW * 0.8, baseH * 0.7, 50, baseW * 0.8, baseH * 0.7, 600);
        radGrad2.addColorStop(0, 'rgba(59, 130, 246, 0.7)');
        radGrad2.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = radGrad2;
        ctx.fillRect(0, 0, baseW, baseH);
      } else if (bgType === 'blur' && mainImage) {
        const bgImg = new Image();
        bgImg.src = mainImage;
        await new Promise(r => bgImg.onload = r);
        ctx.save();
        ctx.filter = 'blur(40px) brightness(0.7)';
        ctx.drawImage(bgImg, -100, -100, baseW + 200, baseH + 200);
        ctx.restore();
      } else {
        // Fallback pattern
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, baseW, baseH);
        if (patternType === 'dots') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
          for (let x = 20; x < baseW; x += 40) {
            for (let y = 20; y < baseH; y += 40) {
              ctx.beginPath();
              ctx.arc(x, y, 2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 3. Draw Workspace Content
      const contentPad = padding;
      const contentW = baseW - contentPad * 2;
      const contentH = baseH - contentPad * 2;
      const contentX = contentPad;
      const contentY = contentPad;

      ctx.save();

      // Render layouts depending on mode
      if (activeMode === 'beautifier' && mainImage) {
        const img = new Image();
        img.src = mainImage;
        await new Promise(r => img.onload = r);

        // Compute aspect scale
        const scaleVal = scale / 100;
        const imgW = contentW * scaleVal;
        const imgH = (img.height / img.width) * imgW;
        const drawX = contentX + (contentW - imgW) / 2;
        const drawY = contentY + (contentH - imgH) / 2;

        // Apply shadow
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetX = shadowBlur / 3;
        ctx.shadowOffsetY = shadowBlur / 2;

        // Draw image with rounded corners
        ctx.beginPath();
        ctx.roundRect(drawX, drawY, imgW, imgH, borderRadius);
        ctx.fillStyle = '#000000';
        ctx.fill();
        
        ctx.save();
        ctx.clip();
        ctx.shadowBlur = 0; // Disable shadow inside clipping path
        ctx.drawImage(img, drawX, drawY, imgW, imgH);
        ctx.restore();

        // Draw border if set
        if (borderWidth > 0) {
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = borderWidth;
          ctx.beginPath();
          ctx.roundRect(drawX, drawY, imgW, imgH, borderRadius);
          ctx.stroke();
        }

        // Draw Reflection below if configured
        if (reflection) {
          ctx.save();
          ctx.globalAlpha = 0.15;
          ctx.translate(0, drawY + imgH * 2);
          ctx.scale(1, -1);
          ctx.beginPath();
          ctx.roundRect(drawX, 0, imgW, imgH, borderRadius);
          ctx.clip();
          ctx.drawImage(img, drawX, 0, imgW, imgH);
          ctx.restore();
        }

      } else if (activeMode === 'browser' && mainImage) {
        const img = new Image();
        img.src = mainImage;
        await new Promise(r => img.onload = r);

        const winW = contentW * 0.9;
        const headerH = 40;
        const winH = (img.height / img.width) * winW + headerH;
        const winX = contentX + (contentW - winW) / 2;
        const winY = contentY + (contentH - winH) / 2;

        // Draw Browser Shadow
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetY = shadowBlur / 2;

        // Window Base
        ctx.fillStyle = browserTheme === 'dark' ? '#1e293b' : '#f1f5f9';
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, borderRadius);
        ctx.fill();
        ctx.shadowColor = 'rgba(0,0,0,0)'; // Reset shadow

        // Header Background
        ctx.fillStyle = browserTheme === 'dark' ? '#0f172a' : '#e2e8f0';
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, headerH, [borderRadius, borderRadius, 0, 0]);
        ctx.fill();

        // Draw Traffic light dots
        ctx.fillStyle = '#ef4444'; // Red
        ctx.beginPath();
        ctx.arc(winX + 20, winY + 20, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b'; // Yellow
        ctx.beginPath();
        ctx.arc(winX + 36, winY + 20, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#10b981'; // Green
        ctx.beginPath();
        ctx.arc(winX + 52, winY + 20, 5, 0, Math.PI * 2);
        ctx.fill();

        // URL Box
        ctx.fillStyle = browserTheme === 'dark' ? '#1e293b' : '#ffffff';
        ctx.beginPath();
        ctx.roundRect(winX + 80, winY + 8, winW - 160, 24, 6);
        ctx.fill();

        // URL Text
        ctx.fillStyle = browserTheme === 'dark' ? '#94a3b8' : '#475569';
        ctx.font = '11px sans-serif';
        ctx.fillText(browserUrl, winX + 92, winY + 24);

        // Draw Browser Content image
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(winX, winY + headerH, winW, winH - headerH, [0, 0, borderRadius, borderRadius]);
        ctx.clip();
        ctx.drawImage(img, winX, winY + headerH, winW, winH - headerH);
        ctx.restore();

      } else if (activeMode === 'device' && mainImage) {
        const img = new Image();
        img.src = mainImage;
        await new Promise(r => img.onload = r);

        if (deviceType === 'iphone') {
          // iPhone Frame dimensions
          const phoneW = 280;
          const phoneH = 570;
          const phoneX = contentX + (contentW - phoneW) / 2;
          const phoneY = contentY + (contentH - phoneH) / 2;

          // Shadow
          ctx.shadowColor = shadowColor;
          ctx.shadowBlur = shadowBlur;
          ctx.shadowOffsetY = shadowBlur / 2;

          // Outer Body
          ctx.fillStyle = deviceColor === 'silver' ? '#e2e8f0' : deviceColor === 'gold' ? '#fef08a' : '#1e293b';
          ctx.beginPath();
          ctx.roundRect(phoneX, phoneY, phoneW, phoneH, 40);
          ctx.fill();
          ctx.shadowColor = 'rgba(0,0,0,0)'; // reset

          // Bezel
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.roundRect(phoneX + 6, phoneY + 6, phoneW - 12, phoneH - 12, 35);
          ctx.fill();

          // Screen Image
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(phoneX + 12, phoneY + 12, phoneW - 24, phoneH - 24, 30);
          ctx.clip();
          ctx.drawImage(img, phoneX + 12, phoneY + 12, phoneW - 24, phoneH - 24);
          ctx.restore();

          // Dynamic Island
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.roundRect(phoneX + phoneW / 2 - 40, phoneY + 20, 80, 20, 10);
          ctx.fill();
        } else {
          // Generic Macbook/Laptop Mockup
          const lW = 550;
          const lH = 340;
          const lX = contentX + (contentW - lW) / 2;
          const lY = contentY + (contentH - lH) / 2 - 20;

          // Laptop Screen Bezel
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(lX, lY, lW, lH, 16);
          ctx.fill();

          // Screen Image
          ctx.save();
          ctx.beginPath();
          ctx.rect(lX + 12, lY + 12, lW - 24, lH - 24);
          ctx.clip();
          ctx.drawImage(img, lX + 12, lY + 12, lW - 24, lH - 24);
          ctx.restore();

          // Keyboard base
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.roundRect(lX - 40, lY + lH, lW + 80, 15, 6);
          ctx.fill();

          // Hinge notch
          ctx.fillStyle = '#475569';
          ctx.fillRect(lX + lW / 2 - 40, lY + lH, 80, 5);
        }

      } else if (activeMode === 'code') {
        // Draw beautiful code container
        const winW = contentW * 0.85;
        const winH = contentH * 0.85;
        const winX = contentX + (contentW - winW) / 2;
        const winY = contentY + (contentH - winH) / 2;

        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetY = shadowBlur / 2;

        // Base container
        ctx.fillStyle = codeTheme === 'light' ? '#f8fafc' : '#111827';
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, 12);
        ctx.fill();
        ctx.shadowColor = 'rgba(0,0,0,0)';

        // Top Header
        ctx.fillStyle = codeTheme === 'light' ? '#f1f5f9' : '#1f2937';
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, 35, [12, 12, 0, 0]);
        ctx.fill();

        // Buttons
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(winX + 18, winY + 18, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(winX + 32, winY + 18, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#10b981';
        ctx.beginPath(); ctx.arc(winX + 46, winY + 18, 5, 0, Math.PI * 2); ctx.fill();

        // Print Code text line-by-line
        ctx.fillStyle = codeTheme === 'light' ? '#334155' : '#e2e8f0';
        ctx.font = `${codeFontSize}px monospace`;
        const lines = codeText.split('\n');
        let textY = winY + 65;
        lines.forEach((line, index) => {
          if (codeLineNumbers) {
            ctx.fillStyle = codeTheme === 'light' ? '#94a3b8' : '#4b5563';
            ctx.fillText(String(index + 1).padStart(2, ' '), winX + 15, textY);
          }
          ctx.fillStyle = codeTheme === 'light' ? '#0f172a' : '#f8fafc';
          // Draw plain tokens
          ctx.fillText(line, winX + 50, textY);
          textY += codeFontSize + 6;
        });

      } else if (activeMode === 'social') {
        const postW = 550;
        const postH = 400;
        const postX = contentX + (contentW - postW) / 2;
        const postY = contentY + (contentH - postH) / 2;

        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetY = shadowBlur / 2;

        // Post Box base
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(postX, postY, postW, postH, 16);
        ctx.fill();
        ctx.shadowColor = 'rgba(0,0,0,0)';

        // Profile Avatar
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(postX + 40, postY + 45, 20, 0, Math.PI * 2);
        ctx.fill();

        // Profile text
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(socialName, postX + 72, postY + 38);

        ctx.fillStyle = '#64748b';
        ctx.font = '13px sans-serif';
        ctx.fillText(socialHandle, postX + 72, postY + 54);

        // Body Text
        ctx.fillStyle = '#1e293b';
        ctx.font = '14px sans-serif';
        // Wrap text simply
        const words = socialText.split(' ');
        let currentLine = '';
        let lineY = postY + 95;
        words.forEach(w => {
          const testLine = currentLine + w + ' ';
          if (ctx.measureText(testLine).width > postW - 60) {
            ctx.fillText(currentLine, postX + 24, lineY);
            currentLine = w + ' ';
            lineY += 20;
          } else {
            currentLine = testLine;
          }
        });
        ctx.fillText(currentLine, postX + 24, lineY);

        // Action Metrics
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(postX + 20, postY + postH - 45);
        ctx.lineTo(postX + postW - 20, postY + postH - 45);
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.font = '12px sans-serif';
        ctx.fillText(`💬 52     🔁 ${socialReposts}     ❤️ ${socialLikes}     📤 Share`, postX + 30, postY + postH - 20);

      } else if (activeMode === 'comparison' && mainImage && afterImage) {
        const beforeImg = new Image();
        beforeImg.src = mainImage;
        await new Promise(r => beforeImg.onload = r);

        const afterImg = new Image();
        afterImg.src = afterImage;
        await new Promise(r => afterImg.onload = r);

        // Drawing dimensions
        const dW = contentW * 0.9;
        const dH = contentH * 0.9;
        const dX = contentX + (contentW - dW) / 2;
        const dY = contentY + (contentH - dH) / 2;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(dX, dY, dW, dH, borderRadius);
        ctx.clip();

        // Draw Before (Left side)
        ctx.drawImage(beforeImg, dX, dY, dW, dH);

        // Draw After (Right side clipped)
        ctx.save();
        ctx.beginPath();
        ctx.rect(dX + dW * (comparisonSplit / 100), dY, dW * (1 - comparisonSplit / 100), dH);
        ctx.clip();
        ctx.drawImage(afterImg, dX, dY, dW, dH);
        ctx.restore();

        // Draw split slider bar
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(dX + dW * (comparisonSplit / 100), dY);
        ctx.lineTo(dX + dW * (comparisonSplit / 100), dY + dH);
        ctx.stroke();

        // Slider Handle
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(dX + dW * (comparisonSplit / 100), dY + dH / 2, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      ctx.restore();

      // 4. Draw Overlay Assets
      assets.forEach(asset => {
        const aX = (asset.x / 100) * baseW;
        const aY = (asset.y / 100) * baseH;
        
        ctx.save();
        ctx.translate(aX, aY);
        ctx.rotate((asset.rotation * Math.PI) / 180);

        if (asset.type === 'text') {
          ctx.fillStyle = asset.color;
          ctx.font = `bold ${asset.size}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(asset.content, 0, 0);
        } else if (asset.type === 'circle') {
          ctx.strokeStyle = asset.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, asset.size / 2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (asset.type === 'square') {
          ctx.strokeStyle = asset.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(-asset.size / 2, -asset.size / 2, asset.size, asset.size, 6);
          ctx.stroke();
        } else {
          // Emoji/Sticker
          ctx.font = `${asset.size}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(asset.content, 0, 0);
        }

        ctx.restore();
      });

      resolve(canvas);
    });
  };

  const handleExport = async () => {
    setExporting(true);
    setStatus(null);
    try {
      const scaleFactor = exportResolution;
      const exportCanvas = await drawExporterCanvas(scaleFactor);

      if (exportFormat === 'pdf') {
        const { jsPDF } = await import('jspdf');
        const pdf = new jsPDF({
          orientation: exportCanvas.width > exportCanvas.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [exportCanvas.width, exportCanvas.height]
        });
        const imgData = exportCanvas.toDataURL('image/png');
        pdf.addImage(imgData, 'PNG', 0, 0, exportCanvas.width, exportCanvas.height);
        pdf.save(sanitizeDownloadFilename('screenshot-mockup.pdf', 'mockup.pdf'));
        setStatus(successStatus('PDF exported successfully!'));
      } else {
        // Image export
        const mime = exportFormat === 'webp' ? 'image/webp' : exportFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
        exportCanvas.toBlob(blob => {
          if (blob) {
            triggerDownload(blob, sanitizeDownloadFilename(`mockup-design.${exportFormat}`, `mockup.${exportFormat}`));
            setStatus(successStatus(`Image exported in ${exportFormat.toUpperCase()} successfully!`));
            onResultChange?.({
              title: `${tool.name} output`,
              outputFormat: exportFormat,
              modeLabel: activeMode,
              outputCount: 1,
              statusLabel: 'ready'
            });
          }
        }, mime, 0.95);
      }
    } catch (err) {
      setStatus(errorStatus(err instanceof Error ? err.message : 'Could not compile mockup image'));
    } finally {
      setExporting(false);
    }
  };

  // Batch Zip Mockups
  const handleBatchZipExport = async () => {
    if (!mainImage) {
      setStatus(errorStatus('No main screenshot loaded to package.'));
      return;
    }
    setExporting(true);
    try {
      const zip = new JSZip();
      
      // Render standard social batch targets
      const targets = [
        { name: 'instagram-feed', scale: 1 },
        { name: 'twitter-card', scale: 2 },
        { name: 'linkedin-showcase', scale: 2 }
      ];

      for (const t of targets) {
        const canvas = await drawExporterCanvas(t.scale);
        const dataUrl = canvas.toDataURL('image/png').split(',')[1];
        zip.file(`${t.name}.png`, dataUrl, { base64: true });
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      triggerDownload(zipBlob, sanitizeDownloadFilename('mockup-suite-pack.zip', 'batch-mockups.zip'));
      setStatus(successStatus('ZIP Batch mockups generated successfully!'));
    } catch (e) {
      setStatus(errorStatus('Could not package ZIP folder.'));
    } finally {
      setExporting(false);
    }
  };

  // Contrast checking utility
  const textReadabilityScore = useMemo(() => {
    if (activeMode !== 'youtube') return null;
    const len = ytTitle.length;
    if (len < 10) return { score: 95, label: 'Excellent Readable Text', color: 'text-green-400' };
    if (len < 50) return { score: 85, label: 'Very Good Readability', color: 'text-emerald-400' };
    if (len < 90) return { score: 65, label: 'Average (Text is a bit dense)', color: 'text-yellow-400' };
    return { score: 40, label: 'Poor (Text might wrap or crop on feed)', color: 'text-red-400' };
  }, [ytTitle, activeMode]);

  return (
    <div className="flex flex-col xl:flex-row gap-6 w-full min-h-[700px] text-slate-100">
      
      {/* ─── LEFT SIDEBAR: CONTROL DESK ──────────────────────────────────────── */}
      <div className="w-full xl:w-96 flex flex-col gap-5 p-5 bg-slate-900 rounded-xl border border-slate-800 backdrop-blur-md">
        
        {/* Workspace Mode Selection */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Editor Workspace Mode</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'beautifier', label: 'Beautify', icon: Paintbrush },
              { id: 'browser', label: 'Browser', icon: Monitor },
              { id: 'device', label: 'Device', icon: Smartphone },
              { id: 'code', label: 'Code', icon: FileCode2 },
              { id: 'social', label: 'Social', icon: Share2 },
              { id: 'youtube', label: 'YouTube', icon: Tv },
              { id: 'comparison', label: 'Split', icon: ArrowLeftRight },
              { id: 'store', label: 'App Store', icon: MonitorCheck }
            ].map(m => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => { setActiveMode(m.id as any); captureState(); }}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-lg text-xs font-medium border transition ${
                    activeMode === m.id 
                      ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' 
                      : 'bg-slate-800/40 border-slate-700/50 hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <hr className="border-slate-800" />

        {/* Global Canvas Styles */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Canvas & Styles</h3>
          
          {/* Background Pickers */}
          <div>
            <label className="block text-xs text-slate-400 mb-2.5">Background Style</label>
            <div className="grid grid-cols-4 gap-1.5 mb-3">
              {['solid', 'gradient', 'mesh', 'blur'].map(t => (
                <button
                  key={t}
                  onClick={() => { setBgType(t as any); captureState(); }}
                  className={`py-1 px-1.5 rounded text-xs capitalize ${
                    bgType === t ? 'bg-indigo-600 text-white font-medium' : 'bg-slate-800 text-slate-400 hover:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {bgType === 'solid' && (
              <input aria-label="Background color" 
                type="color" 
                value={solidColor}
                onChange={e => { setSolidColor(e.target.value); captureState(); }}
                className="w-full h-8 bg-transparent border border-slate-700 rounded cursor-pointer"
              />
            )}

            {bgType === 'gradient' && (
              <div className="flex gap-2">
                <input aria-label="Gradient start color" 
                  type="color" 
                  value={gradient1}
                  onChange={e => { setGradient1(e.target.value); captureState(); }}
                  className="w-1/2 h-8 bg-transparent border border-slate-700 rounded cursor-pointer"
                />
                <input aria-label="Gradient end color" 
                  type="color" 
                  value={gradient2}
                  onChange={e => { setGradient2(e.target.value); captureState(); }}
                  className="w-1/2 h-8 bg-transparent border border-slate-700 rounded cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Padding / Radius Sliders */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Canvas Padding</span>
                <span>{padding}px</span>
              </div>
              <input aria-label="Canvas Padding" 
                type="range" min="10" max="120" value={padding} 
                onChange={e => setPadding(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Border Radius</span>
                <span>{borderRadius}px</span>
              </div>
              <input aria-label="Border Radius" 
                type="range" min="0" max="50" value={borderRadius} 
                onChange={e => setBorderRadius(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Shadow Blur</span>
                <span>{shadowBlur}px</span>
              </div>
              <input aria-label="Shadow Blur" 
                type="range" min="0" max="60" value={shadowBlur} 
                onChange={e => setShadowBlur(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-800" />

        {/* Dynamic Context Settings depending on activeMode */}
        <div className="space-y-4 flex-1">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Mode Parameters</h3>

          {activeMode === 'beautifier' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Reflection Effect</span>
                <input aria-label="Reflection Effect" 
                  type="checkbox" checked={reflection} 
                  onChange={e => { setReflection(e.target.checked); captureState(); }}
                  className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 bg-slate-800 border-slate-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Graphic Zoom Scale</span>
                  <span>{scale}%</span>
                </div>
                <input aria-label="Graphic Zoom Scale" 
                  type="range" min="50" max="150" value={scale} 
                  onChange={e => setScale(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>
            </div>
          )}

          {activeMode === 'browser' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Frame Type</label>
                <select aria-label="Frame Type" 
                  value={frameType} 
                  onChange={e => { setFrameType(e.target.value as any); captureState(); }}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-200"
                >
                  <option value="chrome">Google Chrome</option>
                  <option value="safari">Apple Safari</option>
                  <option value="firefox">Mozilla Firefox</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Address Bar URL</label>
                <input aria-label="Address Bar URL" 
                  type="text" value={browserUrl} 
                  onChange={e => setBrowserUrl(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Window Theme</label>
                <div className="grid grid-cols-2 gap-2">
                  {['dark', 'light'].map(t => (
                    <button
                      key={t}
                      onClick={() => { setBrowserTheme(t as any); captureState(); }}
                      className={`py-1.5 rounded text-xs capitalize ${
                        browserTheme === t ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeMode === 'device' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Select Device Model</label>
                <select aria-label="Select Device Model" 
                  value={deviceType} 
                  onChange={e => { setDeviceType(e.target.value as any); captureState(); }}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-200"
                >
                  <option value="iphone">iPhone 15 Pro</option>
                  <option value="macbook">MacBook Pro</option>
                  <option value="ipad">iPad Pro</option>
                  <option value="imac">iMac 24</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Device Tint Color</label>
                <select aria-label="Device Tint Color" 
                  value={deviceColor} 
                  onChange={e => { setDeviceColor(e.target.value as any); captureState(); }}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-xs text-slate-200"
                >
                  <option value="spacegray">Space Gray / Black</option>
                  <option value="silver">Silver</option>
                  <option value="gold">Titanium Gold</option>
                </select>
              </div>
            </div>
          )}

          {activeMode === 'code' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Source Code</label>
                <textarea 
                  value={codeText} 
                  onChange={e => setCodeText(e.target.value)}
                  rows={6}
                  className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-xs font-mono text-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Font Size</label>
                  <input aria-label="Font Size" 
                    type="number" placeholder="0" value={codeFontSize === 0 ? '' : codeFontSize} 
                    onChange={e => setCodeFontSize(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                  />
                </div>

                <div className="flex items-center justify-between pt-5">
                  <span className="text-xs text-slate-400">Lines</span>
                  <input aria-label="Show line numbers" 
                    type="checkbox" checked={codeLineNumbers} 
                    onChange={e => { setCodeLineNumbers(e.target.checked); captureState(); }}
                    className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4 bg-slate-800 border-slate-700"
                  />
                </div>
              </div>
            </div>
          )}

          {activeMode === 'social' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Poster Display Name</label>
                <input aria-label="Poster Display Name" 
                  type="text" value={socialName} 
                  onChange={e => setSocialName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">User Handle</label>
                <input aria-label="User Handle" 
                  type="text" value={socialHandle} 
                  onChange={e => setSocialHandle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Post Content</label>
                <textarea 
                  value={socialText} 
                  onChange={e => setSocialText(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-800 border border-slate-700 rounded p-2 text-xs text-slate-200"
                />
              </div>
            </div>
          )}

          {activeMode === 'youtube' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Video Title</label>
                <input aria-label="Video Title" 
                  type="text" value={ytTitle} 
                  onChange={e => setYtTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Channel Name</label>
                <input aria-label="Channel Name" 
                  type="text" value={ytChannel} 
                  onChange={e => setYtChannel(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>

              {textReadabilityScore && (
                <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-700">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Title Readability Score</span>
                    <span className={textReadabilityScore.color}>{textReadabilityScore.score}%</span>
                  </div>
                  <div className="text-[11px] text-slate-400">{textReadabilityScore.label}</div>
                </div>
              )}
            </div>
          )}

          {activeMode === 'comparison' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-2">Upload &quot;After&quot; Image</label>
                <div 
                  onClick={() => afterFileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, true)}
                  className="border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-lg p-4 text-center cursor-pointer transition bg-slate-800/40"
                >
                  {afterImage ? (
                    <div className="flex items-center justify-center gap-2 text-xs text-indigo-400">
                      <ImageIcon className="h-4 w-4" />
                      <span>Loaded After Image</span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400">
                      Drag or click to upload
                    </div>
                  )}
                </div>
                <input 
                  ref={afterFileInputRef} type="file" accept="image/*" className="hidden" 
                  onChange={(e) => handleFileChange(e, true)}
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Comparison Split</span>
                  <span>{comparisonSplit}%</span>
                </div>
                <input aria-label="Comparison Split" 
                  type="range" min="5" max="95" value={comparisonSplit} 
                  onChange={e => setComparisonSplit(Number(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>
            </div>
          )}
        </div>

        <hr className="border-slate-800" />

        {/* Action presets selector */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Action Presets</label>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'beautifier-mesh', label: 'Mesh' },
              { id: 'chrome-mockup', label: 'Chrome' },
              { id: 'device-iphone', label: 'iPhone' },
              { id: 'code-carbon', label: 'Carbon' }
            ].map(p => (
              <button
                key={p.id}
                onClick={() => applyPresetConfig(p.id)}
                className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 py-1 px-2.5 rounded border border-slate-700/50"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* ─── RIGHT WORKSPACE & PREVIEW AREA ───────────────────────────────────── */}
      <div className="flex-1 flex flex-col gap-5">
        
        {/* Status Notification Panel */}
        {status && (
          <div className={`p-4 rounded-xl border flex items-center justify-between ${
            status.type === 'success' ? 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300' : 'bg-rose-950/40 border-rose-900/60 text-rose-300'
          }`}>
            <div className="flex items-center gap-2.5 text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>{status.message}</span>
            </div>
            <button onClick={() => setStatus(null)} className="text-slate-400 hover:text-slate-300 text-xs">Dismiss</button>
          </div>
        )}

        {/* Top Control Bar */}
        <div className="flex items-center justify-between p-4 bg-slate-900 rounded-xl border border-slate-800 backdrop-blur-md">
          <div className="flex items-center gap-3">
            {/* Undo/Redo Buttons */}
            <button 
              disabled={historyIndex <= 0}
              onClick={undo}
              className="p-2 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 transition"
              aria-label="Undo last modification"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button 
              disabled={historyIndex >= history.length - 1}
              onClick={redo}
              className="p-2 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 transition"
              aria-label="Redo modification"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <select aria-label="Export format" 
              value={exportFormat} 
              onChange={e => setExportFormat(e.target.value as any)}
              className="bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="png">PNG Format</option>
              <option value="webp">WEBP Format</option>
              <option value="jpeg">JPEG Format</option>
              <option value="pdf">PDF Document</option>
            </select>

            <select aria-label="Export resolution" 
              value={exportResolution} 
              onChange={e => setExportResolution(Number(e.target.value))}
              className="bg-slate-800 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="1">1x Speed</option>
              <option value="2">2x HD</option>
              <option value="3">3x Ultra HD</option>
            </select>

            <button
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 text-white text-xs font-semibold py-1.5 px-4 rounded transition"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting ? 'Exporting...' : 'Export Output'}</span>
            </button>

            <button
              onClick={handleBatchZipExport}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold py-1.5 px-4 rounded transition border border-slate-700/50"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Social Batch ZIP</span>
            </button>
          </div>
        </div>

        {/* Live Canvas Interactive Preview Workspace */}
        <div 
          ref={previewContainerRef}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, false)}
          className="relative overflow-hidden flex items-center justify-center p-8 bg-slate-950 rounded-xl border border-slate-850 min-h-[500px]"
          style={{
            background: bgType === 'solid' ? solidColor : bgType === 'gradient' ? `linear-gradient(135deg, ${gradient1}, ${gradient2})` : undefined
          }}
        >
          {/* Mesh Overlay graphics when selected */}
          {bgType === 'mesh' && (
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute w-[500px] h-[500px] rounded-full bg-pink-500/30 blur-[100px] -top-20 -left-20" />
              <div className="absolute w-[600px] h-[600px] rounded-full bg-indigo-500/30 blur-[120px] -bottom-20 -right-20" />
            </div>
          )}

          {/* Canvas Render Frame */}
          <div 
            className="relative flex items-center justify-center transition-all duration-300 shadow-2xl max-w-full"
            style={{
              padding: `${padding / 2.5}px`,
            }}
          >
            {activeMode === 'beautifier' && mainImage && (
              <img 
                src={mainImage} 
                alt="Live Preview" 
                className="max-h-[450px] object-contain transition-all duration-200"
                style={{
                  borderRadius: `${borderRadius}px`,
                  boxShadow: `0 20px ${shadowBlur}px ${shadowColor}`,
                  transform: `scale(${scale / 100}) rotate(${rotation}deg)`
                }}
              />
            )}

            {activeMode === 'browser' && mainImage && (
              <div 
                className={`w-[600px] max-w-full rounded-xl overflow-hidden border transition ${
                  browserTheme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-300'
                }`}
                style={{
                  boxShadow: `0 20px ${shadowBlur}px ${shadowColor}`,
                }}
              >
                {/* Simulated Address Header */}
                <div className={`flex items-center gap-3 px-4 py-2.5 ${
                  browserTheme === 'dark' ? 'bg-slate-950' : 'bg-slate-200'
                }`}>
                  <div className="flex gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-rose-500" />
                    <span className="w-3 h-3 rounded-full bg-amber-500" />
                    <span className="w-3 h-3 rounded-full bg-emerald-500" />
                  </div>
                  <div className={`flex-1 mx-8 py-0.5 px-3 rounded text-[11px] text-center ${
                    browserTheme === 'dark' ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-600'
                  }`}>
                    {browserUrl}
                  </div>
                </div>
                {/* Content */}
                <img src={mainImage} alt="Browser display" className="w-full object-cover" />
              </div>
            )}

            {activeMode === 'device' && mainImage && (
              <div 
                className="relative transition-all duration-300 flex items-center justify-center"
                style={{
                  boxShadow: `0 20px ${shadowBlur}px ${shadowColor}`,
                }}
              >
                {deviceType === 'iphone' ? (
                  <div className="w-[280px] h-[570px] rounded-[40px] bg-slate-900 p-3 border-4 border-slate-800 relative">
                    <div className="absolute top-5 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-full z-20 flex items-center justify-center text-[10px] text-slate-500" />
                    <div className="w-full h-full rounded-[30px] overflow-hidden bg-slate-950 z-10">
                      <img src={mainImage} alt="iPhone mock" className="w-full h-full object-cover" />
                    </div>
                  </div>
                ) : (
                  <div className="w-[500px] border-8 border-slate-800 rounded-lg overflow-hidden bg-slate-950">
                    <img src={mainImage} alt="Macbook mock" className="w-full object-cover" />
                  </div>
                )}
              </div>
            )}

            {activeMode === 'code' && (
              <div 
                className={`w-[500px] max-w-full rounded-xl overflow-hidden font-mono p-4 text-xs transition border ${
                  codeTheme === 'light' ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-slate-950 border-slate-850 text-slate-100'
                }`}
                style={{
                  boxShadow: `0 20px ${shadowBlur}px ${shadowColor}`,
                }}
              >
                {/* Traffic buttons */}
                <div className="flex gap-1.5 mb-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                </div>
                <pre className="whitespace-pre-wrap leading-relaxed">
                  {codeText}
                </pre>
              </div>
            )}

            {activeMode === 'social' && (
              <div 
                className="w-[500px] max-w-full bg-white text-slate-900 p-5 rounded-2xl border border-slate-200/80 shadow-xl"
                style={{
                  boxShadow: `0 20px ${shadowBlur}px ${shadowColor}`,
                }}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-500">
                    {socialName.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-sm">{socialName}</div>
                    <div className="text-xs text-slate-500">{socialHandle}</div>
                  </div>
                </div>
                <div className="text-sm mb-4 leading-relaxed">{socialText}</div>
                {mainImage && (
                  <div className="rounded-xl overflow-hidden border border-slate-100">
                    <img src={mainImage} alt="Social upload" className="w-full object-cover max-h-[220px]" />
                  </div>
                )}
                <div className="flex justify-between text-slate-400 text-xs mt-4 pt-3 border-t border-slate-100">
                  <span>💬 12</span>
                  <span>🔁 {socialReposts}</span>
                  <span>❤️ {socialLikes}</span>
                </div>
              </div>
            )}

            {activeMode === 'youtube' && mainImage && (
              <div 
                className="w-[520px] max-w-full bg-slate-950 rounded-xl overflow-hidden shadow-2xl border border-slate-800"
                style={{
                  boxShadow: `0 20px ${shadowBlur}px ${shadowColor}`,
                }}
              >
                <div className="relative aspect-video bg-slate-900">
                  <img src={mainImage} alt="YT Thumbnail preview" className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[10px] font-mono text-white">
                    {ytDuration}
                  </span>
                </div>
                <div className="p-4 flex gap-3 bg-slate-900">
                  <div className="w-9 h-9 rounded-full bg-slate-700 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm text-slate-100 leading-snug line-clamp-2">{ytTitle}</h4>
                    <p className="text-xs text-slate-400 mt-1">{ytChannel}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{ytViews} • 2 hours ago</p>
                  </div>
                </div>
              </div>
            )}

            {activeMode === 'comparison' && mainImage && afterImage && (
              <div 
                className="relative overflow-hidden w-[500px] max-w-full aspect-video rounded-xl shadow-2xl border border-slate-800"
                style={{
                  boxShadow: `0 20px ${shadowBlur}px ${shadowColor}`,
                }}
              >
                {/* Before Image */}
                <img src={mainImage} alt="Before" className="absolute inset-0 w-full h-full object-cover" />
                
                {/* After Image split */}
                <div 
                  className="absolute inset-y-0 right-0 overflow-hidden"
                  style={{
                    left: `${comparisonSplit}%`
                  }}
                >
                  <img 
                    src={afterImage} 
                    alt="After" 
                    className="absolute inset-0 w-[500px] h-full object-cover max-w-none"
                    style={{
                      transform: `translateX(-${comparisonSplit}%)`
                    }}
                  />
                </div>

                {/* Slider splitter */}
                <div 
                  className="absolute inset-y-0 w-1 bg-white cursor-ew-resize flex items-center justify-center"
                  style={{
                    left: `${comparisonSplit}%`
                  }}
                >
                  <div className="w-8 h-8 rounded-full bg-white shadow-lg border border-slate-200 flex items-center justify-center text-slate-800 font-bold text-xs select-none">
                    ↔️
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Interactive Drag Drop Zone if no image is uploaded */}
          {!mainImage && (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="absolute inset-4 rounded-xl border-2 border-dashed border-slate-700 flex flex-col items-center justify-center p-8 bg-slate-900 backdrop-blur-sm cursor-pointer hover:border-indigo-500 transition text-center"
            >
              <ImageIcon className="h-10 w-10 text-slate-500 mb-3" />
              <p className="text-sm font-semibold text-slate-200">Drag & Drop Screenshot here</p>
              <p className="text-xs text-slate-400 mt-1.5">or press Ctrl+V to paste from clipboard</p>
              <button className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded text-xs hover:bg-indigo-500 transition">
                Select File
              </button>
            </div>
          )}

          {/* Hidden File Picker */}
          <input 
            ref={fileInputRef} type="file" accept="image/*" className="hidden" 
            onChange={(e) => handleFileChange(e, false)}
          />

        </div>

        {/* Bottom Metadata & Workspace Info card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Input Details</h4>
            <div className="text-xs space-y-1 text-slate-300">
              <p>Type: <span className="text-indigo-400 capitalize">{activeMode} template</span></p>
              <p>Clipboard pasting: <span className="text-emerald-400 font-medium">Ready</span></p>
              <p>Resolution: <span className="text-slate-400">1200 x 800 (Base aspect scale)</span></p>
            </div>
          </div>

          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Asset Library</h4>
              <p className="text-xs text-slate-500">Overlay stickers and texts onto mockup</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => addAsset('text', 'Mock Text')}
                className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1.5 text-slate-300 border border-slate-700/50"
              >
                <Type className="h-3.5 w-3.5" />
                <span>Text</span>
              </button>
              <button 
                onClick={() => addAsset('sticker', '⚡️')}
                className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-xs flex items-center gap-1.5 text-slate-300 border border-slate-700/50"
              >
                <Sparkle className="h-3.5 w-3.5" />
                <span>Sticker</span>
              </button>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
