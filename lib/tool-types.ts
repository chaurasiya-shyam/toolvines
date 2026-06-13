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
