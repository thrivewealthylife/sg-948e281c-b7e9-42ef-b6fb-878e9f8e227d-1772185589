// Thrive Wealthy Life - Service Worker
// Version: 1.0.0
// Purpose: Enable offline functionality, caching, and push notifications

const CACHE_NAME = 'twl-cache-v1';
const RUNTIME_CACHE = 'twl-runtime-v1';
const IMAGE_CACHE = 'twl-images-v1';

// Critical resources to cache immediately
const PRECACHE_URLS = [
  '/',
  '/today',
  '/ai-coach',
  '/gratitude',
  '/meditation',
  '/affirmations',
  '/habits',
  '/visualization',
  '/journaling',
  '/offline',
  '/manifest.json',
  '/TWL-Favicon.svg',
];

// Install event - cache critical resources
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Precaching app shell');
      return cache.addAll(PRECACHE_URLS);
    }).then(() => {
      console.log('[Service Worker] Skip waiting');
      return self.skipWaiting();
    })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((cacheName) => {
            return cacheName !== CACHE_NAME && 
                   cacheName !== RUNTIME_CACHE && 
                   cacheName !== IMAGE_CACHE;
          })
          .map((cacheName) => {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          })
      );
    }).then(() => {
      console.log('[Service Worker] Claiming clients');
      return self.clients.claim();
    })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // CRITICAL: Skip all non-GET requests (POST, PUT, DELETE, PATCH)
  // The Cache API only supports caching GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip API calls, Supabase, and authentication requests
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/auth/') ||
    url.hostname.includes('supabase') ||
    url.hostname.includes('stripe') ||
    url.hostname.includes('vercel')
  ) {
    return;
  }

  // Handle image requests separately
  if (request.destination === 'image') {
    event.respondWith(handleImageRequest(request));
    return;
  }

  // Handle page navigation requests
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigationRequest(request));
    return;
  }

  // Handle other requests (CSS, JS, fonts, etc.)
  event.respondWith(handleResourceRequest(request));
});

// Handle image requests with cache-first strategy
async function handleImageRequest(request) {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(request);
  
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    console.log('[Service Worker] Image fetch failed:', error);
    // Return a placeholder or fallback image if needed
    return new Response('', { status: 404, statusText: 'Image not found' });
  }
}

// Handle navigation requests with network-first, cache fallback
async function handleNavigationRequest(request) {
  try {
    // Try network first
    const response = await fetch(request);
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, response.clone());
    return response;
  } catch (error) {
    console.log('[Service Worker] Network request failed, trying cache:', error);
    
    // Try cache
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }

    // Try precache
    const precached = await caches.match('/');
    if (precached) {
      return precached;
    }

    // Last resort: offline page
    const offlinePage = await caches.match('/offline');
    if (offlinePage) {
      return offlinePage;
    }

    // Final fallback
    return new Response('Offline', {
      status: 503,
      statusText: 'Service Unavailable',
      headers: new Headers({
        'Content-Type': 'text/html',
      }),
    });
  }
}

// Handle resource requests with cache-first strategy
async function handleResourceRequest(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cached = await cache.match(request);

  if (cached) {
    // Return cached version and update in background
    fetchAndCache(request, cache);
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    console.log('[Service Worker] Resource fetch failed:', error);
    return new Response('', { status: 404, statusText: 'Not found' });
  }
}

// Background cache update
async function fetchAndCache(request, cache) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
  } catch (error) {
    // Silently fail - we already have a cached version
  }
}

// Push notification event
self.addEventListener('push', (event) => {
  console.log('[Service Worker] Push received');
  
  const options = {
    body: event.data ? event.data.text() : 'New notification from Thrive Wealthy Life',
    icon: '/TWL-Favicon.svg',
    badge: '/TWL-Favicon.svg',
    vibrate: [200, 100, 200],
    tag: 'twl-notification',
    requireInteraction: false,
  };

  event.waitUntil(
    self.registration.showNotification('Thrive Wealthy Life', options)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('[Service Worker] Notification clicked');
  event.notification.close();

  event.waitUntil(
    clients.openWindow('/')
  );
});

// Background sync event (for future use)
self.addEventListener('sync', (event) => {
  console.log('[Service Worker] Background sync:', event.tag);
  
  if (event.tag === 'sync-data') {
    event.waitUntil(syncUserData());
  }
});

async function syncUserData() {
  // Placeholder for syncing user data when online
  console.log('[Service Worker] Syncing user data...');
}

// Message event - for communication with app
self.addEventListener('message', (event) => {
  console.log('[Service Worker] Message received:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => caches.delete(cacheName))
        );
      })
    );
  }
});

console.log('[Service Worker] Loaded successfully');