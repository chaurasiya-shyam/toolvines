export function toggleFavorite(toolId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const listRaw = localStorage.getItem('tv_favorites') || '[]';
    let list: string[] = JSON.parse(listRaw);
    if (list.includes(toolId)) {
      list = list.filter(id => id !== toolId);
    } else {
      list.push(toolId);
    }
    localStorage.setItem('tv_favorites', JSON.stringify(list));
    
    // Dispatch a custom event to notify listeners (e.g. BookmarkButton)
    window.dispatchEvent(new Event('favorites-updated'));
  } catch (err) {
    console.error('Failed to toggle favorite:', err);
  }
}

export function isFavorite(toolId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const listRaw = localStorage.getItem('tv_favorites') || '[]';
    const list: string[] = JSON.parse(listRaw);
    return list.includes(toolId);
  } catch {
    return false;
  }
}

export function getFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const listRaw = localStorage.getItem('tv_favorites') || '[]';
    return JSON.parse(listRaw);
  } catch {
    return [];
  }
}
