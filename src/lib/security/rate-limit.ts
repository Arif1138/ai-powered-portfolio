import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import {
  getSupabaseServerKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from "../ai/providers";
import { isDuplicateContactSubmission } from "./contact-guard";

interface SlidingWindowEntry {
  timestamps: number[];
}

interface DailyCounter {
  dateKey: string;
  count: number;
}

const ipBuckets = new Map<string, SlidingWindowEntry>();
const contactHourlyBuckets = new Map<string, SlidingWindowEntry>();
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

export interface ContactRateLimitDecision {
  allowed: boolean;
  reason?:
    | "per-hour-limit"
    | "daily-quota-exceeded"
    | "quota-backend-unavailable";
  retryAfterSeconds?: number;
  remainingPerHour: number;
  remainingDaily: number;
  backend: "supabase-atomic" | "memory-fallback" | "fail-closed";
}

export function checkContactRateLimitInMemory(
  clientKey: string,
  nowMs = Date.now(),
  options?: { perHourLimit?: number; dailyQuota?: number }
): Omit<ContactRateLimitDecision, "backend"> {
  const perHourLimit =
    options?.perHourLimit ??
    Math.max(1, Number(process.env.CONTACT_RATE_LIMIT_PER_HOUR ?? "3"));
  const dailyQuota =
    options?.dailyQuota ??
    Math.max(1, Number(process.env.CONTACT_DAILY_QUOTA ?? "20"));

  const scope = "contact";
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
      remainingPerHour: 0,
      remainingDaily: 0,
    };
  }

  const windowStart = nowMs - 3_600_000;
  const bucketKey = `${scope}:${clientKey}`;
  const entry = contactHourlyBuckets.get(bucketKey) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);

  if (entry.timestamps.length >= perHourLimit) {
    const oldest = entry.timestamps[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + 3_600_000 - nowMs) / 1000)
    );
    contactHourlyBuckets.set(bucketKey, entry);
    return {
      allowed: false,
      reason: "per-hour-limit",
      retryAfterSeconds,
      remainingPerHour: 0,
      remainingDaily: Math.max(0, dailyQuota - scopeDaily.count),
    };
  }

  entry.timestamps.push(nowMs);
  contactHourlyBuckets.set(bucketKey, entry);
  scopeDaily.count += 1;

  return {
    allowed: true,
    remainingPerHour: Math.max(0, perHourLimit - entry.timestamps.length),
    remainingDaily: Math.max(0, dailyQuota - scopeDaily.count),
  };
}

/**
 * Enforces distributed atomic hourly (max 3/hr per IP) and global daily (max 20/day)
 * contact quotas in Supabase. Fails closed whenever the rate-limit backend is
 * unavailable so arbitrary contact floods cannot reach Resend.
 */
export async function checkDistributedContactRateLimit(params: {
  clientKey: string;
  nowMs?: number;
  perHourLimit?: number;
  dailyQuota?: number;
  failClosed?: boolean;
  allowMemoryFallbackForTests?: boolean;
}): Promise<ContactRateLimitDecision> {
  const nowMs = params.nowMs ?? Date.now();
  const perHourLimit =
    params.perHourLimit ??
    Math.max(1, Number(process.env.CONTACT_RATE_LIMIT_PER_HOUR ?? "3"));
  const dailyQuota =
    params.dailyQuota ??
    Math.max(1, Number(process.env.CONTACT_DAILY_QUOTA ?? "20"));
  const failClosed = params.failClosed ?? true;

  if (isSupabaseConfigured()) {
    try {
      const supabaseUrl = getSupabaseUrl();
      const supabaseKey = getSupabaseServerKey();
      if (supabaseUrl && supabaseKey) {
        const supabase = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const clientHash = hashClientIdentifier(`contact:${params.clientKey}`);

        // 1. Prefer dedicated consume_contact_rate_limit RPC (migration 003)
        const dedicated = await supabase.rpc("consume_contact_rate_limit", {
          p_client_hash: clientHash,
          p_per_hour_limit: perHourLimit,
          p_daily_quota: dailyQuota,
          p_now: new Date(nowMs).toISOString(),
        });

        const dedicatedRow = Array.isArray(dedicated.data)
          ? dedicated.data[0]
          : dedicated.data;
        if (!dedicated.error && dedicatedRow && typeof dedicatedRow.allowed === "boolean") {
          return {
            allowed: dedicatedRow.allowed,
            reason:
              dedicatedRow.reason === "daily-quota-exceeded" ||
              dedicatedRow.reason === "per-hour-limit"
                ? dedicatedRow.reason
                : undefined,
            retryAfterSeconds:
              typeof dedicatedRow.retry_after_seconds === "number"
                ? dedicatedRow.retry_after_seconds
                : undefined,
            remainingPerHour: Number(dedicatedRow.remaining_per_hour ?? 0),
            remainingDaily: Number(dedicatedRow.remaining_daily ?? 0),
            backend: "supabase-atomic",
          };
        }

        // 2. Fallback to existing deployed migration 002 RPC using UTC hour-floored bucket key
        const missingDedicatedRpc =
          dedicated.error?.code === "PGRST202" ||
          dedicated.error?.code === "42883" ||
          Boolean(dedicated.error?.message?.includes("consume_contact_rate_limit"));

        if (missingDedicatedRpc) {
          const hourFloorMs = Math.floor(nowMs / 3_600_000) * 3_600_000;
          const legacyRpc = await supabase.rpc("consume_api_rate_limit", {
            p_scope: "contact",
            p_client_hash: clientHash,
            p_per_minute_limit: perHourLimit,
            p_daily_quota: dailyQuota,
            p_now: new Date(hourFloorMs).toISOString(),
          });

          const legacyRow = Array.isArray(legacyRpc.data)
            ? legacyRpc.data[0]
            : legacyRpc.data;
          if (!legacyRpc.error && legacyRow && typeof legacyRow.allowed === "boolean") {
            const retryAfterSeconds =
              legacyRow.reason === "per-minute-limit"
                ? Math.max(1, Math.ceil((hourFloorMs + 3_600_000 - nowMs) / 1000))
                : typeof legacyRow.retry_after_seconds === "number"
                  ? legacyRow.retry_after_seconds
                  : undefined;

            return {
              allowed: legacyRow.allowed,
              reason:
                legacyRow.reason === "daily-quota-exceeded"
                  ? "daily-quota-exceeded"
                  : legacyRow.reason === "per-minute-limit"
                    ? "per-hour-limit"
                    : undefined,
              retryAfterSeconds,
              remainingPerHour: Number(legacyRow.remaining_per_minute ?? 0),
              remainingDaily: Number(legacyRow.remaining_daily ?? 0),
              backend: "supabase-atomic",
            };
          }

          if (legacyRpc.error) {
            console.warn(
              "[contact-rate-limit] Supabase atomic RPC unavailable:",
              legacyRpc.error.message
            );
          }
        } else if (dedicated.error) {
          console.warn(
            "[contact-rate-limit] Supabase atomic RPC unavailable:",
            dedicated.error.message
          );
        }
      }
    } catch (error) {
      console.warn(
        "[contact-rate-limit] Distributed contact quota check failed:",
        error instanceof Error ? error.message : "unknown error"
      );
    }
  } else if (failClosed && !params.allowMemoryFallbackForTests) {
    console.warn("[contact-rate-limit] Supabase quota backend is not configured.");
  }

  if (failClosed && !params.allowMemoryFallbackForTests) {
    return {
      allowed: false,
      reason: "quota-backend-unavailable",
      retryAfterSeconds: 60,
      remainingPerHour: 0,
      remainingDaily: 0,
      backend: "fail-closed",
    };
  }

  const localDecision = checkContactRateLimitInMemory(params.clientKey, nowMs, {
    perHourLimit,
    dailyQuota,
  });
  return {
    ...localDecision,
    backend: "memory-fallback",
  };
}

export interface DistributedDuplicateDecision {
  duplicate: boolean;
  unavailable?: boolean;
  idempotencyKey: string;
  backend: "memory-cache" | "supabase-atomic" | "fail-closed";
}

const CONTACT_DEDUP_WINDOW_MS = 5 * 60 * 1000;

/**
 * Enforces cross-instance distributed duplicate suppression across Vercel
 * serverless instances using Supabase's atomic counter RPC and generates
 * a deterministic Resend Idempotency-Key for the 5-minute window.
 */
export async function checkDistributedContactDuplicate(params: {
  fingerprint: string;
  nowMs?: number;
  failClosed?: boolean;
}): Promise<DistributedDuplicateDecision> {
  const nowMs = params.nowMs ?? Date.now();
  const failClosed = params.failClosed ?? true;
  const windowIndex = Math.floor(nowMs / CONTACT_DEDUP_WINDOW_MS);
  const windowStartIso = new Date(windowIndex * CONTACT_DEDUP_WINDOW_MS).toISOString();
  const idempotencyKey = `contact-${params.fingerprint}-${windowIndex}`;

  if (isDuplicateContactSubmission(params.fingerprint, nowMs)) {
    return {
      duplicate: true,
      idempotencyKey,
      backend: "memory-cache",
    };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabaseUrl = getSupabaseUrl();
      const supabaseKey = getSupabaseServerKey();
      if (supabaseUrl && supabaseKey) {
        const supabase = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await supabase.rpc("consume_api_rate_limit", {
          p_scope: "contact-dedup",
          p_client_hash: params.fingerprint,
          p_per_minute_limit: 1,
          p_daily_quota: 5000,
          p_now: windowStartIso,
        });

        const row = Array.isArray(data) ? data[0] : data;
        if (!error && row && typeof row.allowed === "boolean") {
          return {
            duplicate: !row.allowed,
            idempotencyKey,
            backend: "supabase-atomic",
          };
        }

        if (error) {
          console.warn(
            "[contact-dedup] Supabase atomic dedup RPC unavailable:",
            error.message
          );
        }
      }
    } catch (error) {
      console.warn(
        "[contact-dedup] Distributed dedup check failed:",
        error instanceof Error ? error.message : "unknown error"
      );
    }
  }

  if (failClosed) {
    return {
      duplicate: false,
      unavailable: true,
      idempotencyKey,
      backend: "fail-closed",
    };
  }

  return {
    duplicate: false,
    idempotencyKey,
    backend: "memory-cache",
  };
}

export function resetRateLimitsForTests() {
  ipBuckets.clear();
  contactHourlyBuckets.clear();
  dailyCounters.clear();
}
