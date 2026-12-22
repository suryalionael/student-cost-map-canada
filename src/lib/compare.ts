import {
  compute,
  pickFigure,
  type Housing,
  type StudentType,
  type TermType,
  type Warning,
} from "./calc-core";
import type { City, Figure, Metric } from "./schema";

export interface CompareScenario {
  studentType: StudentType;
  termType: TermType;
  hoursPerWeek: number;
  housing: Housing;
  otherMonthly: number;
}

export type CompareSortKey =
  | "name"
  | "rentMonthly"
  | "transitMonthly"
  | "wageHourly"
  | "incomeMonthly"
  | "gapMonthly"
  | "breakEvenHours";

export type SortDirection = "asc" | "desc";

export interface CompareRow {
  cityId: string;
  name: string;
  province: string;
  lat: number;
  lon: number;
  rentMonthly: number;
  transitMonthly: number;
  wageHourly: number;
  incomeMonthly: number;
  gapMonthly: number;
  breakEvenHours: number;
  /** Share of the month's costs that the income pays for, 0 to 1. */
  coverage: number;
}

export interface MissingCity {
  cityId: string;
  name: string;
  missing: Metric[];
}

export interface CompareResult {
  rows: CompareRow[];
  missing: MissingCity[];
  warnings: Warning[];
  /** Cities where the income pays for the whole month. */
  coveredCount: number;
}

export function coverage(income: number, costs: number): number {
  return costs <= 0 ? 1 : Math.min(1, Math.max(0, income / costs));
}

export function compareCities(
  scenario: CompareScenario,
  figures: Figure[],
  cities: City[],
  asOf: Date,
): CompareResult {
  const rows: CompareRow[] = [];
  const missing: MissingCity[] = [];
  let warnings: Warning[] = [];
  let warningsCaptured = false;

  for (const city of cities) {
    const outcome = compute({ ...scenario, cityId: city.city_id }, figures, cities, asOf);
    if (!outcome.ok) {
      missing.push({ cityId: city.city_id, name: city.name, missing: outcome.missing });
      continue;
    }
    const wage = pickFigure(figures, "min_wage_hourly", city.province, asOf);
    if (!wage) throw new Error(`${city.city_id}: compute() succeeded without a wage figure`);
    if (!warningsCaptured) {
      warnings = outcome.result.warnings;
      warningsCaptured = true;
    }
    rows.push({
      cityId: city.city_id,
      name: city.name,
      province: city.province,
      lat: city.lat,
      lon: city.lon,
      rentMonthly: outcome.result.rentMonthly,
      transitMonthly: outcome.result.transitMonthly,
      wageHourly: wage.value,
      incomeMonthly: outcome.result.incomeMonthly,
      gapMonthly: outcome.result.gapMonthly,
      breakEvenHours: outcome.result.breakEvenHours,
      coverage: coverage(outcome.result.incomeMonthly, outcome.result.costsMonthly),
    });
  }

  rows.sort((a, b) => b.gapMonthly - a.gapMonthly || a.name.localeCompare(b.name, "en-CA"));

  return {
    rows,
    missing,
    warnings,
    coveredCount: rows.filter((row) => row.gapMonthly >= 0).length,
  };
}

export function defaultDirection(key: CompareSortKey): SortDirection {
  return key === "name" || key === "breakEvenHours" ? "asc" : "desc";
}

export function sortCompareRows(rows: CompareRow[], key: CompareSortKey, direction: SortDirection): CompareRow[] {
  const factor = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const cmp =
      key === "name"
        ? a.name.localeCompare(b.name, "en-CA")
        : a[key] - b[key];
    if (cmp !== 0) return cmp * factor;
    return a.name.localeCompare(b.name, "en-CA");
  });
}
