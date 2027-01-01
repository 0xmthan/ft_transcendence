export interface RateLimitStatus {
  limited: boolean;
  retryAfterSeconds: number;
}

interface FailureRecord {
  failures: number;
  windowEndsAt: number;
}

const DEFAULT_MAX_FAILURES = 5;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;

// tracks consecutive failed 2fa attempts per user and action so brute-force guesses hit 429
export class AttemptLimiter {
  private readonly maxFailures: number;
  private readonly windowMs: number;
  private readonly records = new Map<string, FailureRecord>();

  constructor(maxFailures: number = DEFAULT_MAX_FAILURES, windowMs: number = DEFAULT_WINDOW_MS) {
    this.maxFailures = maxFailures;
    this.windowMs = windowMs;
  }

  private pruneExpired(nowMs: number): void {
    for (const [key, record] of this.records.entries()) {
      if (record.windowEndsAt <= nowMs) {
        this.records.delete(key);
      }
    }
  }

  check(key: string, nowMs: number = Date.now()): RateLimitStatus {
    const record = this.records.get(key);
    if (record === undefined) {
      return { limited: false, retryAfterSeconds: 0 };
    }
    if (record.windowEndsAt <= nowMs) {
      this.records.delete(key);
      return { limited: false, retryAfterSeconds: 0 };
    }
    if (record.failures >= this.maxFailures) {
      const remainingMs = record.windowEndsAt - nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
      return { limited: true, retryAfterSeconds };
    }
    return { limited: false, retryAfterSeconds: 0 };
  }

  recordFailure(key: string, nowMs: number = Date.now()): void {
    if (this.records.size > 1000) {
      this.pruneExpired(nowMs);
    }
    const existing = this.records.get(key);
    if (existing === undefined || existing.windowEndsAt <= nowMs) {
      this.records.set(key, {
        failures: 1,
        windowEndsAt: nowMs + this.windowMs,
      });
      return;
    }
    existing.failures = existing.failures + 1;
  }

  // synchronously check and reserve an attempt before any async work so concurrent bursts cannot bypass the limit
  consumeAttempt(key: string, nowMs: number = Date.now()): RateLimitStatus {
    const status = this.check(key, nowMs);
    if (status.limited === true) {
      return status;
    }
    this.recordFailure(key, nowMs);
    return status;
  }

  reset(key: string): void {
    this.records.delete(key);
  }

  clear(): void {
    this.records.clear();
  }
}

export const twoFactorRateLimiter = new AttemptLimiter();
