// Enterprise Service Worker management with lifecycle control

interface SWConfig {
  onUpdateAvailable?: () => void;
  onUpdateInstalled?: () => void;
  onUpdateError?: (error: Error) => void;
  checkInterval?: number; // in milliseconds
}

class ServiceWorkerManager {
  private registration: ServiceWorkerRegistration | null = null;
  private config: SWConfig = {};
  private updateCheckInterval: NodeJS.Timeout | null = null;

  async register(config: SWConfig = {}) {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      console.warn('[SW Manager] Service Worker not supported');
      return null;
    }

    this.config = config;

    try {
      // Register with updateViaCache: 'none' for instant updates
      this.registration = await navigator.serviceWorker.register('/service-worker.js', {
        scope: '/',
        updateViaCache: 'none',
      });

      console.log('[SW Manager] Service Worker registered:', this.registration.scope);

      // Set up update listeners
      this.setupUpdateListeners();

      // Start periodic update checks (every 2 minutes by default)
      this.startUpdateChecks(config.checkInterval || 120000);

      // Check for updates immediately
      this.checkForUpdates();

      return this.registration;
    } catch (error) {
      console.error('[SW Manager] Registration failed:', error);
      config.onUpdateError?.(error as Error);
      return null;
    }
  }

  private setupUpdateListeners() {
    if (!this.registration) return;

    // Listen for new service worker installing
    this.registration.addEventListener('updatefound', () => {
      const newWorker = this.registration?.installing;
      if (!newWorker) return;

      console.log('[SW Manager] Update found, installing new version...');

      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          // New version installed and ready
          console.log('[SW Manager] Update installed, ready to activate');
          this.config.onUpdateAvailable?.();
        }
      });
    });

    // Listen for controller change (new SW activated)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      console.log('[SW Manager] New service worker activated');
      this.config.onUpdateInstalled?.();
    });
  }

  private startUpdateChecks(interval: number) {
    if (this.updateCheckInterval) {
      clearInterval(this.updateCheckInterval);
    }

    this.updateCheckInterval = setInterval(() => {
      this.checkForUpdates();
    }, interval);
  }

  async checkForUpdates() {
    if (!this.registration) return;

    try {
      await this.registration.update();
      console.log('[SW Manager] Update check completed');
    } catch (error) {
      console.warn('[SW Manager] Update check failed:', error);
    }
  }

  async skipWaiting() {
    if (!this.registration?.waiting) return;

    // Tell the waiting service worker to skip waiting
    this.registration.waiting.postMessage({ type: 'SKIP_WAITING' });
  }

  async unregister() {
    if (!this.registration) return false;

    if (this.updateCheckInterval) {
      clearInterval(this.updateCheckInterval);
    }

    return await this.registration.unregister();
  }

  async clearCaches() {
    if (typeof window === 'undefined' || !('caches' in window)) return;

    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames.map(cacheName => caches.delete(cacheName))
    );
    console.log('[SW Manager] All caches cleared');
  }
}

// Singleton instance
export const swManager = new ServiceWorkerManager();

// Utility: Prefetch critical routes
export async function prefetchCriticalRoutes(routes: string[]) {
  if (typeof window === 'undefined' || !('caches' in window)) return;

  const cache = await caches.open('twl-v1.0.5-dynamic');
  
  await Promise.all(
    routes.map(async (route) => {
      try {
        const response = await fetch(route);
        if (response.ok) {
          await cache.put(route, response);
        }
      } catch (error) {
        console.warn(`[SW Manager] Failed to prefetch ${route}:`, error);
      }
    })
  );
}