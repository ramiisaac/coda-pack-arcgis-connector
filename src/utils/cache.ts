/**
 * Cache class to store key-value pairs with expiration.
 */
export class Cache<T> {
  private store = new Map<string, { data: T; timestamp: number }>();
  private readonly duration: number;

  /**
   * @param durationMs - Duration in milliseconds after which cache expires.
   */
  constructor(durationMs = 300000) {
    // Default 5 minutes
    this.duration = durationMs;
  }

  /**
   * Retrieves data from the cache.
   * @param key - The key to retrieve.
   * @returns The cached data or null if not found or expired.
   */
  get(key: string): T | null {
    const item = this.store.get(key);
    if (item) {
      const now = Date.now();
      if (now - item.timestamp < this.duration) {
        return item.data;
      } else {
        this.store.delete(key);
      }
    }
    return null;
  }

  /**
   * Sets data in the cache.
   * @param key - The key to set.
   * @param data - The data to cache.
   */
  set(key: string, data: T): void {
    this.store.set(key, { data, timestamp: Date.now() });
  }

  /**
   * Clears the cache.
   */
  clear(): void {
    this.store.clear();
  }
}
