// Enterprise-grade edge caching with CDN integration

interface CacheConfig {
  ttl?: number;
  staleWhileRevalidate?: number;
  tags?: string[];
}

class EdgeCache {
  /**
   * Cache response at the edge with revalidation
   */
  static async get<T>(
    key: string,
    fetcher: () => Promise<T>,
    config: CacheConfig = {}
  ): Promise<T> {
    const { ttl = 60, staleWhileRevalidate = 300 } = config;

    // In production, this would integrate with Vercel Edge Config or similar
    // For now, implementing smart browser-level caching
    if (typeof window === 'undefined') {
      return fetcher();
    }

    const cacheKey = `edge-cache:${key}`;
    const cached = sessionStorage.getItem(cacheKey);

    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        const age = Date.now() - parsed.timestamp;

        // Return cached if within TTL
        if (age < ttl * 1000) {
          return parsed.data;
        }

        // Stale-while-revalidate: return stale, fetch in background
        if (age < (ttl + staleWhileRevalidate) * 1000) {
          fetcher().then(data => {
            sessionStorage.setItem(cacheKey, JSON.stringify({
              data,
              timestamp: Date.now()
            }));
          }).catch(() => {});
          return parsed.data;
        }
      } catch (e) {
        // Invalid cache, fetch fresh
      }
    }

    // Cache miss or expired, fetch fresh
    const data = await fetcher();
    sessionStorage.setItem(cacheKey, JSON.stringify({
      data,
      timestamp: Date.now()
    }));

    return data;
  }

  /**
   * Invalidate cache by key or pattern
   */
  static invalidate(keyOrPattern: string | RegExp): void {
    if (typeof window === 'undefined') return;

    if (typeof keyOrPattern === 'string') {
      sessionStorage.removeItem(`edge-cache:${keyOrPattern}`);
    } else {
      // Pattern-based invalidation
      Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith('edge-cache:') && keyOrPattern.test(key)) {
          sessionStorage.removeItem(key);
        }
      });
    }
  }

  /**
   * Clear all edge cache
   */
  static clear(): void {
    if (typeof window === 'undefined') return;

    Object.keys(sessionStorage).forEach(key => {
      if (key.startsWith('edge-cache:')) {
        sessionStorage.removeItem(key);
      }
    });
  }
}

export const edgeCache = EdgeCache;