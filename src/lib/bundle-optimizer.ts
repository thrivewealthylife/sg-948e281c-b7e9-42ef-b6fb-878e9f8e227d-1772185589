// Enterprise bundle optimization and code splitting strategies

interface ChunkInfo {
  name: string;
  size: number;
  modules: string[];
}

class BundleOptimizer {
  private chunkRegistry = new Map<string, boolean>();

  /**
   * Preload critical chunks during idle time
   */
  preloadCriticalChunks(chunks: string[]) {
    if (typeof window === 'undefined') return;

    const preload = () => {
      chunks.forEach(chunk => {
        if (!this.chunkRegistry.has(chunk)) {
          const link = document.createElement('link');
          link.rel = 'modulepreload';
          link.href = chunk;
          document.head.appendChild(link);
          this.chunkRegistry.set(chunk, true);
        }
      });
    };

    if ('requestIdleCallback' in window) {
      requestIdleCallback(preload, { timeout: 2000 });
    } else {
      setTimeout(preload, 1000);
    }
  }

  /**
   * Lazy load component with automatic retry
   */
  lazyLoadWithRetry<T extends React.ComponentType<any>>(
    importFn: () => Promise<{ default: T }>,
    componentName: string
  ) {
    return React.lazy(async () => {
      try {
        return await importFn();
      } catch (error) {
        console.error(`Failed to load ${componentName}, retrying...`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return await importFn();
      }
    });
  }

  /**
   * Track loaded chunks for analytics
   */
  trackChunkLoad(chunkName: string, loadTime: number) {
    if (process.env.NODE_ENV === 'production') {
      // Send to analytics
      console.log(`[Bundle] Loaded ${chunkName} in ${loadTime}ms`);
    }
  }
}

export const bundleOptimizer = new BundleOptimizer();

// React import for lazy loading
import React from 'react';