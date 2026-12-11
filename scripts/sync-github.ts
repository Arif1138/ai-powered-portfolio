import fs from "node:fs";
import path from "node:path";
import { syncAllAllowlistedRepos } from "../src/lib/github/client";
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

  const bundle = await syncAllAllowlistedRepos(existing);
  fs.mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
  fs.writeFileSync(SNAPSHOT_PATH, `${JSON.stringify(bundle, null, 2)}\n`, "utf8");

  const repoCount = Object.keys(bundle.repos).length;
  console.log(
    `[sync-github] Synced ${repoCount} allowlisted repositories (source=${bundle.source}) at ${bundle.syncedAt}`
  );
}

main().catch((error) => {
  console.error("[sync-github] Fatal error:", error);
  process.exit(1);
});
