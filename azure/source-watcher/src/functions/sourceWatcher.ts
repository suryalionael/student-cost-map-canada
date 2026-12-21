import { app } from "@azure/functions";
import { GitHubIssueTracker } from "../github.js";
import { fetchSource, USER_AGENT } from "../http.js";
import { DEFAULT_TIMEOUT_MS, runWatcher } from "../lib/watcher.js";
import { TableCheckStore } from "../storage.js";

function required(env: Record<string, string | undefined>, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`Missing app setting ${name}`);
  return value;
}

// Weekly, Monday 09:00 UTC (see docs/azure.md).
app.timer("sourceWatcher", {
  schedule: "0 0 9 * * 1",
  handler: async (_timer, context) => {
    const env = process.env;
    const figuresCsvUrl = required(env, "FIGURES_CSV_URL");
    const csvResponse = await fetch(figuresCsvUrl, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
    if (!csvResponse.ok) {
      throw new Error(`Failed to fetch figures CSV (${figuresCsvUrl}): HTTP ${csvResponse.status}`);
    }
    const csvText = await csvResponse.text();

    const store = await TableCheckStore.connect(env);
    const tracker = new GitHubIssueTracker(required(env, "GITHUB_TOKEN"), required(env, "GITHUB_REPOSITORY"));
    const result = await runWatcher(csvText, { fetcher: fetchSource, store, tracker, now: () => new Date() });

    const issueText =
      result.issue.action === "none" ? "no issue opened" : `issue ${result.issue.action} #${result.issue.number}`;
    context.log(
      `sourceWatcher: checked ${result.checked} URLs, ${result.changes.length} change(s), ${result.problems.length} problem(s); ${issueText}`,
    );
  },
});
