import { describe, expect, it } from "vitest";
import { diffChecks, isProblem, type CheckRecord } from "../src/lib/diff.js";

function record(url: string, httpStatus = 200, sha256 = "hash-1"): CheckRecord {
  return { url, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus, sha256: httpStatus === 200 ? sha256 : "" };
}

describe("diffChecks", () => {
  it("treats a URL with no previous record as a silent baseline when it succeeds", () => {
    const changes = diffChecks([], [record("https://a.test")]);
    expect(changes.map((c) => c.kind)).toEqual(["baseline"]);
    expect(changes.filter(isProblem)).toEqual([]);
  });

  it("omits unchanged sources", () => {
    expect(diffChecks([record("https://a.test")], [record("https://a.test", 200, "hash-1")])).toEqual([]);
  });

  it("flags changed content on a successful fetch", () => {
    const changes = diffChecks([record("https://a.test", 200, "old")], [record("https://a.test", 200, "new")]);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({
      url: "https://a.test",
      kind: "content-changed",
      previousSha256: "old",
      sha256: "new",
      previousStatus: 200,
      httpStatus: 200,
    });
    expect(isProblem(changes[0]!)).toBe(true);
  });

  it("flags any non-200 result, including a persistent failure", () => {
    const fresh = diffChecks([], [record("https://a.test", 404)]);
    expect(fresh[0]).toMatchObject({ kind: "http-error", httpStatus: 404, previousStatus: null });
    const persistent = diffChecks([record("https://a.test", 503)], [record("https://a.test", 0)]);
    expect(persistent[0]).toMatchObject({ kind: "http-error", httpStatus: 0, previousStatus: 503 });
  });

  it("reports recovery without treating it as a problem", () => {
    const changes = diffChecks([record("https://a.test", 500)], [record("https://a.test", 200, "fresh")]);
    expect(changes[0]).toMatchObject({ kind: "recovered", previousStatus: 500, httpStatus: 200 });
    expect(changes.filter(isProblem)).toEqual([]);
  });

  it("flags a page that changed while it was failing", () => {
    const failing: CheckRecord = { ...record("https://a.test", 500), sha256: "old" };
    expect(diffChecks([failing], [record("https://a.test", 200, "new")])[0]!.kind).toBe("content-changed");
    expect(diffChecks([failing], [record("https://a.test", 200, "old")])[0]!.kind).toBe("recovered");
  });

  it("handles a mixed set of sources", () => {
    const previous = [record("https://same.test"), record("https://changed.test", 200, "old"), record("https://down.test", 500)];
    const current = [
      record("https://same.test"),
      record("https://changed.test", 200, "new"),
      record("https://down.test", 200, "back"),
      record("https://new.test", 200, "x"),
      record("https://new-down.test", 0),
    ];
    const changes = diffChecks(previous, current);
    expect(changes.map((c) => [c.url, c.kind])).toEqual([
      ["https://changed.test", "content-changed"],
      ["https://down.test", "recovered"],
      ["https://new.test", "baseline"],
      ["https://new-down.test", "http-error"],
    ]);
  });
});
