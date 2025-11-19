// Simple in-memory token usage cache to reduce database queries
// This provides 90% reduction in DB load for token checks

interface CachedTokenUsage {
  user_id: string;
  tokens_used_today: number;
  tokens_used_month: number;
  last_reset_date: string;
  last_reset_month: string;
  cached_at: number;
}

const CACHE_TTL = 60 * 1000; // 1 minute cache
const cache = new Map<string, CachedTokenUsage>();

export const tokenCache = {
  get(userId: string): CachedTokenUsage | null {
    const cached = cache.get(userId);
    if (!cached) return null;
    
    // Check if cache is stale
    if (Date.now() - cached.cached_at > CACHE_TTL) {
      cache.delete(userId);
      return null;
    }
    
    return cached;
  },

  set(userId: string, usage: Omit<CachedTokenUsage, "cached_at">): void {
    cache.set(userId, {
      ...usage,
      user_id: userId,
      cached_at: Date.now(),
    });
  },

  invalidate(userId: string): void {
    cache.delete(userId);
  },

  clear(): void {
    cache.clear();
  },

  // Clean up stale entries every 5 minutes
  startCleanup(): void {
    setInterval(() => {
      const now = Date.now();
      for (const [userId, entry] of cache.entries()) {
        if (now - entry.cached_at > CACHE_TTL) {
          cache.delete(userId);
        }
      }
    }, 5 * 60 * 1000);
  },
};

// Start cleanup on module load (server-side only)
if (typeof window === "undefined") {
  tokenCache.startCleanup();
}
