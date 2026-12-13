"use client";

import { Analytics } from "@vercel/analytics/next";
import { sanitizeAnalyticsEvent } from "@/lib/analytics/sanitize";

/**
 * Single root-level mount for privacy-first Vercel Web Analytics (free Hobby tier).
 * Uses `beforeSend` URL sanitization and avoids custom event tracking.
 */
export function PortfolioAnalytics() {
  return <Analytics beforeSend={sanitizeAnalyticsEvent} />;
}
