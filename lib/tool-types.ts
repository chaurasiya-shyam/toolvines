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
  format?: 'jpeg' | 'png' | 'webp';
  universalFormat?: 'jpeg' | 'png' | 'webp' | 'avif' | 'bmp' | 'tiff';
  quality?: number;
  notes?: string;
  country?: string;
  to?: string;
  from?: string;
  isFallback?: boolean;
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
