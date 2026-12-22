import type { ProblemChange } from "./diff.js";

export const ISSUE_TITLE = "Source watcher: source pages need checking";
export const ISSUE_LABEL = "source-changed";

export interface SourceProblem extends ProblemChange {
  figureIds: string[];
  /** Figures whose value is no longer in the page text (changed HTML pages only). */
  valuesNotFound?: string[];
}

const code = (ids: string[]): string => ids.map((id) => `\`${id}\``).join(", ");

function describe(problem: SourceProblem): string {
  switch (problem.kind) {
    case "http-error":
      return `Fetch failed (${problem.httpStatus === 0 ? "request failed or timed out" : `HTTP ${problem.httpStatus}`})`;
    case "manual-check":
      return "This site blocks the watcher. Open the page in a browser, then update `retrieved_date`";
    case "content-changed":
      return problem.valuesNotFound?.length
        ? `Content changed since the last check. **Value no longer on the page: ${code(problem.valuesNotFound)}**`
        : "Content changed since the last check";
  }
}

const SECTIONS: { kind: ProblemChange["kind"]; heading: string }[] = [
  { kind: "http-error", heading: "Fetch failures" },
  { kind: "content-changed", heading: "Changed pages" },
  { kind: "manual-check", heading: "Check by hand" },
];

/**
 * Markdown for the `source-changed` issue, or for a comment on it when one is already open. It lists
 * every affected URL and the figure ids that cite it; it is a prompt for a human check, never an
 * automatic update.
 */
export function renderIssueBody(problems: SourceProblem[], checkedAt: string, tokenExpiresAt: Date | null = null): string {
  const parts = [
    "The weekly `source-watcher` function checked every `source_url` in `data/figures.csv` and found the following. This is a prompt for a human check, not an automatic data update.",
    `Checked at ${checkedAt}.`,
  ];
  if (tokenExpiresAt) {
    parts.push(
      `### Renew the GitHub token\n\nThe watcher's token expires on ${tokenExpiresAt.toISOString().slice(0, 10)}. After that it can't open issues. See "Renew the GitHub token" in \`docs/azure.md\`.`,
    );
  }
  for (const { kind, heading } of SECTIONS) {
    const items = problems.filter((p) => p.kind === kind).sort((a, b) => a.url.localeCompare(b.url));
    if (items.length === 0) continue;
    const lines = items.map(
      (p) => `- ${p.url}\n  - ${describe(p)}\n  - Figures: ${p.figureIds.length > 0 ? code(p.figureIds) : "(none found)"}`,
    );
    parts.push(`### ${heading}\n\n${lines.join("\n")}`);
  }
  if (problems.length > 0) {
    parts.push(
      "Check each page against its `source_locator` in `data/figures.csv` using `docs/refresh-checklist.md`. If a figure changed, update the row (value, dates, locator) and open a PR. Close this issue once everything listed here and in the comments is checked.",
    );
  }
  return `${parts.join("\n\n")}\n`;
}
