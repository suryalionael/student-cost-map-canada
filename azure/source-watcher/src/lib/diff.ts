/** One row in the checks table: the latest result for a source URL. */
export interface CheckRecord {
  url: string;
  /** ISO timestamp of the check. */
  checkedAt: string;
  /** HTTP status of the response; 0 when the request failed or timed out. */
  httpStatus: number;
  /** sha256 of the visible text at the last HTTP 200, "" if there hasn't been one. */
  sha256: string;
}

export type ChangeKind = "http-error" | "content-changed" | "manual-check" | "recovered" | "baseline";

export interface Change {
  url: string;
  kind: ChangeKind;
  previousStatus: number | null;
  httpStatus: number;
  previousSha256: string | null;
  sha256: string;
}

/**
 * Compare this week's checks with last week's.
 *
 * - A non-200 result is always an `http-error` (a source that stays broken keeps its issue open).
 * - A 200 whose hash differs from last week's 200 is `content-changed`.
 * - A 200 after last week's failure is `recovered` (informational, not a problem), unless the text
 *   differs from the last 200 before the failure, which is `content-changed`.
 * - A URL with no previous record is a `baseline` (first run is silent).
 * - An unchanged 200 is omitted.
 */
export function diffChecks(previous: CheckRecord[], current: CheckRecord[]): Change[] {
  const prevByUrl = new Map(previous.map((record) => [record.url, record]));
  const changes: Change[] = [];

  for (const cur of current) {
    const prev = prevByUrl.get(cur.url);
    const base = {
      url: cur.url,
      previousStatus: prev ? prev.httpStatus : null,
      httpStatus: cur.httpStatus,
      previousSha256: prev ? prev.sha256 : null,
      sha256: cur.sha256,
    };
    if (cur.httpStatus !== 200) {
      changes.push({ ...base, kind: "http-error" });
    } else if (!prev) {
      changes.push({ ...base, kind: "baseline" });
    } else if (prev.sha256 !== "" && prev.sha256 !== cur.sha256) {
      changes.push({ ...base, kind: "content-changed" });
    } else if (prev.httpStatus !== 200) {
      changes.push({ ...base, kind: "recovered" });
    }
  }
  return changes;
}

export type ProblemChange = Change & { kind: "http-error" | "content-changed" | "manual-check" };

export function isProblem(change: Change): change is ProblemChange {
  return change.kind === "http-error" || change.kind === "content-changed" || change.kind === "manual-check";
}
