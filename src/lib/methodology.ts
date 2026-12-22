import { compute, pickFigure, type Scenario } from "./calc-core";
import { escapeHtml, formatFigureValue, formatMoney } from "./calc-view";
import type { City, Figure, Metric } from "./schema";

export const METRIC_ORDER: Metric[] = [
  "rent_bachelor",
  "rent_one_bedroom",
  "rent_two_bedroom",
  "transit_student_pass",
  "min_wage_hourly",
  "work_cap_hours_week",
];

export const METRIC_TITLES: Record<Metric, string> = {
  rent_bachelor: "Bachelor apartment rent",
  rent_one_bedroom: "One-bedroom apartment rent",
  rent_two_bedroom: "Two-bedroom apartment rent",
  transit_student_pass: "Student transit pass",
  min_wage_hourly: "Minimum wage",
  work_cap_hours_week: "Off-campus work cap",
};

export interface FigureGroup {
  metric: Metric;
  title: string;
  figures: Figure[];
}

export function placeLabel(figure: Figure, cities: City[]): string {
  if (figure.scope === "CA") return "Canada";
  const city = cities.find((c) => c.city_id === figure.scope);
  return city ? city.name : figure.scope;
}

export function groupFigures(figures: Figure[], cities: City[]): FigureGroup[] {
  return METRIC_ORDER.map((metric) => ({
    metric,
    title: METRIC_TITLES[metric],
    figures: figures
      .filter((figure) => figure.metric === metric)
      .sort(
        (a, b) =>
          placeLabel(a, cities).localeCompare(placeLabel(b, cities), "en-CA") ||
          b.effective_date.localeCompare(a.effective_date) ||
          a.id.localeCompare(b.id),
      ),
  })).filter((group) => group.figures.length > 0);
}

export function lastRetrievedDate(figures: Figure[]): string {
  return figures.reduce((latest, figure) => (figure.retrieved_date > latest ? figure.retrieved_date : latest), "");
}

/** "2026-12-22" as "December 22, 2026". */
export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-CA", { dateStyle: "long", timeZone: "UTC" });
}

/** One real month written out as a sum, so the method can be checked by hand. */
export function renderWorkedExample(scenario: Scenario, figures: Figure[], cities: City[], asOf: Date): string {
  const outcome = compute(scenario, figures, cities, asOf);
  const city = cities.find((c) => c.city_id === scenario.cityId);
  const wage = city && pickFigure(figures, "min_wage_hourly", city.province, asOf);
  if (!outcome.ok || !wage) return "";
  const { incomeMonthly, rentMonthly, transitMonthly, gapMonthly, breakEvenHours } = outcome.result;
  const line = (label: string, note: string, amount: string, kind = ""): string =>
    `<tr class="${kind}"><th scope="row">${label} <span class="note">${note}</span></th><td>${amount}</td></tr>`;
  return `<table class="sum">
  <caption class="visually-hidden">Worked example for ${escapeHtml(city.name)}</caption>
  <tbody>
    ${line("Pay", `${formatMoney(wage.value)} × ${scenario.hoursPerWeek} hours × 52 weeks ÷ 12 months, before tax, CPP and EI`, formatMoney(incomeMonthly))}
    ${line("Rent", "average bachelor apartment", `− ${formatMoney(rentMonthly)}`)}
    ${line("Transit", "monthly student pass", `− ${formatMoney(transitMonthly)}`)}
    ${line(gapMonthly < 0 ? "Short" : "Left over", `${breakEvenHours.toFixed(1)} hours a week would break even`, formatMoney(Math.abs(gapMonthly)), gapMonthly < 0 ? "sum-short" : "sum-left")}
  </tbody>
</table>`;
}

function renderFigureRow(figure: Figure, cities: City[]): string {
  const estimate = figure.is_estimate
    ? ` <span class="badge" title="${escapeHtml(figure.notes)}">estimate</span>`
    : "";
  const notes = figure.notes.trim() === "" ? "" : `<span class="locator">${escapeHtml(figure.notes)}</span>`;
  return `<tr id="figure-${escapeHtml(figure.id)}">
  <th scope="row">${escapeHtml(placeLabel(figure, cities))}</th>
  <td class="value">${escapeHtml(formatFigureValue(figure))}${estimate}</td>
  <td><a href="${escapeHtml(figure.source_url)}" rel="noopener">${escapeHtml(figure.source_name)}</a><span class="locator">${escapeHtml(figure.source_locator)}</span>${notes}</td>
  <td class="date">${escapeHtml(figure.effective_date)}</td>
  <td class="date">${escapeHtml(figure.retrieved_date)}</td>
</tr>`;
}

export function renderFigureGroups(groups: FigureGroup[], cities: City[]): string {
  return groups
    .map((group) => {
      const rows = group.figures.map((figure) => renderFigureRow(figure, cities)).join("\n");
      return `<details class="figure-group">
  <summary>${escapeHtml(group.title)} <span>${group.figures.length} ${group.figures.length === 1 ? "figure" : "figures"}</span></summary>
  <div class="table-scroll">
    <table class="figures-table">
      <caption class="visually-hidden">${escapeHtml(group.title)}</caption>
      <thead><tr><th scope="col">Place</th><th scope="col">Value</th><th scope="col">Source</th><th scope="col">Effective</th><th scope="col">Retrieved</th></tr></thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>
</details>`;
    })
    .join("\n");
}
