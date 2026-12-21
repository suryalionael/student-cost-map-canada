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

export function gapSentence(gapMonthly: number): string {
  const amount = formatMoney(Math.abs(gapMonthly), false);
  if (Number(amount.replace(/[$,]/g, "")) === 0) return "You'd break even each month.";
  return gapMonthly < 0
    ? `You'd be ${amount} short each month.`
    : `You'd have ${amount} left each month.`;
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
    (url) => `<a href="${url}" rel="noopener">${url}</a>`,
  );
  const kind = warning.kind.replace("_", "-");
  return `<p class="warning warning-${kind}">${text}</p>`;
}

function sourceItem(figure: Figure): string {
  const parts = [
    `<span class="src-title">${escapeHtml(figure.source_name)}</span> — ${escapeHtml(formatFigureValue(figure))}.`,
    `Retrieved ${escapeHtml(figure.retrieved_date)}, effective ${escapeHtml(figure.effective_date)}.`,
    `<a href="${escapeHtml(figure.source_url)}" rel="noopener">${escapeHtml(figure.source_url)}</a>`,
    `<span class="locator">${escapeHtml(figure.source_locator)}</span>`,
  ];
  if (figure.notes.trim() !== "") {
    parts.push(`<span class="notes">${escapeHtml(figure.notes)}</span>`);
  }
  return parts.join(" ");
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

  const fn = (ids: string[]): string => {
    const links = ids
      .map((id) => {
        const n = numberById.get(id);
        return n === undefined ? "" : `<a href="#src-${id}" aria-label="Source ${n}">[${n}]</a>`;
      })
      .filter((link) => link !== "");
    return links.length === 0 ? "" : `<sup class="fn">${links.join(" ")}</sup>`;
  };

  const wage = sources.find((f) => f.metric === "min_wage_hourly");
  const rent = sources.find((f) => f.metric.startsWith("rent_"));
  const transit = sources.find((f) => f.metric === "transit_student_pass");
  if (!wage || !rent || !transit) throw new Error("computed result is missing one of its source figures");
  const dataIds = [wage.id, rent.id, transit.id];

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
    `<tr><th scope="row">Gross income <span class="note">Before tax, CPP and EI.</span></th><td>${formatMoney(result.incomeMonthly)}${fn([wage.id])}</td></tr>`,
    `<tr><th scope="row">Rent — ${escapeHtml(HOUSING_LABELS[scenario.housing])}${badge}</th><td>${formatMoney(result.rentMonthly)}${fn([rent.id])}</td></tr>`,
    `<tr><th scope="row">Transit — student pass${transitNote}</th><td>${formatMoney(result.transitMonthly)}${fn([transit.id])}</td></tr>`,
    `<tr><th scope="row">Other monthly costs <span class="note">You entered this</span></th><td>${formatMoney(result.otherMonthly)}</td></tr>`,
    `<tr class="total"><th scope="row">Total costs</th><td>${formatMoney(result.costsMonthly)}${fn([rent.id, transit.id])}</td></tr>`,
    `<tr><th scope="row">Monthly gap <span class="note">Income minus total costs</span></th><td>${formatMoney(result.gapMonthly)}${fn(dataIds)}</td></tr>`,
  ].join("");

  const table = `<table class="breakdown">
  <caption>Monthly budget (CAD)</caption>
  <thead><tr><th scope="col">Item</th><th scope="col">Amount</th></tr></thead>
  <tbody>${rows}</tbody>
</table>`;

  const headline = `<p class="gap-sentence">${escapeHtml(gapSentence(result.gapMonthly))}${fn(dataIds)}</p>`;

  const breakEven = `<p class="breakeven">Hours to break even: <strong>${result.breakEvenHours.toFixed(1)} h/week</strong>${fn(dataIds)} <span class="note">At the minimum wage, the hours per week needed to cover total costs.</span></p>`;

  const sourcesHtml = `<section class="sources" aria-labelledby="sources-heading">
  <h3 id="sources-heading">Sources</h3>
  <ol>${sources.map((f) => `<li id="src-${escapeHtml(f.id)}">${sourceItem(f)}</li>`).join("")}</ol>
</section>`;

  return {
    warningsHtml: renderWarnings(result.warnings),
    resultHtml: [headline, table, breakEven, sourcesHtml].join("\n"),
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
    return { warningsHtml: "", resultHtml };
  }
  return renderResult(outcome.result, scenario, city, figures);
}
