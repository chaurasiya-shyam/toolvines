'use client';

import { FileJson } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';

export function JsonDropZone({
  onInput,
  label = 'Upload JSON file',
  sublabel = 'Drag and drop or click to browse',
}: {
  onInput: (text: string) => void;
  label?: string;
  sublabel?: string;
}) {
  async function handleFiles(files: File[]) {
    const first = files[0];
    if (!first) {
      return;
    }

    const content = await first.text();
    onInput(content);
  }

  return (
    <DropZone
      accept=".json,application/json,text/plain"
      multiple={false}
      onFiles={handleFiles}
      label={label}
      sublabel={sublabel}
      icon={<FileJson className="h-5 w-5" />}
    />
  );
}
