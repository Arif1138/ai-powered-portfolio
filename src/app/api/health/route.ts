import { NextResponse } from "next/server";
import { getAiConfigurationStatus } from "@/lib/ai/providers";
import { getVerifiedGitHubSnapshot } from "@/lib/github/snapshot";
import { getContactEmailConfig } from "@/lib/security/contact-guard";

export async function GET() {
  const ai = getAiConfigurationStatus();
  const snapshot = getVerifiedGitHubSnapshot();
  const contactConfig = getContactEmailConfig();

  return NextResponse.json({
    ok: true,
    commitSha: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    ai,
    distributedRateLimitConfigured: ai.supabaseConfigured,
    contactConfigured: Boolean(contactConfig),
    contactSandboxMode: Boolean(contactConfig?.usingResendSandbox),
    snapshotSyncedAt: snapshot.syncedAt,
    snapshotRepoCount: Object.keys(snapshot.repos).length,
  });
}
