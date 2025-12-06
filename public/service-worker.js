// Thrive Wealthy Life - Service Worker
// Version: 1.0.2 - MINIMAL CACHING ONLY
// Purpose: Basic offline support without interfering with API calls

const CACHE_NAME = 'twl-cache-v1';

// Only cache the offline page and critical assets
const PRECACHE_URLS = [
  '/offline',
  '/TWL-Favicon.svg',
  '/manifest.json'
];

// Install event - cache only critical offline resources
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Caching offline essentials');
        return cache.addAll(PRECACHE_URLS);
      })
      .then(() => self.skipWaiting())
      .catch((error) => {
        console.error('[Service Worker] Install failed:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((cacheName) => cacheName !== CACHE_NAME)
            .map((cacheName) => caches.delete(cacheName))
        );
      })
      .then(() => self.clients.claim())
      .catch((error) => {
        console.error('[Service Worker] Activation failed:', error);
      })
  );
});

// Fetch event - PASS THROUGH EVERYTHING except truly offline scenarios
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // CRITICAL: Only handle navigation requests when offline
  // Everything else goes straight to network
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => {
        // Only use cache if network is completely unavailable
        return caches.match('/offline').then((response) => {
          return response || new Response('Offline', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'Content-Type': 'text/html' }
          });
        });
      })
    );
    return;
  }

  // For all other requests, just pass through to network
  // NO CACHING of API calls, POST requests, or any dynamic content
});

console.log('[Service Worker] Loaded - Pass-through mode');
