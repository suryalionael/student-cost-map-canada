import { describe, expect, it } from "vitest";
import { loadValidated, type Scenario } from "../src/lib/calc";
import { escapeHtml, formatMoney, gapSentence, renderCalculator } from "../src/lib/calc-view";

const { cities, figures } = loadValidated();
const asOf = new Date("2026-12-21T00:00:00Z");

const base: Scenario = {
  cityId: "toronto",
  studentType: "international",
  termType: "in_session",
  hoursPerWeek: 20,
  housing: "bachelor",
  otherMonthly: 0,
};

describe("formatMoney", () => {
  it("groups thousands and keeps cents by default", () => {
    expect(formatMoney(1472)).toBe("$1,472.00");
    expect(formatMoney(1234567.5)).toBe("$1,234,567.50");
    expect(formatMoney(191.4)).toBe("$191.40");
  });

  it("drops cents when asked", () => {
    expect(formatMoney(1472, false)).toBe("$1,472");
    expect(formatMoney(44.48, false)).toBe("$44");
  });

  it("puts the minus sign before the dollar sign and never shows -$0", () => {
    expect(formatMoney(-44.48)).toBe("-$44.48");
    expect(formatMoney(-0.001)).toBe("$0.00");
  });
});

describe("gapSentence", () => {
  it("says how far short you are", () => {
    expect(gapSentence(-44.48)).toBe("You'd be $44 short each month.");
  });

  it("says how much is left over", () => {
    expect(gapSentence(12.4)).toBe("You'd have $12 left each month.");
  });

  it("handles breaking even", () => {
    expect(gapSentence(0)).toBe("You'd break even each month.");
    expect(gapSentence(-0.2)).toBe("You'd break even each month.");
  });
});

describe("escapeHtml", () => {
  it("escapes markup characters", () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;",
    );
  });
});

describe("renderCalculator", () => {
  it("renders the default scenario with a gap sentence, breakdown, break-even and linked sources", () => {
    const { warningsHtml, resultHtml } = renderCalculator(base, figures, cities, asOf);

    expect(warningsHtml).toBe("");
    expect(resultHtml).toContain("You&#39;d be $44 short each month.");
    expect(resultHtml).toContain("Before tax, CPP and EI.");
    expect(resultHtml).toContain("Gross income");
    expect(resultHtml).toContain("$1,472.00");
    expect(resultHtml).toContain("$128.15");
    expect(resultHtml).toContain("20.6 h/week");
    expect(resultHtml).toContain('href="#src-min-wage-hourly-on-2026-10"');
    expect(resultHtml).toContain('id="src-min-wage-hourly-on-2026-10"');
    expect(resultHtml).toContain('href="#src-rent-bachelor-toronto-2026-10"');
    expect(resultHtml).toContain('href="#src-transit-student-pass-toronto-2026-09"');
    expect(resultHtml).toContain("Retrieved 2026-12-21, effective 2026-10-01.");
    expect(resultHtml).toContain("https://www.ontario.ca/");
    expect(resultHtml).not.toContain("work-cap-hours-week");
  });

  it("marks a share of a two-bedroom as an estimate and explains how it was made", () => {
    const { warningsHtml, resultHtml } = renderCalculator(
      { ...base, housing: "share_of_two_bedroom" },
      figures,
      cities,
      asOf,
    );

    expect(resultHtml).toContain('class="badge" title="Share of a 2-bedroom is half the CMHC 2-bedroom average rent (estimate)."');
    expect(resultHtml).toContain("$1,022.00");
    expect(warningsHtml).toContain("warning-estimate");
    expect(warningsHtml).toContain("half the CMHC 2-bedroom average rent (estimate)");
  });

  it("warns when international students work over the cap during an academic session", () => {
    const over = { ...base, hoursPerWeek: 30 };
    const international = renderCalculator(over, figures, cities, asOf);
    expect(international.warningsHtml).toContain("capped at 24 h/week");
    expect(international.warningsHtml).toContain('href="https://');
    expect(international.resultHtml).toContain('id="src-work-cap-hours-week-ca-2026-12"');

    const domestic = renderCalculator({ ...over, studentType: "domestic" }, figures, cities, asOf);
    expect(domestic.warningsHtml).toBe("");
    expect(domestic.resultHtml).not.toContain("work-cap-hours-week-ca-2026-12");

    const onBreak = renderCalculator({ ...over, termType: "scheduled_break" }, figures, cities, asOf);
    expect(onBreak.warningsHtml).toBe("");
  });

  it("shows the monthly equivalent and bundled-fee note for term and annual passes", () => {
    const vancouver = renderCalculator({ ...base, cityId: "vancouver" }, figures, cities, asOf);
    expect(vancouver.resultHtml).toContain("$47.85");
    expect(vancouver.resultHtml).toContain("$191.40 per 4-month term. Included in student fees at University of British Columbia.");

    const london = renderCalculator({ ...base, cityId: "london" }, figures, cities, asOf);
    expect(london.resultHtml).toContain("$26.96");
    expect(london.resultHtml).toContain("$323.55 per year");

    const toronto = renderCalculator(base, figures, cities, asOf);
    expect(toronto.resultHtml).not.toContain("Included in student fees at");
  });

  it("says what is missing instead of showing a result", () => {
    const withoutTransit = figures.filter((f) => f.metric !== "transit_student_pass");
    const { warningsHtml, resultHtml } = renderCalculator(base, withoutTransit, cities, asOf);
    expect(warningsHtml).toBe("");
    expect(resultHtml).toContain("We don't have a student transit pass for Toronto yet.");
    expect(resultHtml).not.toContain("<table");
    expect(resultHtml).not.toContain("Sources");
  });
});
