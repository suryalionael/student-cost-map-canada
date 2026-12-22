import { escapeHtml, formatMoney, gapSentence, METRIC_LABELS } from "./calc-view";
import type { CompareResult, CompareRow, CompareScenario, CompareSortKey, SortDirection } from "./compare";
import { DEFAULT_SCENARIO, scenarioQuery } from "./scenario-url";

export interface CompareColumn {
  key: CompareSortKey;
  label: string;
  unit?: string;
}

export const COMPARE_COLUMNS: CompareColumn[] = [
  { key: "name", label: "City" },
  { key: "rentMonthly", label: "Rent", unit: "per month" },
  { key: "transitMonthly", label: "Transit", unit: "per month" },
  { key: "wageHourly", label: "Minimum wage", unit: "per hour" },
  { key: "incomeMonthly", label: "Gross income", unit: "per month" },
  { key: "gapMonthly", label: "Monthly gap", unit: "income minus costs" },
  { key: "breakEvenHours", label: "Break even", unit: "hours per week" },
];

/** The calculator with the same inputs, so it shows the numbers in the row the link came from. */
function calculatorHref(row: CompareRow, scenario: CompareScenario): string {
  return escapeHtml(`/${scenarioQuery(scenario, row.cityId)}`);
}

function formatCell(row: CompareRow, key: CompareSortKey, scenario: CompareScenario): string {
  switch (key) {
    case "name":
      return `<a href="${calculatorHref(row, scenario)}">${escapeHtml(row.name)}</a><span class="province">, ${escapeHtml(row.province)}</span>`;
    case "rentMonthly":
      return formatMoney(row.rentMonthly);
    case "transitMonthly":
      return formatMoney(row.transitMonthly);
    case "wageHourly":
      return `${formatMoney(row.wageHourly)}/h`;
    case "incomeMonthly":
      return formatMoney(row.incomeMonthly);
    case "gapMonthly":
      return formatMoney(row.gapMonthly);
    case "breakEvenHours":
      return `${row.breakEvenHours.toFixed(1)} h`;
  }
}

export function renderCompareTable(
  rows: CompareRow[],
  sortKey: CompareSortKey,
  direction: SortDirection,
  scenario: CompareScenario = DEFAULT_SCENARIO,
): string {
  const headers = COMPARE_COLUMNS.map((col) => {
    const active = col.key === sortKey;
    const ariaSort = active ? (direction === "asc" ? "ascending" : "descending") : "none";
    const arrow = active
      ? `<span class="sort-arrow" aria-hidden="true">${direction === "asc" ? "▲" : "▼"}</span>`
      : "";
    const unit = col.unit ? ` <span class="col-unit">${escapeHtml(col.unit)}</span>` : "";
    return `<th scope="col" aria-sort="${ariaSort}"><button type="button" data-sort="${col.key}">${escapeHtml(col.label)}${unit}${arrow}</button></th>`;
  }).join("");

  const body = rows
    .map((row) => {
      const cells = COMPARE_COLUMNS.map((col) =>
        col.key === "name"
          ? `<th scope="row">${formatCell(row, col.key, scenario)}</th>`
          : `<td>${formatCell(row, col.key, scenario)}</td>`,
      ).join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  return `<table class="compare-table">
  <caption>Monthly budget by city in CAD. Select a column heading to sort.</caption>
  <thead><tr>${headers}</tr></thead>
  <tbody>${body}</tbody>
</table>`;
}

export function renderMissingCities(result: CompareResult): string {
  if (result.missing.length === 0) return "";
  const items = result.missing
    .map((city) => {
      const absent = city.missing.map((metric) => `no ${escapeHtml(METRIC_LABELS[metric])}`).join(", ");
      return `<li><strong>${escapeHtml(city.name)}</strong>: ${absent}.</li>`;
    })
    .join("");
  return `<h3>Not enough data yet</h3>
<p>These cities are not ranked because a required figure is missing.</p>
<ul>${items}</ul>`;
}

/** The map is hidden from screen readers, so its link stays out of the tab order; the table has the same one. */
export function cityPopupHtml(row: CompareRow, scenario: CompareScenario = DEFAULT_SCENARIO): string {
  return `<strong>${escapeHtml(row.name)}</strong><br>${escapeHtml(gapSentence(row.gapMonthly))}<br><a href="${calculatorHref(row, scenario)}" tabindex="-1">Open in calculator</a>`;
}
