/**
 * Carries a finished file from one tool to the next without saving it anywhere.
 * It lives in this page's memory only: a reload or a closed tab forgets it.
 */
export const FILE_SAVED_EVENT = 'tv-file-saved';

let waiting: File | null = null;

/** Returns true when the page shows its own "Saved" message for this file. */
export function announceSavedFile(blob: Blob, name: string): boolean {
  if (typeof window === 'undefined') return false;
  const file = new File([blob], name, { type: blob.type });
  return !window.dispatchEvent(new CustomEvent<File>(FILE_SAVED_EVENT, { detail: file, cancelable: true }));
}

/** Called when the visitor picks a next tool for the file they just saved. */
export function handFileOver(file: File): void {
  waiting = file;
}

/** The next tool takes the file once. A file the tool cannot open is dropped. */
export function takeHandedFile(accepts: (file: File) => boolean): File | null {
  const file = waiting;
  waiting = null;
  return file && accepts(file) ? file : null;
}

export type NextStep = { toolId: string; label: string };

const IMAGE_STEPS: NextStep[] = [
  { toolId: 'image-compressor', label: 'Make it smaller' },
  { toolId: 'image-resizer', label: 'Resize' },
  { toolId: 'image-cropper', label: 'Crop' },
  { toolId: 'annotate-image', label: 'Add arrows or text' },
  { toolId: 'image-to-pdf', label: 'Turn into PDF' },
];

const PDF_STEPS: NextStep[] = [
  { toolId: 'pdf-compressor', label: 'Make it smaller' },
  { toolId: 'pdf-merger', label: 'Join with another PDF' },
  { toolId: 'pdf-signer', label: 'Sign' },
  { toolId: 'pdf-page-numbering', label: 'Add page numbers' },
  { toolId: 'pdf-protector', label: 'Lock with a password' },
];

export function nextStepsFor(file: File, currentToolId: string): NextStep[] {
  const steps = /^image\/(png|jpeg|webp)$/.test(file.type) ? IMAGE_STEPS
    : file.type === 'application/pdf' && currentToolId !== 'pdf-protector' ? PDF_STEPS
    : [];
  return steps.filter((step) => step.toolId !== currentToolId).slice(0, 4);
}
