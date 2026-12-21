import { describe, expect, it } from "vitest";
import type { SourceProblem } from "../src/lib/report.js";
import { ISSUE_TITLE, renderIssueBody } from "../src/lib/report.js";

const checkedAt = "2026-12-28T09:00:00.000Z";

function problem(overrides: Partial<SourceProblem>): SourceProblem {
  return {
    url: "https://example.com/a",
    kind: "content-changed",
    previousStatus: 200,
    httpStatus: 200,
    previousSha256: "old",
    sha256: "new",
    figureIds: ["fig-a"],
    ...overrides,
  };
}

describe("renderIssueBody", () => {
  it("has a stable title", () => {
    expect(ISSUE_TITLE).toBe("Source watcher: source pages need checking");
  });

  it("lists failures and changed pages with their figure ids", () => {
    const body = renderIssueBody(
      [
        problem({ url: "https://example.com/b", kind: "content-changed", figureIds: ["fig-b", "fig-b2"] }),
        problem({ url: "https://example.com/a", kind: "http-error", httpStatus: 404, sha256: "", figureIds: ["fig-a"] }),
      ],
      checkedAt,
    );
    expect(body).toContain(`Checked at ${checkedAt}.`);
    expect(body).toContain("### Fetch failures");
    expect(body).toContain("### Changed pages");
    expect(body.indexOf("### Fetch failures")).toBeLessThan(body.indexOf("### Changed pages"));
    expect(body).toContain("- https://example.com/a\n  - Fetch failed (HTTP 404)\n  - Figures: `fig-a`");
    expect(body).toContain("- https://example.com/b\n  - Content changed since the last check\n  - Figures: `fig-b`, `fig-b2`");
    expect(body).toContain("not an automatic data update");
  });

  it("describes a request that never got a status", () => {
    const body = renderIssueBody([problem({ kind: "http-error", httpStatus: 0, sha256: "" })], checkedAt);
    expect(body).toContain("Fetch failed (request failed or timed out)");
    expect(body).not.toContain("### Changed pages");
  });

  it("omits the fetch-failures section when nothing failed", () => {
    const body = renderIssueBody([problem({})], checkedAt);
    expect(body).not.toContain("### Fetch failures");
    expect(body).toContain("### Changed pages");
  });
});
