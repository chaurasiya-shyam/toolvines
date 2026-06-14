'use client';

import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';

export function useFileDropzone({
  accept,
  multiple = false,
  onFiles,
}: {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void | Promise<void>;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    void Promise.resolve(onFiles(filterFiles(files))).catch(() => {
      // The caller component surfaces validation errors to users.
    });
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : [];
    void Promise.resolve(onFiles(filterFiles(files))).catch(() => {
      // The caller component surfaces validation errors to users.
    });
    event.target.value = '';
  }

  function filterFiles(files: File[]) {
    const acceptedEntries = accept
      ? accept.split(',').map((entry) => entry.trim().toLowerCase()).filter(Boolean)
      : [];

    const acceptedFiles = acceptedEntries.length === 0
      ? files
      : files.filter((file) => {
        const mime = file.type.toLowerCase();
        const extension = `.${file.name.toLowerCase().split('.').pop() ?? ''}`;

        return acceptedEntries.some((entry) => {
          if (entry.startsWith('.')) {
            return extension === entry;
          }

          if (entry.endsWith('/*')) {
            return mime.startsWith(entry.replace('/*', '/'));
          }

          return mime === entry;
        });
      });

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
