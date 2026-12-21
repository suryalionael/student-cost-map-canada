import { describe, expect, it } from "vitest";
import { compute, loadValidated, pickFigure, type Scenario } from "../src/lib/calc";
import { FigureSchema, type City, type Figure } from "../src/lib/schema";

const city: City = {
  city_id: "testville",
  name: "Testville",
  province: "ON",
  cma_name: "Testville",
  reference_school: "Test University",
  lat: 45,
  lon: -75,
};

interface FigOpts {
  id: string;
  metric: string;
  value: number;
  unit: string;
  scope?: string;
  effective_date?: string;
  retrieved_date?: string;
  term_months?: number;
  period?: string;
  is_estimate?: boolean;
}

function fig(o: FigOpts): Figure {
  const eff = o.effective_date ?? "2026-09-01";
  return FigureSchema.parse({
    id: o.id,
    metric: o.metric,
    scope: o.scope ?? "testville",
    value: String(o.value),
    unit: o.unit,
    period: o.period ?? eff.slice(0, 7),
    effective_date: eff,
    source_name: "Test Source",
    source_url: "https://example.com/test",
    source_locator: "Test table, row 1",
    retrieved_date: o.retrieved_date ?? "2026-12-01",
    is_estimate: o.is_estimate ? "true" : "false",
    term_months: o.term_months === undefined ? "" : String(o.term_months),
    notes: o.is_estimate ? "synthetic estimate for tests" : "",
  });
}

const asOf = new Date("2026-12-21T00:00:00Z");
const scenario: Scenario = {
  cityId: "testville",
  studentType: "domestic",
  termType: "in_session",
  hoursPerWeek: 20,
  housing: "bachelor",
  otherMonthly: 0,
};

function baseFigures() {
  return [
    fig({ id: "min-wage-hourly-on-2026-10", metric: "min_wage_hourly", scope: "ON", value: 20, unit: "CAD/hour", effective_date: "2026-10-01" }),
    fig({ id: "rent-bachelor-testville-2026-10", metric: "rent_bachelor", value: 1500, unit: "CAD/month", effective_date: "2026-10-01" }),
    fig({ id: "transit-student-pass-testville-2026-09", metric: "transit_student_pass", value: 120, unit: "CAD/month", effective_date: "2026-09-01" }),
  ];
}

describe("compute", () => {
  it("test 1: wage 20, 20 h, bachelor 1500, transit 120/month, other 0", () => {
    const out = compute(scenario, baseFigures(), [city], asOf);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.incomeMonthly).toBeCloseTo(1733.3333, 3);
    expect(out.result.rentMonthly).toBe(1500);
    expect(out.result.transitMonthly).toBe(120);
    expect(out.result.costsMonthly).toBe(1620);
    expect(out.result.gapMonthly).toBeCloseTo(113.3333, 3);
    expect(out.result.breakEvenHours).toBe(18.7);
    expect(out.result.warnings).toEqual([]);
  });

  it("test 2: share_of_two_bedroom halves the 2BR rent and warns estimate", () => {
    const figs = [
      ...baseFigures(),
      fig({ id: "rent-two-bedroom-testville-2026-10", metric: "rent_two_bedroom", value: 2400, unit: "CAD/month", effective_date: "2026-10-01" }),
    ];
    const out = compute({ ...scenario, housing: "share_of_two_bedroom" }, figs, [city], asOf);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.rentMonthly).toBe(1200);
    expect(out.result.costsMonthly).toBe(1320);
    expect(out.result.warnings).toContainEqual(
      expect.objectContaining({ kind: "estimate", figureId: "rent-two-bedroom-testville-2026-10" }),
    );
    expect(out.result.usedFigureIds).toContain("rent-two-bedroom-testville-2026-10");
  });

  it("test 3a: transit CAD/term with term_months 4 converts to monthly", () => {
    const figs = baseFigures().filter((f) => f.metric !== "transit_student_pass");
    figs.push(fig({ id: "transit-student-pass-testville-2026-09", metric: "transit_student_pass", value: 400, unit: "CAD/term", term_months: 4 }));
    const out = compute(scenario, figs, [city], asOf);
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.result.transitMonthly).toBe(100);
  });

  it("test 3b: transit CAD/year converts to monthly", () => {
    const figs = baseFigures().filter((f) => f.metric !== "transit_student_pass");
    figs.push(fig({ id: "transit-student-pass-testville-2026-09", metric: "transit_student_pass", value: 1200, unit: "CAD/year" }));
    const out = compute(scenario, figs, [city], asOf);
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.result.transitMonthly).toBe(100);
  });

  it("test 4: work cap warning only for international + in_session + hours > cap", () => {
    const figs = [
      ...baseFigures(),
      fig({ id: "work-cap-hours-week-ca-2026-12", metric: "work_cap_hours_week", scope: "CA", value: 24, unit: "hours/week", effective_date: "2026-12-14" }),
    ];

    const intl = compute({ ...scenario, studentType: "international", hoursPerWeek: 25 }, figs, [city], asOf);
    expect(intl.ok).toBe(true);
    if (intl.ok) {
      expect(intl.result.warnings).toHaveLength(1);
      expect(intl.result.warnings[0]).toMatchObject({ kind: "work_cap", figureId: "work-cap-hours-week-ca-2026-12" });
      expect(intl.result.warnings[0]!.message).toContain("24 h/week");
      expect(intl.result.warnings[0]!.message).toContain("https://example.com/test");
    }

    const coop = compute({ ...scenario, studentType: "international", termType: "coop", hoursPerWeek: 25 }, figs, [city], asOf);
    expect(coop.ok).toBe(true);
    if (coop.ok) expect(coop.result.warnings).toEqual([]);

    const domestic = compute({ ...scenario, studentType: "domestic", hoursPerWeek: 25 }, figs, [city], asOf);
    expect(domestic.ok).toBe(true);
    if (domestic.ok) expect(domestic.result.warnings).toEqual([]);

    const atCap = compute({ ...scenario, studentType: "international", hoursPerWeek: 24 }, figs, [city], asOf);
    expect(atCap.ok).toBe(true);
    if (atCap.ok) expect(atCap.result.warnings).toEqual([]);
  });

  it("test 5: pickFigure uses latest effective_date <= asOf, not a future rate", () => {
    const oldWage = fig({ id: "min-wage-hourly-on-2025-10", metric: "min_wage_hourly", scope: "ON", value: 17.6, unit: "CAD/hour", effective_date: "2025-10-01" });
    const newWage = fig({ id: "min-wage-hourly-on-2026-10", metric: "min_wage_hourly", scope: "ON", value: 18.0, unit: "CAD/hour", effective_date: "2026-10-01" });
    const rent = fig({ id: "rent-bachelor-testville-2025-10", metric: "rent_bachelor", value: 1500, unit: "CAD/month", effective_date: "2025-10-01" });
    const transit = fig({ id: "transit-student-pass-testville-2025-09", metric: "transit_student_pass", value: 120, unit: "CAD/month", effective_date: "2025-09-01" });
    const figs = [newWage, oldWage, rent, transit];

    const june = new Date("2026-06-01T00:00:00Z");
    expect(pickFigure(figs, "min_wage_hourly", "ON", june)?.id).toBe("min-wage-hourly-on-2025-10");
    const out = compute(scenario, figs, [city], june);
    expect(out.ok).toBe(true);
    if (out.ok) expect(out.result.incomeMonthly).toBeCloseTo(17.6 * 20 * (52 / 12), 6);

    const october = new Date("2026-10-01T00:00:00Z");
    expect(pickFigure(figs, "min_wage_hourly", "ON", october)?.id).toBe("min-wage-hourly-on-2026-10");
  });

  it("test 6: missing transit returns the missing metric", () => {
    const figs = baseFigures().filter((f) => f.metric !== "transit_student_pass");
    expect(compute(scenario, figs, [city], asOf)).toEqual({ ok: false, missing: ["transit_student_pass"] });
  });

  it("test 7: usedFigureIds lists every row the result depends on", () => {
    const figs = [
      ...baseFigures(),
      fig({ id: "rent-one-bedroom-testville-2026-10", metric: "rent_one_bedroom", value: 1700, unit: "CAD/month", effective_date: "2026-10-01" }),
      fig({ id: "rent-two-bedroom-testville-2026-10", metric: "rent_two_bedroom", value: 2000, unit: "CAD/month", effective_date: "2026-10-01" }),
      fig({ id: "work-cap-hours-week-ca-2026-12", metric: "work_cap_hours_week", scope: "CA", value: 24, unit: "hours/week", effective_date: "2026-12-14" }),
    ].filter((f) => f.id !== "transit-student-pass-testville-2026-09");
    figs.push(fig({ id: "transit-student-pass-testville-2026-09", metric: "transit_student_pass", value: 400, unit: "CAD/term", term_months: 4 }));

    const out = compute(
      { ...scenario, studentType: "international", housing: "share_of_two_bedroom", hoursPerWeek: 25 },
      figs,
      [city],
      asOf,
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect([...out.result.usedFigureIds].sort()).toEqual(
      [
        "min-wage-hourly-on-2026-10",
        "rent-two-bedroom-testville-2026-10",
        "transit-student-pass-testville-2026-09",
        "work-cap-hours-week-ca-2026-12",
      ].sort(),
    );
    expect(out.result.usedFigureIds).not.toContain("rent-one-bedroom-testville-2026-10");
  });

  it("pickFigure breaks ties on retrieved_date", () => {
    const a = fig({ id: "rent-bachelor-testville-2026-10-a", metric: "rent_bachelor", value: 1400, unit: "CAD/month", effective_date: "2026-10-01", retrieved_date: "2026-11-01" });
    const b = fig({ id: "rent-bachelor-testville-2026-10-b", metric: "rent_bachelor", value: 1450, unit: "CAD/month", effective_date: "2026-10-01", retrieved_date: "2026-12-01" });
    expect(pickFigure([a, b], "rent_bachelor", "testville", asOf)?.id).toBe("rent-bachelor-testville-2026-10-b");
  });
});

describe("loadValidated", () => {
  it("parses the real data files through the schema", () => {
    const { cities, figures } = loadValidated();
    expect(cities).toHaveLength(15);
    expect(figures.length).toBeGreaterThan(0);
  });
});
