import fs from "node:fs";
import path from "node:path";
import { syncGitHubPortfolio } from "../src/lib/github/client";
import type { GitHubSnapshotBundle } from "../src/lib/github/types";

const SNAPSHOT_PATH = path.resolve(
  process.cwd(),
  "src/data/snapshots/github-snapshot.json"
);

async function main() {
  const envLocalPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envLocalPath);
  }
  let existing: GitHubSnapshotBundle | null = null;
  if (fs.existsSync(SNAPSHOT_PATH)) {
    try {
      existing = JSON.parse(
        fs.readFileSync(SNAPSHOT_PATH, "utf8")
      ) as GitHubSnapshotBundle;
    } catch {
      existing = null;
    }
  }

  const { bundle, changed, changes } = await syncGitHubPortfolio(existing);

  if (changed || !fs.existsSync(SNAPSHOT_PATH)) {
    fs.mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
    fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(bundle, null, 2)}\n`, "utf8");
  }

  const repoCount = Object.keys(bundle.repos).length;
  const discoveredCount = bundle.discovery?.discoveredProjects.length ?? 0;
  const excludedCount = bundle.discovery?.excludedRepos.length ?? 0;

  console.log(
    `[sync-github] Synced ${repoCount} total repositories (discovered=${discoveredCount}, excluded=${excludedCount}, source=${bundle.source}, changed=${changed}) at ${bundle.syncedAt}`
  );
  if (changed) {
    console.log(
      `[sync-github] Diff -> added=${changes.added.length}, updated=${changes.updated.length}, renamed=${changes.renamed.length}, deleted=${changes.deleted.length}`
    );
  } else {
    console.log("[sync-github] No repository content changes detected; snapshot preserved.");
  }
}

main().catch((error) => {
  console.error("[sync-github] Fatal error:", error);
  process.exit(1);
});
