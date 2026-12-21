import { describe, expect, it } from "vitest";
import type { CheckRecord } from "../src/lib/diff.js";
import type { FetchResult, Fetcher, IssueRef, IssueTracker, NewIssue } from "../src/lib/watcher.js";
import { runWatcher } from "../src/lib/watcher.js";
import type { CheckStore } from "../src/lib/watcher.js";

const CSV = [
  "id,metric,source_url",
  "fig-a,rent_bachelor,https://example.com/a",
  "fig-b,rent_one_bedroom,https://example.com/b",
  "fig-a2,rent_two_bedroom,https://example.com/a",
].join("\n");

const URL_A = "https://example.com/a";
const URL_B = "https://example.com/b";
const NOW = new Date("2026-12-28T09:00:00.000Z");

class MemoryStore implements CheckStore {
  readonly saved: CheckRecord[][] = [];
  constructor(private readonly previous: CheckRecord[]) {}
  async getPrevious(urls: string[]): Promise<CheckRecord[]> {
    return this.previous.filter((record) => urls.includes(record.url));
  }
  async save(records: CheckRecord[]): Promise<void> {
    this.saved.push(records);
  }
}

class FakeTracker implements IssueTracker {
  readonly created: NewIssue[] = [];
  readonly updated: { number: number; body: string }[] = [];
  open: IssueRef | null = null;
  private nextNumber = 100;

  async findOpenIssue(): Promise<IssueRef | null> {
    return this.open;
  }
  async createIssue(issue: NewIssue): Promise<IssueRef> {
    this.created.push(issue);
    return { number: ++this.nextNumber };
  }
  async updateIssue(number: number, update: { body: string }): Promise<void> {
    this.updated.push({ number, body: update.body });
  }
}

function fakeFetcher(
  responses: Record<string, FetchResult | Error>,
  seen: { url: string; timeoutMs: number }[] = [],
): Fetcher {
  return async (url, timeoutMs) => {
    seen.push({ url, timeoutMs });
    const entry = responses[url];
    if (!entry) throw new Error(`unexpected fetch ${url}`);
    if (entry instanceof Error) throw entry;
    return entry;
  };
}

function run(responses: Record<string, FetchResult | Error>, previous: CheckRecord[] = [], timeoutMs?: number) {
  const store = new MemoryStore(previous);
  const tracker = new FakeTracker();
  const seen: { url: string; timeoutMs: number }[] = [];
  const deps = { fetcher: fakeFetcher(responses, seen), store, tracker, now: () => NOW, ...(timeoutMs ? { timeoutMs } : {}) };
  return { promise: runWatcher(CSV, deps), store, tracker, seen };
}

const okA: FetchResult = { status: 200, body: "<html>A v1</html>" };
const okB: FetchResult = { status: 200, body: "<html>B v1</html>" };

describe("runWatcher", () => {
  it("records a silent baseline on the first run", async () => {
    const { promise, store, tracker, seen } = run({ [URL_A]: okA, [URL_B]: okB });

    const result = await promise;
    expect(result.checked).toBe(2);
    expect(result.problems).toEqual([]);
    expect(result.issue).toEqual({ action: "none" });
    expect(result.changes.map((c) => c.kind)).toEqual(["baseline", "baseline"]);
    expect(tracker.created).toEqual([]);
    expect(tracker.updated).toEqual([]);

    const saved = store.saved[0]!;
    expect(saved).toHaveLength(2);
    expect(saved[0]).toMatchObject({ url: URL_A, checkedAt: "2026-12-28T09:00:00.000Z", httpStatus: 200 });
    expect(saved[0]!.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(seen).toEqual([
      { url: URL_A, timeoutMs: 20000 },
      { url: URL_B, timeoutMs: 20000 },
    ]);
  });

  it("does nothing when every source is unchanged", async () => {
    const first = await run({ [URL_A]: okA, [URL_B]: okB }).promise;
    const previous: CheckRecord[] = [
      { url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[0]!.sha256 },
      { url: URL_B, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[1]!.sha256 },
    ];
    const { promise, tracker } = run({ [URL_A]: okA, [URL_B]: { status: 200, body: "<html>B v1</html>\r\n" } }, previous);

    const result = await promise;
    expect(result.changes).toEqual([]);
    expect(result.issue).toEqual({ action: "none" });
    expect(tracker.created).toEqual([]);
    expect(tracker.updated).toEqual([]);
  });

  it("opens one issue listing the affected figure ids when content changes", async () => {
    const first = await run({ [URL_A]: okA, [URL_B]: okB }).promise;
    const previous: CheckRecord[] = [
      { url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[0]!.sha256 },
      { url: URL_B, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[1]!.sha256 },
    ];
    const { promise, tracker } = run({ [URL_A]: { status: 200, body: "<html>A v2</html>" }, [URL_B]: okB }, previous);

    const result = await promise;
    expect(result.problems.map((p) => [p.url, p.kind])).toEqual([[URL_A, "content-changed"]]);
    expect(result.issue).toEqual({ action: "created", number: 101 });
    expect(tracker.created).toHaveLength(1);
    expect(tracker.created[0]!.labels).toEqual(["source-changed"]);
    expect(tracker.created[0]!.title).toBe("Source watcher: source pages need checking");
    expect(tracker.created[0]!.body).toContain(URL_A);
    expect(tracker.created[0]!.body).toContain("`fig-a`, `fig-a2`");
    expect(tracker.created[0]!.body).toContain("Content changed since the last check");
    expect(tracker.created[0]!.body).not.toContain(URL_B);
  });

  it("records a request failure as status 0 and reports it", async () => {
    const { promise, store, tracker } = run({ [URL_A]: okA, [URL_B]: new Error("timeout") });

    const result = await promise;
    const savedB = store.saved[0]!.find((r) => r.url === URL_B)!;
    expect(savedB.httpStatus).toBe(0);
    expect(savedB.sha256).toBe("");
    expect(result.problems).toHaveLength(1);
    expect(tracker.created[0]!.body).toContain("Fetch failed (request failed or timed out)");
    expect(tracker.created[0]!.body).toContain("`fig-b`");
  });

  it("updates the existing open issue instead of creating a second one", async () => {
    const first = await run({ [URL_A]: okA, [URL_B]: okB }).promise;
    const previous: CheckRecord[] = [
      { url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[0]!.sha256 },
      { url: URL_B, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[1]!.sha256 },
    ];
    const { promise, tracker } = run({ [URL_A]: okA, [URL_B]: { status: 500, body: "" } }, previous);
    tracker.open = { number: 7 };

    const result = await promise;
    expect(result.issue).toEqual({ action: "updated", number: 7 });
    expect(tracker.created).toEqual([]);
    expect(tracker.updated).toHaveLength(1);
    expect(tracker.updated[0]!.number).toBe(7);
    expect(tracker.updated[0]!.body).toContain("HTTP 500");
    expect(tracker.updated[0]!.body).toContain("`fig-b`");
  });

  it("puts several problems from one run into a single issue", async () => {
    const first = await run({ [URL_A]: okA, [URL_B]: okB }).promise;
    const previous: CheckRecord[] = [
      { url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[0]!.sha256 },
    ];
    const { promise, tracker } = run(
      { [URL_A]: { status: 200, body: "changed" }, [URL_B]: { status: 404, body: "not found" } },
      previous,
    );

    const result = await promise;
    expect(result.problems).toHaveLength(2);
    expect(tracker.created).toHaveLength(1);
    const body = tracker.created[0]!.body;
    expect(body).toContain("### Fetch failures");
    expect(body).toContain("### Changed pages");
    expect(body.indexOf("### Fetch failures")).toBeLessThan(body.indexOf("### Changed pages"));
  });

  it("does not open an issue when sources only recover", async () => {
    const first = await run({ [URL_A]: okA, [URL_B]: okB }).promise;
    const previous: CheckRecord[] = [
      { url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 500, sha256: "" },
      { url: URL_B, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[1]!.sha256 },
    ];
    const { promise, tracker } = run({ [URL_A]: okA, [URL_B]: okB }, previous);

    const result = await promise;
    expect(result.changes.map((c) => c.kind)).toEqual(["recovered"]);
    expect(result.issue).toEqual({ action: "none" });
    expect(tracker.created).toEqual([]);
  });

  it("passes the configured timeout to every fetch", async () => {
    const { promise, seen } = run({ [URL_A]: okA, [URL_B]: okB }, [], 5000);
    await promise;
    expect(seen.map((s) => s.timeoutMs)).toEqual([5000, 5000]);
  });
});
