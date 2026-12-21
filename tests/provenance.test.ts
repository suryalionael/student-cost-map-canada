// Provenance guardrail. Architect-owned. Builders: never skip, weaken or delete these checks.
import { describe, expect, it } from "vitest";
import { readCsv, readHeader } from "../src/lib/data";
import { CitySchema, FigureSchema, MAX_RETRIEVED_AGE_DAYS, METRIC_SCOPE, PROVINCES } from "../src/lib/schema";

const FIGURE_COLUMNS = [
  "id", "metric", "scope", "value", "unit", "period", "effective_date", "source_name",
  "source_url", "source_locator", "retrieved_date", "is_estimate", "term_months", "notes",
];

const cityRows = readCsv("cities.csv");
const figureRows = readCsv("figures.csv");
const today = new Date();

describe("cities.csv", () => {
  it("has 15 cities", () => expect(cityRows).toHaveLength(15));

  it.each(cityRows.map((r) => [r.city_id ?? "?", r] as const))("%s is valid", (_id, row) => {
    const res = CitySchema.safeParse(row);
    expect(res.success, res.success ? "" : JSON.stringify(res.error.issues)).toBe(true);
  });

  it("city_ids are unique", () => {
    const ids = cityRows.map((r) => r.city_id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("figures.csv provenance", () => {
  it("has exactly the agreed columns, in order", () => {
    expect(readHeader("figures.csv")).toEqual(FIGURE_COLUMNS);
  });

  it("ids are unique", () => {
    const ids = figureRows.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  const cityIds = new Set(cityRows.map((r) => r.city_id));
  const provinces = new Set<string>(PROVINCES);

  describe.each(figureRows.map((r) => [r.id || "(no id)", r] as const))("%s", (_id, row) => {
    const res = FigureSchema.safeParse(row);

    it("matches the schema (source, date, unit, estimate notes)", () => {
      expect(res.success, res.success ? "" : JSON.stringify(res.error.issues, null, 2)).toBe(true);
    });

    if (!res.success) return;
    const f = res.data;

    it("scope matches the metric and exists", () => {
      const kind = METRIC_SCOPE[f.metric];
      if (kind === "city") expect(cityIds.has(f.scope), `unknown city '${f.scope}'`).toBe(true);
      if (kind === "province") expect(provinces.has(f.scope), `unknown province '${f.scope}'`).toBe(true);
      if (kind === "country") expect(f.scope).toBe("CA");
    });

    it("retrieved_date is not in the future and not stale", () => {
      const retrieved = new Date(f.retrieved_date + "T00:00:00Z");
      const ageDays = (today.getTime() - retrieved.getTime()) / 86_400_000;
      expect(ageDays, "retrieved_date is in the future").toBeGreaterThanOrEqual(-1);
      expect(ageDays, `retrieved ${Math.floor(ageDays)} days ago; refresh it (docs/refresh-checklist.md)`)
        .toBeLessThanOrEqual(MAX_RETRIEVED_AGE_DAYS);
    });
  });
});
