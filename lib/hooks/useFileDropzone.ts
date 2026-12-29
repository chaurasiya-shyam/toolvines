'use client';

import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';

async function traverseFileTree(item: any): Promise<File[]> {
  const files: File[] = [];
  if (item.isFile) {
    const file = await new Promise<File>((resolve, reject) => item.file(resolve, reject));
    files.push(file);
  } else if (item.isDirectory) {
    const dirReader = item.createReader();
    const entries = await new Promise<any[]>((resolve, reject) => {
      dirReader.readEntries(resolve, reject);
    });
    for (const entry of entries) {
      const subFiles = await traverseFileTree(entry);
      files.push(...subFiles);
    }
  }
  return files;
}

/** Whether a file matches an `accept` list such as "image/*,.pdf". */
export function matchesAccept(file: File, accept?: string): boolean {
  const entries = accept ? accept.split(',').map((entry) => entry.trim().toLowerCase()).filter(Boolean) : [];
  if (entries.length === 0) return true;
  const mime = file.type.toLowerCase();
  const extension = `.${file.name.toLowerCase().split('.').pop() ?? ''}`;
  return entries.some((entry) => {
    if (entry.startsWith('.')) return extension === entry;
    if (entry.endsWith('/*')) return mime.startsWith(entry.replace('/*', '/'));
    return mime === entry;
  });
}

export function useFileDropzone({
  accept,
  multiple = false,
  onFiles,
  onRejected,
}: {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void | Promise<void>;
  /** Called when files were given but none of them is a type this tool opens. */
  onRejected?: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);

    const items = event.dataTransfer.items;
    const files: File[] = [];

    if (items) {
      const promises: Promise<File[]>[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file') {
          const entry = item.webkitGetAsEntry();
          if (entry) {
            promises.push(traverseFileTree(entry));
          } else {
            const file = item.getAsFile();
            if (file) files.push(file);
          }
        }
      }
      if (promises.length > 0) {
        const results = await Promise.all(promises);
        results.forEach((folderFiles) => files.push(...folderFiles));
      }
    } else {
      files.push(...Array.from(event.dataTransfer.files));
    }

    void Promise.resolve(onFiles(filterFiles(files))).catch(() => {});
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : [];
    void Promise.resolve(onFiles(filterFiles(files))).catch(() => {});
    event.target.value = '';
  }

  function filterFiles(files: File[]) {
    const acceptedFiles = files.filter((file) => matchesAccept(file, accept));
    if (files.length > 0 && acceptedFiles.length === 0) onRejected?.();
    return multiple ? acceptedFiles : acceptedFiles.slice(0, 1);
  }

  return {
    dragging,
    inputRef,
    openPicker: () => inputRef.current?.click(),
    setDragging,
    handleDrop,
    handleChange,
  };
}
