import type { AnalyticsProps } from "@vercel/analytics/next";

export type AnalyticsBeforeSendEvent = Parameters<
  NonNullable<AnalyticsProps["beforeSend"]>
>[0];

const SECRET_OR_TOKEN_PATTERN = /\b(?:re_|sb_secret_|AIza|sk-|ghp_|github_pat_)/i;

/**
 * Strips query strings and hash fragments from outgoing analytics URLs,
 * drops internal API endpoints, and rejects paths containing emails or key prefixes.
 */
export function sanitizeAnalyticsEvent(
  event: AnalyticsBeforeSendEvent
): AnalyticsBeforeSendEvent | null {
  let parsed: URL;
  try {
    parsed = new URL(event.url);
  } catch {
    return null;
  }

  if (parsed.pathname === "/api" || parsed.pathname.startsWith("/api/")) {
    return null;
  }

  parsed.search = "";
  parsed.hash = "";

  let decodedPathname = parsed.pathname;
  try {
    decodedPathname = decodeURIComponent(parsed.pathname);
  } catch {
    // Keep raw pathname if percent-decoding fails
  }

  if (
    decodedPathname.includes("@") ||
    SECRET_OR_TOKEN_PATTERN.test(decodedPathname)
  ) {
    return null;
  }

  return {
    ...event,
    url: parsed.toString(),
  };
}
