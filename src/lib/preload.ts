import { injectResourceHints, preloadCriticalRoutes } from "./resource-hints";

// Preload critical resources for faster page loads
export function preloadCriticalResources() {
  if (typeof window === "undefined") return;

  // Preload critical API endpoints
  const criticalEndpoints = [
    "/api/ai/unified-chat",
  ];

  criticalEndpoints.forEach((endpoint) => {
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = window.location.origin + endpoint;
    document.head.appendChild(link);
  });

  // Prefetch likely next pages
  const likelyPages = ["/ai-coach", "/explore", "/pillars"];
  
  likelyPages.forEach((page) => {
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = page;
    document.head.appendChild(link);
  });
}

// Start preloading when idle
export function initializePreloading() {
  if (typeof window === "undefined") return;

  // Inject resource hints first
  injectResourceHints();

  if ("requestIdleCallback" in window) {
    requestIdleCallback(() => {
      preloadCriticalResources();
      preloadCriticalRoutes();
    });
  } else {
    setTimeout(() => {
      preloadCriticalResources();
      preloadCriticalRoutes();
    }, 1000);
  }
}