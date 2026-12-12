import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import {
  getSupabaseServerKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from "../ai/providers";

interface SlidingWindowEntry {
  timestamps: number[];
}

interface DailyCounter {
  dateKey: string;
  count: number;
}

const ipBuckets = new Map<string, SlidingWindowEntry>();
const dailyCounters = new Map<string, DailyCounter>();

function getUtcDateKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function extractScope(clientKey: string): string {
  const colonIdx = clientKey.indexOf(":");
  if (colonIdx > 0) {
    return clientKey.slice(0, colonIdx);
  }
  return "chat";
}

export function hashClientIdentifier(rawKey: string): string {
  return createHash("sha256").update(rawKey, "utf8").digest("hex").slice(0, 32);
}

export interface RateLimitDecision {
  allowed: boolean;
  reason?:
    | "per-minute-limit"
    | "daily-quota-exceeded"
    | "quota-backend-unavailable";
  retryAfterSeconds?: number;
  remainingPerMinute: number;
  remainingDaily: number;
}

export interface DistributedRateLimitDecision extends RateLimitDecision {
  backend: "supabase-atomic" | "memory-fallback" | "fail-closed";
}

export function checkChatRateLimit(
  clientKey: string,
  nowMs = Date.now(),
  options?: { perMinuteLimit?: number; dailyQuota?: number }
): RateLimitDecision {
  const scope = extractScope(clientKey);
  const perMinuteLimit =
    options?.perMinuteLimit ??
    Math.max(1, Number(process.env.AI_RATE_LIMIT_PER_MIN ?? "10"));
  const dailyQuota =
    options?.dailyQuota ??
    Math.max(1, Number(process.env.AI_DAILY_QUOTA ?? "200"));

  const today = getUtcDateKey(nowMs);
  let scopeDaily = dailyCounters.get(scope);
  if (!scopeDaily || scopeDaily.dateKey !== today) {
    scopeDaily = { dateKey: today, count: 0 };
    dailyCounters.set(scope, scopeDaily);
  }

  if (scopeDaily.count >= dailyQuota) {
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
      remainingDaily: Math.max(0, dailyQuota - scopeDaily.count),
    };
  }

  entry.timestamps.push(nowMs);
  ipBuckets.set(clientKey, entry);
  scopeDaily.count += 1;

  return {
    allowed: true,
    remainingPerMinute: Math.max(0, perMinuteLimit - entry.timestamps.length),
    remainingDaily: Math.max(0, dailyQuota - scopeDaily.count),
  };
}

export async function checkDistributedRateLimit(params: {
  scope: "chat" | "contact";
  clientKey: string;
  nowMs?: number;
  perMinuteLimit?: number;
  dailyQuota?: number;
  failClosedInProduction?: boolean;
  isProduction?: boolean;
}): Promise<DistributedRateLimitDecision> {
  const nowMs = params.nowMs ?? Date.now();
  const perMinuteLimit =
    params.perMinuteLimit ??
    Math.max(1, Number(process.env.AI_RATE_LIMIT_PER_MIN ?? "10"));
  const dailyQuota =
    params.dailyQuota ??
    Math.max(1, Number(process.env.AI_DAILY_QUOTA ?? "200"));
  const failClosedInProduction =
    params.failClosedInProduction ?? params.scope === "chat";
  const isProduction = params.isProduction ?? process.env.NODE_ENV === "production";

  if (isSupabaseConfigured()) {
    try {
      const supabaseUrl = getSupabaseUrl();
      const supabaseKey = getSupabaseServerKey();
      if (supabaseUrl && supabaseKey) {
        const supabase = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await supabase.rpc("consume_api_rate_limit", {
          p_scope: params.scope,
          p_client_hash: hashClientIdentifier(`${params.scope}:${params.clientKey}`),
          p_per_minute_limit: perMinuteLimit,
          p_daily_quota: dailyQuota,
          p_now: new Date(nowMs).toISOString(),
        });

        const row = Array.isArray(data) ? data[0] : data;
        if (!error && row && typeof row.allowed === "boolean") {
          return {
            allowed: row.allowed,
            reason:
              row.reason === "daily-quota-exceeded" ||
              row.reason === "per-minute-limit"
                ? row.reason
                : undefined,
            retryAfterSeconds:
              typeof row.retry_after_seconds === "number"
                ? row.retry_after_seconds
                : undefined,
            remainingPerMinute: Number(row.remaining_per_minute ?? 0),
            remainingDaily: Number(row.remaining_daily ?? 0),
            backend: "supabase-atomic",
          };
        }

        if (error) {
          console.warn(
            "[rate-limit] Supabase atomic RPC unavailable:",
            error.message
          );
        } else {
          console.warn("[rate-limit] Supabase atomic RPC returned unexpected payload.");
        }
      }
    } catch (error) {
      console.warn(
        "[rate-limit] Distributed rate-limit check failed:",
        error instanceof Error ? error.message : "unknown error"
      );
    }
  } else if (isProduction && failClosedInProduction) {
    console.warn("[rate-limit] Supabase quota backend is not configured in production.");
  }

  if (isProduction && failClosedInProduction) {
    return {
      allowed: false,
      reason: "quota-backend-unavailable",
      retryAfterSeconds: 60,
      remainingPerMinute: 0,
      remainingDaily: 0,
      backend: "fail-closed",
    };
  }

  const localDecision = checkChatRateLimit(
    `${params.scope}:${params.clientKey}`,
    nowMs,
    { perMinuteLimit, dailyQuota }
  );
  return {
    ...localDecision,
    backend: "memory-fallback",
  };
}

export function resetRateLimitsForTests() {
  ipBuckets.clear();
  dailyCounters.clear();
}
