export function addRecentTool(toolId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const listRaw = localStorage.getItem('tv_recently_used') || '[]';
    const list: string[] = JSON.parse(listRaw);
    const updated = [toolId, ...list.filter(id => id !== toolId)].slice(0, 10);
    localStorage.setItem('tv_recently_used', JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save recently used tool:', err);
  }
}

export function getRecentTools(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const listRaw = localStorage.getItem('tv_recently_used') || '[]';
    return JSON.parse(listRaw);
  } catch {
    return [];
  }
}
