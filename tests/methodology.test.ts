import { describe, expect, it } from "vitest";
import { loadValidated } from "../src/lib/calc";
import { formatDate, groupFigures, lastRetrievedDate, placeLabel, renderFigureGroups, renderWorkedExample } from "../src/lib/methodology";
import { FigureSchema } from "../src/lib/schema";
import { DEFAULT_SCENARIO } from "../src/lib/scenario-url";

const { cities, figures } = loadValidated();

describe("groupFigures", () => {
  it("groups every figure exactly once, in metric order", () => {
    const groups = groupFigures(figures, cities);
    expect(groups.map((g) => g.metric)).toEqual([
      "rent_bachelor",
      "rent_one_bedroom",
      "rent_two_bedroom",
      "transit_student_pass",
      "min_wage_hourly",
      "work_cap_hours_week",
    ]);
    expect(groups.map((g) => g.figures.length)).toEqual([15, 15, 15, 16, 7, 1]);
    const ids = groups.flatMap((g) => g.figures.map((f) => f.id));
    expect(ids).toHaveLength(figures.length);
    expect(new Set(ids).size).toBe(figures.length);
  });

  it("labels places with city name, province code or Canada", () => {
    const torontoRent = figures.find((f) => f.id === "rent-bachelor-toronto-2026-10")!;
    const ontarioWage = figures.find((f) => f.id === "min-wage-hourly-on-2026-10")!;
    const cap = figures.find((f) => f.id === "work-cap-hours-week-ca-2026-12")!;
    expect(placeLabel(torontoRent, cities)).toBe("Toronto");
    expect(placeLabel(ontarioWage, cities)).toBe("ON");
    expect(placeLabel(cap, cities)).toBe("Canada");
  });
});

describe("lastRetrievedDate", () => {
  it("returns the latest retrieved date", () => {
    expect(lastRetrievedDate(figures)).toBe("2026-12-22");
  });

  it("handles empty input and out-of-order dates", () => {
    const base = figures[0]!;
    expect(lastRetrievedDate([])).toBe("");
    expect(
      lastRetrievedDate([
        { ...base, retrieved_date: "2025-01-02" },
        { ...base, retrieved_date: "2026-06-30" },
        { ...base, retrieved_date: "2026-01-01" },
      ]),
    ).toBe("2026-06-30");
  });
});

describe("renderFigureGroups", () => {
  it("renders every figure row exactly once", () => {
    const groups = groupFigures(figures, cities);
    const html = renderFigureGroups(groups, cities);
    expect(html.match(/<tr id="figure-/g)).toHaveLength(figures.length);
    for (const figure of figures) {
      expect(html.match(new RegExp(`id="figure-${figure.id}"`, "g"))).toHaveLength(1);
    }
  });

  it("shows readable values, places and source links", () => {
    const html = renderFigureGroups(groupFigures(figures, cities), cities);
    expect(html).toContain("$1,472.00 per month");
    expect(html).toContain("$17.95 per hour");
    expect(html).toContain("$191.40 per 4-month term");
    expect(html).toContain("$323.55 per year");
    expect(html).toContain("24 hours/week");
    expect(html).toContain("<th scope=\"row\">Toronto</th>");
    expect(html).toContain("<th scope=\"row\">ON</th>");
    expect(html).toContain("<th scope=\"row\">Canada</th>");
    expect(html).toContain('href="https://www.ttc.ca/Fares-and-passes"');
    expect(html).not.toContain('class="badge"');
  });

  it("marks stored estimates with a badge and escapes source text", () => {
    const estimate = FigureSchema.parse({
      id: "rent-bachelor-testville-2026-10",
      metric: "rent_bachelor",
      scope: "testville",
      value: "1000",
      unit: "CAD/month",
      period: "2026-10",
      effective_date: "2026-10-01",
      source_name: "Test <Source> & Co",
      source_url: "https://example.com/rent",
      source_locator: "Table 1, row 2",
      retrieved_date: "2026-12-01",
      is_estimate: "true",
      term_months: "",
      notes: "Half of a two-bedroom <average>.",
    });
    const html = renderFigureGroups(groupFigures([estimate], cities), cities);
    expect(html).toContain('<span class="badge" title="Half of a two-bedroom &lt;average&gt;.">estimate</span>');
    expect(html).toContain("Test &lt;Source&gt; &amp; Co");
    expect(html).toContain("Half of a two-bedroom &lt;average&gt;.");
    expect(html).toContain('<th scope="row">testville</th>');
  });
});

describe("renderWorkedExample", () => {
  it("writes the default month out as a sum", () => {
    const html = renderWorkedExample(DEFAULT_SCENARIO, figures, cities, new Date("2026-12-21T00:00:00Z"));
    for (const part of ["$17.95 × 20 hours × 52 weeks ÷ 12 months, before tax, CPP and EI", "$1,555.67", "− $1,472.00", "− $128.15", "Short", "$44.48", "20.6 hours"]) {
      expect(html).toContain(part);
    }
  });

  it("is left out when a figure is missing", () => {
    expect(renderWorkedExample(DEFAULT_SCENARIO, [], cities, new Date("2026-12-21T00:00:00Z"))).toBe("");
  });
});

describe("formatDate", () => {
  it("spells the date out", () => {
    expect(formatDate("2026-12-22")).toBe("December 22, 2026");
  });
});
