import { NextResponse } from "next/server";
import { getAiConfigurationStatus } from "@/lib/ai/providers";
import { getVerifiedGitHubSnapshot } from "@/lib/github/snapshot";

export async function GET() {
  const ai = getAiConfigurationStatus();
  const snapshot = getVerifiedGitHubSnapshot();
  const contactConfigured = Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.CONTACT_TO_EMAIL?.trim() &&
      process.env.CONTACT_FROM_EMAIL?.trim()
  );

  return NextResponse.json({
    ok: true,
    ai,
    distributedRateLimitConfigured: ai.supabaseConfigured,
    contactConfigured,
    snapshotSyncedAt: snapshot.syncedAt,
    snapshotRepoCount: Object.keys(snapshot.repos).length,
  });
}
