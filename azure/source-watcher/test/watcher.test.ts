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
  readonly comments: { number: number; body: string }[] = [];
  open: IssueRef | null = null;
  expiresAt: Date | null = null;
  rejects = false;
  private nextNumber = 100;

  async findOpenIssue(): Promise<IssueRef | null> {
    return this.open;
  }
  async createIssue(issue: NewIssue): Promise<IssueRef> {
    if (this.rejects) throw new Error("HTTP 401");
    this.created.push(issue);
    return { number: ++this.nextNumber };
  }
  async commentOnIssue(number: number, body: string): Promise<void> {
    this.comments.push({ number, body });
  }
  tokenExpiresAt(): Date | null {
    return this.expiresAt;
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

function run(
  responses: Record<string, FetchResult | Error>,
  previous: CheckRecord[] = [],
  timeoutMs?: number,
  csv = CSV,
  tracker = new FakeTracker(),
) {
  const store = new MemoryStore(previous);
  const seen: { url: string; timeoutMs: number }[] = [];
  const deps = { fetcher: fakeFetcher(responses, seen), store, tracker, now: () => NOW, ...(timeoutMs ? { timeoutMs } : {}) };
  return { promise: runWatcher(csv, deps), store, tracker, seen };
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
    expect(tracker.comments).toEqual([]);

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
    expect(tracker.comments).toEqual([]);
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

  it("comments on the open issue instead of creating a second one", async () => {
    const first = await run({ [URL_A]: okA, [URL_B]: okB }).promise;
    const previous: CheckRecord[] = [
      { url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[0]!.sha256 },
      { url: URL_B, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: first.changes[1]!.sha256 },
    ];
    const tracker = new FakeTracker();
    tracker.open = { number: 7 };
    const { promise } = run({ [URL_A]: okA, [URL_B]: { status: 500, body: "" } }, previous, undefined, CSV, tracker);

    const result = await promise;
    expect(result.issue).toEqual({ action: "commented", number: 7 });
    expect(tracker.created).toEqual([]);
    expect(tracker.comments).toHaveLength(1);
    expect(tracker.comments[0]!.number).toBe(7);
    expect(tracker.comments[0]!.body).toContain("HTTP 500");
    expect(tracker.comments[0]!.body).toContain("`fig-b`");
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

  it("keeps the old hashes when the report fails, so the change is found again", async () => {
    const tracker = new FakeTracker();
    tracker.rejects = true;
    const previous = [{ url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: "old" }];
    const { promise, store } = run({ [URL_A]: okA, [URL_B]: okB }, previous, undefined, CSV, tracker);

    await expect(promise).rejects.toThrow("HTTP 401");
    expect(store.saved).toEqual([]);
  });

  it("keeps the last good hash through a failed fetch", async () => {
    const previous = [{ url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: "good" }];
    const { promise, store } = run({ [URL_A]: { status: 500, body: "" }, [URL_B]: okB }, previous);
    await promise;
    expect(store.saved[0]!.find((r) => r.url === URL_A)).toMatchObject({ httpStatus: 500, sha256: "good" });
  });

  it("says which figures disappeared from a changed page", async () => {
    const csv = ["id,value,source_url", `wage,16.60,${URL_A}`, `rent,1472,${URL_A}`].join("\n");
    const previous = [{ url: URL_A, checkedAt: "2026-12-21T09:00:00.000Z", httpStatus: 200, sha256: "old" }];
    const { promise, tracker } = run(
      { [URL_A]: { status: 200, body: "<p>Wage $17.10, rent 1,472</p>" } }, previous, undefined, csv,
    );
    await promise;
    expect(tracker.created[0]!.body).toContain("**Value no longer on the page: `wage`**");
  });

  it("warns once the token has under 30 days left, even with no other problem", async () => {
    const soon = new FakeTracker();
    soon.expiresAt = new Date("2027-01-20T00:00:00Z");
    await run({ [URL_A]: okA, [URL_B]: okB }, [], undefined, CSV, soon).promise;
    expect(soon.created[0]!.body).toContain("### Renew the GitHub token");

    const later = new FakeTracker();
    later.expiresAt = new Date("2027-03-21T00:00:00Z");
    await run({ [URL_A]: okA, [URL_B]: okB }, [], undefined, CSV, later).promise;
    expect(later.created).toEqual([]);
  });

  describe("sites that block the watcher", () => {
    const blocked = "https://www.ualberta.ca/fees.html";
    const runBlocked = (status: number, retrieved: string) =>
      run({ [blocked]: { status, body: "" } }, [], undefined, `id,value,source_url,retrieved_date\npass,182.50,${blocked},${retrieved}`);

    it("stays quiet about a 403 while the figure was checked recently", async () => {
      const { promise, tracker } = runBlocked(403, "2026-12-21");
      expect((await promise).issue).toEqual({ action: "none" });
      expect(tracker.created).toEqual([]);
    });

    it.each(["2026-09-01", ""])("asks for a check by hand when retrieved_date is %j", async (retrieved) => {
      const { promise, tracker } = runBlocked(403, retrieved);
      await promise;
      expect(tracker.created[0]!.body).toContain("### Check by hand");
    });

    it("still reports a page that is gone", async () => {
      const { promise, tracker } = runBlocked(404, "2026-12-21");
      await promise;
      expect(tracker.created[0]!.body).toContain("Fetch failed (HTTP 404)");
    });
  });
});
