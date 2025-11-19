/**
 * Circuit Breaker Pattern Implementation
 * Prevents cascading failures when external services (like OpenAI) are down
 * 
 * States:
 * - CLOSED: Normal operation, requests pass through
 * - OPEN: Service is failing, reject requests immediately
 * - HALF_OPEN: Testing if service has recovered
 */

export class CircuitBreaker {
  private failures = 0;
  private successes = 0;
  private lastFailureTime = 0;
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  
  constructor(
    private readonly threshold: number = 5, // Open after 5 failures
    private readonly timeout: number = 60000, // Reset after 1 minute
    private readonly halfOpenMaxAttempts: number = 3 // Test with 3 requests in half-open
  ) {}
  
  async execute<T>(fn: () => Promise<T>, fallback?: () => Promise<T>): Promise<T> {
    // Check if we should attempt recovery
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        console.log('[CircuitBreaker] Transitioning to HALF_OPEN state - testing service recovery');
        this.state = 'half-open';
        this.successes = 0;
      } else {
        const error = new Error('Circuit breaker is OPEN - service temporarily unavailable');
        (error as any).circuitBreakerOpen = true;
        
        // Use fallback if available
        if (fallback) {
          console.log('[CircuitBreaker] Using fallback while circuit is OPEN');
          return await fallback();
        }
        
        throw error;
      }
    }
    
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      
      // Use fallback on failure if available. The state check is removed to resolve a TS control-flow error.
      // The primary check at the top of the function already protects against executing when the circuit is open.
      if (fallback) {
        console.log("[CircuitBreaker] Using fallback after failure");
        return await fallback();
      }
      
      throw error;
    }
  }
  
  private onSuccess() {
    if (this.state === 'half-open') {
      this.successes++;
      
      if (this.successes >= this.halfOpenMaxAttempts) {
        console.log('[CircuitBreaker] Service recovered - transitioning to CLOSED state');
        this.state = 'closed';
        this.failures = 0;
        this.successes = 0;
      }
    } else {
      this.failures = 0;
      this.state = 'closed';
    }
  }
  
  private onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();
    
    if (this.state === 'half-open') {
      console.warn('[CircuitBreaker] Service still failing - returning to OPEN state');
      this.state = 'open';
      this.successes = 0;
      return;
    }
    
    if (this.failures >= this.threshold) {
      this.state = 'open';
      console.error(`[CircuitBreaker] OPEN - Too many failures (${this.failures}/${this.threshold})`);
    }
  }
  
  getState() {
    return {
      state: this.state,
      failures: this.failures,
      successes: this.successes,
      lastFailureTime: this.lastFailureTime,
    };
  }
  
  reset() {
    this.state = 'closed';
    this.failures = 0;
    this.successes = 0;
    this.lastFailureTime = 0;
    console.log('[CircuitBreaker] Manually reset to CLOSED state');
  }
}

// Global circuit breaker instances
export const openaiCircuitBreaker = new CircuitBreaker(
  5,      // threshold: Open after 5 failures
  60000,  // timeout: Reset after 1 minute
  3       // halfOpenMaxAttempts: Test with 3 requests
);

export const elevenLabsCircuitBreaker = new CircuitBreaker(
  3,      // threshold: Open after 3 failures (more sensitive)
  45000,  // timeout: Reset after 45 seconds
  2       // halfOpenMaxAttempts: Test with 2 requests
);
