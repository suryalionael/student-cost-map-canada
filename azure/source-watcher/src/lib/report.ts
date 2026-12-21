import type { ProblemChange } from "./diff.js";

export const ISSUE_TITLE = "Source watcher: source pages need checking";
export const ISSUE_LABEL = "source-changed";

export interface SourceProblem extends ProblemChange {
  figureIds: string[];
}

function describe(problem: SourceProblem): string {
  if (problem.kind === "http-error") {
    const detail = problem.httpStatus === 0 ? "request failed or timed out" : `HTTP ${problem.httpStatus}`;
    return `Fetch failed (${detail})`;
  }
  return "Content changed since the last check";
}

/**
 * Markdown body for the single open `source-changed` issue. One issue lists every affected URL
 * and the figure ids that cite it; it is a prompt for a human check, never an automatic update.
 */
export function renderIssueBody(problems: SourceProblem[], checkedAt: string): string {
  const failed = problems.filter((p) => p.kind === "http-error").sort((a, b) => a.url.localeCompare(b.url));
  const changed = problems.filter((p) => p.kind === "content-changed").sort((a, b) => a.url.localeCompare(b.url));

  const section = (heading: string, items: SourceProblem[]): string => {
    if (items.length === 0) return "";
    const lines = items.map((problem) => {
      const figures = problem.figureIds.length > 0 ? problem.figureIds.map((id) => `\`${id}\``).join(", ") : "(none found)";
      return `- ${problem.url}\n  - ${describe(problem)}\n  - Figures: ${figures}`;
    });
    return `### ${heading}\n\n${lines.join("\n")}\n`;
  };

  return [
    "The weekly `source-watcher` function checked every `source_url` in `data/figures.csv` and found the following. A changed hash can just be page chrome, so this issue is a prompt for a human check, not an automatic data update.",
    "",
    `Checked at ${checkedAt}.`,
    "",
    section("Fetch failures", failed),
    section("Changed pages", changed),
    "Check each page against its `source_locator` in `data/figures.csv` using `docs/refresh-checklist.md`. If a figure changed, update the row (value, dates, locator) and open a PR; then close this issue. If only page chrome changed, close this issue; the next run records the new hash.",
    "",
  ]
    .filter((part) => part !== "")
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd()
    .concat("\n");
}
