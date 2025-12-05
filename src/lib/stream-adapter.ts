/**
 * StreamAdapter
 * Adapts a push-based stream (callbacks) to an AsyncIterable (pull-based)
 * Required for bridging UnifiedAIBrain chunks to VoiceChatService streaming
 */
export class StreamAdapter implements AsyncIterable<string> {
  private queue: string[] = [];
  private resolvers: ((value: IteratorResult<string>) => void)[] = [];
  private done = false;

  /**
   * Push a new chunk of data into the stream
   */
  push(chunk: string) {
    if (this.done) return;
    
    if (this.resolvers.length > 0) {
      const resolve = this.resolvers.shift()!;
      resolve({ value: chunk, done: false });
    } else {
      this.queue.push(chunk);
    }
  }

  /**
   * Signal that the stream is complete
   */
  close() {
    this.done = true;
    // Resolve all pending promises with done: true
    while (this.resolvers.length > 0) {
      const resolve = this.resolvers.shift()!;
      resolve({ value: undefined, done: true });
    }
  }

  /**
   * Async Iterator implementation
   */
  [Symbol.asyncIterator](): AsyncIterator<string> {
    return {
      next: (): Promise<IteratorResult<string>> => {
        // Return queued data immediately
        if (this.queue.length > 0) {
          return Promise.resolve({ value: this.queue.shift()!, done: false });
        }
        
        // If done and empty queue, finish
        if (this.done) {
          return Promise.resolve({ value: undefined, done: true });
        }
        
        // Wait for next chunk
        return new Promise<IteratorResult<string>>((resolve) => {
          this.resolvers.push(resolve);
        });
      }
    };
  }
}