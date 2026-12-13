"use client";

import { Analytics } from "@vercel/analytics/next";
import { sanitizeAnalyticsEvent } from "@/lib/analytics/sanitize";

/**
 * Single root-level mount for privacy-first Vercel Web Analytics (free Hobby tier).
 * Skips mounting outside Vercel deployments so local dev, next start, and test runs
 * never emit 404 requests to `/_vercel/insights/script.js`.
 */
export function PortfolioAnalytics({ enabled = true }: { enabled?: boolean }) {
  if (!enabled) {
    return null;
  }

  return <Analytics beforeSend={sanitizeAnalyticsEvent} />;
}
