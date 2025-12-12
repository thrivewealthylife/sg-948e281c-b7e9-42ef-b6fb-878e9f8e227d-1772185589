// Enterprise-grade resource hints and preloading strategies

export function injectResourceHints() {
  if (typeof document === 'undefined') return;

  // Preconnect to critical origins
  const origins = [
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com',
  ];

  origins.forEach(origin => {
    if (!document.querySelector(`link[rel="preconnect"][href="${origin}"]`)) {
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = origin;
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);
    }
  });

  // DNS prefetch for external resources
  const dnsPrefetchOrigins = [
    'https://api.openai.com',
    'https://api.elevenlabs.io',
  ];

  dnsPrefetchOrigins.forEach(origin => {
    if (!document.querySelector(`link[rel="dns-prefetch"][href="${origin}"]`)) {
      const link = document.createElement('link');
      link.rel = 'dns-prefetch';
      link.href = origin;
      document.head.appendChild(link);
    }
  });
}

export function prefetchRoute(href: string) {
  if (typeof document === 'undefined') return;
  
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = href;
  link.as = 'document';
  document.head.appendChild(link);
}

export function preloadCriticalRoutes() {
  if (typeof document === 'undefined') return;

  const criticalRoutes = [
    '/ai-coach',
    '/explore',
    '/journaling',
  ];

  // Use requestIdleCallback to prefetch during idle time
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => {
      criticalRoutes.forEach(route => prefetchRoute(route));
    }, { timeout: 2000 });
  } else {
    setTimeout(() => {
      criticalRoutes.forEach(route => prefetchRoute(route));
    }, 3000);
  }
}