interface SlidingWindowEntry {
  timestamps: number[];
}

const ipBuckets = new Map<string, SlidingWindowEntry>();
let dailyCounter = {
  dateKey: "",
  count: 0,
};

function getUtcDateKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export interface RateLimitDecision {
  allowed: boolean;
  reason?: "per-minute-limit" | "daily-quota-exceeded";
  retryAfterSeconds?: number;
  remainingPerMinute: number;
  remainingDaily: number;
}

export function checkChatRateLimit(
  clientKey: string,
  nowMs = Date.now(),
  options?: { perMinuteLimit?: number; dailyQuota?: number }
): RateLimitDecision {
  const perMinuteLimit =
    options?.perMinuteLimit ??
    Math.max(1, Number(process.env.AI_RATE_LIMIT_PER_MIN ?? "10"));
  const dailyQuota =
    options?.dailyQuota ??
    Math.max(1, Number(process.env.AI_DAILY_QUOTA ?? "200"));

  const today = getUtcDateKey(nowMs);
  if (dailyCounter.dateKey !== today) {
    dailyCounter = { dateKey: today, count: 0 };
  }

  if (dailyCounter.count >= dailyQuota) {
    return {
      allowed: false,
      reason: "daily-quota-exceeded",
      retryAfterSeconds: 3600,
      remainingPerMinute: 0,
      remainingDaily: 0,
    };
  }

  const windowStart = nowMs - 60_000;
  const entry = ipBuckets.get(clientKey) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);

  if (entry.timestamps.length >= perMinuteLimit) {
    const oldest = entry.timestamps[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + 60_000 - nowMs) / 1000)
    );
    ipBuckets.set(clientKey, entry);
    return {
      allowed: false,
      reason: "per-minute-limit",
      retryAfterSeconds,
      remainingPerMinute: 0,
      remainingDaily: Math.max(0, dailyQuota - dailyCounter.count),
    };
  }

  entry.timestamps.push(nowMs);
  ipBuckets.set(clientKey, entry);
  dailyCounter.count += 1;

  return {
    allowed: true,
    remainingPerMinute: Math.max(0, perMinuteLimit - entry.timestamps.length),
    remainingDaily: Math.max(0, dailyQuota - dailyCounter.count),
  };
}

export function resetRateLimitsForTests() {
  ipBuckets.clear();
  dailyCounter = { dateKey: "", count: 0 };
}
