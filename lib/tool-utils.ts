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

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
