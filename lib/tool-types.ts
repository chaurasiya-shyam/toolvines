export type ProcessingState = 'idle' | 'loading' | 'success' | 'error';

export type PdfFileItem = {
  id: string;
  file: File;
};

export type ImageProcessResult = {
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
};

export type CopyState = {
  copied: boolean;
  copy: (value: string) => Promise<void>;
};

export type ToolAssistantSuggestion = {
  width?: number;
  height?: number;
  maxKb?: number;
  format?: 'jpeg' | 'png' | 'webp' | 'mp4' | 'webm' | 'gif' | 'mov' | 'mkv' | 'mp3' | 'wav' | 'm4a' | 'ogg';
  universalFormat?: 'jpeg' | 'png' | 'webp' | 'avif' | 'bmp' | 'tiff';
  quality?: number;
  notes?: string;
  country?: string;
  to?: string;
  from?: string;
  isFallback?: boolean;

  // PDF & general properties
  compressLevel?: 'low' | 'medium' | 'high' | 'custom';
  pageRange?: string;
  rotation?: number;
  password?: string;
  watermarkText?: string;
  watermarkColor?: string;
  watermarkSize?: number;
  watermarkOpacity?: number;
  watermarkPosition?: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | 'center';
  pageNumberFormat?: string;
  signatureText?: string;
  ocrLanguage?: string;

  // Image editing specifics
  aspectRatio?: string;

  // Metadata/Palette search queries
  searchQuery?: string;
  colorCount?: number;
};

export type ToolPreset = {
  id: string;
  label: string;
  description: string;
  suggestion: ToolAssistantSuggestion;
};

export type ToolResultSummary = {
  title: string;
  inputSizeBytes?: number;
  outputSizeBytes?: number;
  inputDimensions?: string;
  outputDimensions?: string;
  percentSaved?: number;
  outputFormat?: string;
  modeLabel?: string;
  targetLabel?: string;
  statusLabel?: string;
  status?: 'success' | 'error';
  outputCount?: number;
};
