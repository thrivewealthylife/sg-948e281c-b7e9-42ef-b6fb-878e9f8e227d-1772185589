
/**
 * Simple in-memory cache with TTL (time-to-live) support
 * Helps prevent redundant API calls and improves performance
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

interface CacheOptions {
  ttl?: number; // Time to live in milliseconds (default: 5 minutes)
}

class MemoryCache {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private pendingRequests: Map<string, Promise<any>> = new Map();
  private defaultTTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Get cached data or fetch it using the provided function
   */
  async getOrFetch<T>(
    key: string,
    fetchFn: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> {
    const ttl = options.ttl ?? this.defaultTTL;
    const now = Date.now();

    // Check if we have valid cached data
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.data as T;
    }

    // Check if there's already a pending request for this key
    const pending = this.pendingRequests.get(key);
    if (pending) {
      return pending as Promise<T>;
    }

    // Create new request
    const fetchPromise = fetchFn()
      .then((data) => {
        // Cache the result
        this.cache.set(key, {
          data,
          timestamp: now,
          expiresAt: now + ttl,
        });
        this.pendingRequests.delete(key);
        return data;
      })
      .catch((error) => {
        this.pendingRequests.delete(key);
        throw error;
      });

    this.pendingRequests.set(key, fetchPromise);
    return fetchPromise;
  }

  /**
   * Get cached data if available (doesn't fetch)
   */
  get<T>(key: string): T | null {
    const now = Date.now();
    const cached = this.cache.get(key);

    if (cached && cached.expiresAt > now) {
      return cached.data as T;
    }

    return null;
  }

  /**
   * Set cache entry manually
   */
  set<T>(key: string, data: T, ttl?: number): void {
    const now = Date.now();
    this.cache.set(key, {
      data,
      timestamp: now,
      expiresAt: now + (ttl ?? this.defaultTTL),
    });
  }

  /**
   * Invalidate (delete) cache entry
   */
  invalidate(key: string): void {
    this.cache.delete(key);
    this.pendingRequests.delete(key);
  }

  /**
   * Invalidate all cache entries matching a pattern
   */
  invalidatePattern(pattern: string): void {
    const regex = new RegExp(pattern);
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.invalidate(key);
      }
    }
  }

  /**
   * Clear all cached data
   */
  clear(): void {
    this.cache.clear();
    this.pendingRequests.clear();
  }

  /**
   * Remove expired entries
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiresAt <= now) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    size: number;
    pending: number;
    entries: Array<{ key: string; age: number; ttl: number }>;
  } {
    const now = Date.now();
    const entries = Array.from(this.cache.entries()).map(([key, entry]) => ({
      key,
      age: now - entry.timestamp,
      ttl: entry.expiresAt - now,
    }));

    return {
      size: this.cache.size,
      pending: this.pendingRequests.size,
      entries,
    };
  }
}

// Export singleton instance
export const cache = new MemoryCache();

// Auto-cleanup every 10 minutes
if (typeof window !== "undefined") {
  setInterval(() => {
    cache.cleanup();
  }, 10 * 60 * 1000);
}

// Helper function to create cache keys
export const cacheKeys = {
  userGoals: (userId: string) => `user:${userId}:goals`,
  userStreak: (userId: string) => `user:${userId}:streak`,
  userProfile: (userId: string) => `user:${userId}:profile`,
  pillarProgress: (userId: string) => `user:${userId}:pillar-progress`,
  personalization: (userId: string) => `user:${userId}:personalization`,
  meditations: () => "content:meditations",
  quickFixes: () => "content:quick-fixes",
  affirmations: () => "content:affirmations",
  gratitude: () => "content:gratitude",
  shorts: () => "content:shorts",
  pillars: () => "content:pillars",
};
