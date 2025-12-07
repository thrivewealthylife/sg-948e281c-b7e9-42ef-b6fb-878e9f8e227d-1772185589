/**
 * StreamAdapter
 * Adapts a push-based stream (callbacks) to an AsyncIterable (pull-based)
 * Required for bridging UnifiedAIBrain chunks to VoiceChatService streaming
 */
export class StreamAdapter implements AsyncIterable<string> {
  private queue: string[] = [];
  private resolvers: ((value: IteratorResult<string>) => void)[] = [];
  private done = false;
  private pushCount = 0;
  private pullCount = 0;

  /**
   * Push a new chunk of data into the stream
   */
  push(chunk: string) {
    if (this.done) {
      console.warn("[StreamAdapter] ⚠️ Attempted to push after stream closed");
      return;
    }
    
    this.pushCount++;
    console.log(`[StreamAdapter] 📥 Push #${this.pushCount}: "${chunk.substring(0, 30)}..." (queue: ${this.queue.length}, waiting: ${this.resolvers.length})`);
    
    if (this.resolvers.length > 0) {
      const resolve = this.resolvers.shift()!;
      console.log(`[StreamAdapter] ⚡ Immediate resolve to waiting consumer`);
      resolve({ value: chunk, done: false });
    } else {
      console.log(`[StreamAdapter] 📦 Queued for later consumption`);
      this.queue.push(chunk);
    }
  }

  /**
   * Signal that the stream is complete
   */
  close() {
    console.log(`[StreamAdapter] 🔒 Close called (pushed: ${this.pushCount}, pulled: ${this.pullCount}, queue: ${this.queue.length}, waiting: ${this.resolvers.length})`);
    this.done = true;
    // Resolve all pending promises with done: true
    while (this.resolvers.length > 0) {
      const resolve = this.resolvers.shift()!;
      console.log(`[StreamAdapter] ✅ Resolving waiting consumer with done=true`);
      resolve({ value: undefined, done: true });
    }
  }

  /**
   * Async Iterator implementation
   */
  [Symbol.asyncIterator](): AsyncIterator<string> {
    return {
      next: (): Promise<IteratorResult<string>> => {
        this.pullCount++;
        
        // Return queued data immediately
        if (this.queue.length > 0) {
          const value = this.queue.shift()!;
          console.log(`[StreamAdapter] 📤 Pull #${this.pullCount}: "${value.substring(0, 30)}..." from queue (${this.queue.length} left)`);
          return Promise.resolve({ value, done: false });
        }
        
        // If done and empty queue, finish
        if (this.done) {
          console.log(`[StreamAdapter] 🏁 Pull #${this.pullCount}: Stream completed`);
          return Promise.resolve({ value: undefined, done: true });
        }
        
        // Wait for next chunk
        console.log(`[StreamAdapter] ⏳ Pull #${this.pullCount}: Waiting for data... (${this.resolvers.length} already waiting)`);
        return new Promise<IteratorResult<string>>((resolve) => {
          this.resolvers.push(resolve);
        });
      }
    };
  }
}