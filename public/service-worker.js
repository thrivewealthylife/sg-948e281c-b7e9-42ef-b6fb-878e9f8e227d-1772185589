// Enterprise-grade Service Worker with advanced caching strategies
const CACHE_VERSION = 'twl-v1.0.8';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;
const API_CACHE = `${CACHE_VERSION}-api`;

// Cache size limits (prevent unbounded growth)
const MAX_DYNAMIC_CACHE_SIZE = 50;
const MAX_IMAGE_CACHE_SIZE = 100;
const MAX_API_CACHE_SIZE = 30;

// Critical static assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
];

// Routes that should work offline
const OFFLINE_FALLBACK_PAGES = [
  '/offline',
  '/',
];

// API routes to cache with stale-while-revalidate
const API_ROUTES_TO_CACHE = [
  '/api/ai/',
  '/api/openai/',
  '/api/elevenlabs/',
];

// Install event - cache critical static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('[SW] Caching static assets');
        // Cache each asset individually to avoid one failure breaking everything
        return Promise.all(
          STATIC_ASSETS.map((url) => {
            return cache.add(url).catch((error) => {
              console.warn('[SW] Failed to cache:', url, error);
              // Don't fail the entire installation if one asset fails
              return Promise.resolve();
            });
          })
        );
      })
      .then(() => self.skipWaiting())
      .catch((error) => {
        console.error('[SW] Install failed:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => {
              // Delete old version caches
              return cacheName.startsWith('twl-v') && 
                     cacheName !== STATIC_CACHE &&
                     cacheName !== DYNAMIC_CACHE &&
                     cacheName !== IMAGE_CACHE &&
                     cacheName !== API_CACHE;
            })
            .map((cacheName) => {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip chrome extensions and non-http(s) requests
  if (!url.protocol.startsWith('http')) return;

  // Strategy 1: Network-first for API calls (with cache fallback)
  if (isApiRequest(url)) {
    event.respondWith(networkFirstStrategy(request, API_CACHE, MAX_API_CACHE_SIZE));
    return;
  }

  // Strategy 2: Cache-first for images
  if (isImageRequest(request)) {
    event.respondWith(cacheFirstStrategy(request, IMAGE_CACHE, MAX_IMAGE_CACHE_SIZE));
    return;
  }

  // Strategy 3: Stale-while-revalidate for pages
  if (isPageRequest(url)) {
    event.respondWith(staleWhileRevalidateStrategy(request, DYNAMIC_CACHE));
    return;
  }

  // Strategy 4: Cache-first for static assets
  event.respondWith(cacheFirstStrategy(request, STATIC_CACHE));
});

// Network-first strategy (for API calls)
async function networkFirstStrategy(request, cacheName, maxSize) {
  try {
    // Try network first - CLONE BEFORE using the response
    const networkResponse = await fetch(request);
    
    // Cache successful responses - clone BEFORE returning
    if (networkResponse && networkResponse.status === 200) {
      const responseToCache = networkResponse.clone();
      
      // Cache in background (don't await)
      caches.open(cacheName).then((cache) => {
        cache.put(request, responseToCache);
        limitCacheSize(cacheName, maxSize);
      }).catch((error) => {
        console.warn('[SW] Cache put failed:', error);
      });
    }
    
    return networkResponse;
  } catch (error) {
    // Network failed, try cache
    const cachedResponse = await caches.match(request);
    
    if (cachedResponse) {
      console.log('[SW] Serving API from cache:', request.url);
      return cachedResponse;
    }
    
    // Both failed
    return new Response(
      JSON.stringify({ error: 'Network request failed and no cache available' }),
      { 
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

// Cache-first strategy (for images and static assets)
async function cacheFirstStrategy(request, cacheName, maxSize = null) {
  // Try cache first
  const cachedResponse = await caches.match(request);
  
  if (cachedResponse) {
    return cachedResponse;
  }
  
  // Cache miss - fetch from network
  try {
    const networkResponse = await fetch(request);
    
    // Cache successful responses - clone BEFORE returning
    if (networkResponse && networkResponse.status === 200) {
      const responseToCache = networkResponse.clone();
      
      // Cache in background (don't await)
      caches.open(cacheName).then((cache) => {
        cache.put(request, responseToCache);
        
        if (maxSize) {
          limitCacheSize(cacheName, maxSize);
        }
      }).catch((error) => {
        console.warn('[SW] Cache put failed:', error);
      });
    }
    
    return networkResponse;
  } catch (error) {
    console.error('[SW] Fetch failed:', error);
    
    // Return offline fallback for pages
    if (isPageRequest(new URL(request.url))) {
      return caches.match('/offline') || new Response('Offline');
    }
    
    return new Response('Network error', { status: 503 });
  }
}

// Stale-while-revalidate strategy (for pages)
async function staleWhileRevalidateStrategy(request, cacheName) {
  const cachedResponse = await caches.match(request);
  
  // Fetch fresh version in background
  const fetchPromise = fetch(request)
    .then((networkResponse) => {
      if (networkResponse && networkResponse.status === 200) {
        // Clone BEFORE caching
        const responseToCache = networkResponse.clone();
        
        // Update cache in background
        caches.open(cacheName).then(cache => {
          cache.put(request, responseToCache);
        }).catch((error) => {
          console.warn('[SW] Cache update failed:', error);
        });
      }
      return networkResponse;
    })
    .catch(() => {
      // Network failed, return cached version if available
      return cachedResponse || new Response('Offline', { status: 503 });
    });
  
  // Return cached version immediately if available, otherwise wait for network
  return cachedResponse || fetchPromise;
}

// Helper: Check if request is for API
function isApiRequest(url) {
  return url.pathname.startsWith('/api/') || 
         API_ROUTES_TO_CACHE.some(route => url.pathname.startsWith(route));
}

// Helper: Check if request is for image
function isImageRequest(request) {
  return request.destination === 'image' ||
         /\.(jpg|jpeg|png|gif|webp|svg|ico)$/i.test(request.url);
}

// Helper: Check if request is for page
function isPageRequest(url) {
  return url.origin === self.location.origin && 
         !url.pathname.startsWith('/api/') &&
         !url.pathname.startsWith('/_next/static/');
}

// Helper: Limit cache size
async function limitCacheSize(cacheName, maxSize) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    
    if (keys.length > maxSize) {
      // Delete oldest entries (FIFO)
      const keysToDelete = keys.slice(0, keys.length - maxSize);
      await Promise.all(keysToDelete.map(key => cache.delete(key)));
    }
  } catch (error) {
    console.warn('[SW] Cache size limit failed:', error);
  }
}

// Handle skip waiting message
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Background sync for offline actions
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-data') {
    event.waitUntil(syncOfflineData());
  }
});

async function syncOfflineData() {
  // Implement offline data sync logic here
  console.log('[SW] Syncing offline data...');
}