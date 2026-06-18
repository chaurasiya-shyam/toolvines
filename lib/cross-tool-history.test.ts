import { describe, it, expect, beforeEach } from 'vitest';
import {
  addToRecentlyUsed,
  getRecentlyUsed,
  toggleFavorite,
  isFavorite,
  getFavorites,
  logActivity,
  getActivityLogs,
} from './cross-tool-history';

describe('Cross-Tool History storage helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should manage recently used tools list correctly', () => {
    expect(getRecentlyUsed()).toEqual([]);

    addToRecentlyUsed('image-cropper');
    addToRecentlyUsed('pdf-merger');
    addToRecentlyUsed('image-cropper'); // shifts to front

    expect(getRecentlyUsed()).toEqual(['image-cropper', 'pdf-merger']);

    addToRecentlyUsed('tool-3');
    addToRecentlyUsed('tool-4');
    addToRecentlyUsed('tool-5');
    addToRecentlyUsed('tool-6');

    // Capped at 5 recently used tools
    expect(getRecentlyUsed().length).toBe(5);
    expect(getRecentlyUsed()).toEqual(['tool-6', 'tool-5', 'tool-4', 'tool-3', 'image-cropper']);
  });

  it('should handle favorites list operations', () => {
    expect(isFavorite('image-cropper')).toBe(false);
    expect(getFavorites()).toEqual([]);

    const added = toggleFavorite('image-cropper');
    expect(added).toBe(true);
    expect(isFavorite('image-cropper')).toBe(true);
    expect(getFavorites()).toEqual(['image-cropper']);

    const removed = toggleFavorite('image-cropper');
    expect(removed).toBe(false);
    expect(isFavorite('image-cropper')).toBe(false);
    expect(getFavorites()).toEqual([]);
  });

  it('should log and retrieve tool activities', () => {
    expect(getActivityLogs()).toEqual([]);

    logActivity('pdf-merger', 'download', 'merged-output.pdf');
    const logs = getActivityLogs();
    
    expect(logs.length).toBe(1);
    expect(logs[0]).toMatchObject({
      toolId: 'pdf-merger',
      actionType: 'download',
      details: 'merged-output.pdf',
    });
    expect(logs[0].id).toBeDefined();
    expect(logs[0].timestamp).toBeGreaterThan(0);
  });
});
