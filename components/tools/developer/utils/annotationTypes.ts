export interface Shape {
  id: string;
  type: 'rectangle' | 'circle' | 'triangle' | 'polygon' | 'line' | 'point' | 'freehand' | 'arrow' | 'text';
  text?: string;
  points: number[];
  categoryId: string;
  confidence?: number;
  tags?: string[];
  notes?: string;
  visible?: boolean;
  locked?: boolean;
  rotation?: number;
  metadata?: Record<string, any>;
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface CustomFieldSchema {
  key: string;
  label: string;
  type: 'text' | 'boolean';
}

export const DEFAULT_BACKDROP = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'><rect width='800' height='600' fill='%23f8fafc'/></svg>";

// Utility helper to truncate long filenames from middle/end
export function truncateFilename(name: string, maxLength = 24) {
  if (!name) return '';
  if (name.length <= maxLength) return name;
  const extIndex = name.lastIndexOf('.');
  if (extIndex === -1) return name.substring(0, maxLength - 3) + '...';
  const extension = name.substring(extIndex);
  const baseName = name.substring(0, extIndex);
  const charsToShow = maxLength - extension.length - 3;
  if (charsToShow <= 0) return name.substring(0, maxLength - 3) + '...';
  return baseName.substring(0, charsToShow) + '...' + extension;
}

// Utility helper to convert hex colors to RGBA translucent values
export function hexToRgba(hex: string, alpha = 1) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// IndexedDB helpers for persisting page image blobs
const IDB_DB_NAME = 'annotationTool';
const IDB_STORE = 'sessionImages';
const IDB_KEY = 'pages';

function openAnnotationDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = (e: any) => {
      const db = e.target.result as IDBDatabase;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = (e: any) => resolve(e.target.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveSessionImages(pages: string[]): Promise<void> {
  try {
    const db = await openAnnotationDB();
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(pages, IDB_KEY);
    return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
  } catch {}
}

export async function loadSessionImages(): Promise<string[] | null> {
  try {
    const db = await openAnnotationDB();
    const tx = db.transaction(IDB_STORE, 'readonly');
    return new Promise((res, rej) => {
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => res(req.result as string[] | null);
      req.onerror = () => rej(req.error);
    });
  } catch { return null; }
}

const PDF_JS_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDF_JS_WORKER_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

export async function loadPdfJs() {
  if (typeof window === 'undefined') return null;
  const win = window as any;
  if (win.pdfjsLib) {
    return win.pdfjsLib;
  }

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${PDF_JS_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load PDF engine.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = PDF_JS_SRC;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load PDF engine.'));
    document.head.appendChild(script);
  });

  const pdfjs = win.pdfjsLib as any;
  if (!pdfjs) {
    throw new Error('Could not initialize PDF rendering engine.');
  }

  pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_SRC;
  return pdfjs;
}
