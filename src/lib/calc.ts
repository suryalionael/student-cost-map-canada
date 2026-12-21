import { readCsv } from "./data";
import { CitySchema, FigureSchema, WEEKS_PER_MONTH, type City, type Figure, type Metric } from "./schema";

export type StudentType = "international" | "domestic";
export type TermType = "in_session" | "scheduled_break" | "coop";
export type Housing = "bachelor" | "one_bedroom" | "share_of_two_bedroom";

export interface Scenario {
  cityId: string;
  studentType: StudentType;
  termType: TermType;
  hoursPerWeek: number;
  housing: Housing;
  otherMonthly: number;
}

export interface Warning {
  kind: "work_cap" | "estimate";
  message: string;
  figureId?: string;
}

export interface Result {
  incomeMonthly: number;
  rentMonthly: number;
  transitMonthly: number;
  otherMonthly: number;
  costsMonthly: number;
  gapMonthly: number;
  breakEvenHours: number;
  usedFigureIds: string[];
  warnings: Warning[];
}

export type Outcome = { ok: true; result: Result } | { ok: false; missing: Metric[] };

const RENT_METRIC: Record<Housing, Metric> = {
  bachelor: "rent_bachelor",
  one_bedroom: "rent_one_bedroom",
  share_of_two_bedroom: "rent_two_bedroom",
};

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function pickFigure(figures: Figure[], metric: Metric, scope: string, asOf: Date): Figure | undefined {
  const cutoff = isoDate(asOf);
  let best: Figure | undefined;
  for (const f of figures) {
    if (f.metric !== metric || f.scope !== scope) continue;
    if (f.effective_date > cutoff) continue;
    if (
      !best ||
      f.effective_date > best.effective_date ||
      (f.effective_date === best.effective_date && f.retrieved_date > best.retrieved_date)
    ) {
      best = f;
    }
  }
  return best;
}

function transitMonthly(f: Figure): number {
  switch (f.unit) {
    case "CAD/month":
      return f.value;
    case "CAD/term":
      if (f.term_months === null) throw new Error(`${f.id}: CAD/term figure has no term_months`);
      return f.value / f.term_months;
    case "CAD/year":
      return f.value / 12;
    default:
      throw new Error(`${f.id}: unexpected transit unit ${f.unit}`);
  }
}

function formatNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

export function compute(s: Scenario, figures: Figure[], cities: City[], asOf: Date): Outcome {
  const city = cities.find((c) => c.city_id === s.cityId);
  if (!city) throw new Error(`Unknown city: ${s.cityId}`);

  const rentMetric = RENT_METRIC[s.housing];
  const needsCap = s.studentType === "international" && s.termType === "in_session";

  const wageFig = pickFigure(figures, "min_wage_hourly", city.province, asOf);
  const rentFig = pickFigure(figures, rentMetric, city.city_id, asOf);
  const transitFig = pickFigure(figures, "transit_student_pass", city.city_id, asOf);
  const capFig = needsCap ? pickFigure(figures, "work_cap_hours_week", "CA", asOf) : undefined;

  const missing: Metric[] = [];
  if (!wageFig) missing.push("min_wage_hourly");
  if (!rentFig) missing.push(rentMetric);
  if (!transitFig) missing.push("transit_student_pass");
  if (needsCap && !capFig) missing.push("work_cap_hours_week");
  if (missing.length > 0 || !wageFig || !rentFig || !transitFig) return { ok: false, missing };

  const warnings: Warning[] = [];
  let rentMonthly = rentFig.value;
  if (s.housing === "share_of_two_bedroom") {
    rentMonthly = rentFig.value / 2;
    warnings.push({
      kind: "estimate",
      message: "Share of a 2-bedroom is half the CMHC 2-bedroom average rent (estimate).",
      figureId: rentFig.id,
    });
  }

  const cap = capFig ? capFig.value : null;
  if (cap !== null && capFig && needsCap && s.hoursPerWeek > cap) {
    warnings.push({
      kind: "work_cap",
      message: `Off-campus work during academic sessions is capped at ${formatNumber(cap)} h/week for most study-permit holders. Source: ${capFig.source_url} (retrieved ${capFig.retrieved_date}).`,
      figureId: capFig.id,
    });
  }

  const incomeMonthly = wageFig.value * s.hoursPerWeek * WEEKS_PER_MONTH;
  const transit = transitMonthly(transitFig);
  const otherMonthly = s.otherMonthly;
  const costsMonthly = rentMonthly + transit + otherMonthly;
  const gapMonthly = incomeMonthly - costsMonthly;
  const breakEvenHours = Math.round((costsMonthly / (wageFig.value * WEEKS_PER_MONTH)) * 10) / 10;

  const usedFigureIds = [wageFig.id, rentFig.id, transitFig.id];
  if (needsCap && capFig) usedFigureIds.push(capFig.id);

  return {
    ok: true,
    result: {
      incomeMonthly,
      rentMonthly,
      transitMonthly: transit,
      otherMonthly,
      costsMonthly,
      gapMonthly,
      breakEvenHours,
      usedFigureIds,
      warnings,
    },
  };
}

export function loadValidated(): { cities: City[]; figures: Figure[] } {
  const cities = readCsv("cities.csv").map((row) => CitySchema.parse(row));
  const figures = readCsv("figures.csv").map((row) => FigureSchema.parse(row));
  return { cities, figures };
}
