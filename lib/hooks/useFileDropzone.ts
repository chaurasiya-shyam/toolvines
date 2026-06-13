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
  onFiles: (files: File[]) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    onFiles(filterFiles(files));
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files ? Array.from(event.target.files) : [];
    onFiles(filterFiles(files));
    event.target.value = '';
  }

  function filterFiles(files: File[]) {
    const acceptedFiles = !accept
      ? files
      : files.filter((file) => accept.split(',').map((entry) => entry.trim()).includes(file.type));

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
