// Coverage: every city has every metric it needs. Skipped until data tasks T02–T04 are merged.
// T05 un-skips this (change describe.skip → describe). Architect-owned otherwise.
import { describe, expect, it } from "vitest";
import { readCsv } from "../src/lib/data";
import { METRIC_SCOPE, type Metric } from "../src/lib/schema";

const cities = readCsv("cities.csv");
const figures = readCsv("figures.csv");
const has = (metric: Metric, scope: string) => figures.some((f) => f.metric === metric && f.scope === scope);

describe.skip("data coverage", () => {
  it("work cap exists for CA", () => expect(has("work_cap_hours_week", "CA")).toBe(true));

  it.each(cities.map((c) => [c.city_id, c] as const))("%s has every metric", (_id, c) => {
    const missing = (Object.keys(METRIC_SCOPE) as Metric[])
      .filter((m) => METRIC_SCOPE[m] !== "country")
      .filter((m) => !has(m, METRIC_SCOPE[m] === "city" ? c.city_id! : c.province!));
    expect(missing).toEqual([]);
  });
});
