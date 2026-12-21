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
  maxAbsGap: number;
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
    const outcome = compute({ cityId: city.city_id, ...scenario }, figures, cities, asOf);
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
    });
  }

  rows.sort((a, b) => b.gapMonthly - a.gapMonthly || a.name.localeCompare(b.name, "en-CA"));

  return {
    rows,
    missing,
    warnings,
    maxAbsGap: rows.reduce((max, row) => Math.max(max, Math.abs(row.gapMonthly)), 0),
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

const SHORTFALL = { r: 0xd5, g: 0x5e, b: 0x00 };
const SURPLUS = { r: 0x00, g: 0x72, b: 0xb2 };
const NEUTRAL = { r: 0xe6, g: 0xe6, b: 0xe6 };

function toHex(value: number): string {
  return value.toString(16).padStart(2, "0");
}

function mix(from: { r: number; g: number; b: number }, to: { r: number; g: number; b: number }, t: number): string {
  const channel = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `#${toHex(channel(from.r, to.r))}${toHex(channel(from.g, to.g))}${toHex(channel(from.b, to.b))}`;
}

/** Diverging colour: vermillion for a shortfall, blue for a surplus, neutral at 0 (Okabe-Ito, colour-blind safe). */
export function divergingColor(gapMonthly: number, maxAbsGap: number): string {
  if (gapMonthly === 0 || maxAbsGap <= 0) return mix(NEUTRAL, NEUTRAL, 0);
  const t = Math.max(-1, Math.min(1, gapMonthly / maxAbsGap));
  return t < 0 ? mix(NEUTRAL, SHORTFALL, -t) : mix(NEUTRAL, SURPLUS, t);
}
