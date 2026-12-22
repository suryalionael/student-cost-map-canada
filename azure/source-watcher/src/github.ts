import { ISSUE_LABEL } from "./lib/report.js";
import type { IssueRef, IssueTracker, NewIssue } from "./lib/watcher.js";
import { USER_AGENT } from "./http.js";

export type FetchLike = typeof fetch;

interface GitHubIssue {
  number: number;
  pull_request?: unknown;
}

/** GitHub REST issues API behind the IssueTracker interface. */
export class GitHubIssueTracker implements IssueTracker {
  private expiresAt: Date | null = null;

  constructor(
    private readonly token: string,
    private readonly repo: string,
    private readonly fetchImpl: FetchLike = fetch,
    private readonly apiBase = "https://api.github.com",
  ) {}

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT,
    };
  }

  private async request(path: string, init: RequestInit = {}): Promise<unknown> {
    const response = await this.fetchImpl(`${this.apiBase}${path}`, {
      ...init,
      headers: { ...this.headers(), ...(init.headers as Record<string, string> | undefined) },
    });
    const expiry = new Date(response.headers.get("github-authentication-token-expiration") ?? "");
    if (!Number.isNaN(expiry.getTime())) this.expiresAt = expiry;
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`GitHub ${init.method ?? "GET"} ${path} failed: HTTP ${response.status} ${detail.slice(0, 200)}`);
    }
    return response.json();
  }

  async findOpenIssue(): Promise<IssueRef | null> {
    const path = `/repos/${this.repo}/issues?state=open&labels=${encodeURIComponent(ISSUE_LABEL)}&per_page=20`;
    const issues = (await this.request(path)) as GitHubIssue[];
    const issue = issues.find((item) => item.pull_request === undefined);
    return issue ? { number: issue.number } : null;
  }

  async createIssue(issue: NewIssue): Promise<IssueRef> {
    const created = (await this.request(`/repos/${this.repo}/issues`, {
      method: "POST",
      body: JSON.stringify(issue),
    })) as GitHubIssue;
    return { number: created.number };
  }

  async commentOnIssue(number: number, body: string): Promise<void> {
    await this.request(`/repos/${this.repo}/issues/${number}/comments`, {
      method: "POST",
      body: JSON.stringify({ body }),
    });
  }

  tokenExpiresAt(): Date | null {
    return this.expiresAt;
  }
}
