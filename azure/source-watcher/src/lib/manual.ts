import type { Change } from "./diff.js";
import type { SourceTarget } from "./figures.js";

/** Sites that answer the function with HTTP 403 but open normally in a browser. */
export const MANUAL_CHECK_HOSTS: readonly string[] = ["www.cnesst.gouv.qc.ca", "www.ualberta.ca"];

/** How long a figure from one of those sites is trusted before a person is asked to look again. */
export const MANUAL_CHECK_DAYS = 90;

/**
 * A 403 from a listed site says nothing about the figure, so it is dropped until the figure's
 * retrieved_date is MANUAL_CHECK_DAYS old, then becomes a "manual-check". Any other failure
 * (404, 500, timeout) is still reported as it is.
 */
export function applyManualChecks(changes: Change[], targets: SourceTarget[], now: Date): Change[] {
  const byUrl = new Map(targets.map((target) => [target.url, target]));
  return changes.flatMap((change): Change[] => {
    const isBlocked = change.httpStatus === 403 && MANUAL_CHECK_HOSTS.includes(new URL(change.url).hostname);
    if (!isBlocked) return [change];
    const retrieved = Date.parse(byUrl.get(change.url)?.lastRetrieved ?? "");
    const ageDays = (now.getTime() - retrieved) / 86_400_000;
    // A missing date gives NaN, which must ask for a check rather than hide the source.
    return ageDays < MANUAL_CHECK_DAYS ? [] : [{ ...change, kind: "manual-check" }];
  });
}
