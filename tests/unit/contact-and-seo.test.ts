import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as contactPost } from "@/app/api/contact/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { PROJECTS_ALLOWLIST } from "@/config/projects-allowlist";
import { buildApprovedKnowledgeDocuments } from "@/lib/rag/documents";
import {
  buildContactEmailPayload,
  ContactRequestSchema,
  escapeHtml,
  extractSafeResendErrorDiagnostic,
  getContactEmailConfig,
  resetContactDeduplicationForTests,
} from "@/lib/security/contact-guard";
import {
  checkContactRateLimitInMemory,
  checkDistributedContactRateLimit,
  resetRateLimitsForTests,
} from "@/lib/security/rate-limit";

const mockRpcState = {
  mode: "ok" as "ok" | "missing-003" | "rpc-error",
  hourlyCounts: new Map<string, number>(),
  dedupKeys: new Set<string>(),
  dailyCount: 0,
};

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    rpc: vi.fn(async (fnName: string, args: Record<string, unknown>) => {
      if (mockRpcState.mode === "rpc-error") {
        return { data: null, error: { message: "connection refused" } };
      }

      if (args.p_scope === "contact-dedup") {
        const key = `${String(args.p_client_hash)}:${String(args.p_now)}`;
        if (mockRpcState.dedupKeys.has(key)) {
          return {
            data: [
              {
                allowed: false,
                reason: "per-minute-limit",
                retry_after_seconds: 300,
                remaining_per_minute: 0,
                remaining_daily: 5000,
              },
            ],
            error: null,
          };
        }
        mockRpcState.dedupKeys.add(key);
        return {
          data: [
            {
              allowed: true,
              reason: null,
              retry_after_seconds: null,
              remaining_per_minute: 0,
              remaining_daily: 4999,
            },
          ],
          error: null,
        };
      }

      if (fnName === "consume_contact_rate_limit" && mockRpcState.mode === "missing-003") {
        return {
          data: null,
          error: {
            code: "PGRST202",
            message: "Could not find the function public.consume_contact_rate_limit",
          },
        };
      }

      const clientHash = String(args.p_client_hash ?? "");
      const perHour = Number(
        fnName === "consume_contact_rate_limit"
          ? args.p_per_hour_limit ?? 3
          : args.p_per_minute_limit ?? 3
      );
      const dailyQuota = Number(args.p_daily_quota ?? 20);

      if (mockRpcState.dailyCount >= dailyQuota) {
        return {
          data: [
            {
              allowed: false,
              reason: "daily-quota-exceeded",
              retry_after_seconds: 3600,
              remaining_per_hour: 0,
              remaining_per_minute: 0,
              remaining_daily: 0,
            },
          ],
          error: null,
        };
      }

      const currentHourly = mockRpcState.hourlyCounts.get(clientHash) ?? 0;
      if (currentHourly >= perHour) {
        return {
          data: [
            {
              allowed: false,
              reason:
                fnName === "consume_contact_rate_limit"
                  ? "per-hour-limit"
                  : "per-minute-limit",
              retry_after_seconds: 1800,
              remaining_per_hour: 0,
              remaining_per_minute: 0,
              remaining_daily: Math.max(0, dailyQuota - mockRpcState.dailyCount),
            },
          ],
          error: null,
        };
      }

      mockRpcState.hourlyCounts.set(clientHash, currentHourly + 1);
      mockRpcState.dailyCount += 1;

      return {
        data: [
          {
            allowed: true,
            reason: null,
            retry_after_seconds: null,
            remaining_per_hour: perHour - (currentHourly + 1),
            remaining_per_minute: perHour - (currentHourly + 1),
            remaining_daily: dailyQuota - mockRpcState.dailyCount,
          },
        ],
        error: null,
      };
    }),
  })),
}));

const ENV_KEYS = [
  "RESEND_API_KEY",
  "CONTACT_FROM_EMAIL",
  "CONTACT_TO_EMAIL",
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

let savedEnv: Record<string, string | undefined> = {};

function makeContactReq(
  body: Record<string, unknown>,
  ip = "203.0.113.10"
): NextRequest {
  return new NextRequest("http://localhost:3000/api/contact", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("Contact Form Security, Rate Limiting & Resend Integration", () => {
  beforeEach(() => {
    savedEnv = {};
    for (const key of ENV_KEYS) {
      savedEnv[key] = process.env[key];
    }
    process.env.RESEND_API_KEY = "re_test_dummy_key";
    process.env.CONTACT_FROM_EMAIL = "onboarding@resend.dev";
    process.env.CONTACT_TO_EMAIL = "ariferdemtasgin@gmail.com";
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_test_placeholder";

    mockRpcState.mode = "ok";
    mockRpcState.hourlyCounts.clear();
    mockRpcState.dedupKeys.clear();
    mockRpcState.dailyCount = 0;

    resetRateLimitsForTests();
    resetContactDeduplicationForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    for (const key of ENV_KEYS) {
      const prev = savedEnv[key];
      if (prev === undefined) delete process.env[key];
      else process.env[key] = prev;
    }
  });

  it("delivers valid EN/TR submissions strictly to owner email using Reply-To, Idempotency-Key, and HTML escaping", async () => {
    const sentPayloads: Record<string, unknown>[] = [];
    const sentHeaders: HeadersInit[] = [];
    const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
      sentPayloads.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
      sentHeaders.push(init?.headers ?? {});
      return new Response(JSON.stringify({ id: "email_test_123" }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const req = makeContactReq({
      locale: "en",
      fullName: "Ada Lovelace",
      email: "ada@example.com",
      company: "Analytical Engines <Inc>",
      subject: "internship",
      message: "Hello Arif, we reviewed your GhostHunter & RAG portfolio <script>alert(1)</script>!",
      // Attempt arbitrary recipient/sender overwrite
      to: "attacker@evil.com",
      from: "spoof@evil.com",
      cc: "copy@evil.com",
      reply_to: "hijack@evil.com",
    });

    const res = await contactPost(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, emailId: "email_test_123" });

    // Exactly ONE email call (never auto-replying to visitor) + Idempotency-Key header set
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const hdr = sentHeaders[0] as Record<string, string>;
    expect(hdr["Idempotency-Key"]).toMatch(/^contact-[a-f0-9]{32}-\d+$/);
    const payload = sentPayloads[0]!;
    expect(payload.from).toBe("onboarding@resend.dev");
    expect(payload.to).toEqual(["ariferdemtasgin@gmail.com"]);
    expect(payload.reply_to).toBe("ada@example.com");
    expect(payload.cc).toBeUndefined();
    expect(String(payload.subject)).toContain("Internship Opportunity — Ada Lovelace");
    expect(String(payload.html)).not.toContain("<script>");
    expect(String(payload.html)).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(String(payload.html)).toContain("Analytical Engines &lt;Inc&gt;");
  });

  it("rejects header injection, multi-recipient emails, invalid subjects, and short/oversized messages", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    // Header injection in name
    const headerInjRes = await contactPost(
      makeContactReq({
        locale: "en",
        fullName: "Bob\r\nBcc: victim@evil.com",
        email: "bob@example.com",
        subject: "job",
        message: "Valid length message here for engineering role.",
      })
    );
    expect(headerInjRes.status).toBe(400);

    // Multi-recipient comma injection in email
    const multiEmailRes = await contactPost(
      makeContactReq({
        locale: "en",
        fullName: "Bob Builder",
        email: "bob@example.com,evil@attacker.com",
        subject: "job",
        message: "Valid length message here for engineering role.",
      })
    );
    expect(multiEmailRes.status).toBe(400);

    // Invalid subject category
    const badSubjectRes = await contactPost(
      makeContactReq({
        locale: "tr",
        fullName: "Deniz Yılmaz",
        email: "deniz@example.com",
        subject: "spam-offer",
        message: "Merhaba Arif, staj ilanı hakkında görüşmek isteriz.",
      })
    );
    expect(badSubjectRes.status).toBe(400);
    const badJson = (await badSubjectRes.json()) as { code: string; message: string };
    expect(badJson.code).toBe("VALIDATION_ERROR");
    expect(badJson.message).toContain("Lütfen");

    expect(fetchMock).not.toHaveBeenCalled();

    // Direct escapeHtml & schema check
    expect(escapeHtml(`"a" & <b class='x'>`)).toBe(
      "&quot;a&quot; &amp; &lt;b class=&#39;x&#39;&gt;"
    );
    const parsed = ContactRequestSchema.parse({
      locale: "tr",
      fullName: "Test User",
      email: "test@example.com",
      company: "",
      subject: "collaboration",
      message: "Proje iş birliği hakkında mesaj içeriği.",
    });
    const formatted = buildContactEmailPayload(parsed, {
      apiKey: "re_x",
      toEmail: "ariferdemtasgin@gmail.com",
      fromEmail: "BEYOND THE CODE <contact@example.com>",
      usingResendSandbox: false,
    });
    expect(formatted.subject).toContain("Proje İş Birliği — Test User");
  });

  it("silently drops honeypot spam and blocks duplicate re-submissions even across cold serverless instances", async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ id: "email_ok" }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    // Honeypot filled by bot -> silent 200 without invoking Resend or consuming quota
    const botRes = await contactPost(
      makeContactReq({
        locale: "en",
        fullName: "Bot User",
        email: "bot@example.com",
        subject: "general",
        message: "This is an automated spam test payload of sufficient length.",
        website: "https://spam-link.example",
      })
    );
    expect(botRes.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();

    // Legitimate submit on instance A
    const legitimateBody = {
      locale: "tr",
      fullName: "Ahmet Demir",
      email: "ahmet@example.com",
      subject: "internship",
      message: "Yazılım mühendisliği stajı için görüşmek istiyoruz.",
    };
    const first = await contactPost(makeContactReq(legitimateBody, "198.51.100.5"));
    expect(first.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Simulate a separate cold Vercel serverless instance (local Map empty)
    resetContactDeduplicationForTests();
    const coldInstanceDup = await contactPost(
      makeContactReq(legitimateBody, "198.51.100.5")
    );
    expect(coldInstanceDup.status).toBe(409);
    const dupBody = (await coldInstanceDup.json()) as { code: string };
    expect(dupBody.code).toBe("DUPLICATE_SUBMISSION");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("enforces 3/hour per IP, 20/day global quota, legacy 002 RPC fallback, and fail-closed on DB outage", async () => {
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ id: "email_ok" }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    // Test seamless fallback if migration 003 hasn't been executed yet (PGRST202 -> consume_api_rate_limit)
    mockRpcState.mode = "missing-003";

    for (let i = 1; i <= 3; i += 1) {
      const okRes = await contactPost(
        makeContactReq(
          {
            locale: "en",
            fullName: `Sender ${i}`,
            email: `sender${i}@example.com`,
            subject: "general",
            message: `Inquiry number ${i} with unique content for hourly quota check.`,
          },
          "192.0.2.50"
        )
      );
      expect(okRes.status).toBe(200);
    }

    // 4th request within same hour from same IP -> 429 RATE_LIMITED
    const blockedHour = await contactPost(
      makeContactReq(
        {
          locale: "en",
          fullName: "Sender 4",
          email: "sender4@example.com",
          subject: "general",
          message: "Fourth inquiry in the same hour must be blocked.",
        },
        "192.0.2.50"
      )
    );
    expect(blockedHour.status).toBe(429);
    expect(blockedHour.headers.get("Retry-After")).toBeTruthy();

    // Global daily quota = 20 across distinct IPs
    mockRpcState.mode = "ok";
    mockRpcState.hourlyCounts.clear();
    mockRpcState.dailyCount = 20;
    const blockedDay = await contactPost(
      makeContactReq(
        {
          locale: "tr",
          fullName: "Farklı Ziyaretçi",
          email: "visitor21@example.com",
          subject: "collaboration",
          message: "Günlük kota dolduğunda bu istek engellenmelidir.",
        },
        "192.0.2.99"
      )
    );
    expect(blockedDay.status).toBe(429);

    // Fail-closed when Supabase RPC fails -> 503 QUOTA_SERVICE_UNAVAILABLE
    mockRpcState.mode = "rpc-error";
    const rpcErrRes = await contactPost(
      makeContactReq(
        {
          locale: "en",
          fullName: "Outage Tester",
          email: "outage@example.com",
          subject: "job",
          message: "Testing fail-closed quota guarantee during database outage.",
        },
        "192.0.2.77"
      )
    );
    expect(rpcErrRes.status).toBe(503);
    expect(((await rpcErrRes.json()) as { code: string }).code).toBe(
      "QUOTA_SERVICE_UNAVAILABLE"
    );

    // Fail-closed when Supabase env vars are missing entirely
    delete process.env.SUPABASE_URL;
    const noDbDecision = await checkDistributedContactRateLimit({
      clientKey: "198.51.100.1",
    });
    expect(noDbDecision.allowed).toBe(false);
    expect(noDbDecision.backend).toBe("fail-closed");
    expect(noDbDecision.reason).toBe("quota-backend-unavailable");

    // Verify pure hourly in-memory helper boundaries (3/hr/IP, 20/day global)
    const now = 1_700_000_000_000;
    expect(checkContactRateLimitInMemory("10.0.0.1", now).allowed).toBe(true);
    expect(checkContactRateLimitInMemory("10.0.0.1", now + 10_000).allowed).toBe(true);
    expect(checkContactRateLimitInMemory("10.0.0.1", now + 20_000).allowed).toBe(true);
    const overHr = checkContactRateLimitInMemory("10.0.0.1", now + 30_000);
    expect(overHr.allowed).toBe(false);
    expect(overHr.reason).toBe("per-hour-limit");
    // Unlocks after 1 hour
    expect(checkContactRateLimitInMemory("10.0.0.1", now + 3_601_000).allowed).toBe(
      true
    );
  });

  it("returns 502 on Resend outage without leaking keys and 503 when Resend env is unconfigured", async () => {
    const fetchFail = vi.fn(
      async () => new Response("Provider error", { status: 500 })
    );
    vi.stubGlobal("fetch", fetchFail);

    const providerFailRes = await contactPost(
      makeContactReq({
        locale: "en",
        fullName: "Grace Hopper",
        email: "grace@example.com",
        subject: "job",
        message: "Following up regarding compiler & backend engineering work.",
      })
    );
    expect(providerFailRes.status).toBe(502);
    const failText = await providerFailRes.text();
    expect(failText).not.toContain("re_test_dummy_key");
    expect(failText).toContain("DELIVERY_FAILED");

    delete process.env.RESEND_API_KEY;
    const unconfRes = await contactPost(
      makeContactReq({
        locale: "en",
        fullName: "Grace Hopper",
        email: "grace@example.com",
        subject: "job",
        message: "Following up regarding compiler & backend engineering work.",
      })
    );
    expect(unconfRes.status).toBe(503);
    expect(((await unconfRes.json()) as { code: string }).code).toBe(
      "CONTACT_NOT_CONFIGURED"
    );
  });

  it("strips accidental surrounding quotes/whitespace from env vars and rejects malformed RESEND_API_KEY values", async () => {
    process.env.RESEND_API_KEY = '  "re_test_dummy_key"  ';
    process.env.CONTACT_FROM_EMAIL = ' "onboarding@resend.dev" ';
    process.env.CONTACT_TO_EMAIL = " 'ariferdemtasgin@gmail.com' ";

    const normalized = getContactEmailConfig();
    expect(normalized).toEqual({
      apiKey: "re_test_dummy_key",
      fromEmail: "onboarding@resend.dev",
      toEmail: "ariferdemtasgin@gmail.com",
      usingResendSandbox: true,
    });

    const sentHeaders: HeadersInit[] = [];
    const sentPayloads: Record<string, unknown>[] = [];
    const fetchMock = vi.fn(async (_url: string | URL, init?: RequestInit) => {
      sentHeaders.push(init?.headers ?? {});
      sentPayloads.push(JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>);
      return new Response(JSON.stringify({ id: "email_norm_ok" }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await contactPost(
      makeContactReq({
        locale: "en",
        fullName: "Alan Turing",
        email: "alan@example.com",
        subject: "internship",
        message: "Testing normalized Resend header and sender formatting.",
      })
    );
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const hdr = sentHeaders[0] as Record<string, string>;
    expect(hdr.Authorization).toBe("Bearer re_test_dummy_key");
    expect(hdr["User-Agent"]).toBe("beyond-the-code-portfolio/1.0");
    expect(hdr["Content-Type"]).toBe("application/json");
    expect(hdr["Idempotency-Key"]).toMatch(/^contact-[a-f0-9]{32}-\d+$/);
    expect(sentPayloads[0]?.from).toBe("onboarding@resend.dev");
    expect(sentPayloads[0]?.to).toEqual(["ariferdemtasgin@gmail.com"]);

    // Malformed keys must fail cleanly as unconfigured (503) rather than hitting Resend with 400
    for (const badKey of [
      "Bearer re_test_dummy_key",
      "RESEND_API_KEY=re_test_dummy_key",
      "re_bad key",
      "not_a_resend_key",
    ]) {
      process.env.RESEND_API_KEY = badKey;
      expect(getContactEmailConfig()).toBeNull();
      const badRes = await contactPost(
        makeContactReq({
          locale: "en",
          fullName: "Alan Turing",
          email: "alan@example.com",
          subject: "job",
          message: `Checking bad key format handling for ${badKey}.`,
        })
      );
      expect(badRes.status).toBe(503);
      expect(((await badRes.json()) as { code: string }).code).toBe(
        "CONTACT_NOT_CONFIGURED"
      );
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("logs only status and allowlisted errorType on HTTP 400 without raw provider bodies, secrets, or visitor PII", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const rawLeakyMessage =
      "RAW_PROVIDER_TEXT API key is invalid for test@example.com re_secret_999 Bearer tok_abc";
    const fetch400 = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            statusCode: 400,
            name: "validation_error",
            message: rawLeakyMessage,
          }),
          { status: 400, headers: { "content-type": "application/json" } }
        )
    );
    vi.stubGlobal("fetch", fetch400);

    const secretMessage = "Private recruiter inquiry content that must never be logged.";
    const res = await contactPost(
      makeContactReq({
        locale: "tr",
        fullName: "Gizem Kaya",
        email: "gizem.private@example.com",
        subject: "collaboration",
        message: secretMessage,
      })
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as {
      code: string;
      errorType: string;
      message: string;
    };
    expect(body.code).toBe("DELIVERY_FAILED");
    expect(body.errorType).toBe("validation_error");
    expect(JSON.stringify(body)).not.toContain("RAW_PROVIDER_TEXT");

    const contactWarnCall = warnSpy.mock.calls.find(
      (args) => typeof args[0] === "string" && args[0].includes("[contact]")
    );
    expect(contactWarnCall).toBeDefined();
    const logLine = String(contactWarnCall?.[0] ?? "");
    expect(logLine).toContain("status=400");
    expect(logLine).toContain("errorType=validation_error");
    expect(logLine).not.toContain("RAW_PROVIDER_TEXT");
    expect(logLine).not.toContain("test@example.com");
    expect(logLine).not.toContain("re_secret_999");
    expect(logLine).not.toContain("re_test_dummy_key");
    expect(logLine).not.toContain("gizem.private@example.com");
    expect(logLine).not.toContain(secretMessage);

    expect(
      extractSafeResendErrorDiagnostic(
        400,
        '{"name":"invalid_idempotency_key","message":"Idempotency key invalid"}'
      )
    ).toEqual({
      status: 400,
      errorType: "invalid_idempotency_key",
    });

    expect(
      extractSafeResendErrorDiagnostic(
        400,
        '{"name":"custom_leaky_error","message":"Leaky raw details"}'
      )
    ).toEqual({
      status: 400,
      errorType: "unknown_error",
    });
  });

  it("never exposes contact messages in RAG corpus and keeps complete EN/TR sitemap & robots", () => {
    const ragDocs = buildApprovedKnowledgeDocuments();
    expect(ragDocs.some((d) => d.sourceKey.includes("contact-message"))).toBe(false);

    const robotsCfg = robots();
    expect(robotsCfg.sitemap).toContain("/sitemap.xml");

    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/tr/recruiter"))).toBe(true);
    for (const project of PROJECTS_ALLOWLIST) {
      expect(urls.some((u) => u.endsWith(`/projects/${project.slug}`))).toBe(true);
      expect(urls.some((u) => u.endsWith(`/tr/projects/${project.slug}`))).toBe(
        true
      );
    }
  });
});
