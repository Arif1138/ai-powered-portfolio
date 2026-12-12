import fs from "node:fs";
import path from "node:path";
import { getSupabaseUrl } from "../src/lib/ai/providers";

interface ProbeSpec {
  name: string;
  path: string;
  method: "GET" | "POST";
  body?: Record<string, unknown>;
}

const PROBES: ProbeSpec[] = [
  {
    name: "table:knowledge_documents",
    path: "/rest/v1/knowledge_documents?select=id",
    method: "GET",
  },
  {
    name: "table:knowledge_chunks",
    path: "/rest/v1/knowledge_chunks?select=id",
    method: "GET",
  },
  {
    name: "table:api_rate_limit_counters",
    path: "/rest/v1/api_rate_limit_counters?select=bucket_key",
    method: "GET",
  },
  {
    name: "rpc:match_knowledge_hybrid",
    path: "/rest/v1/rpc/match_knowledge_hybrid",
    method: "POST",
    body: {
      query_embedding: new Array(768).fill(0),
      query_text: "GhostHunter",
      match_count: 1,
    },
  },
  {
    name: "rpc:consume_api_rate_limit",
    path: "/rest/v1/rpc/consume_api_rate_limit",
    method: "POST",
    body: {
      p_scope: "audit-sec",
      p_client_hash: "00000000000000000000000000000000",
      p_per_minute_limit: 1,
      p_daily_quota: 1,
    },
  },
];

async function main() {
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envLocalPath);
  }

  const supabaseUrl = getSupabaseUrl();
  if (!supabaseUrl) {
    console.error("[verify:supabase-security] SUPABASE_URL is not configured.");
    process.exit(1);
  }

  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!publishableKey) {
    console.error(
      "[verify:supabase-security] Missing SUPABASE_PUBLISHABLE_KEY (sb_publishable_...) in .env.local. Refusing to accept dummy-key / Invalid JWT results."
    );
    process.exit(2);
  }

  const results: Array<{
    target: string;
    status: number;
    code: string | null;
    blockedByPostgresPermission: boolean;
  }> = [];

  let allBlockedProperly = true;

  for (const probe of PROBES) {
    const res = await fetch(`${supabaseUrl}${probe.path}`, {
      method: probe.method,
      headers: {
        apikey: publishableKey,
        ...(probe.method === "POST"
          ? { "content-type": "application/json" }
          : {}),
      },
      body: probe.body ? JSON.stringify(probe.body) : undefined,
    });

    const rawText = await res.text();
    let code: string | null = null;
    let message = rawText;
    try {
      const parsed = JSON.parse(rawText) as { code?: string; message?: string };
      code = parsed.code ?? null;
      message = parsed.message ?? rawText;
    } catch {
      // Plain text error body
    }

    const isJwtOrKeyError = /invalid\s*jwt|invalid\s*api\s*key|\bjws\b/i.test(
      `${code ?? ""} ${message}`
    );
    const isPermissionDenied =
      (res.status === 401 || res.status === 403) &&
      !isJwtOrKeyError &&
      (code === "42501" || /permission denied/i.test(message));

    if (!isPermissionDenied) {
      allBlockedProperly = false;
    }

    results.push({
      target: probe.name,
      status: res.status,
      code,
      blockedByPostgresPermission: isPermissionDenied,
    });
  }

  console.log(
    JSON.stringify(
      {
        allBlockedProperly,
        headerMode: "apikey-only",
        probes: results,
      },
      null,
      2
    )
  );

  if (!allBlockedProperly) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(
    "[verify:supabase-security] Failed:",
    err instanceof Error ? err.message : "unknown error"
  );
  process.exit(1);
});
