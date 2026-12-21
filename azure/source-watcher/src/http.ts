import type { Fetcher } from "./lib/watcher.js";

export const USER_AGENT = "student-cost-map-source-watcher";

/** GET a source page with a 20 s timeout (set by the caller) and an honest User-Agent. */
export const fetchSource: Fetcher = async (url, timeoutMs) => {
  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const body = await response.text();
  return { status: response.status, body };
};
