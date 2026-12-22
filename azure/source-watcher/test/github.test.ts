import { describe, expect, it } from "vitest";
import { GitHubIssueTracker, type FetchLike } from "../src/github.js";

interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | undefined;
}

function fakeFetch(status: number, payload: unknown, calls: Call[]): FetchLike {
  const impl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    calls.push({
      url: String(input),
      method: init?.method ?? "GET",
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: typeof init?.body === "string" ? init.body : undefined,
    });
    return new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });
  };
  return impl as typeof fetch;
}

describe("GitHubIssueTracker", () => {
  it("finds the first open issue with the label, skipping pull requests", async () => {
    const calls: Call[] = [];
    const tracker = new GitHubIssueTracker(
      "tok",
      "owner/repo",
      fakeFetch(200, [{ number: 4, pull_request: { url: "x" } }, { number: 6 }], calls),
    );

    expect(await tracker.findOpenIssue()).toEqual({ number: 6 });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(
      "https://api.github.com/repos/owner/repo/issues?state=open&labels=source-changed&per_page=20",
    );
    expect(calls[0]!.method).toBe("GET");
    expect(calls[0]!.headers.Authorization).toBe("Bearer tok");
    expect(calls[0]!.headers.Accept).toBe("application/vnd.github+json");
    expect(calls[0]!.headers["User-Agent"]).toBe("student-cost-map-source-watcher");
  });

  it("returns null when only pull requests or no issues match", async () => {
    const calls: Call[] = [];
    const onlyPr = new GitHubIssueTracker("tok", "owner/repo", fakeFetch(200, [{ number: 4, pull_request: {} }], calls));
    expect(await onlyPr.findOpenIssue()).toBeNull();
    const none = new GitHubIssueTracker("tok", "owner/repo", fakeFetch(200, [], calls));
    expect(await none.findOpenIssue()).toBeNull();
  });

  it("creates an issue with title, body and labels", async () => {
    const calls: Call[] = [];
    const tracker = new GitHubIssueTracker("tok", "owner/repo", fakeFetch(201, { number: 9 }, calls));

    expect(await tracker.createIssue({ title: "T", body: "B", labels: ["source-changed"] })).toEqual({ number: 9 });
    expect(calls[0]!.url).toBe("https://api.github.com/repos/owner/repo/issues");
    expect(calls[0]!.method).toBe("POST");
    expect(JSON.parse(calls[0]!.body!)).toEqual({ title: "T", body: "B", labels: ["source-changed"] });
  });

  it("comments on an existing issue", async () => {
    const calls: Call[] = [];
    const tracker = new GitHubIssueTracker("tok", "owner/repo", fakeFetch(200, { number: 9 }, calls));

    await tracker.commentOnIssue(9, "new body");
    expect(calls[0]!.url).toBe("https://api.github.com/repos/owner/repo/issues/9/comments");
    expect(calls[0]!.method).toBe("POST");
    expect(JSON.parse(calls[0]!.body!)).toEqual({ body: "new body" });
  });

  it("reads the token's expiry date from GitHub's response header", async () => {
    const reply = (headers: Record<string, string>) => (async () => new Response("[]", { headers })) as FetchLike;
    const expiring = new GitHubIssueTracker(
      "tok",
      "owner/repo",
      reply({ "github-authentication-token-expiration": "2027-03-21 20:38:23 UTC" }),
    );
    expect(expiring.tokenExpiresAt()).toBeNull();
    await expiring.findOpenIssue();
    expect(expiring.tokenExpiresAt()?.toISOString()).toBe("2027-03-21T20:38:23.000Z");

    const noExpiry = new GitHubIssueTracker("tok", "owner/repo", reply({}));
    await noExpiry.findOpenIssue();
    expect(noExpiry.tokenExpiresAt()).toBeNull();
  });

  it("throws with the status when GitHub rejects a request", async () => {
    const calls: Call[] = [];
    const tracker = new GitHubIssueTracker("tok", "owner/repo", fakeFetch(403, { message: "Resource not accessible" }, calls));
    await expect(tracker.findOpenIssue()).rejects.toThrow(/HTTP 403/);
  });
});
