/**
 * RateLimiter class to control the rate of API requests.
 */
export class RateLimiter {
  private queue: Array<() => Promise<void>> = [];
  private activeCount = 0;
  private readonly maxConcurrency: number;
  private readonly interval: number;
  private lastExecuted = 0;

  /**
   * @param maxRequests - Maximum number of requests allowed in the interval.
   * @param intervalMs - Time interval in milliseconds.
   */
  constructor(maxRequests: number, intervalMs = 1000) {
    this.maxConcurrency = maxRequests;
    this.interval = intervalMs;
  }

  /**
   * Adds a function to the queue for execution.
   * @param fn - The function to execute.
   * @returns Promise that resolves with the function's return value.
   */
  add<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await fn();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      this.next();
    });
  }

  /**
   * Executes the next function in the queue if rate allows.
   */
  private async next(): Promise<void> {
    if (this.queue.length === 0 || this.activeCount >= this.maxConcurrency) {
      return;
    }

    const now = Date.now();
    if (now - this.lastExecuted < this.interval) {
      setTimeout(() => this.next(), this.interval - (now - this.lastExecuted));
      return;
    }

    const fn = this.queue.shift();
    if (!fn) return;

    this.activeCount++;
    this.lastExecuted = now;
    try {
      await fn();
    } catch {
      // Swallow errors so a single failed task does not stall the queue;
      // callers are responsible for handling errors inside their own fn.
    }
    this.activeCount--;
    this.next();
  }
}
