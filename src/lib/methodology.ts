import { escapeHtml, formatFigureValue } from "./calc-view";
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

function renderFigureRow(figure: Figure, cities: City[]): string {
  const estimate = figure.is_estimate
    ? `<span class="badge" title="${escapeHtml(figure.notes)}">estimate</span>`
    : "";
  const notes = figure.notes.trim() === "" ? "" : escapeHtml(figure.notes);
  return `<tr id="figure-${escapeHtml(figure.id)}">
  <th scope="row">${escapeHtml(placeLabel(figure, cities))}</th>
  <td>${escapeHtml(formatFigureValue(figure))}</td>
  <td><a href="${escapeHtml(figure.source_url)}" rel="noopener">${escapeHtml(figure.source_name)}</a><span class="locator">${escapeHtml(figure.source_locator)}</span></td>
  <td>${escapeHtml(figure.retrieved_date)}</td>
  <td>${escapeHtml(figure.effective_date)}</td>
  <td>${estimate}</td>
  <td>${notes}</td>
</tr>`;
}

export function renderFigureGroups(groups: FigureGroup[], cities: City[]): string {
  return groups
    .map((group) => {
      const rows = group.figures.map((figure) => renderFigureRow(figure, cities)).join("\n");
      return `<section class="figure-group" aria-labelledby="metric-${group.metric}">
  <h2 id="metric-${group.metric}">${escapeHtml(group.title)}</h2>
  <div class="table-scroll">
    <table class="figures-table">
      <thead>
        <tr>
          <th scope="col">Place</th>
          <th scope="col">Value</th>
          <th scope="col">Source</th>
          <th scope="col">Retrieved</th>
          <th scope="col">Effective</th>
          <th scope="col">Estimate</th>
          <th scope="col">Notes</th>
        </tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>
</section>`;
    })
    .join("\n");
}
