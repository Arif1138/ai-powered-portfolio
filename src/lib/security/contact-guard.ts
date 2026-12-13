import { createHash } from "node:crypto";
import { z } from "zod";
import type { Locale } from "../i18n/config";
import {
  CONTACT_SUBJECT_KEYS,
  CONTACT_SUBJECT_LABELS,
  type ContactSubjectKey,
} from "./contact-subjects";

export { CONTACT_SUBJECT_KEYS, CONTACT_SUBJECT_LABELS, type ContactSubjectKey };

const HEADER_INJECTION_RE = /[\r\n\u0000-\u001F\u007F]/;
const DISALLOWED_MESSAGE_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const MULTI_RECIPIENT_CHARS_RE = /[\r\n,;<>\\"\s]/;

export const ContactRequestSchema = z
  .object({
    locale: z.enum(["en", "tr"]).default("en"),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name must not exceed 100 characters.")
      .refine(
        (val) => !HEADER_INJECTION_RE.test(val),
        "Full name contains disallowed control characters."
      ),
    email: z
      .string()
      .trim()
      .email("Please provide a valid email address.")
      .max(150, "Email address must not exceed 150 characters.")
      .refine(
        (val) => !MULTI_RECIPIENT_CHARS_RE.test(val),
        "Email address contains disallowed characters."
      ),
    company: z
      .string()
      .trim()
      .max(100, "Company name must not exceed 100 characters.")
      .optional()
      .default("")
      .refine(
        (val) => !HEADER_INJECTION_RE.test(val),
        "Company name contains disallowed control characters."
      ),
    subject: z.enum(CONTACT_SUBJECT_KEYS),
    message: z
      .string()
      .trim()
      .min(15, "Message must be at least 15 characters.")
      .max(2000, "Message must not exceed 2000 characters.")
      .transform((val) => val.replace(/\r\n/g, "\n"))
      .refine(
        (val) => !DISALLOWED_MESSAGE_CHARS_RE.test(val),
        "Message contains disallowed control characters."
      ),
    website: z.string().max(200).optional().default(""),
  })
  .strip();

export type ValidatedContactInput = z.infer<typeof ContactRequestSchema>;

const BARE_EMAIL_RE = /^[^\s@,;<>'"\\]+@[^\s@,;<>'"\\]+\.[^\s@,;<>'"\\]+$/;
const DISPLAY_EMAIL_RE = /^[^<>\r\n]+<\s*([^\s@,;<>'"\\]+@[^\s@,;<>'"\\]+\.[^\s@,;<>'"\\]+)\s*>$/;
const RESEND_API_KEY_RE = /^re_[A-Za-z0-9_-]{4,250}$/;

export interface ContactEmailConfig {
  apiKey: string;
  toEmail: string;
  fromEmail: string;
  usingResendSandbox: boolean;
}

export function normalizeEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

export function isValidResendApiKey(value: string): boolean {
  const clean = normalizeEnvValue(value);
  return !HEADER_INJECTION_RE.test(clean) && RESEND_API_KEY_RE.test(clean);
}

function sanitizeSingleLineHeader(value: string): string {
  return value.replace(/[\r\n\u0000-\u001F\u007F]+/g, " ").trim();
}

export function isValidSingleEmailAddress(value: string): boolean {
  const clean = normalizeEnvValue(value);
  return !HEADER_INJECTION_RE.test(clean) && BARE_EMAIL_RE.test(clean);
}

export function isValidSenderAddress(value: string): boolean {
  const clean = normalizeEnvValue(value);
  if (!clean || HEADER_INJECTION_RE.test(clean)) return false;
  if (BARE_EMAIL_RE.test(clean)) return true;
  const match = clean.match(DISPLAY_EMAIL_RE);
  return Boolean(match?.[1] && BARE_EMAIL_RE.test(match[1]));
}

export function getContactEmailConfig(): ContactEmailConfig | null {
  const apiKey = normalizeEnvValue(process.env.RESEND_API_KEY);
  const toEmail = normalizeEnvValue(process.env.CONTACT_TO_EMAIL);
  const fromEmail = normalizeEnvValue(process.env.CONTACT_FROM_EMAIL);

  if (!apiKey || !toEmail || !fromEmail) {
    return null;
  }
  if (
    !isValidResendApiKey(apiKey) ||
    !isValidSingleEmailAddress(toEmail) ||
    !isValidSenderAddress(fromEmail)
  ) {
    return null;
  }

  return {
    apiKey,
    toEmail,
    fromEmail,
    usingResendSandbox: fromEmail.toLowerCase().includes("onboarding@resend.dev"),
  };
}

const ALLOWED_RESEND_ERROR_TYPES: ReadonlySet<string> = new Set([
  "validation_error",
  "missing_required_field",
  "invalid_idempotency_key",
  "invalid_idempotent_request",
  "concurrent_idempotent_requests",
  "invalid_access",
  "invalid_parameter",
  "invalid_region",
  "rate_limit_exceeded",
  "missing_api_key",
  "invalid_api_key",
  "invalid_from_address",
  "not_found",
  "method_not_allowed",
  "application_error",
  "internal_server_error",
  "daily_quota_exceeded",
  "monthly_quota_exceeded",
  "restricted_api_key",
  "security_error",
]);

export interface SafeResendErrorDiagnostic {
  status: number;
  errorType: string;
}

export function extractSafeResendErrorDiagnostic(
  status: number,
  rawBody: string
): SafeResendErrorDiagnostic {
  let rawName = "";

  try {
    const parsed = JSON.parse(rawBody) as {
      name?: unknown;
    };
    if (typeof parsed.name === "string") {
      rawName = parsed.name.trim().toLowerCase();
    }
  } catch {
    rawName = "";
  }

  const errorType = ALLOWED_RESEND_ERROR_TYPES.has(rawName)
    ? rawName
    : "unknown_error";

  return {
    status,
    errorType,
  };
}

export function extractSafeResendEmailId(rawBody: string): string | null {
  try {
    const parsed = JSON.parse(rawBody) as { id?: unknown };
    if (typeof parsed.id === "string") {
      const clean = parsed.id.trim();
      if (/^[A-Za-z0-9_-]{8,128}$/.test(clean)) {
        return clean;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function isContactServiceConfigured(): boolean {
  return getContactEmailConfig() !== null;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface ResendEmailPayload {
  from: string;
  to: [string];
  reply_to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Formats a header-safe, HTML-escaped email payload strictly directed
 * to the configured portfolio owner address (`to: [config.toEmail]`),
 * using `config.fromEmail` as sender and visitor's email only as `reply_to`.
 */
export function buildContactEmailPayload(
  input: ValidatedContactInput,
  config: ContactEmailConfig
): ResendEmailPayload {
  const safeName = sanitizeSingleLineHeader(input.fullName);
  const safeCompany = sanitizeSingleLineHeader(input.company);
  const safeEmail = sanitizeSingleLineHeader(input.email);
  const subjectLabel = CONTACT_SUBJECT_LABELS[input.subject][input.locale];
  const subject = `[BEYOND THE CODE] ${subjectLabel} — ${safeName}`.slice(0, 180);

  const textLines = [
    `Subject Category: ${subjectLabel} (${input.subject})`,
    `Locale: ${input.locale.toUpperCase()}`,
    `From: ${safeName}`,
    `Reply-To Email: ${safeEmail}`,
    ...(safeCompany ? [`Company / Organization: ${safeCompany}`] : []),
    "",
    "Message:",
    input.message,
  ];

  const html = [
    `<div style="font-family:Inter,Arial,sans-serif;max-width:640px;color:#111319;line-height:1.55;">`,
    `<h2 style="margin:0 0 12px;font-size:18px;">BEYOND THE CODE — Contact Inquiry</h2>`,
    `<table style="border-collapse:collapse;width:100%;margin-bottom:16px;font-size:14px;">`,
    `<tr><td style="padding:6px 10px 6px 0;color:#525866;font-weight:600;">Category</td><td style="padding:6px 0;">${escapeHtml(subjectLabel)}</td></tr>`,
    `<tr><td style="padding:6px 10px 6px 0;color:#525866;font-weight:600;">Name</td><td style="padding:6px 0;">${escapeHtml(safeName)}</td></tr>`,
    `<tr><td style="padding:6px 10px 6px 0;color:#525866;font-weight:600;">Reply-To</td><td style="padding:6px 0;">${escapeHtml(safeEmail)}</td></tr>`,
    ...(safeCompany
      ? [
          `<tr><td style="padding:6px 10px 6px 0;color:#525866;font-weight:600;">Company</td><td style="padding:6px 0;">${escapeHtml(safeCompany)}</td></tr>`,
        ]
      : []),
    `<tr><td style="padding:6px 10px 6px 0;color:#525866;font-weight:600;">Language</td><td style="padding:6px 0;">${escapeHtml(input.locale.toUpperCase())}</td></tr>`,
    `</table>`,
    `<div style="border-top:1px solid #d4d7df;padding-top:12px;font-size:14px;white-space:normal;">${escapeHtml(input.message).replace(/\n/g, "<br />")}</div>`,
    `</div>`,
  ].join("");

  return {
    from: config.fromEmail,
    to: [config.toEmail],
    reply_to: safeEmail,
    subject,
    text: textLines.join("\n"),
    html,
  };
}

// Non-PII truncated SHA-256 fingerprint store to block duplicate re-submissions for 5 minutes
const DEDUP_WINDOW_MS = 5 * 60 * 1000;
const recentSubmissions = new Map<string, number>();

export function computeSubmissionFingerprint(
  clientIp: string,
  input: Pick<ValidatedContactInput, "email" | "subject" | "message">
): string {
  const normalized = `${clientIp}|${input.email.toLowerCase()}|${input.subject}|${input.message.trim()}`;
  return createHash("sha256").update(normalized, "utf8").digest("hex").slice(0, 32);
}

function pruneExpiredFingerprints(nowMs: number) {
  for (const [key, expiresAt] of recentSubmissions.entries()) {
    if (expiresAt <= nowMs) {
      recentSubmissions.delete(key);
    }
  }
}

export function isDuplicateContactSubmission(
  fingerprint: string,
  nowMs = Date.now()
): boolean {
  pruneExpiredFingerprints(nowMs);
  const expiresAt = recentSubmissions.get(fingerprint);
  return typeof expiresAt === "number" && expiresAt > nowMs;
}

export function recordContactSubmission(
  fingerprint: string,
  nowMs = Date.now()
): void {
  pruneExpiredFingerprints(nowMs);
  recentSubmissions.set(fingerprint, nowMs + DEDUP_WINDOW_MS);
}

export function resetContactDeduplicationForTests(): void {
  recentSubmissions.clear();
}

export function localizeContactError(
  locale: Locale,
  code:
    | "INVALID_JSON"
    | "VALIDATION_ERROR"
    | "CONTACT_NOT_CONFIGURED"
    | "DUPLICATE_SUBMISSION"
    | "QUOTA_SERVICE_UNAVAILABLE"
    | "RATE_LIMITED_HOUR"
    | "RATE_LIMITED_DAY"
    | "DELIVERY_FAILED"
): string {
  if (locale === "tr") {
    switch (code) {
      case "INVALID_JSON":
        return "İstek gövdesi geçerli JSON biçiminde olmalıdır.";
      case "VALIDATION_ERROR":
        return "Lütfen tüm zorunlu alanları geçerli biçimde doldurun (mesaj en az 15 karakter olmalıdır).";
      case "CONTACT_NOT_CONFIGURED":
        return "E-posta teslim servisi bu ortamda henüz yapılandırılmamıştır. Doğrudan ariferdemtasgin@gmail.com üzerinden ulaşabilirsiniz.";
      case "DUPLICATE_SUBMISSION":
        return "Aynı mesaj kısa süre önce zaten gönderildi. Tekrar gönderim önlendi.";
      case "QUOTA_SERVICE_UNAVAILABLE":
        return "Güvenlik kotası doğrulama servisine şu anda ulaşılamadığı için form geçici olarak duraklatıldı. Lütfen doğrudan ariferdemtasgin@gmail.com adresine yazın.";
      case "RATE_LIMITED_HOUR":
        return "Saatlik iletişim formu gönderim sınırına (saatte en fazla 3 mesaj) ulaştınız. Lütfen daha sonra deneyin veya doğrudan ariferdemtasgin@gmail.com adresini kullanın.";
      case "RATE_LIMITED_DAY":
        return "Günlük iletişim formu kotasına ulaşıldı. Lütfen doğrudan ariferdemtasgin@gmail.com adresinden e-posta gönderin.";
      case "DELIVERY_FAILED":
        return "E-posta servisi şu anda yanıt vermedi. Mesajınız kaydedilmedi; lütfen doğrudan ariferdemtasgin@gmail.com adresine yazın.";
    }
  }

  switch (code) {
    case "INVALID_JSON":
      return "Request body must be valid JSON.";
    case "VALIDATION_ERROR":
      return "Please complete all required fields cleanly (message must be at least 15 characters).";
    case "CONTACT_NOT_CONFIGURED":
      return "Email delivery is not configured in this environment yet. You can reach Arif directly at ariferdemtasgin@gmail.com.";
    case "DUPLICATE_SUBMISSION":
      return "This identical message was already submitted recently. Duplicate submission prevented.";
    case "QUOTA_SERVICE_UNAVAILABLE":
      return "Contact submission is temporarily paused because rate-limit verification is unavailable. Please email ariferdemtasgin@gmail.com directly.";
    case "RATE_LIMITED_HOUR":
      return "Hourly submission limit reached (max 3 per hour). Please wait or email ariferdemtasgin@gmail.com directly.";
    case "RATE_LIMITED_DAY":
      return "Global daily contact quota has been reached. Please email ariferdemtasgin@gmail.com directly.";
    case "DELIVERY_FAILED":
      return "Email provider failed to deliver your message. Please email ariferdemtasgin@gmail.com directly.";
  }
}
