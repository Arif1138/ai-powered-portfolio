import { NextRequest, NextResponse } from "next/server";
import type { Locale } from "@/lib/i18n/config";
import { extractClientIp } from "@/lib/security/chat-guard";
import {
  buildContactEmailPayload,
  computeSubmissionFingerprint,
  ContactRequestSchema,
  extractSafeResendEmailId,
  extractSafeResendErrorDiagnostic,
  getContactEmailConfig,
  isContactServiceConfigured,
  localizeContactError,
  recordContactSubmission,
} from "@/lib/security/contact-guard";
import {
  checkDistributedContactDuplicate,
  checkDistributedContactRateLimit,
} from "@/lib/security/rate-limit";

export { isContactServiceConfigured };

function resolveRequestLocale(raw: unknown): Locale {
  if (
    raw &&
    typeof raw === "object" &&
    "locale" in raw &&
    (raw as { locale?: unknown }).locale === "tr"
  ) {
    return "tr";
  }
  return "en";
}

export async function POST(request: NextRequest) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      {
        code: "INVALID_JSON",
        message: localizeContactError("en", "INVALID_JSON"),
      },
      { status: 400 }
    );
  }

  const fallbackLocale = resolveRequestLocale(raw);
  const parsed = ContactRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: localizeContactError(fallbackLocale, "VALIDATION_ERROR"),
        detail: parsed.error.issues[0]?.message,
      },
      { status: 400 }
    );
  }

  const { locale } = parsed.data;

  // Honeypot trap: silently succeed without touching Resend or rate-limit quota
  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const config = getContactEmailConfig();
  if (!config) {
    return NextResponse.json(
      {
        code: "CONTACT_NOT_CONFIGURED",
        message: localizeContactError(locale, "CONTACT_NOT_CONFIGURED"),
      },
      { status: 503 }
    );
  }

  const clientIp = extractClientIp(request.headers);
  const fingerprint = computeSubmissionFingerprint(clientIp, parsed.data);

  // Distributed cross-instance duplicate check (backed by Supabase + Resend Idempotency-Key)
  const dedup = await checkDistributedContactDuplicate({ fingerprint });
  if (dedup.unavailable) {
    return NextResponse.json(
      {
        code: "QUOTA_SERVICE_UNAVAILABLE",
        reason: "quota-backend-unavailable",
        message: localizeContactError(locale, "QUOTA_SERVICE_UNAVAILABLE"),
      },
      {
        status: 503,
        headers: { "Retry-After": "60" },
      }
    );
  }
  if (dedup.duplicate) {
    return NextResponse.json(
      {
        code: "DUPLICATE_SUBMISSION",
        message: localizeContactError(locale, "DUPLICATE_SUBMISSION"),
      },
      { status: 409 }
    );
  }

  const limit = await checkDistributedContactRateLimit({
    clientKey: clientIp,
  });

  if (!limit.allowed) {
    if (limit.reason === "quota-backend-unavailable") {
      return NextResponse.json(
        {
          code: "QUOTA_SERVICE_UNAVAILABLE",
          reason: limit.reason,
          message: localizeContactError(locale, "QUOTA_SERVICE_UNAVAILABLE"),
        },
        {
          status: 503,
          headers: { "Retry-After": String(limit.retryAfterSeconds ?? 60) },
        }
      );
    }

    const isDaily = limit.reason === "daily-quota-exceeded";
    return NextResponse.json(
      {
        code: "RATE_LIMITED",
        reason: limit.reason,
        message: localizeContactError(
          locale,
          isDaily ? "RATE_LIMITED_DAY" : "RATE_LIMITED_HOUR"
        ),
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds ?? 3600) },
      }
    );
  }

  const payload = buildContactEmailPayload(parsed.data, config);

  let emailId: string | null = null;
  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "beyond-the-code-portfolio/1.0",
        "Idempotency-Key": dedup.idempotencyKey,
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify(payload),
    });

    if (!resendResponse.ok) {
      const errorBody = await resendResponse.text().catch(() => "");
      const diag = extractSafeResendErrorDiagnostic(
        resendResponse.status,
        errorBody
      );
      console.warn(
        `[contact] Resend provider rejected delivery (status=${diag.status}, errorType=${diag.errorType}).`
      );
      return NextResponse.json(
        {
          code: "DELIVERY_FAILED",
          errorType: diag.errorType,
          message: localizeContactError(locale, "DELIVERY_FAILED"),
        },
        { status: 502 }
      );
    }

    const okBody = await resendResponse.text().catch(() => "");
    emailId = extractSafeResendEmailId(okBody);
  } catch {
    console.warn("[contact] Resend delivery request failed or timed out.");
    return NextResponse.json(
      {
        code: "DELIVERY_FAILED",
        errorType: "network_or_timeout",
        message: localizeContactError(locale, "DELIVERY_FAILED"),
      },
      { status: 502 }
    );
  }

  recordContactSubmission(fingerprint);
  return NextResponse.json(emailId ? { ok: true, emailId } : { ok: true });
}
