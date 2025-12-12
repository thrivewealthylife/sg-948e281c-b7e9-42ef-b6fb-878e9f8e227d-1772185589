// Enterprise performance monitoring and web vitals tracking

interface PerformanceMetric {
  name: string;
  value: number;
  rating: "good" | "needs-improvement" | "poor";
  timestamp: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private enabled = process.env.NODE_ENV === "production";

  // Core Web Vitals thresholds
  private thresholds = {
    LCP: { good: 2500, poor: 4000 }, // Largest Contentful Paint
    FID: { good: 100, poor: 300 },   // First Input Delay
    CLS: { good: 0.1, poor: 0.25 },  // Cumulative Layout Shift
    FCP: { good: 1800, poor: 3000 }, // First Contentful Paint
    TTFB: { good: 800, poor: 1800 }, // Time to First Byte
  };

  constructor() {
    if (typeof window !== "undefined" && this.enabled) {
      this.initializeWebVitals();
      this.monitorNavigationTiming();
    }
  }

  private initializeWebVitals() {
    // Monitor Core Web Vitals using PerformanceObserver
    if ("PerformanceObserver" in window) {
      // Largest Contentful Paint (LCP)
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1] as any;
          this.recordMetric("LCP", lastEntry.renderTime || lastEntry.loadTime);
        });
        lcpObserver.observe({ entryTypes: ["largest-contentful-paint"] });
      } catch (e) {
        console.warn("LCP observation not supported");
      }

      // First Input Delay (FID)
      try {
        const fidObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry: any) => {
            this.recordMetric("FID", entry.processingStart - entry.startTime);
          });
        });
        fidObserver.observe({ entryTypes: ["first-input"] });
      } catch (e) {
        console.warn("FID observation not supported");
      }

      // Cumulative Layout Shift (CLS)
      try {
        let clsValue = 0;
        const clsObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry: any) => {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
              this.recordMetric("CLS", clsValue);
            }
          });
        });
        clsObserver.observe({ entryTypes: ["layout-shift"] });
      } catch (e) {
        console.warn("CLS observation not supported");
      }
    }
  }

  private monitorNavigationTiming() {
    if ("performance" in window && "getEntriesByType" in window.performance) {
      window.addEventListener("load", () => {
        setTimeout(() => {
          const navigation = performance.getEntriesByType("navigation")[0] as any;
          if (navigation) {
            // Time to First Byte
            this.recordMetric("TTFB", navigation.responseStart - navigation.requestStart);
            
            // DOM Content Loaded
            this.recordMetric("DCL", navigation.domContentLoadedEventEnd - navigation.fetchStart);
            
            // Page Load Time
            this.recordMetric("Load", navigation.loadEventEnd - navigation.fetchStart);
          }
        }, 0);
      });
    }
  }

  private recordMetric(name: string, value: number) {
    const threshold = this.thresholds[name as keyof typeof this.thresholds];
    let rating: "good" | "needs-improvement" | "poor" = "good";

    if (threshold) {
      if (value > threshold.poor) rating = "poor";
      else if (value > threshold.good) rating = "needs-improvement";
    }

    const metric: PerformanceMetric = {
      name,
      value: Math.round(value),
      rating,
      timestamp: Date.now(),
    };

    this.metrics.push(metric);

    // Log to console in development
    if (process.env.NODE_ENV === "development") {
      console.log(`[Performance] ${name}: ${metric.value}ms (${rating})`);
    }

    // Send to analytics in production
    this.sendToAnalytics(metric);
  }

  private sendToAnalytics(metric: PerformanceMetric) {
    // Send to your analytics service
    // Example: Google Analytics, Mixpanel, custom endpoint
    if (typeof window !== "undefined" && (window as any).gtag) {
      (window as any).gtag("event", metric.name, {
        event_category: "Web Vitals",
        value: metric.value,
        event_label: metric.rating,
        non_interaction: true,
      });
    }
  }

  public getMetrics() {
    return [...this.metrics];
  }

  public getMetricsByName(name: string) {
    return this.metrics.filter(m => m.name === name);
  }

  public clearMetrics() {
    this.metrics = [];
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Utility functions for manual performance tracking
export function measureOperation<T>(
  operationName: string,
  operation: () => T
): T {
  const start = performance.now();
  const result = operation();
  const duration = performance.now() - start;
  
  console.log(`[Performance] ${operationName}: ${duration.toFixed(2)}ms`);
  
  return result;
}

export async function measureAsyncOperation<T>(
  operationName: string,
  operation: () => Promise<T>
): Promise<T> {
  const start = performance.now();
  const result = await operation();
  const duration = performance.now() - start;
  
  console.log(`[Performance] ${operationName}: ${duration.toFixed(2)}ms`);
  
  return result;
}

// Mark key user interactions
export function markInteraction(name: string) {
  if (typeof window !== "undefined" && "performance" in window) {
    performance.mark(name);
  }
}

// Measure between two marks
export function measureBetweenMarks(
  measureName: string,
  startMark: string,
  endMark: string
) {
  if (typeof window !== "undefined" && "performance" in window) {
    try {
      performance.measure(measureName, startMark, endMark);
      const measure = performance.getEntriesByName(measureName)[0];
      console.log(`[Performance] ${measureName}: ${measure.duration.toFixed(2)}ms`);
    } catch (e) {
      console.warn(`Could not measure between ${startMark} and ${endMark}`);
    }
  }
}