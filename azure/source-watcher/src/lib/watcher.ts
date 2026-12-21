import { diffChecks, isProblem, type Change, type CheckRecord, type ProblemChange } from "./diff.js";
import { extractSourceUrls } from "./figures.js";
import { hashBody } from "./normalize.js";
import { ISSUE_LABEL, ISSUE_TITLE, renderIssueBody, type SourceProblem } from "./report.js";

export interface FetchResult {
  status: number;
  body: string;
}

export type Fetcher = (url: string, timeoutMs: number) => Promise<FetchResult>;

export interface IssueRef {
  number: number;
}

export interface NewIssue {
  title: string;
  body: string;
  labels: string[];
}

export interface IssueTracker {
  findOpenIssue(): Promise<IssueRef | null>;
  createIssue(issue: NewIssue): Promise<IssueRef>;
  updateIssue(number: number, update: { body: string }): Promise<void>;
}

export interface CheckStore {
  getPrevious(urls: string[]): Promise<CheckRecord[]>;
  save(records: CheckRecord[]): Promise<void>;
}

export interface WatcherDeps {
  fetcher: Fetcher;
  store: CheckStore;
  tracker: IssueTracker;
  now: () => Date;
  timeoutMs?: number;
}

export const DEFAULT_TIMEOUT_MS = 20_000;

export interface WatcherResult {
  checked: number;
  changes: Change[];
  problems: ProblemChange[];
  issue: { action: "created" | "updated" | "none"; number?: number };
}

/**
 * One watcher run: extract URLs from the figures CSV, fetch each, hash it, compare with the stored
 * previous check, save this run's records, and open or update at most one GitHub issue.
 * Network, storage and GitHub are injected so the whole flow is unit-testable.
 */
export async function runWatcher(csvText: string, deps: WatcherDeps): Promise<WatcherResult> {
  const targets = extractSourceUrls(csvText);
  const urls = targets.map((t) => t.url);
  const figureIdsByUrl = new Map(targets.map((t) => [t.url, t.figureIds]));
  const checkedAt = deps.now().toISOString();
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const previous = await deps.store.getPrevious(urls);
  const current: CheckRecord[] = [];
  for (const url of urls) {
    try {
      const result = await deps.fetcher(url, timeoutMs);
      current.push({
        url,
        checkedAt,
        httpStatus: result.status,
        sha256: result.status === 200 ? hashBody(result.body) : "",
      });
    } catch {
      current.push({ url, checkedAt, httpStatus: 0, sha256: "" });
    }
  }
  await deps.store.save(current);

  const changes = diffChecks(previous, current);
  const problems = changes.filter(isProblem);
  if (problems.length === 0) {
    return { checked: urls.length, changes, problems, issue: { action: "none" } };
  }

  const reports: SourceProblem[] = problems.map((problem) => ({
    ...problem,
    figureIds: figureIdsByUrl.get(problem.url) ?? [],
  }));
  const body = renderIssueBody(reports, checkedAt);
  const open = await deps.tracker.findOpenIssue();
  if (open) {
    await deps.tracker.updateIssue(open.number, { body });
    return { checked: urls.length, changes, problems, issue: { action: "updated", number: open.number } };
  }
  const created = await deps.tracker.createIssue({ title: ISSUE_TITLE, body, labels: [ISSUE_LABEL] });
  return { checked: urls.length, changes, problems, issue: { action: "created", number: created.number } };
}
