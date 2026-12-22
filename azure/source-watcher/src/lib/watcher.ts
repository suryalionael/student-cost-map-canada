import { diffChecks, isProblem, type Change, type CheckRecord, type ProblemChange } from "./diff.js";
import { extractSourceUrls } from "./figures.js";
import { applyManualChecks } from "./manual.js";
import { normalizeBody, sha256Hex, showsValue } from "./normalize.js";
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
  /** A comment keeps earlier findings and notifies the owner; editing the body does neither. */
  commentOnIssue(number: number, body: string): Promise<void>;
  /** When the token stops working, as last reported by GitHub; null if it has no expiry. */
  tokenExpiresAt(): Date | null;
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
export const TOKEN_WARNING_DAYS = 30;

export interface WatcherResult {
  checked: number;
  changes: Change[];
  problems: ProblemChange[];
  issue: { action: "created" | "commented" | "none"; number?: number };
}

/**
 * One watcher run: extract URLs from the figures CSV, fetch each, hash it, compare with the stored
 * previous check, report problems in one GitHub issue, then save this run's records.
 * Saving comes last on purpose: if GitHub rejects the report (an expired token, say), the old hashes
 * stay and the next run finds the same changes again.
 * Network, storage and GitHub are injected so the whole flow is unit-testable.
 */
export async function runWatcher(csvText: string, deps: WatcherDeps): Promise<WatcherResult> {
  const targets = extractSourceUrls(csvText);
  const urls = targets.map((t) => t.url);
  const targetByUrl = new Map(targets.map((t) => [t.url, t]));
  const now = deps.now();
  const checkedAt = now.toISOString();
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const open = await deps.tracker.findOpenIssue();
  const tokenExpiry = deps.tracker.tokenExpiresAt();
  const expiringToken =
    tokenExpiry && tokenExpiry.getTime() - now.getTime() < TOKEN_WARNING_DAYS * 86_400_000 ? tokenExpiry : null;

  const previous = await deps.store.getPrevious(urls);
  // A failed fetch keeps the last good hash, so a change made during an outage still shows up.
  const lastHash = new Map(previous.map((record) => [record.url, record.sha256]));
  const current: CheckRecord[] = [];
  const textByUrl = new Map<string, string>();
  for (const url of urls) {
    try {
      const result = await deps.fetcher(url, timeoutMs);
      const text = normalizeBody(result.body);
      textByUrl.set(url, text);
      const sha256 = result.status === 200 ? sha256Hex(text) : (lastHash.get(url) ?? "");
      current.push({ url, checkedAt, httpStatus: result.status, sha256 });
    } catch {
      current.push({ url, checkedAt, httpStatus: 0, sha256: lastHash.get(url) ?? "" });
    }
  }

  const changes = applyManualChecks(diffChecks(previous, current), targets, now);
  const problems = changes.filter(isProblem);
  const summary = { checked: urls.length, changes, problems };
  if (problems.length === 0 && !expiringToken) {
    await deps.store.save(current);
    return { ...summary, issue: { action: "none" } };
  }

  const reports = problems.map((problem): SourceProblem => {
    const target = targetByUrl.get(problem.url);
    const text = textByUrl.get(problem.url) ?? "";
    const figureIds = target?.figureIds ?? [];
    // The text inside a PDF is compressed, so a value can't be looked up there.
    const isSearchable = problem.kind === "content-changed" && !text.startsWith("%PDF");
    const valuesNotFound = isSearchable
      ? figureIds.filter((id) => target?.values[id] && !showsValue(text, target.values[id]))
      : [];
    return { ...problem, figureIds, valuesNotFound };
  });
  const body = renderIssueBody(reports, checkedAt, expiringToken);

  let issue: WatcherResult["issue"];
  if (open) {
    await deps.tracker.commentOnIssue(open.number, body);
    issue = { action: "commented", number: open.number };
  } else {
    const created = await deps.tracker.createIssue({ title: ISSUE_TITLE, body, labels: [ISSUE_LABEL] });
    issue = { action: "created", number: created.number };
  }
  await deps.store.save(current);
  return { ...summary, issue };
}
