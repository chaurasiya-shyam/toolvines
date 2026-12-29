import { announceSavedFile } from '@/lib/files/hand-off';
import { sanitizeDownloadFilename } from '@/lib/validation';

export function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return '0 B';
  }

  const base = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(base)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(base, index)).toFixed(1))} ${sizes[index]}`;
}

export function formatPercentChange(nextValue: number, previousValue: number): string {
  if (previousValue === 0) {
    return '0%';
  }

  const percent = ((nextValue - previousValue) / previousValue) * 100;
  return `${percent > 0 ? '+' : ''}${percent.toFixed(1)}%`;
}

import { toast } from '@/lib/toast';

const MIME_MAP: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'application/zip': 'zip',
  'text/csv': 'csv',
  'text/plain': 'txt',
  'application/json': 'json',
  'text/xml': 'xml',
  'application/xml': 'xml',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/rtf': 'rtf',
  'text/rtf': 'rtf',
};

const exportedNames = new Set<string>();

function resolveDuplicateFilename(filename: string): string {
  if (!exportedNames.has(filename)) {
    exportedNames.add(filename);
    return filename;
  }

  const dotIndex = filename.lastIndexOf('.');
  const base = dotIndex === -1 ? filename : filename.slice(0, dotIndex);
  const ext = dotIndex === -1 ? '' : filename.slice(dotIndex);

  let counter = 1;
  let nextName = `${base}_${counter}${ext}`;
  while (exportedNames.has(nextName)) {
    counter++;
    nextName = `${base}_${counter}${ext}`;
  }
  exportedNames.add(nextName);
  return nextName;
}

export interface ExportOutputFileOptions {
  blob: Blob;
  filename: string;
  mimeType?: string;
  category?: string;
  onRetry?: () => void;
}

export function exportOutputFile(options: ExportOutputFileOptions) {
  const { blob, filename, mimeType, onRetry } = options;

  if (!(blob instanceof Blob) || blob.size <= 0) {
    const errorMsg = 'Download payload is empty.';
    toast.error(errorMsg);
    if (onRetry) {
      toast.warning('Click download to retry processing.');
    }
    throw new Error(errorMsg);
  }

  let safeName = sanitizeDownloadFilename(filename, 'download.bin');

  if (mimeType) {
    const expectedExt = MIME_MAP[mimeType.toLowerCase()];
    if (expectedExt) {
      const dotIndex = safeName.lastIndexOf('.');
      const currentExt = dotIndex === -1 ? '' : safeName.slice(dotIndex + 1).toLowerCase();
      if (currentExt !== expectedExt) {
        safeName = `${safeName}.${expectedExt}`;
      }
    }
  }

  // Ensure .pdf extension for PDF files if not already present
  if (blob.type === 'application/pdf') {
    if (!safeName.toLowerCase().endsWith('.pdf')) {
      console.warn('[exportOutputFile] PDF file missing .pdf extension, adding it');
      safeName = `${safeName}.pdf`;
    }
  }

  const finalName = resolveDuplicateFilename(safeName);

  try {
    // Use the blob directly without re-wrapping to preserve proper download handling
    const url = URL.createObjectURL(blob);
    
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = finalName;
    anchor.setAttribute('download', finalName);
    anchor.style.cssText = 'display: none;';
    
    document.body.appendChild(anchor);
    anchor.click();
    
    // Clean up
    window.setTimeout(() => {
      if (anchor.parentNode) {
        document.body.removeChild(anchor);
      }
    }, 1000);
    
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 40000);

    if (!announceSavedFile(blob, finalName)) toast.success(`Saved ${finalName}`);
  } catch (err: any) {
    const errorMsg = `Export failed: ${err.message || 'Unknown error'}`;
    toast.error(errorMsg);
    throw err;
  }
}

export function triggerDownload(blob: Blob, filename: string) {
  exportOutputFile({ blob, filename });
}
