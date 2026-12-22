import type { Housing, Scenario, StudentType, TermType } from "../lib/calc-core";
import { coveredSentence, mapLabel, renderCalculator } from "../lib/calc-view";
import { compareCities, defaultDirection, sortCompareRows, type CompareResult, type CompareSortKey, type SortDirection } from "../lib/compare";
import { renderCompareTable, renderMissingCities } from "../lib/compare-view";
import { defaultHours, MAX_HOURS, parseScenario, scenarioQuery } from "../lib/scenario-url";
import type { City, Figure } from "../lib/schema";

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`#${id} is missing`);
  return el;
}

const { cities, figures } = JSON.parse(byId("site-data", HTMLElement).textContent ?? "{}") as { cities: City[]; figures: Figure[] };
const form = byId("calc-form", HTMLFormElement);
const city = byId("city", HTMLSelectElement);
const student = byId("studentType", HTMLSelectElement);
const term = byId("termType", HTMLSelectElement);
const hours = byId("hoursPerWeek", HTMLInputElement);
const slider = byId("hoursSlider", HTMLInputElement);
const other = byId("otherMonthly", HTMLInputElement);
const homes = [...form.querySelectorAll<HTMLInputElement>('input[name="housing"]')];
const table = byId("compare-table", HTMLElement);
const mapFrame = byId("map-frame", HTMLElement);
const marks = [...mapFrame.querySelectorAll<SVGGElement>(".mark")];
const calm = matchMedia("(prefers-reduced-motion: reduce)");

let hoursEdited = false;
let sortKey: CompareSortKey = "gapMonthly";
let sortDirection: SortDirection = "desc";
let compared: CompareResult;
let scenario: Scenario;

function setHtml(id: string, html: string): void {
  const el = byId(id, HTMLElement);
  if (el.innerHTML !== html) el.innerHTML = html;
}

/** What the form says now, or null while a number is half typed. */
function readForm(): Scenario | null {
  const weekly = Number(hours.value);
  const extra = Number(other.value || "0");
  if (hours.value.trim() === "" || !Number.isFinite(weekly) || !Number.isFinite(extra)) return null;
  return {
    cityId: city.value,
    studentType: student.value as StudentType,
    termType: term.value as TermType,
    hoursPerWeek: Math.min(MAX_HOURS, Math.max(0, weekly)),
    housing: (homes.find((home) => home.checked)?.value ?? "bachelor") as Housing,
    otherMonthly: Math.max(0, extra),
  };
}

function fillForm(s: Scenario): void {
  city.value = s.cityId;
  student.value = s.studentType;
  term.value = s.termType;
  hours.value = String(s.hoursPerWeek);
  for (const home of homes) home.checked = home.value === s.housing;
  other.value = String(s.otherMonthly);
}

function renderTable(): void {
  table.innerHTML = renderCompareTable(sortCompareRows(compared.rows, sortKey, sortDirection), sortKey, sortDirection, scenario, scenario.cityId);
}

function renderMap(): void {
  for (const mark of marks) {
    const id = mark.dataset.city;
    const row = compared.rows.find((r) => r.cityId === id);
    const label = mapLabel(row?.gapMonthly);
    mark.setAttribute("aria-pressed", String(id === scenario.cityId));
    mark.setAttribute("aria-label", `${cities.find((c) => c.city_id === id)?.name}, ${label}`);
    mark.querySelector<SVGElement>(".mark-ink")?.style.setProperty("--covered", String(row?.coverage ?? 0));
    const gap = mark.querySelector(".mark-gap");
    if (gap) gap.textContent = label;
  }
}

function update(): void {
  const next = readForm();
  if (!next) return;
  scenario = next;
  const now = new Date();
  const view = renderCalculator(scenario, figures, cities, now);
  compared = compareCities(scenario, figures, cities, now);
  slider.value = String(scenario.hoursPerWeek);
  slider.style.setProperty("--at", String(scenario.hoursPerWeek / MAX_HOURS));
  byId("headline", HTMLElement).textContent = view.headline;
  byId("month-heading", HTMLElement).textContent = `Your month in ${city.selectedOptions[0]?.dataset.name ?? ""}`;
  byId("map-heading", HTMLElement).textContent = coveredSentence(scenario.hoursPerWeek, compared.coveredCount, compared.rows.length);
  setHtml("calc-warnings", view.warningsHtml);
  setHtml("calc-result", view.resultHtml);
  setHtml("compare-missing", renderMissingCities(compared));
  renderTable();
  renderMap();
}

function updateAndShare(): void {
  update();
  history.replaceState(null, "", `${location.pathname}${scenarioQuery(scenario, scenario.cityId)}`);
}

/** On a phone the map is wider than the screen: bring the chosen city to the middle. */
function centreMap(): void {
  if (mapFrame.scrollWidth <= mapFrame.clientWidth) return;
  const mark = marks.find((m) => m.dataset.city === scenario.cityId)?.getBoundingClientRect();
  const frame = mapFrame.getBoundingClientRect();
  if (mark) mapFrame.scrollBy({ left: mark.left + mark.width / 2 - frame.left - frame.width / 2, behavior: calm.matches ? "auto" : "smooth" });
}

function choose(id: string | undefined): void {
  if (!id) return;
  city.value = id;
  updateAndShare();
  centreMap();
}

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("input", ({ target }) => {
  if (target === slider) hours.value = slider.value;
  if (target === slider || target === hours) hoursEdited = true;
  if (target === term && !hoursEdited) hours.value = String(defaultHours(term.value as TermType));
  updateAndShare();
  if (target === city) centreMap();
});
form.addEventListener("change", ({ target }) => {
  if (target === hours) {
    const weekly = Number(hours.value);
    hours.value = String(hours.value.trim() === "" || !Number.isFinite(weekly) ? defaultHours(term.value as TermType) : Math.min(MAX_HOURS, Math.max(0, Math.round(weekly * 2) / 2)));
  } else if (target === other) {
    if (other.value.trim() === "" || !(Number(other.value) >= 0)) other.value = "0";
  } else return;
  updateAndShare();
});

mapFrame.addEventListener("click", ({ target }) => choose((target as Element).closest<SVGGElement>(".mark")?.dataset.city));
mapFrame.addEventListener("keydown", (event) => {
  const mark = (event.target as Element).closest<SVGGElement>(".mark");
  if (!mark || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  choose(mark.dataset.city);
});

table.addEventListener("click", (event) => {
  const target = event.target as Element;
  const sort = target.closest<HTMLButtonElement>("button[data-sort]")?.dataset.sort as CompareSortKey | undefined;
  if (sort) {
    if (sort === sortKey) sortDirection = sortDirection === "asc" ? "desc" : "asc";
    else [sortKey, sortDirection] = [sort, defaultDirection(sort)];
    renderTable();
    table.querySelector<HTMLButtonElement>(`button[data-sort="${sort}"]`)?.focus();
    return;
  }
  const link = target.closest<HTMLAnchorElement>("a[data-city]");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  choose(link.dataset.city);
  table.querySelector<HTMLAnchorElement>(`a[data-city="${scenario.cityId}"]`)?.focus({ preventScroll: true });
});

if (location.search !== "") {
  const shared = parseScenario(location.search, cities.map((c) => c.city_id));
  fillForm(shared);
  hoursEdited = shared.hoursPerWeek !== defaultHours(shared.termType);
}
// Always recompute: the HTML is from the last build, and a new rate may have started since.
update();
centreMap();
