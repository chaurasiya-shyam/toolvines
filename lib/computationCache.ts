/**
 * A lightweight, size-limited Least Recently Used (LRU) cache helper.
 * Designed to cache expensive calculations in memory while avoiding unbounded memory leaks.
 */
export class SimpleLruCache<TValue> {
  private cache = new Map<string, TValue>();
  private maxEntries: number;

  constructor(maxEntries = 50) {
    this.maxEntries = maxEntries;
  }

  get(key: string): TValue | undefined {
    const hasKey = this.cache.has(key);
    if (hasKey) {
      const val = this.cache.get(key)!;
      // Refresh key priority by deleting and re-appending
      this.cache.delete(key);
      this.cache.set(key, val);
      return val;
    }
    return undefined;
  }

  set(key: string, value: TValue): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxEntries) {
      // Evict the least recently used item (the first key in the Map iterator)
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, value);
  }

  clear(): void {
    this.cache.clear();
  }
}
