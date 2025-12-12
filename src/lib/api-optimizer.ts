// Enterprise API optimization with request batching and deduplication

interface BatchRequest {
  id: string;
  endpoint: string;
  method: string;
  body?: any;
  resolve: (data: any) => void;
  reject: (error: any) => void;
}

class ApiOptimizer {
  private batchQueue: BatchRequest[] = [];
  private batchTimeout: NodeJS.Timeout | null = null;
  private inflightRequests = new Map<string, Promise<any>>();

  /**
   * Optimized fetch with automatic deduplication
   */
  async fetch<T>(url: string, options: RequestInit = {}): Promise<T> {
    const requestKey = `${options.method || 'GET'}:${url}:${JSON.stringify(options.body || {})}`;

    // Check for in-flight request
    const existing = this.inflightRequests.get(requestKey);
    if (existing) {
      console.log('[API Optimizer] Using in-flight request:', url);
      return existing;
    }

    // Create new request
    const promise = this.executeFetch<T>(url, options);
    this.inflightRequests.set(requestKey, promise);

    // Clean up after completion
    promise.finally(() => {
      this.inflightRequests.delete(requestKey);
    });

    return promise;
  }

  private async executeFetch<T>(url: string, options: RequestInit): Promise<T> {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Batch multiple requests into a single call
   */
  batchRequest<T>(endpoint: string, method: string = 'GET', body?: any): Promise<T> {
    return new Promise((resolve, reject) => {
      const request: BatchRequest = {
        id: Math.random().toString(36).substr(2, 9),
        endpoint,
        method,
        body,
        resolve,
        reject,
      };

      this.batchQueue.push(request);

      // Schedule batch execution
      if (this.batchTimeout) {
        clearTimeout(this.batchTimeout);
      }

      this.batchTimeout = setTimeout(() => {
        this.executeBatch();
      }, 50); // 50ms batching window
    });
  }

  private async executeBatch() {
    if (this.batchQueue.length === 0) return;

    const requests = [...this.batchQueue];
    this.batchQueue = [];

    try {
      // In production, send as single batch request to dedicated endpoint
      // For now, execute in parallel with request limit
      const results = await Promise.allSettled(
        requests.map(req =>
          fetch(req.endpoint, {
            method: req.method,
            headers: { 'Content-Type': 'application/json' },
            body: req.body ? JSON.stringify(req.body) : undefined,
          }).then(res => res.json())
        )
      );

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          requests[index].resolve(result.value);
        } else {
          requests[index].reject(result.reason);
        }
      });
    } catch (error) {
      requests.forEach(req => req.reject(error));
    }
  }

  /**
   * Prefetch API endpoint
   */
  prefetch(url: string, options: RequestInit = {}) {
    if (typeof window === 'undefined') return;

    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url;
    link.as = 'fetch';
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  }

  /**
   * Clear all in-flight requests
   */
  clear() {
    this.inflightRequests.clear();
    this.batchQueue = [];
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
    }
  }
}

export const apiOptimizer = new ApiOptimizer();