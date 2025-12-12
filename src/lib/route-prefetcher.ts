// Intelligent route prefetching based on user behavior

interface PrefetchConfig {
  routes: string[];
  delay?: number;
  onHover?: boolean;
  onVisible?: boolean;
}

class RoutePrefetcher {
  private prefetched = new Set<string>();
  private observers = new Map<string, IntersectionObserver>();

  /**
   * Prefetch critical routes immediately
   */
  prefetchCritical(routes: string[]) {
    if (typeof window === 'undefined') return;

    // Use requestIdleCallback for non-blocking prefetch
    const prefetch = () => {
      routes.forEach(route => {
        if (!this.prefetched.has(route)) {
          this.prefetchRoute(route);
        }
      });
    };

    if ('requestIdleCallback' in window) {
      requestIdleCallback(prefetch, { timeout: 2000 });
    } else {
      setTimeout(prefetch, 1000);
    }
  }

  /**
   * Prefetch route on hover
   */
  prefetchOnHover(element: HTMLElement, route: string) {
    if (typeof window === 'undefined' || this.prefetched.has(route)) return;

    const handler = () => {
      this.prefetchRoute(route);
      element.removeEventListener('mouseenter', handler);
    };

    element.addEventListener('mouseenter', handler, { once: true });
  }

  /**
   * Prefetch route when visible in viewport
   */
  prefetchOnVisible(element: HTMLElement, route: string) {
    if (typeof window === 'undefined' || this.prefetched.has(route)) return;

    if (!('IntersectionObserver' in window)) {
      // Fallback: prefetch after delay
      setTimeout(() => this.prefetchRoute(route), 2000);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.prefetchRoute(route);
            observer.disconnect();
          }
        });
      },
      { rootMargin: '50px' }
    );

    observer.observe(element);
    this.observers.set(route, observer);
  }

  /**
   * Prefetch based on user navigation patterns
   */
  prefetchLikelyNext(currentRoute: string) {
    const patterns: Record<string, string[]> = {
      '/': ['/explore', '/ai-coach', '/journaling'],
      '/explore': ['/pillars', '/meditation', '/ai-coach'],
      '/ai-coach': ['/journaling', '/explore', '/habits'],
      '/pillars': ['/ai-coach', '/explore'],
      '/meditation': ['/ai-coach', '/gratitude'],
      '/journaling': ['/gratitude', '/ai-coach'],
    };

    const likely = patterns[currentRoute] || [];
    this.prefetchCritical(likely);
  }

  private prefetchRoute(route: string) {
    if (this.prefetched.has(route)) return;

    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = route;
    link.as = 'document';
    document.head.appendChild(link);

    this.prefetched.add(route);
    console.log('[Route Prefetcher] Prefetched:', route);
  }

  /**
   * Clear all prefetch observers
   */
  clear() {
    this.observers.forEach(observer => observer.disconnect());
    this.observers.clear();
  }
}

export const routePrefetcher = new RoutePrefetcher();