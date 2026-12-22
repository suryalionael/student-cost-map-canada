import {
  compute,
  type Housing,
  type Result,
  type Scenario,
  type Warning,
} from "./calc-core";
import type { City, Figure, Metric } from "./schema";

export const METRIC_LABELS: Record<Metric, string> = {
  rent_bachelor: "bachelor apartment rent",
  rent_one_bedroom: "one-bedroom rent",
  rent_two_bedroom: "two-bedroom rent",
  transit_student_pass: "a student transit pass",
  min_wage_hourly: "the minimum wage",
  work_cap_hours_week: "the weekly work-hours cap",
};

const HOUSING_LABELS: Record<Housing, string> = {
  bachelor: "Bachelor apartment",
  one_bedroom: "One-bedroom apartment",
  share_of_two_bedroom: "Share of a two-bedroom",
};

export function renderWarnings(warnings: Warning[]): string {
  return warnings.map(renderWarning).join("");
}

export interface CalculatorHtml {
  headline: string;
  warningsHtml: string;
  resultHtml: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatMoney(value: number, cents = true): string {
  const abs = Math.abs(value);
  const fixed = abs.toFixed(cents ? 2 : 0);
  const sign = value < 0 && Number(fixed) !== 0 ? "-" : "";
  const dot = fixed.indexOf(".");
  const whole = dot === -1 ? fixed : fixed.slice(0, dot);
  const fraction = dot === -1 ? "" : fixed.slice(dot + 1);
  return `${sign}$${groupThousands(whole)}${fraction ? `.${fraction}` : ""}`;
}

function isBreakEven(gapMonthly: number): boolean {
  return Math.round(Math.abs(gapMonthly)) === 0;
}

export function gapSentence(gapMonthly: number, cityName: string): string {
  const amount = formatMoney(Math.abs(gapMonthly), false);
  if (isBreakEven(gapMonthly)) return `You'd break even in ${cityName}`;
  return gapMonthly < 0
    ? `You'd be ${amount} short each month in ${cityName}`
    : `You'd have ${amount} left each month in ${cityName}`;
}

/** The same result, short enough for a label on the map. */
export function mapLabel(gapMonthly: number | undefined): string {
  if (gapMonthly === undefined) return "no data yet";
  if (isBreakEven(gapMonthly)) return "breaks even";
  return `${formatMoney(Math.abs(gapMonthly), false)} ${gapMonthly < 0 ? "short" : "left"}`;
}

export function coveredSentence(hours: number, covered: number, total: number): string {
  const week = `${hours} ${hours === 1 ? "hour" : "hours"} a week`;
  if (covered === 0) return `${week} doesn't cover any of these cities`;
  return covered === total ? `${week} covers all ${total} cities` : `${week} covers ${covered} of ${total} cities`;
}

export function formatFigureValue(figure: Figure): string {
  if (figure.metric === "work_cap_hours_week") {
    return `${Math.round(figure.value * 100) / 100} hours/week`;
  }
  const amount = formatMoney(figure.value);
  switch (figure.unit) {
    case "CAD/month":
      return `${amount} per month`;
    case "CAD/term":
      return `${amount} per ${figure.term_months}-month term`;
    case "CAD/year":
      return `${amount} per year`;
    case "CAD/hour":
      return `${amount} per hour`;
    default:
      return `${amount} ${figure.unit}`;
  }
}

export function renderWarning(warning: Warning): string {
  const text = escapeHtml(warning.message).replace(
    /https:\/\/[^\s<)]+/g,
    (url) => `<a href="${url}" rel="noopener">${new URL(url).hostname.replace(/^www\./, "")}</a>`,
  );
  const kind = warning.kind.replace("_", "-");
  return `<p class="warning warning-${kind}">${text}</p>`;
}

function sourceItem(figure: Figure): string {
  const parts = [
    `<a href="${escapeHtml(figure.source_url)}" rel="noopener">${escapeHtml(figure.source_name)}</a>`,
    `<span>${escapeHtml(formatFigureValue(figure))}. Effective ${escapeHtml(figure.effective_date)}, retrieved ${escapeHtml(figure.retrieved_date)}.</span>`,
    `<span class="locator">${escapeHtml(figure.source_locator)}</span>`,
  ];
  if (figure.notes.trim() !== "") {
    parts.push(`<span class="notes">${escapeHtml(figure.notes)}</span>`);
  }
  return parts.join(" ");
}

/** Pay and costs drawn to one scale. The table under it has the same numbers. */
function renderBars(result: Result): string {
  const longest = Math.max(result.incomeMonthly, result.costsMonthly, 1);
  const part = (kind: string, value: number): string =>
    value > 0 ? `<i class="bar-${kind}" style="width:${((value / longest) * 100).toFixed(2)}%"></i>` : "";
  return `<div class="bars" aria-hidden="true">
  <span>Pay</span><div>${part("pay", result.incomeMonthly)}</div>
  <span>Costs</span><div>${part("rent", result.rentMonthly)}${part("transit", result.transitMonthly)}${part("other", result.otherMonthly)}</div>
</div>`;
}

function isIncludedInFees(figure: Figure): boolean {
  return /(included in|charged to tuition|funded by)/i.test(figure.notes);
}

function renderResult(result: Result, scenario: Scenario, city: City, figures: Figure[]): CalculatorHtml {
  const figureById = new Map(figures.map((f) => [f.id, f]));
  const capWarning = result.warnings.some((w) => w.kind === "work_cap");

  const sources: Figure[] = [];
  for (const id of result.usedFigureIds) {
    const figure = figureById.get(id);
    if (!figure) continue;
    if (figure.metric === "work_cap_hours_week" && !capWarning) continue;
    if (!sources.some((s) => s.id === figure.id)) sources.push(figure);
  }
  const numberById = new Map(sources.map((f, i) => [f.id, i + 1]));

  const fn = (id: string): string => {
    const n = numberById.get(id);
    return `<sup class="fn"><a href="#src-${id}" aria-label="Source ${n}">${n}</a></sup>`;
  };

  const wage = sources.find((f) => f.metric === "min_wage_hourly");
  const rent = sources.find((f) => f.metric.startsWith("rent_"));
  const transit = sources.find((f) => f.metric === "transit_student_pass");
  if (!wage || !rent || !transit) throw new Error("computed result is missing one of its source figures");

  const estimateWarning = result.warnings.find((w) => w.kind === "estimate");
  const badge =
    scenario.housing === "share_of_two_bedroom"
      ? ` <span class="badge" title="${escapeHtml(estimateWarning?.message ?? "Estimate")}">estimate</span>`
      : "";

  const transitNoteParts: string[] = [];
  if (transit.unit === "CAD/term") transitNoteParts.push(`${formatMoney(transit.value)} per ${transit.term_months}-month term`);
  if (transit.unit === "CAD/year") transitNoteParts.push(`${formatMoney(transit.value)} per year`);
  if (isIncludedInFees(transit)) transitNoteParts.push(`Included in student fees at ${city.reference_school}`);
  const transitNote =
    transitNoteParts.length > 0 ? ` <span class="note">${escapeHtml(transitNoteParts.join(". "))}.</span>` : "";

  const rows = [
    `<tr><th scope="row">Gross income <span class="note">Before tax, CPP and EI.</span></th><td>${formatMoney(result.incomeMonthly)}${fn(wage.id)}</td></tr>`,
    `<tr><th scope="row">Rent <span class="note">${escapeHtml(HOUSING_LABELS[scenario.housing])}</span>${badge}</th><td>${formatMoney(result.rentMonthly)}${fn(rent.id)}</td></tr>`,
    `<tr><th scope="row">Student transit pass${transitNote}</th><td>${formatMoney(result.transitMonthly)}${fn(transit.id)}</td></tr>`,
    `<tr><th scope="row">Other costs <span class="note">You entered this.</span></th><td>${formatMoney(result.otherMonthly)}</td></tr>`,
    `<tr class="total"><th scope="row">Total costs</th><td>${formatMoney(result.costsMonthly)}</td></tr>`,
    `<tr><th scope="row">Monthly gap <span class="note">Income minus total costs</span></th><td>${formatMoney(result.gapMonthly)}</td></tr>`,
  ].join("");

  const table = `<table class="breakdown">
  <caption class="visually-hidden">Monthly budget (CAD)</caption>
  <thead class="visually-hidden"><tr><th scope="col">Item</th><th scope="col">Amount</th></tr></thead>
  <tbody>${rows}</tbody>
</table>`;

  const breakEven = `<p class="breakeven">You need <strong>${result.breakEvenHours.toFixed(1)} hours a week</strong> at minimum wage to break even.</p>`;

  const sourcesHtml = `<section class="sources" aria-labelledby="sources-heading">
  <h3 id="sources-heading">Sources</h3>
  <ol>${sources.map((f) => `<li id="src-${escapeHtml(f.id)}">${sourceItem(f)}</li>`).join("")}</ol>
</section>`;

  return {
    headline: gapSentence(result.gapMonthly, city.name),
    warningsHtml: renderWarnings(result.warnings),
    resultHtml: [renderBars(result), breakEven, table, sourcesHtml].join("\n"),
  };
}

export function renderCalculator(scenario: Scenario, figures: Figure[], cities: City[], asOf: Date): CalculatorHtml {
  const city = cities.find((c) => c.city_id === scenario.cityId);
  if (!city) throw new Error(`Unknown city: ${scenario.cityId}`);

  const outcome = compute(scenario, figures, cities, asOf);
  if (!outcome.ok) {
    const resultHtml = outcome.missing
      .map((m) => `<p class="missing">We don't have ${escapeHtml(METRIC_LABELS[m])} for ${escapeHtml(city.name)} yet.</p>`)
      .join("");
    return { headline: `We can't work out ${city.name} yet`, warningsHtml: "", resultHtml };
  }
  return renderResult(outcome.result, scenario, city, figures);
}
