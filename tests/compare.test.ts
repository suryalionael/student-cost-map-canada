import { describe, expect, it } from "vitest";
import { loadValidated } from "../src/lib/calc";
import {
  compareCities,
  defaultDirection,
  divergingColor,
  sortCompareRows,
  type CompareScenario,
} from "../src/lib/compare";
import { cityPopupHtml, renderCompareTable, renderMissingCities } from "../src/lib/compare-view";

const { cities, figures } = loadValidated();
const asOf = new Date("2026-12-21T00:00:00Z");
const base: CompareScenario = {
  studentType: "international",
  termType: "in_session",
  hoursPerWeek: 20,
  housing: "bachelor",
  otherMonthly: 0,
};

describe("compareCities", () => {
  it("ranks all 15 cities by monthly gap, highest first", () => {
    const result = compareCities(base, figures, cities, asOf);
    expect(result.rows).toHaveLength(15);
    expect(result.missing).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.maxAbsGap).toBeGreaterThan(0);
    for (let i = 1; i < result.rows.length; i++) {
      expect(result.rows[i - 1]!.gapMonthly).toBeGreaterThanOrEqual(result.rows[i]!.gapMonthly);
    }
    const toronto = result.rows.find((row) => row.cityId === "toronto")!;
    expect(toronto.wageHourly).toBe(17.95);
    expect(toronto.rentMonthly).toBe(1472);
    expect(toronto.transitMonthly).toBe(128.15);
    expect(toronto.incomeMonthly).toBeCloseTo(17.95 * 20 * (52 / 12), 10);
    expect(toronto.lat).toBeCloseTo(43.6532, 4);
  });

  it("lists cities without data instead of ranking them", () => {
    const withoutTransit = figures.filter((f) => f.metric !== "transit_student_pass");
    const result = compareCities(base, withoutTransit, cities, asOf);
    expect(result.rows).toEqual([]);
    expect(result.missing).toHaveLength(15);
    expect(result.missing[0]).toEqual({ cityId: "toronto", name: "Toronto", missing: ["transit_student_pass"] });
    expect(result.maxAbsGap).toBe(0);
  });

  it("drops only the city whose rent is missing", () => {
    const noTorontoRent = figures.filter((f) => f.id !== "rent-bachelor-toronto-2026-10");
    const result = compareCities(base, noTorontoRent, cities, asOf);
    expect(result.rows).toHaveLength(14);
    expect(result.rows.some((row) => row.cityId === "toronto")).toBe(false);
    expect(result.missing).toEqual([{ cityId: "toronto", name: "Toronto", missing: ["rent_bachelor"] }]);
  });

  it("uses half the 2-bedroom rent for a shared apartment and reports the estimate warning", () => {
    const result = compareCities({ ...base, housing: "share_of_two_bedroom" }, figures, cities, asOf);
    const toronto = result.rows.find((row) => row.cityId === "toronto")!;
    expect(toronto.rentMonthly).toBe(2044 / 2);
    expect(result.warnings.map((w) => w.kind)).toEqual(["estimate"]);
  });
});

describe("sortCompareRows", () => {
  const rows = compareCities(base, figures, cities, asOf).rows;

  it("sorts numerically in both directions without mutating the input", () => {
    const before = rows.map((r) => r.cityId);
    const rentDesc = sortCompareRows(rows, "rentMonthly", "desc");
    const rentAsc = sortCompareRows(rows, "rentMonthly", "asc");
    expect(rentDesc[0]!.rentMonthly).toBeGreaterThanOrEqual(rentDesc[rentDesc.length - 1]!.rentMonthly);
    expect(rentAsc[0]!.rentMonthly).toBeLessThanOrEqual(rentAsc[rentAsc.length - 1]!.rentMonthly);
    expect(rows.map((r) => r.cityId)).toEqual(before);
  });

  it("sorts by city name, breaking ties on name", () => {
    const byName = sortCompareRows(rows, "name", "asc");
    expect(byName[0]!.name.localeCompare(byName[1]!.name, "en-CA")).toBeLessThanOrEqual(0);
    expect(byName.map((r) => r.name)).toContain("Montréal");
  });

  it("has sensible first-click directions", () => {
    expect(defaultDirection("name")).toBe("asc");
    expect(defaultDirection("breakEvenHours")).toBe("asc");
    expect(defaultDirection("gapMonthly")).toBe("desc");
  });
});

describe("divergingColor", () => {
  it("is neutral at zero and clamps beyond the scale", () => {
    expect(divergingColor(0, 500)).toBe("#e6e6e6");
    expect(divergingColor(0, 0)).toBe("#e6e6e6");
    expect(divergingColor(500, 500)).toBe("#0072b2");
    expect(divergingColor(-500, 500)).toBe("#d55e00");
    expect(divergingColor(5000, 500)).toBe("#0072b2");
    expect(divergingColor(-5000, 500)).toBe("#d55e00");
  });

  it("blends towards the endpoint for a partial gap", () => {
    const colour = divergingColor(-250, 500);
    expect(colour).toMatch(/^#[0-9a-f]{6}$/);
    expect(colour).not.toBe("#e6e6e6");
    expect(colour).not.toBe("#d55e00");
  });
});

describe("compare-view", () => {
  const result = compareCities(base, figures, cities, asOf);
  const rows = sortCompareRows(result.rows, "gapMonthly", "desc");

  it("renders a sortable table with aria-sort on the active column", () => {
    const html = renderCompareTable(rows, "gapMonthly", "desc");
    expect(html).toContain('<th scope="col" aria-sort="descending"><button type="button" data-sort="gapMonthly">');
    expect(html).toContain('<th scope="col" aria-sort="none"><button type="button" data-sort="name">');
    expect(html).toContain('<a href="/?city=toronto">Toronto</a>');
    expect(html).toContain("$1,472.00");
    expect(html).toContain("$17.95/h");
    expect(html).toContain("20.6 h");
    expect(html.match(/<th scope="row">/g)).toHaveLength(15);

    const asc = renderCompareTable(rows, "name", "asc");
    expect(asc).toContain('<th scope="col" aria-sort="ascending"><button type="button" data-sort="name">');
  });

  it("links to the calculator with the same inputs", () => {
    const html = renderCompareTable(rows, "gapMonthly", "desc", { ...base, hoursPerWeek: 24, housing: "one_bedroom" });
    expect(html).toContain('<a href="/?city=toronto&amp;hours=24&amp;housing=one_bedroom">Toronto</a>');
  });

  it("renders the missing-cities list only when something is missing", () => {
    expect(renderMissingCities(result)).toBe("");
    const noTransit = compareCities(base, figures.filter((f) => f.metric !== "transit_student_pass"), cities, asOf);
    const html = renderMissingCities(noTransit);
    expect(html).toContain("Not enough data yet");
    expect(html).toContain("<strong>Toronto</strong>: no a student transit pass.");
  });

  it("builds a popup with the gap sentence and a calculator link", () => {
    const toronto = result.rows.find((row) => row.cityId === "toronto")!;
    const popup = cityPopupHtml(toronto);
    expect(popup).toContain("<strong>Toronto</strong>");
    expect(popup).toContain("short each month.");
    expect(popup).toContain('href="/?city=toronto"');
  });
});

describe("Calgary's pass price", () => {
  const calgaryTransit = (day: string) =>
    compareCities(base, figures, cities, new Date(day)).rows.find((row) => row.cityId === "calgary")!.transitMonthly;

  it("moves to the winter rate on January 1, 2027", () => {
    expect(calgaryTransit("2026-12-31T12:00:00Z")).toBe(175 / 4);
    expect(calgaryTransit("2027-01-01T12:00:00Z")).toBe(180.25 / 4);
  });
});
